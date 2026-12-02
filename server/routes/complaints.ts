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
    console.warn('[Complaints Router] Mutation broadcast notice:', err);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const COMPLAINTS_STORE_FILE = path.join(DATA_DIR, 'complaints_store.json');
const COMPLAINTS_PURGED_MARKER = path.join(DATA_DIR, '.complaints_mockup_purged');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function isMockupComplaintsPurged(): boolean {
  try {
    return fs.existsSync(COMPLAINTS_PURGED_MARKER);
  } catch {
    return false;
  }
}

export function isMockComplaintId(id: string): boolean {
  if (!id) return false;
  const mockPrefixes = ['comp-inutorise', 'comp-zango', 'comp-1', 'comp-2', 'comp-3', 'comp-4', 'mock-', 'demo-'];
  return mockPrefixes.some((p) => id.startsWith(p));
}

export function readComplaintsFromDisk(): any[] {
  ensureDataDir();
  const purged = isMockupComplaintsPurged();
  if (!fs.existsSync(COMPLAINTS_STORE_FILE)) {
    return [];
  }

  try {
    const raw = fs.readFileSync(COMPLAINTS_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (purged) {
        return parsed.filter((item) => !isMockComplaintId(item.id));
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[Complaints Router] Error reading complaints store:', err);
  }
  return [];
}

export function writeComplaintsToDisk(complaints: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(COMPLAINTS_STORE_FILE, JSON.stringify(complaints, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Complaints Router] Failed to write complaints to disk:', err);
  }
}

const router = express.Router();

/**
 * 1. GET /api/complaints
 * List all complaints in the registry
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const complaints = readComplaintsFromDisk();
    return res.json({
      success: true,
      count: complaints.length,
      complaints,
      isPurged: isMockupComplaintsPurged(),
      lastSyncTimestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[Complaints Router] Fetch error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve complaints.' });
  }
});

/**
 * 2. POST /api/complaints/purge
 * Purges mockup complaints or complete clean slate
 */
router.post(['/purge', '/purge-mockup-data', '/clean-slate'], async (req: Request, res: Response) => {
  try {
    const { mode = 'mock-only' } = req.body || {};
    ensureDataDir();

    try {
      fs.writeFileSync(COMPLAINTS_PURGED_MARKER, new Date().toISOString(), 'utf-8');
    } catch (e) {
      console.warn('[Complaints Router] Could not write purged marker file:', e);
    }

    const currentComplaints = readComplaintsFromDisk();
    let remainingComplaints: any[] = [];

    if (mode === 'clear-all') {
      remainingComplaints = [];
    } else {
      remainingComplaints = currentComplaints.filter((c) => !isMockComplaintId(c.id));
    }

    writeComplaintsToDisk(remainingComplaints);
    notifyMutation('COMPLAINT_PURGE', { mode, remainingCount: remainingComplaints.length });

    return res.json({
      success: true,
      purged: true,
      mode,
      remainingCount: remainingComplaints.length,
      message:
        mode === 'clear-all'
          ? '100% Clean Slate: All complaints permanently purged.'
          : 'Pure Production Mode: Demo mockup complaints purged. Authentic grievances preserved.',
    });
  } catch (err: any) {
    console.error('[Complaints Router] Purge error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to purge complaints.' });
  }
});

/**
 * 3. POST /api/complaints
 * Register a new complaint
 */
router.post(['/', '/submit'], async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const now = new Date();
    const code = body.code || `CMP-${now.getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const id = body.id || `comp-${Date.now()}`;

    const newComplaint = {
      id,
      code,
      title: body.title || 'General Complaint',
      category: body.category || 'Parent',
      submittedBy: body.submittedBy || 'Anonymous',
      complainantContact: body.complainantContact || '',
      date: body.date || now.toISOString().split('T')[0],
      department: body.department || 'Administration',
      assignedPerson: body.assignedPerson || 'Head of School',
      priority: body.priority || 'MEDIUM',
      status: body.status || 'Received',
      description: body.description || '',
      actionTaken: body.actionTaken || '',
      resolution: body.resolution || '',
      ...body,
    };

    const currentComplaints = readComplaintsFromDisk();
    const existingIndex = currentComplaints.findIndex((c) => c.id === newComplaint.id || c.code === newComplaint.code);

    if (existingIndex >= 0) {
      currentComplaints[existingIndex] = { ...currentComplaints[existingIndex], ...newComplaint, updatedAt: now.toISOString() };
    } else {
      currentComplaints.unshift(newComplaint);
    }

    writeComplaintsToDisk(currentComplaints);
    notifyMutation('COMPLAINT_MUTATION', { action: 'UPSERT', complaint: newComplaint });

    pushOperationalNotification({
      dedupKey: `complaint:${newComplaint.id}`,
      title: `Complaint Logged (${newComplaint.status}): ${newComplaint.title}`,
      message: `${newComplaint.submittedBy} (${newComplaint.department}) · Assigned: ${newComplaint.assignedPerson}. ${String(newComplaint.description || '').slice(0, 120)}`,
      type: 'complaint_received',
      priority: newComplaint.priority,
      targetId: newComplaint.id,
      targetType: 'complaint',
      ownerRole: 'ALL',
      actorName: newComplaint.submittedBy,
      department: newComplaint.department,
      metricName: `Complaint ${newComplaint.code}`,
      targetDate: newComplaint.date,
    });

    return res.json({
      success: true,
      complaint: newComplaint,
      message: `Complaint #${newComplaint.code} recorded.`,
    });
  } catch (err: any) {
    console.error('[Complaints Router] Save error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to save complaint.' });
  }
});

/**
 * 4. DELETE /api/complaints/:id
 * Permanently delete an individual complaint
 */
router.delete('/:id', restrictToAdminAndED, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentComplaints = readComplaintsFromDisk();
    const index = currentComplaints.findIndex((c) => c.id === id || c.code === id);

    if (index === -1) {
      return res.status(404).json({ success: false, error: `Complaint with ID '${id}' not found.` });
    }

    const [deleted] = currentComplaints.splice(index, 1);
    writeComplaintsToDisk(currentComplaints);
    notifyMutation('COMPLAINT_MUTATION', { action: 'DELETE', id: deleted.id });

    return res.json({
      success: true,
      message: `Complaint #${deleted.code} deleted successfully.`,
      deletedId: deleted.id,
    });
  } catch (err: any) {
    console.error('[Complaints Router] Delete error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to delete complaint.' });
  }
});

export default router;
