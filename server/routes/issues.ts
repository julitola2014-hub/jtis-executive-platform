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
    console.warn('[Issues Router] Mutation broadcast notice:', err);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const ISSUES_STORE_FILE = path.join(DATA_DIR, 'issues_store.json');
const ISSUES_PURGED_MARKER = path.join(DATA_DIR, '.issues_mockup_purged');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function isMockupIssuesPurged(): boolean {
  try {
    return fs.existsSync(ISSUES_PURGED_MARKER);
  } catch {
    return false;
  }
}

export interface PersistentIssue {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  department: string;
  reportedBy: string;
  reportedByRole: string;
  assignedTo: string;
  assignedToDepartment: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  dateReported: string;
  daysPending: number;
  dueDate: string;
  status: 'New' | 'Under Review' | 'Assigned' | 'In Progress' | 'Waiting for Action' | 'Escalated' | 'Resolved' | 'Closed';
  timeline: Array<{
    id: string;
    timestamp: string;
    actor: string;
    role: string;
    action: string;
    note?: string;
    statusChange?: { from: string; to: string };
  }>;
  resolutionNotes?: string;
  resolvedAt?: string;
  costEstimate?: number;
  requiresChairmanAttention?: boolean;
  requiresDirectorAttention?: boolean;
  createdAt?: string;
  updatedAt?: string;
  source?: string;
}

export function isMockIssueId(id: string, issue?: PersistentIssue): boolean {
  if (!id) return false;
  if (issue?.source === 'live') return false;
  const lower = id.toLowerCase();
  if (lower.startsWith('live-') || lower.startsWith('user-')) return false;
  return (
    lower.startsWith('iss-') ||
    lower.startsWith('mock-') ||
    lower.startsWith('demo-')
  );
}

export function readIssuesFromDisk(): PersistentIssue[] {
  ensureDataDir();
  const purged = isMockupIssuesPurged();
  if (!fs.existsSync(ISSUES_STORE_FILE)) {
    return [];
  }

  try {
    const raw = fs.readFileSync(ISSUES_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      if (purged) {
        return parsed.filter((item) => item.source === 'live' || !isMockIssueId(item.id, item));
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[Issues Router] Error reading issues store:', err);
  }
  return [];
}

export function writeIssuesToDisk(issues: PersistentIssue[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(ISSUES_STORE_FILE, JSON.stringify(issues, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Issues Router] Failed to write issues to disk:', err);
  }
}

const router = express.Router();

/**
 * 1. GET /api/issues/export
 * Download raw archival export of all tracked issues (JSON or CSV)
 */
router.get(['/export', '/download/archive'], async (req: Request, res: Response) => {
  try {
    const format = String(req.query.format || 'json').toLowerCase();
    const issues = readIssuesFromDisk();
    const dateStamp = new Date().toISOString().split('T')[0];

    if (format === 'csv') {
      const headers = [
        'ID',
        'Code',
        'Title',
        'Category',
        'Department',
        'Reported By',
        'Assigned To',
        'Priority',
        'Status',
        'Date Reported',
        'Due Date',
        'Resolution Notes',
        'Resolved At',
      ];

      const escapeCsv = (str: any) => {
        if (str === null || str === undefined) return '""';
        const s = String(str).replace(/"/g, '""');
        return `"${s}"`;
      };

      const rows = issues.map((iss) => [
        escapeCsv(iss.id),
        escapeCsv(iss.code),
        escapeCsv(iss.title),
        escapeCsv(iss.category),
        escapeCsv(iss.department),
        escapeCsv(iss.reportedBy),
        escapeCsv(iss.assignedTo),
        escapeCsv(iss.priority),
        escapeCsv(iss.status),
        escapeCsv(iss.dateReported),
        escapeCsv(iss.dueDate),
        escapeCsv(iss.resolutionNotes || ''),
        escapeCsv(iss.resolvedAt || ''),
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="julitola_issues_accountability_${dateStamp}.csv"`
      );
      return res.status(200).send(csvContent);
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="julitola_issues_accountability_${dateStamp}.json"`
    );
    return res.status(200).json(issues);
  } catch (err: any) {
    console.error('[Issues Router] Export error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to export issues.' });
  }
});

/**
 * 2. POST /api/issues/purge-mockup-data
 * Permanently purges mockup template issues.
 */
router.post(['/purge-mockup-data', '/purge-mock', '/clean-slate'], async (req: Request, res: Response) => {
  try {
    const { mode = 'mock-only' } = req.body || {};
    ensureDataDir();

    // Mark issues as permanently purged on disk
    fs.writeFileSync(
      ISSUES_PURGED_MARKER,
      JSON.stringify(
        {
          purgedAt: new Date().toISOString(),
          mode,
          operator: req.body?.operator || 'System Executive',
        },
        null,
        2
      ),
      'utf-8'
    );

    const currentIssues = readIssuesFromDisk();
    let remainingIssues: PersistentIssue[] = [];

    if (mode === 'clear-all') {
      remainingIssues = [];
    } else {
      remainingIssues = currentIssues.filter((iss) => !isMockIssueId(iss.id));
    }

    writeIssuesToDisk(remainingIssues);
    notifyMutation('ISSUES_PURGED', {
      mode,
      remainingCount: remainingIssues.length,
      timestamp: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message:
        mode === 'clear-all'
          ? 'All issues wiped clean for a 100% fresh operational start.'
          : 'Mockup demo issues permanently purged. Live issues preserved.',
      mode,
      remainingCount: remainingIssues.length,
      issues: remainingIssues,
      isPurged: true,
    });
  } catch (err: any) {
    console.error('[Issues Router] Purge error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to purge mockup issues.' });
  }
});

/**
 * 3. GET /api/issues
 * Returns all active issues and current purge state.
 */
router.get(['/', '/all', '/list'], async (req: Request, res: Response) => {
  try {
    const issues = readIssuesFromDisk();
    const purged = isMockupIssuesPurged();
    return res.json({
      success: true,
      count: issues.length,
      issues,
      isPurged: purged,
      lastSyncTimestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[Issues Router] List error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to load issues.' });
  }
});

/**
 * 4. POST /api/issues
 * Create or save an issue (including extracted issues from document uploads).
 */
router.post(['/', '/submit', '/create', '/save'], async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const now = new Date();
    const timeStr = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const id = body.id || `live-iss-${Date.now()}`;
    const code = body.code || `ISS-2026-${Math.floor(100 + Math.random() * 900)}`;

    const newIssue: PersistentIssue = {
      id,
      code,
      title: body.title || 'Operational Issue',
      description: body.description || '',
      category: body.category || 'Infrastructure',
      department: body.department || 'Operations & Student Support',
      reportedBy: body.reportedBy || 'Staff Member',
      reportedByRole: body.reportedByRole || 'Staff',
      assignedTo: body.assignedTo || 'Adedayo Adewunmi (Head of School)',
      assignedToDepartment: body.assignedToDepartment || body.department || 'Operations & Student Support',
      priority: body.priority || 'HIGH',
      dateReported: body.dateReported || now.toISOString().split('T')[0],
      daysPending: Number(body.daysPending) || 0,
      dueDate: body.dueDate || now.toISOString().split('T')[0],
      status: body.status || 'New',
      timeline: Array.isArray(body.timeline) && body.timeline.length > 0
        ? body.timeline
        : [
            {
              id: `tl-${Date.now()}`,
              timestamp: timeStr,
              actor: body.reportedBy || 'System',
              role: body.reportedByRole || 'Staff',
              action: `Created issue: ${body.title || 'Operational defect'}`,
              note: body.description,
            },
          ],
      costEstimate: body.costEstimate ? Number(body.costEstimate) : undefined,
      requiresChairmanAttention: Boolean(body.requiresChairmanAttention),
      requiresDirectorAttention: Boolean(body.requiresDirectorAttention),
      createdAt: body.createdAt || now.toISOString(),
      updatedAt: now.toISOString(),
      source: body.source || 'live',
    };

    const currentIssues = readIssuesFromDisk();
    const existingIndex = currentIssues.findIndex((i) => i.id === newIssue.id || i.code === newIssue.code);

    if (existingIndex >= 0) {
      currentIssues[existingIndex] = { ...currentIssues[existingIndex], ...newIssue, updatedAt: now.toISOString() };
    } else {
      currentIssues.unshift(newIssue);
    }

    writeIssuesToDisk(currentIssues);
    notifyMutation('ISSUE_MUTATION', { action: 'UPSERT', issue: newIssue });

    pushOperationalNotification({
      dedupKey: `issue:${newIssue.id}`,
      title: `Operational Issue (${newIssue.status}): ${newIssue.title}`,
      message: `${newIssue.reportedBy} (${newIssue.department}) · Assigned to ${newIssue.assignedTo}. ${newIssue.description.slice(0, 120)}`,
      type: 'issue_assigned',
      priority: newIssue.priority,
      targetId: newIssue.id,
      targetType: 'issue',
      ownerRole: 'ALL',
      actorName: newIssue.reportedBy,
      department: newIssue.department,
      metricName: `Issue ${newIssue.code}`,
      targetDate: newIssue.dateReported,
    });

    return res.json({
      success: true,
      issue: newIssue,
      message: `Issue #${newIssue.code} successfully recorded.`,
    });
  } catch (err: any) {
    console.error('[Issues Router] Create error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to save issue.' });
  }
});

/**
 * 5. DELETE /api/issues/:id
 * Permanently deletes an individual issue by ID or Code.
 */
router.delete('/:id', restrictToAdminAndED, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentIssues = readIssuesFromDisk();
    const index = currentIssues.findIndex((i) => i.id === id || i.code === id);

    if (index === -1) {
      return res.status(404).json({ success: false, error: `Issue with ID/Code '${id}' not found.` });
    }

    const [deleted] = currentIssues.splice(index, 1);
    writeIssuesToDisk(currentIssues);
    notifyMutation('ISSUE_MUTATION', { action: 'DELETE', id: deleted.id });

    return res.json({
      success: true,
      message: `Issue #${deleted.code} deleted successfully.`,
      deletedId: deleted.id,
    });
  } catch (err: any) {
    console.error('[Issues Router] Delete error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to delete issue.' });
  }
});

/**
 * 6. PATCH /api/issues/:id or POST /api/issues/:id/resolve
 * Updates status, resolution notes, and timeline.
 */
router.all(['/:id', '/:id/resolve', '/:id/update'], async (req: Request, res: Response) => {
  if (req.method !== 'PATCH' && req.method !== 'POST' && req.method !== 'PUT') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { id } = req.params;
    const body = req.body || {};
    const now = new Date();
    const timeStr = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    const currentIssues = readIssuesFromDisk();
    const issueIndex = currentIssues.findIndex((i) => i.id === id || i.code === id);

    if (issueIndex === -1) {
      return res.status(404).json({ success: false, error: `Issue with ID/Code '${id}' not found.` });
    }

    const existing = currentIssues[issueIndex];
    const prevStatus = existing.status;
    const nextStatus = body.status || (body.resolutionNotes ? 'Resolved' : prevStatus);

    const timelineEvent = {
      id: `tl-${Date.now()}`,
      timestamp: timeStr,
      actor: body.actor || 'System Executive',
      role: body.role || 'Executive',
      action: body.action || (nextStatus !== prevStatus ? `Status updated from ${prevStatus} to ${nextStatus}` : 'Updated issue details'),
      note: body.note || body.resolutionNotes || undefined,
      statusChange: nextStatus !== prevStatus ? { from: prevStatus, to: nextStatus } : undefined,
    };

    const updatedIssue: PersistentIssue = {
      ...existing,
      ...body,
      status: nextStatus,
      resolutionNotes: body.resolutionNotes || existing.resolutionNotes,
      resolvedAt: nextStatus === 'Resolved' || nextStatus === 'Closed' ? (existing.resolvedAt || timeStr) : undefined,
      timeline: [...(existing.timeline || []), timelineEvent],
      updatedAt: now.toISOString(),
    };

    currentIssues[issueIndex] = updatedIssue;
    writeIssuesToDisk(currentIssues);
    notifyMutation('ISSUE_MUTATION', { action: 'UPDATE', issue: updatedIssue });

    if (nextStatus !== prevStatus) {
      pushOperationalNotification({
        title: `Issue ${nextStatus}: ${updatedIssue.title}`,
        message: `${timelineEvent.actor} updated #${updatedIssue.code} from ${prevStatus} to ${nextStatus}.`,
        type: nextStatus === 'Resolved' || nextStatus === 'Closed' ? 'issue_resolved' : 'issue_assigned',
        priority: nextStatus === 'Escalated' ? 'CRITICAL' : 'LOW',
        targetId: updatedIssue.id,
        targetType: 'issue',
        ownerRole: 'ALL',
        actorName: timelineEvent.actor,
        department: updatedIssue.department,
        metricName: `Issue ${updatedIssue.code} ${nextStatus}`,
        targetDate: now.toISOString().split('T')[0],
      });
    }

    return res.json({
      success: true,
      issue: updatedIssue,
      message: `Issue #${updatedIssue.code} successfully updated.`,
    });
  } catch (err: any) {
    console.error('[Issues Router] Update error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to update issue.' });
  }
});

export default router;
