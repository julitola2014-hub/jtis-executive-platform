import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { restrictToAdminAndED } from '../middleware/deleteGuard.js';
import { pushOperationalNotification } from './notifications.js';

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[Vouchers Router] Mutation broadcast notice:', err);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const VOUCHERS_STORE_FILE = path.join(DATA_DIR, 'vouchers_store.json');
const VOUCHERS_PURGED_MARKER = path.join(DATA_DIR, '.vouchers_mockup_purged');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function isMockupVouchersPurged(): boolean {
  try {
    return fs.existsSync(VOUCHERS_PURGED_MARKER);
  } catch {
    return false;
  }
}

export function isMockVoucherId(id: string): boolean {
  if (!id) return false;
  const mockPrefixes = ['vch-001', 'vch-002', 'vch-003', 'vch-004', 'vch-005', 'vch-006', 'vch-007', 'mock-', 'demo-'];
  return mockPrefixes.some((p) => id.startsWith(p));
}

export function readVouchersFromDisk(): any[] {
  ensureDataDir();
  const purged = isMockupVouchersPurged();
  if (!fs.existsSync(VOUCHERS_STORE_FILE)) {
    return [];
  }

  try {
    const raw = fs.readFileSync(VOUCHERS_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (purged) {
        return parsed.filter((item) => !isMockVoucherId(item.id));
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[Vouchers Router] Error reading vouchers store:', err);
  }
  return [];
}

export function writeVouchersToDisk(vouchers: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(VOUCHERS_STORE_FILE, JSON.stringify(vouchers, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Vouchers Router] Failed to write vouchers to disk:', err);
  }
}

const router = express.Router();

/**
 * 1. GET /api/vouchers
 * List all expense voucher requisitions
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const vouchers = readVouchersFromDisk();
    return res.json({
      success: true,
      count: vouchers.length,
      vouchers,
      isPurged: isMockupVouchersPurged(),
      lastSyncTimestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[Vouchers Router] Fetch error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve vouchers.' });
  }
});

/**
 * 2. POST /api/vouchers/purge
 * Purges mockup demo vouchers or complete clean slate
 */
router.post(['/purge', '/purge-mockup-data', '/clean-slate'], async (req: Request, res: Response) => {
  try {
    const { mode = 'mock-only' } = req.body || {};
    ensureDataDir();

    // Mark as purged so demo records never reappear
    try {
      fs.writeFileSync(VOUCHERS_PURGED_MARKER, new Date().toISOString(), 'utf-8');
    } catch (e) {
      console.warn('[Vouchers Router] Could not write purged marker file:', e);
    }

    const currentVouchers = readVouchersFromDisk();
    let remainingVouchers: any[] = [];

    if (mode === 'clear-all') {
      remainingVouchers = [];
    } else {
      // Purge demo mockup vouchers only, keep authentic ones
      remainingVouchers = currentVouchers.filter((v) => !isMockVoucherId(v.id));
    }

    writeVouchersToDisk(remainingVouchers);
    notifyMutation('VOUCHER_PURGE', { mode, remainingCount: remainingVouchers.length });

    return res.json({
      success: true,
      purged: true,
      mode,
      remainingCount: remainingVouchers.length,
      message:
        mode === 'clear-all'
          ? '100% Clean Slate: All expense vouchers permanently purged.'
          : 'Pure Production Mode: Demo mockup vouchers purged. Authentic records preserved.',
    });
  } catch (err: any) {
    console.error('[Vouchers Router] Purge error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to purge vouchers.' });
  }
});

/**
 * 3. POST /api/vouchers
 * Upsert / raise an expense voucher
 */
router.post(['/', '/submit'], async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const now = new Date();
    const code = body.code || `VCH-${now.getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const id = body.id || `vch-${Date.now()}`;

    const newVoucher = {
      id,
      code,
      item: body.item || 'General Expense',
      department: body.department || 'Administrative & Secretarial',
      amount: Number(body.amount) || 0,
      urgency: body.urgency || 'Normal',
      category: body.category || 'Classroom Supplies',
      justification: body.justification || '',
      requestedBy: body.requestedBy || 'Staff Member',
      requestedByRole: body.requestedByRole || 'Staff',
      requestedByPhone: body.requestedByPhone || '',
      date: body.date || now.toISOString().split('T')[0],
      createdAt: body.createdAt || now.toISOString(),
      academicSession: body.academicSession || '2026/2027 Session',
      academicTerm: body.academicTerm || 'First Term',
      status: body.status || 'Pending Vetting',
      hosVetting: body.hosVetting || { status: 'Pending' },
      executiveVetting: body.executiveVetting || { status: 'Pending' },
      ...body,
    };

    const currentVouchers = readVouchersFromDisk();
    const existingIndex = currentVouchers.findIndex((v) => v.id === newVoucher.id || v.code === newVoucher.code);

    if (existingIndex >= 0) {
      currentVouchers[existingIndex] = { ...currentVouchers[existingIndex], ...newVoucher, updatedAt: now.toISOString() };
    } else {
      currentVouchers.unshift(newVoucher);
    }

    writeVouchersToDisk(currentVouchers);
    notifyMutation('VOUCHER_MUTATION', { action: 'UPSERT', voucher: newVoucher });

    const amountFmt = newVoucher.amount ? `₦${Number(newVoucher.amount).toLocaleString()}` : '';
    pushOperationalNotification({
      dedupKey: existingIndex >= 0 ? undefined : `voucher:${newVoucher.id}`,
      title: `Voucher ${existingIndex >= 0 ? 'Updated' : 'Requisition'}: ${newVoucher.item}`,
      message: `${newVoucher.requestedBy} (${newVoucher.department}) · ${newVoucher.code}${amountFmt ? ` · ${amountFmt}` : ''} [${newVoucher.status}]. ${String(newVoucher.justification || '').slice(0, 120)}`,
      type: String(newVoucher.status).toUpperCase().includes('APPROV') ? 'voucher_approved' : 'voucher_submitted',
      priority: String(newVoucher.urgency).toLowerCase() === 'critical' ? 'CRITICAL' : 'HIGH',
      targetId: newVoucher.id,
      targetType: 'voucher',
      ownerRole: 'ALL',
      actorName: newVoucher.requestedBy,
      department: newVoucher.department,
      metricName: `Voucher ${newVoucher.code} ${newVoucher.status}`,
      targetDate: newVoucher.date,
    });

    return res.json({
      success: true,
      voucher: newVoucher,
      message: `Voucher #${newVoucher.code} successfully recorded.`,
    });
  } catch (err: any) {
    console.error('[Vouchers Router] Save error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to save voucher.' });
  }
});

/**
 * 4. DELETE /api/vouchers/:id
 * Permanently delete an individual voucher
 */
router.delete('/:id', restrictToAdminAndED, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentVouchers = readVouchersFromDisk();
    const index = currentVouchers.findIndex((v) => v.id === id || v.code === id);

    if (index === -1) {
      return res.status(404).json({ success: false, error: `Voucher with ID '${id}' not found.` });
    }

    const [deleted] = currentVouchers.splice(index, 1);
    writeVouchersToDisk(currentVouchers);
    notifyMutation('VOUCHER_MUTATION', { action: 'DELETE', id: deleted.id });

    return res.json({
      success: true,
      message: `Voucher #${deleted.code} deleted successfully.`,
      deletedId: deleted.id,
    });
  } catch (err: any) {
    console.error('[Vouchers Router] Delete error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to delete voucher.' });
  }
});

export default router;
