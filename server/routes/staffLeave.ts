import express, { Request, Response } from 'express';
import mongoose, { Schema, Document, Model } from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isRosterAdminAuthorized } from './attendanceLog';
import { readStaffProfilesFromDisk } from '../models/StaffRegistry';
import { pushOperationalNotification } from './notifications';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const LEAVE_STORE_FILE = path.join(DATA_DIR, 'staff_leave_ledger.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[StaffLeave] Mutation notice:', err);
  }
}

// -------------------------------------------------------------
// 1. Staff Leave Types & Mongoose Schema
// -------------------------------------------------------------
export type LeaveType = 'SICK_LEAVE' | 'MATERNITY' | 'ANNUAL' | 'CASUAL' | 'COMPASSIONATE';
export type LeaveApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IStaffLeave extends Document {
  staffId: string;
  staffName: string;
  department?: string;
  leaveType: LeaveType;
  startDate: Date;
  endDate: Date;
  startDateStr: string; // YYYY-MM-DD
  endDateStr: string;   // YYYY-MM-DD
  approvalStatus: LeaveApprovalStatus;
  executiveDirectiveNotes: string;
  reason?: string;
  requestedBy?: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const StaffLeaveSchema = new Schema<IStaffLeave>(
  {
    staffId: { type: String, required: true, index: true, uppercase: true, trim: true },
    staffName: { type: String, default: 'Staff Member' },
    department: { type: String, default: 'Academics & Operations' },
    leaveType: {
      type: String,
      enum: ['SICK_LEAVE', 'MATERNITY', 'ANNUAL', 'CASUAL', 'COMPASSIONATE'],
      required: true,
      index: true,
    },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    startDateStr: { type: String, required: true },
    endDateStr: { type: String, required: true },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    executiveDirectiveNotes: { type: String, default: '', trim: true },
    reason: { type: String, default: '', trim: true },
    requestedBy: { type: String, default: 'Staff Self-Service' },
    approvedBy: { type: String, default: '' },
    approvedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

StaffLeaveSchema.index({ staffId: 1, approvalStatus: 1 });
StaffLeaveSchema.index({ startDate: 1, endDate: 1, approvalStatus: 1 });

export const StaffLeaveModel: Model<IStaffLeave> =
  (mongoose.models.StaffLeave as Model<IStaffLeave>) ||
  mongoose.model<IStaffLeave>('StaffLeave', StaffLeaveSchema);

// -------------------------------------------------------------
// 2. Persistent Disk Ledger Fallback Utilities
// -------------------------------------------------------------
export function readStaffLeavesFromDisk(): any[] {
  ensureDataDir();
  if (!fs.existsSync(LEAVE_STORE_FILE)) {
    try {
      fs.writeFileSync(LEAVE_STORE_FILE, JSON.stringify([], null, 2), 'utf-8');
    } catch {}
    return [];
  }

  try {
    const raw = fs.readFileSync(LEAVE_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[StaffLeave] Error reading leave ledger from disk:', err);
    return [];
  }
}

export function writeStaffLeavesToDisk(leaves: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(LEAVE_STORE_FILE, JSON.stringify(leaves, null, 2), 'utf-8');
  } catch (err) {
    console.error('[StaffLeave] Error writing leave ledger to disk:', err);
  }
}

// -------------------------------------------------------------
// 3. Intelligent Attendance Auto-Override Checker
// -------------------------------------------------------------
/**
 * Checks if a staff member falls within an active, 'APPROVED' leave date window.
 * If yes, returns the leave document for auto-locking attendance status to 'OFF_ROSTER'.
 */
export function getActiveApprovedLeaveForStaff(staffId: string, dateStr: string): any | null {
  const leaves = readStaffLeavesFromDisk();
  const targetDate = new Date(dateStr).getTime();

  const found = leaves.find((l) => {
    if (l.staffId !== staffId || l.approvalStatus !== 'APPROVED') return false;
    const s = new Date(l.startDateStr || l.startDate).getTime();
    const e = new Date(l.endDateStr || l.endDate).getTime();
    return targetDate >= s && targetDate <= e;
  });

  return found || null;
}

// -------------------------------------------------------------
// 4. Express Router & Middleware Guard
// -------------------------------------------------------------
const router = express.Router();

/**
 * Strict Gate Security Check: Admin & Executive Director only
 */
function requireAdminOrED(req: Request, res: Response, next: express.NextFunction) {
  const role = ((req.headers['x-user-role'] as string) || '').toLowerCase();
  const userId = ((req.headers['x-user-id'] as string) || '').toLowerCase();

  const isAuthorized =
    role.includes('admin') ||
    role.includes('director') ||
    role.includes('ed') ||
    role.includes('chairman') ||
    role.includes('proprietress') ||
    userId.includes('admin') ||
    userId.includes('director') ||
    userId.includes('chairman');

  if (!isAuthorized) {
    return res.status(403).json({
      success: false,
      error: 'Security Gate Lock: Leave authorizations and status modifications are strictly restricted to Admin and Executive Director.',
    });
  }

  next();
}

/**
 * GET /api/staff-leave
 * Retrieves staff leaves, with optional filters for active out-of-office countdowns
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const leaves = readStaffLeavesFromDisk();
    const { status, staffId, activeOnly, date } = req.query;

    const referenceDateStr = (date as string) || new Date().toISOString().split('T')[0];
    const refTime = new Date(referenceDateStr).getTime();

    let filtered = [...leaves];

    if (status) {
      filtered = filtered.filter((l) => l.approvalStatus === (status as string).toUpperCase());
    }

    if (staffId) {
      filtered = filtered.filter((l) => l.staffId === (staffId as string).toUpperCase().trim());
    }

    if (activeOnly === 'true' || activeOnly === '1') {
      filtered = filtered.filter((l) => {
        if (l.approvalStatus !== 'APPROVED') return false;
        const s = new Date(l.startDateStr || l.startDate).getTime();
        const e = new Date(l.endDateStr || l.endDate).getTime();
        return refTime >= s && refTime <= e;
      });
    }

    // Calculate days remaining countdown for active leaves
    const enriched = filtered.map((l) => {
      const e = new Date(l.endDateStr || l.endDate).getTime();
      const s = new Date(l.startDateStr || l.startDate).getTime();
      const diffMs = e - refTime;
      const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      const totalDurationDays = Math.max(1, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
      const daysElapsed = Math.max(0, totalDurationDays - daysRemaining);
      const progressPct = Math.min(100, Math.round((daysElapsed / totalDurationDays) * 100));

      return {
        ...l,
        daysRemaining,
        totalDurationDays,
        progressPct,
        isActiveToday: refTime >= s && refTime <= e && l.approvalStatus === 'APPROVED',
      };
    });

    // Sort by return date ascending (soonest returning first)
    enriched.sort((a, b) => new Date(a.endDateStr).getTime() - new Date(b.endDateStr).getTime());

    return res.json({
      success: true,
      totalCount: enriched.length,
      activeTodayCount: enriched.filter((l) => l.isActiveToday).length,
      leaves: enriched,
    });
  } catch (err: any) {
    console.error('[StaffLeave] Error listing leaves:', err);
    return res.status(500).json({ success: false, error: err.message || 'Error listing staff leaves.' });
  }
});

/**
 * POST /api/staff-leave
 * Submits a new leave request or administrative leave assignment
 */
router.post('/', (req: Request, res: Response) => {
  const body = req.body || {};
  const staffId = (body.staffId || '').toUpperCase().trim();
  const leaveType = (body.leaveType || 'CASUAL').toUpperCase();
  const startDateStr = (body.startDate || body.startDateStr || new Date().toISOString().split('T')[0]).trim();
  const endDateStr = (body.endDate || body.endDateStr || startDateStr).trim();
  const executiveDirectiveNotes = (body.executiveDirectiveNotes || body.notes || '').trim();
  const reason = (body.reason || '').trim();
  const approvalStatus: LeaveApprovalStatus = body.approvalStatus === 'APPROVED' ? 'APPROVED' : 'PENDING';

  if (!staffId) {
    return res.status(400).json({ success: false, error: 'Staff ID is required to authorize leave.' });
  }

  try {
    const profiles = readStaffProfilesFromDisk();
    const staff = profiles.find((p) => p.staffId === staffId);
    const staffName = staff?.fullName || body.staffName || 'Staff Member';
    const department = staff?.department || body.department || 'Operations';

    const substituteStaffId = (body.substituteStaffId || '').toString().toUpperCase().trim();
    const substituteStaffName = (body.substituteStaffName || body.coverageTeacherName || '').toString().trim();
    const substituteDailyRate = Number(body.substituteDailyRate || 4500);
    const coverageStatus = (body.coverageStatus || (substituteStaffName ? 'ASSIGNED' : 'UNASSIGNED')).toString().toUpperCase();
    const calendarPeriodTag = (body.calendarPeriodTag || 'ACTIVE_TERM').toString();
    const isPaidLeave = body.isPaidLeave !== undefined ? Boolean(body.isPaidLeave) : leaveType !== 'UNPAID';

    const newLeave = {
      id: `LV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      staffId,
      staffName,
      department,
      leaveType,
      startDate: new Date(startDateStr).toISOString(),
      endDate: new Date(endDateStr).toISOString(),
      startDateStr,
      endDateStr,
      schoolDaysCount: Number(body.schoolDaysCount || body.daysCount || 1),
      isPaidLeave,
      calendarPeriodTag,
      substituteStaffId,
      substituteStaffName,
      substituteDailyRate,
      coverageStatus,
      approvalStatus,
      executiveDirectiveNotes,
      reason,
      requestedBy: body.requestedBy || (req.headers['x-user-name'] as string) || 'Admin Desk',
      approvedBy: approvalStatus === 'APPROVED' ? (req.headers['x-user-name'] as string) || 'Executive Director' : '',
      approvedAt: approvalStatus === 'APPROVED' ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const leaves = readStaffLeavesFromDisk();
    leaves.unshift(newLeave);
    writeStaffLeavesToDisk(leaves);

    // Mongoose sync if online
    if (mongoose.connection?.readyState === 1) {
      StaffLeaveModel.create({
        ...newLeave,
        startDate: new Date(startDateStr),
        endDate: new Date(endDateStr),
      }).catch(() => {});
    }

    notifyMutation('STAFF_LEAVE_CREATED', newLeave);

    pushOperationalNotification({
      dedupKey: `leave:${newLeave.id}`,
      title: `Staff Leave Request (${newLeave.approvalStatus}): ${newLeave.staffName}`,
      message: `${newLeave.staffName} (${newLeave.department}) requested ${newLeave.leaveType.replace(/_/g, ' ')} (${newLeave.startDateStr} to ${newLeave.endDateStr})${newLeave.substituteStaffName ? ` · Cover: ${newLeave.substituteStaffName}` : ''}. ${newLeave.reason.slice(0, 100)}`,
      type: 'staff_leave',
      priority: newLeave.approvalStatus === 'PENDING' ? 'HIGH' : 'LOW',
      targetId: newLeave.id,
      targetType: 'leave',
      ownerRole: 'ALL',
      actorName: newLeave.staffName,
      department: newLeave.department,
      metricName: `Staff Leave ${newLeave.id}`,
      targetDate: newLeave.startDateStr,
    });

    return res.status(201).json({
      success: true,
      message: `Staff leave application for ${staffName} (${leaveType}) successfully created and logged.`,
      leave: newLeave,
    });
  } catch (err: any) {
    console.error('[StaffLeave] Error creating leave:', err);
    return res.status(500).json({ success: false, error: err.message || 'Error recording staff leave.' });
  }
});

/**
 * PUT /api/staff-leave/:id
 * Executive Gate Security Check: Approves, rejects, or updates leave directives & substitute coverage
 */
router.put('/:id', requireAdminOrED, (req: Request, res: Response) => {
  const { id } = req.params;
  const body = req.body || {};

  try {
    const leaves = readStaffLeavesFromDisk();
    const index = leaves.findIndex((l) => l.id === id || l._id === id);

    if (index === -1) {
      return res.status(404).json({ success: false, error: 'Staff leave record not found.' });
    }

    const current = leaves[index];
    const newStatus: LeaveApprovalStatus = body.approvalStatus || current.approvalStatus;
    const executiveNotes =
      body.executiveDirectiveNotes !== undefined
        ? body.executiveDirectiveNotes
        : current.executiveDirectiveNotes;

    const updated = {
      ...current,
      approvalStatus: newStatus,
      executiveDirectiveNotes: executiveNotes,
      substituteStaffId: body.substituteStaffId !== undefined ? String(body.substituteStaffId).toUpperCase().trim() : current.substituteStaffId,
      substituteStaffName: body.substituteStaffName !== undefined ? String(body.substituteStaffName).trim() : current.substituteStaffName,
      substituteDailyRate: body.substituteDailyRate !== undefined ? Number(body.substituteDailyRate) : current.substituteDailyRate,
      coverageStatus: body.coverageStatus !== undefined ? String(body.coverageStatus).toUpperCase() : current.coverageStatus,
      isPaidLeave: body.isPaidLeave !== undefined ? Boolean(body.isPaidLeave) : current.isPaidLeave,
      approvedBy: (req.headers['x-user-name'] as string) || 'Executive Director',
      approvedAt: newStatus === 'APPROVED' ? new Date().toISOString() : current.approvedAt,
      updatedAt: new Date().toISOString(),
    };

    leaves[index] = updated;
    writeStaffLeavesToDisk(leaves);

    // Mongoose sync if online
    if (mongoose.connection?.readyState === 1) {
      StaffLeaveModel.updateOne(
        { $or: [{ id }, { _id: id }] },
        {
          $set: {
            approvalStatus: newStatus,
            executiveDirectiveNotes: executiveNotes,
            approvedBy: updated.approvedBy,
            approvedAt: updated.approvedAt ? new Date(updated.approvedAt) : undefined,
          },
        }
      ).catch(() => {});
    }

    notifyMutation('STAFF_LEAVE_UPDATED', updated);

    pushOperationalNotification({
      title: `Staff Leave ${updated.approvalStatus}: ${updated.staffName}`,
      message: `${updated.approvedBy} set leave for ${updated.staffName} (${updated.leaveType.replace(/_/g, ' ')}) to ${updated.approvalStatus}.`,
      type: 'staff_leave',
      priority: updated.approvalStatus === 'REJECTED' ? 'HIGH' : 'LOW',
      targetId: String(updated.id || id),
      targetType: 'leave',
      ownerRole: 'ALL',
      actorName: updated.approvedBy,
      department: updated.department,
      metricName: `Staff Leave ${id} ${updated.approvalStatus}`,
      targetDate: new Date().toISOString().split('T')[0],
    });

    return res.json({
      success: true,
      message: `Leave authorization updated: Status set to ${newStatus}.`,
      leave: updated,
    });
  } catch (err: any) {
    console.error('[StaffLeave] Error updating leave:', err);
    return res.status(500).json({ success: false, error: err.message || 'Error updating staff leave.' });
  }
});

/**
 * DELETE /api/staff-leave/:id
 * Deletes or cancels a leave assignment
 */
router.delete('/:id', requireAdminOrED, (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const leaves = readStaffLeavesFromDisk();
    const remaining = leaves.filter((l) => l.id !== id && l._id !== id);
    writeStaffLeavesToDisk(remaining);

    if (mongoose.connection?.readyState === 1) {
      StaffLeaveModel.deleteOne({ $or: [{ id }, { _id: id }] }).catch(() => {});
    }

    notifyMutation('STAFF_LEAVE_DELETED', { id });

    return res.json({ success: true, message: 'Leave record removed.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'Error deleting leave.' });
  }
});

export default router;
