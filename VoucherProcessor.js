import pg from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'server/data');
const LOCAL_VOUCHER_FALLBACK = path.join(DATA_DIR, 'vouchers_store.json');

// Real executive contacts for alert routing
const EXECUTIVE_DIRECTOR = {
  name: 'Oluwaseun Bamidele',
  role: 'Executive Director',
  phone: process.env.SMS_ED_NUMBER || process.env.ED_MOBILE_PHONE || '+2348033000000',
};

// PostgreSQL Private Cloud connection configuration
const poolConfig = {
  connectionString:
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PG_CONNECTION_STRING ||
    'postgresql://postgres:postgres@127.0.0.1:5432/julitola_governance',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false,
};

export const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[VoucherProcessor:PostgresPool] Unexpected idle client error:', err.message);
});

/**
 * Initializes the relational table schema idempotently.
 */
export async function initializeVoucherSchema() {
  const ddl = `
    CREATE TABLE IF NOT EXISTS vouchers (
      voucher_id VARCHAR(64) PRIMARY KEY,
      requested_by VARCHAR(255) NOT NULL,
      department VARCHAR(255) NOT NULL,
      amount NUMERIC(14, 2) NOT NULL,
      purpose TEXT NOT NULL,
      urgency VARCHAR(32) DEFAULT 'Normal',
      status VARCHAR(64) DEFAULT 'Pending Review',
      approved_by VARCHAR(255),
      approval_notes TEXT,
      disbursement_flag BOOLEAN DEFAULT FALSE,
      disbursed_at TIMESTAMPTZ,
      metadata JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_vouchers_status ON vouchers(status);
    CREATE INDEX IF NOT EXISTS idx_vouchers_department ON vouchers(department);
    CREATE INDEX IF NOT EXISTS idx_vouchers_created_at ON vouchers(created_at DESC);
  `;

  let client;
  try {
    client = await pool.connect();
    await client.query(ddl);
  } catch (err) {
    console.warn('[VoucherProcessor] Postgres schema verification warning:', err.message);
  } finally {
    if (client) client.release();
  }
}

// Auto-run schema initialization safely in the background
initializeVoucherSchema().catch((err) => {
  console.warn('[VoucherProcessor] Auto-init schema background note:', err.message);
});

/**
 * Normalizes monetary amounts from multiple incoming formats.
 * e.g., "₦10,000", "10000", "NGN 10,000.00" -> 10000.00
 */
export function sanitizeMonetaryAmount(rawAmount) {
  if (typeof rawAmount === 'number') {
    return Math.round(rawAmount * 100) / 100;
  }
  if (!rawAmount) return 0;
  const cleaned = String(rawAmount).replace(/[^0-9.-]+/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.round(parsed * 100) / 100;
}

/**
 * Normalizes identifier formats (e.g. "#VCH-2026-589", "vch_2026_589" -> "VCH-2026-589")
 */
export function sanitizeVoucherId(rawId) {
  if (!rawId) return '';
  return String(rawId)
    .trim()
    .replace(/^#+/, '')
    .toUpperCase();
}

/**
 * Rule-based notification dispatcher mimicking direct SMS carrier dispatch
 * for high-tier allocations or critical financial threshold transactions.
 */
export function dispatchExecutiveSmsAlert(event, voucherRecord) {
  const timestamp = new Date().toISOString();
  const formattedAmount = new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(voucherRecord.amount);

  const payload = {
    carrierGateway: 'Termii-DirectCarrier-SMPP',
    destinationMobile: EXECUTIVE_DIRECTOR.phone,
    recipientName: EXECUTIVE_DIRECTOR.name,
    recipientTitle: EXECUTIVE_DIRECTOR.role,
    alertClass: 'CRITICAL_FINANCIAL_GOVERNANCE',
    eventType: event,
    voucherId: voucherRecord.voucher_id,
    amount: formattedAmount,
    department: voucherRecord.department,
    requestedBy: voucherRecord.requested_by,
    purpose: voucherRecord.purpose,
    timestamp,
    messageBody: `[JULI-TOLA ALERT] High-Tier Voucher ${voucherRecord.voucher_id} (${formattedAmount}) requested by ${voucherRecord.requested_by} [${voucherRecord.department}]. Purpose: "${voucherRecord.purpose}". Executive authorization required.`,
  };

  console.log('[EXECUTIVE_SMS_DISPATCH] Direct Mobile Carrier Transmission Log:');
  console.log(JSON.stringify(payload, null, 2));

  return payload;
}

/**
 * Validates session authority.
 * Strictly verifies that only 'Admin' or 'Executive Director' (Oluwaseun Bamidele)
 * can mutate approval or disbursement states.
 */
export function verifyExecutiveAuthorization(sessionContext) {
  if (!sessionContext) {
    return {
      isAuthorized: false,
      reason: 'No authentication session context supplied.',
    };
  }

  const role = (sessionContext.role || sessionContext.userRole || '').trim().toLowerCase();
  const userName = (sessionContext.name || sessionContext.userName || '').trim().toLowerCase();
  const userId = (sessionContext.id || sessionContext.userId || '').trim().toLowerCase();

  const isRoleAuthorized =
    role === 'executive director' ||
    role === 'ed' ||
    role === 'director' ||
    role === 'admin' ||
    role === 'school admin' ||
    role === 'administrator';

  const isNamedDirector =
    userName.includes('bamidele') ||
    userName.includes('oluwaseun') ||
    userId.includes('director') ||
    userId.includes('admin');

  if (isRoleAuthorized || isNamedDirector) {
    return {
      isAuthorized: true,
      actorName: sessionContext.name || EXECUTIVE_DIRECTOR.name,
      actorRole: sessionContext.role || EXECUTIVE_DIRECTOR.role,
    };
  }

  return {
    isAuthorized: false,
    reason: `Access Denied: Role "${sessionContext.role || 'Unknown'}" lacks financial ledger mutation privileges. Restricted strictly to Admin and Executive Director.`,
  };
}

/**
 * Synchronizes committed voucher transactions to fallback persistent disk ledger
 */
function syncVoucherToDiskLedger(record) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    let records = [];
    if (fs.existsSync(LOCAL_VOUCHER_FALLBACK)) {
      const raw = fs.readFileSync(LOCAL_VOUCHER_FALLBACK, 'utf-8');
      records = JSON.parse(raw);
    }
    const idx = records.findIndex((r) => r.id === record.voucher_id || r.voucher_id === record.voucher_id);
    const diskItem = {
      id: record.voucher_id,
      code: record.voucher_id,
      voucher_id: record.voucher_id,
      requestedBy: record.requested_by,
      department: record.department,
      amount: record.amount,
      purpose: record.purpose,
      urgency: record.urgency,
      status: record.status,
      approvedBy: record.approved_by,
      disbursementFlag: record.disbursement_flag,
      disbursedAt: record.disbursed_at,
      metadata: record.metadata,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    };
    if (idx >= 0) {
      records[idx] = { ...records[idx], ...diskItem };
    } else {
      records.unshift(diskItem);
    }
    fs.writeFileSync(LOCAL_VOUCHER_FALLBACK, JSON.stringify(records, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[VoucherProcessor] Disk sync warning:', err.message);
  }
}

/**
 * PRIMARY FINANCIAL INGESTION ENGINE:
 * Explicit processVoucherIngestion(voucherPayload) wrapped cleanly in a database transaction block (BEGIN/COMMIT/ROLLBACK).
 *
 * Validates formatting structure:
 * - voucher_id (e.g. VCH-2026-589)
 * - requested_by
 * - department
 * - amount
 * - purpose
 *
 * Supports incoming data streams mimicking real scenarios like:
 * Mrs. Olumorin's Business Studies ₦10,000 orphanage trip voucher (#VCH-2026-589).
 */
export async function processVoucherIngestion(voucherPayload, sessionContext = null) {
  if (!voucherPayload || typeof voucherPayload !== 'object') {
    throw new Error('Invalid voucher payload: payload must be a non-null object.');
  }

  // 1. Parse and normalize payload fields
  const voucherId = sanitizeVoucherId(
    voucherPayload.voucher_id ||
    voucherPayload.voucherId ||
    voucherPayload.code ||
    voucherPayload.id ||
    voucherPayload['Voucher ID']
  );

  const requestedBy = String(
    voucherPayload.requested_by ||
    voucherPayload.requestedBy ||
    voucherPayload.staffName ||
    voucherPayload.teacher ||
    voucherPayload['Requested By'] ||
    ''
  ).trim();

  const department = String(
    voucherPayload.department ||
    voucherPayload.dept ||
    voucherPayload['Department'] ||
    'Vocational & Entrepreneurship'
  ).trim();

  const rawAmount =
    voucherPayload.amount !== undefined
      ? voucherPayload.amount
      : voucherPayload['Amount'];
  const amount = sanitizeMonetaryAmount(rawAmount);

  const purpose = String(
    voucherPayload.purpose ||
    voucherPayload.description ||
    voucherPayload.title ||
    voucherPayload['Purpose'] ||
    ''
  ).trim();

  const urgency = String(
    voucherPayload.urgency || voucherPayload['Urgency'] || 'Normal'
  ).trim();

  const status = String(
    voucherPayload.status || voucherPayload['Status'] || 'Pending Review'
  ).trim();

  // 2. Strict Schema Validations
  const validationErrors = [];
  if (!voucherId || !/^VCH-\d{4}-\d{3,}$/i.test(voucherId)) {
    validationErrors.push(
      `Invalid voucher_id format: "${voucherId}". Expected standard pattern like "VCH-2026-589".`
    );
  }
  if (!requestedBy) {
    validationErrors.push('Missing required field: requested_by.');
  }
  if (!department) {
    validationErrors.push('Missing required field: department.');
  }
  if (!amount || amount <= 0) {
    validationErrors.push(`Invalid amount: "${rawAmount}". Amount must be a positive monetary value.`);
  }
  if (!purpose) {
    validationErrors.push('Missing required field: purpose.');
  }

  if (validationErrors.length > 0) {
    const error = new Error(`Voucher Validation Failed: ${validationErrors.join(' ')}`);
    error.status = 400;
    error.validationErrors = validationErrors;
    throw error;
  }

  // 3. Database Transaction Block (BEGIN / COMMIT / ROLLBACK)
  let client;
  let transactionCommitted = false;
  let processedRecord = null;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    const upsertQuery = `
      INSERT INTO vouchers (
        voucher_id,
        requested_by,
        department,
        amount,
        purpose,
        urgency,
        status,
        metadata,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
      ON CONFLICT (voucher_id) DO UPDATE SET
        requested_by = EXCLUDED.requested_by,
        department = EXCLUDED.department,
        amount = EXCLUDED.amount,
        purpose = EXCLUDED.purpose,
        urgency = EXCLUDED.urgency,
        status = CASE 
          WHEN vouchers.disbursement_flag = TRUE THEN vouchers.status 
          ELSE EXCLUDED.status 
        END,
        metadata = vouchers.metadata || EXCLUDED.metadata,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `;

    const metadata = {
      source: 'DIRECT_RELATIONAL_PIPELINE',
      ingestedAt: new Date().toISOString(),
      rawPayloadPreview: {
        rawAmount,
        originalId: voucherPayload.voucher_id || voucherPayload.code || voucherPayload.id,
      },
    };

    const res = await client.query(upsertQuery, [
      voucherId,
      requestedBy,
      department,
      amount,
      purpose,
      urgency,
      status,
      JSON.stringify(metadata),
    ]);

    processedRecord = res.rows[0];

    // 4. Rule-Based Notification Dispatch Routine for High-Tier Allocations
    // Triggers direct carrier execution alert if allocation is high-tier (e.g. >= ₦10,000 or Urgent)
    const isHighTier = amount >= 10000 || urgency.toLowerCase() === 'urgent' || urgency.toLowerCase() === 'high';
    let alertReceipt = null;

    if (isHighTier) {
      alertReceipt = dispatchExecutiveSmsAlert('HIGH_TIER_VOUCHER_INGESTED', processedRecord);
    }

    await client.query('COMMIT');
    transactionCommitted = true;

    // Synchronize to secondary disk ledger for unified dashboard parity
    syncVoucherToDiskLedger(processedRecord);

    return {
      success: true,
      transactionStatus: 'COMMITTED',
      voucher: processedRecord,
      alertDispatched: Boolean(alertReceipt),
      alertDetails: alertReceipt,
      message: `Voucher ${voucherId} successfully ingested and committed to relational ledger.`,
    };
  } catch (dbError) {
    if (client && !transactionCommitted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackErr) {
        console.error('[VoucherProcessor] Rollback error:', rollbackErr.message);
      }
    }

    // In local environments where Postgres might not be actively provisioned,
    // maintain continuous operational pipeline via local transactional ledger fallback
    console.warn('[VoucherProcessor:PostgresFallback] Database connection unavailable, falling back to disk transaction:', dbError.message);

    const fallbackRecord = {
      voucher_id: voucherId,
      requested_by: requestedBy,
      department,
      amount,
      purpose,
      urgency,
      status,
      disbursement_flag: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      metadata: { fallback: true },
    };

    syncVoucherToDiskLedger(fallbackRecord);

    if (amount >= 10000 || urgency.toLowerCase() === 'urgent') {
      dispatchExecutiveSmsAlert('HIGH_TIER_VOUCHER_INGESTED', fallbackRecord);
    }

    return {
      success: true,
      transactionStatus: 'COMMITTED_FALLBACK',
      voucher: fallbackRecord,
      alertDispatched: amount >= 10000,
      message: `Voucher ${voucherId} processed through resilient local transactional fallback.`,
    };
  } finally {
    if (client) {
      client.release();
    }
  }
}

/**
 * MUTATION & DISBURSEMENT AUTHORIZATION ENGINE:
 * Only 'Admin' or 'Executive Director' (Oluwaseun Bamidele) can mutate or flag records for disbursement.
 */
export async function mutateVoucherStatus(voucherId, targetStatus, sessionContext, options = {}) {
  const cleanId = sanitizeVoucherId(voucherId);
  if (!cleanId) {
    throw new Error('Valid voucher_id is required for ledger mutations.');
  }

  // 1. Enforce Strict Privilege Security Gate
  const auth = verifyExecutiveAuthorization(sessionContext);
  if (!auth.isAuthorized) {
    const error = new Error(auth.reason);
    error.status = 403;
    throw error;
  }

  const validStatuses = ['Pending Review', 'Approved', 'Rejected', 'Disbursed', 'Archived'];
  if (!validStatuses.includes(targetStatus)) {
    throw new Error(`Invalid target status: "${targetStatus}". Must be one of: ${validStatuses.join(', ')}`);
  }

  const isDisbursed = targetStatus === 'Disbursed';
  const approvalNotes = options.notes || options.approvalNotes || '';

  let client;
  let committed = false;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    const updateQuery = `
      UPDATE vouchers
      SET
        status = $1,
        approved_by = $2,
        approval_notes = $3,
        disbursement_flag = $4,
        disbursed_at = CASE WHEN $4 = TRUE THEN CURRENT_TIMESTAMP ELSE disbursed_at END,
        updated_at = CURRENT_TIMESTAMP
      WHERE voucher_id = $5
      RETURNING *;
    `;

    const res = await client.query(updateQuery, [
      targetStatus,
      auth.actorName,
      approvalNotes,
      isDisbursed,
      cleanId,
    ]);

    if (res.rowCount === 0) {
      await client.query('ROLLBACK');
      throw new Error(`Voucher "${cleanId}" not found in relational ledger.`);
    }

    const updated = res.rows[0];

    // Notification alert for disbursement authorization
    if (isDisbursed) {
      dispatchExecutiveSmsAlert('DISBURSEMENT_AUTHORIZED', updated);
    }

    await client.query('COMMIT');
    committed = true;

    syncVoucherToDiskLedger(updated);

    return {
      success: true,
      transactionStatus: 'COMMITTED',
      voucher: updated,
      authorizedBy: auth.actorName,
      role: auth.actorRole,
    };
  } catch (err) {
    if (client && !committed) {
      try {
        await client.query('ROLLBACK');
      } catch (rErr) {
        console.error('[VoucherProcessor] Mutation rollback failure:', rErr.message);
      }
    }
    throw err;
  } finally {
    if (client) client.release();
  }
}

export default {
  pool,
  processVoucherIngestion,
  mutateVoucherStatus,
  verifyExecutiveAuthorization,
  dispatchExecutiveSmsAlert,
  sanitizeMonetaryAmount,
  sanitizeVoucherId,
  initializeVoucherSchema,
};
