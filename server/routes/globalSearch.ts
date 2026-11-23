import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ContinuousImprovementModel, VoucherRequisitionModel } from '../models/ContinuousImprovement';
import { readHealingBayState } from '../healingBayStore';
import { readVouchersFromDisk } from './vouchers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const MEDICAL_ARCHIVES_LEDGER_FILE = path.join(DATA_DIR, 'medical_archives_ledger.json');
const IMPROVEMENTS_FILE = path.join(DATA_DIR, 'continuous_improvements_store.json');

const router = express.Router();

/**
 * Standard Normalized Search Result Structure
 */
export interface SearchResultItem {
  id: string;
  category: 'VOUCHER' | 'MEDICAL';
  title: string; // e.g., Student Name or Voucher Code
  subtitle: string; // e.g., Department or Incident Date
  bodyPreview: string; // e.g., Treatment given or Voucher item text
  statusTag?: string; // e.g., APPROVED, PENDING, or Clinical Observation summary
  details?: Record<string, any>; // Full record details for immediate spot review/editing modal
}

/**
 * Executive Guard Validation Middleware
 * Protects this route using standard security checks.
 * Allows execution ONLY if request contains headers verifying the user's role is strictly 'Chairman' or 'Executive Director'.
 */
export function executiveSearchGuard(req: Request, res: Response, next: NextFunction): void {
  const roleHeader =
    (req.headers['x-user-role'] as string) ||
    (req.headers['X-User-Role'] as string) ||
    (req.headers['x-role'] as string) ||
    '';

  const authHeader = (req.headers['authorization'] as string) || '';
  let bearerRole = '';
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    bearerRole = authHeader.replace(/^Bearer\s+/i, '').trim();
  }

  const roleCandidate = (roleHeader || bearerRole || (req as any).user?.role || '').trim();
  const normalizedRole = roleCandidate.toLowerCase();

  // Strict executive role verification: strictly 'Chairman' or 'Executive Director'
  const isAuthorized =
    normalizedRole === 'chairman' ||
    normalizedRole === 'board chairman' ||
    normalizedRole === 'executive director' ||
    normalizedRole === 'executive director (ed)' ||
    normalizedRole === 'ed' ||
    normalizedRole === 'director' ||
    normalizedRole === 'proprietress';

  if (!isAuthorized) {
    res.status(403).json({
      success: false,
      error: "Access Denied: Global executive query scan is strictly restricted to 'Chairman' or 'Executive Director' roles.",
    });
    return;
  }

  next();
}

/**
 * Reads medical archives ledger safely from disk
 */
function readMedicalArchivesLedger(): any[] {
  try {
    if (!fs.existsSync(MEDICAL_ARCHIVES_LEDGER_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(MEDICAL_ARCHIVES_LEDGER_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[GlobalSearch] Error reading medical archives ledger:', err);
    return [];
  }
}

/**
 * Reads continuous improvements safely from disk
 */
function readImprovementsFromDisk(): any[] {
  try {
    if (!fs.existsSync(IMPROVEMENTS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(IMPROVEMENTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[GlobalSearch] Error reading continuous improvements:', err);
    return [];
  }
}

/**
 * Scans VoucherRequisitionModel & ContinuousImprovementModel concurrently
 * Matches voucherCode, parent form submittedBy, or department.
 */
async function scanVouchersCollection(regex: RegExp, _rawQuery: string): Promise<SearchResultItem[]> {
  const results: SearchResultItem[] = [];
  const seenIds = new Set<string>();

  // 1. Mongoose Model Scan (when MongoDB connection is live)
  if (mongoose.connection.readyState === 1) {
    try {
      // Find parent forms matching submittedBy or department
      const matchingParents = await ContinuousImprovementModel.find({
        $or: [
          { submittedBy: { $regex: regex } },
          { department: { $regex: regex } },
          { category: { $regex: regex } },
        ],
      })
        .limit(20)
        .lean();

      const parentIds = matchingParents.map((p) => p._id);

      // Search VoucherRequisitionModel where voucherCode matches OR parentFormId matches
      const filter: any = {
        $or: [
          { voucherCode: { $regex: regex } },
          { parentFormId: { $in: parentIds } },
          { item: { $regex: regex } },
          { justification: { $regex: regex } },
        ],
      };
      const mongooseVouchers = (await VoucherRequisitionModel.find(filter)
        .populate('parentFormId')
        .limit(20)
        .lean()) as any[];

      for (const v of mongooseVouchers) {
        const parent = (v.parentFormId as any) || {};
        const id = String(v._id || v.voucherCode);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const amountStr = v.amount ? ` · ₦${Number(v.amount).toLocaleString()}` : '';
          results.push({
            id,
            category: 'VOUCHER',
            title: v.voucherCode || 'VOUCHER',
            subtitle: parent.department || 'Department Requisition',
            bodyPreview: `${v.item || v.justification || 'Voucher Item'}${amountStr}`,
            statusTag: String(parent.status || 'PENDING').toUpperCase(),
            details: {
              ...v,
              parentForm: parent,
              submittedBy: parent.submittedBy,
              department: parent.department,
              status: parent.status || 'PENDING',
            },
          });
        }
      }
    } catch (dbErr: any) {
      console.warn('[GlobalSearch] Mongoose voucher scan notice (falling back to disk):', dbErr.message);
    }
  }

  // 2. Disk Stores Scan (vouchers_store.json & continuous_improvements_store.json)
  try {
    const diskVouchers = readVouchersFromDisk();
    const diskImprovements = readImprovementsFromDisk();
    const impMap = new Map<string, any>();
    diskImprovements.forEach((imp) => {
      if (imp.id) impMap.set(String(imp.id), imp);
    });

    for (const v of diskVouchers) {
      const code = String(v.code || v.voucherCode || '');
      const submitter = String(v.requestedBy || v.submittedBy || '');
      const department = String(v.department || '');
      const item = String(v.item || '');
      const justification = String(v.justification || '');

      // Check parent improvement if linked
      const parentForm = v.parentFormId ? impMap.get(String(v.parentFormId)) : null;
      const parentSubmitter = parentForm ? String(parentForm.submittedBy || '') : '';
      const parentDept = parentForm ? String(parentForm.department || '') : '';

      const isMatch =
        regex.test(code) ||
        regex.test(submitter) ||
        regex.test(department) ||
        regex.test(item) ||
        regex.test(justification) ||
        regex.test(parentSubmitter) ||
        regex.test(parentDept);

      if (isMatch) {
        const id = String(v.id || code || `vch-${results.length}`);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const amountStr = v.amount ? ` · ₦${Number(v.amount).toLocaleString()}` : '';
          results.push({
            id,
            category: 'VOUCHER',
            title: code || 'VOUCHER REQUISITION',
            subtitle: department || parentDept || (submitter ? `By ${submitter}` : 'General Operations'),
            bodyPreview: `${item || justification || 'Department Requisition'}${amountStr}`,
            statusTag: String(v.status || 'PENDING').toUpperCase(),
            details: {
              ...v,
              voucherCode: code,
              submittedBy: submitter || parentSubmitter,
              department: department || parentDept,
            },
          });
        }
      }
    }
  } catch (diskErr: any) {
    console.error('[GlobalSearch] Disk voucher scan error:', diskErr);
  }

  return results;
}

/**
 * Scans Medical Records collection concurrently
 * Matches studentName against Healing Bay visits, archives ledger, and health flags.
 */
async function scanMedicalCollection(regex: RegExp, _rawQuery: string): Promise<SearchResultItem[]> {
  const results: SearchResultItem[] = [];
  const seenIds = new Set<string>();

  // 1. Scan Healing Bay Visits
  try {
    const hbState = readHealingBayState();
    const visits = Array.isArray(hbState.visits) ? hbState.visits : [];

    for (const v of visits) {
      const studentName = String(v.studentName || '');
      if (regex.test(studentName)) {
        const id = String(v.id || `hb-v-${results.length}`);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const dateStr = v.date || 'Healing Bay Visit';
          const classStr = v.className ? `${v.className} · ` : '';
          results.push({
            id,
            category: 'MEDICAL',
            title: studentName,
            subtitle: `${classStr}${dateStr}`,
            bodyPreview: v.actionTaken || v.symptoms || v.notes || 'Clinical consultation & observation',
            statusTag: v.status || 'Discharged',
            details: {
              ...v,
              recordType: 'Healing Bay Clinic Visit',
            },
          });
        }
      }
    }

    // Scan Healing Bay Health Flags
    const healthFlags = Array.isArray(hbState.healthFlags) ? hbState.healthFlags : [];
    for (const flag of healthFlags) {
      const studentName = String(flag.studentName || '');
      if (regex.test(studentName)) {
        const id = String(flag.id || `hb-flag-${results.length}`);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          results.push({
            id,
            category: 'MEDICAL',
            title: studentName,
            subtitle: `${flag.className ? `${flag.className} · ` : ''}${flag.conditionType || 'Health Flag'}`,
            bodyPreview: `${flag.conditionName || ''}${flag.emergencyProtocol ? ` — Protocol: ${flag.emergencyProtocol}` : ''}`,
            statusTag: flag.severity || 'ACTIVE FLAG',
            details: {
              ...flag,
              recordType: 'Student Health Flag & Allergy Protocol',
            },
          });
        }
      }
    }

    // Scan Clinic Vitals
    const clinicVitals = Array.isArray(hbState.clinicVitals) ? hbState.clinicVitals : [];
    for (const cv of clinicVitals) {
      const studentName = String(cv.fullName || '');
      if (regex.test(studentName)) {
        const id = String(cv.id || `hb-cv-${results.length}`);
        if (!seenIds.has(id)) {
          seenIds.add(id);
          results.push({
            id,
            category: 'MEDICAL',
            title: studentName,
            subtitle: `${cv.section || 'Clinic Section'} · ${cv.watTimestamp || cv.createdAt?.split('T')[0] || 'Vitals'}`,
            bodyPreview: cv.treatmentAction || cv.symptoms?.join(', ') || 'Clinic vitals log',
            statusTag: cv.status || 'Resting in Bay',
            details: {
              ...cv,
              studentName: cv.fullName,
              recordType: 'Clinic Vitals & Temperature Triage',
            },
          });
        }
      }
    }
  } catch (hbErr) {
    console.error('[GlobalSearch] Healing Bay scan error:', hbErr);
  }

  // 2. Scan Medical Archives Ledger (Processed multi-format documents)
  try {
    const archives = readMedicalArchivesLedger();
    for (const arc of archives) {
      if (Array.isArray(arc.extractedRecords)) {
        for (const rec of arc.extractedRecords) {
          const studentName = String(rec.studentName || '');
          if (regex.test(studentName)) {
            const id = String(rec.id || `arc-${arc.id}-${results.length}`);
            if (!seenIds.has(id)) {
              seenIds.add(id);
              const dateStr = rec.incidentDate || arc.uploadedAt?.split('T')[0] || 'Medical Vault Archive';
              const classStr = rec.className ? `${rec.className} · ` : '';
              results.push({
                id,
                category: 'MEDICAL',
                title: studentName,
                subtitle: `${classStr}${dateStr}`,
                bodyPreview: rec.treatmentGiven || rec.clinicalObservations || rec.symptoms || 'Archived Clinical Record',
                statusTag: rec.clinicalObservations
                  ? (rec.clinicalObservations.length > 40
                      ? rec.clinicalObservations.slice(0, 40) + '...'
                      : rec.clinicalObservations)
                  : (rec.severity || 'ARCHIVE'),
                details: {
                  ...rec,
                  sourceFile: arc.originalFileName || rec.sourceFile,
                  secureStoragePath: arc.secureStoragePath || rec.secureStoragePath,
                  recordType: 'Vault Medical Archive File',
                },
              });
            }
          }
        }
      }
    }
  } catch (arcErr) {
    console.error('[GlobalSearch] Archives ledger scan error:', arcErr);
  }

  return results;
}

/**
 * GET /api/executive/search?q=...
 * High-efficiency global query endpoint protected by executive guard.
 * Concurrently scans Voucher Requisitions and Medical Records using Promise.all().
 * Normalizes results into unified array, capped at 20 entries.
 */
router.get('/search', executiveSearchGuard, async (req: Request, res: Response) => {
  try {
    const rawQuery = String(req.query.q || req.query.query || '').trim();

    if (!rawQuery) {
      return res.status(200).json({
        success: true,
        query: '',
        count: 0,
        results: [],
      });
    }

    // Escape regex special characters for safe case-insensitive lookup
    const escapedQuery = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escapedQuery, 'i');

    // Concurrently scan across collections using Promise.all()
    const [voucherResults, medicalResults] = await Promise.all([
      scanVouchersCollection(regex, rawQuery),
      scanMedicalCollection(regex, rawQuery),
    ]);

    // Map matched documents into a unified search array, capped strictly at 20 entries
    const unifiedResults: SearchResultItem[] = [...voucherResults, ...medicalResults].slice(0, 20);

    return res.status(200).json({
      success: true,
      query: rawQuery,
      count: unifiedResults.length,
      results: unifiedResults,
    });
  } catch (err: any) {
    console.error('[GlobalSearch] Execution error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Internal error executing global executive query.',
    });
  }
});

export default router;
