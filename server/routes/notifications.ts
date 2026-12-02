import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { extractAuthSession, isTopTierOverseer } from '../middleware/auth.js';
import { formatToWAT } from '../timeUtils.js';

const router = express.Router();
const DATA_DIR = path.resolve('server/data');
const NOTIFICATIONS_STORE_FILE = path.join(DATA_DIR, 'notifications_store.json');

export type NotificationTargetType =
  | 'issue'
  | 'report'
  | 'staff'
  | 'student'
  | 'complaint'
  | 'medical'
  | 'voucher'
  | 'task'
  | 'fleet'
  | 'leave'
  | 'attendance'
  | 'approval'
  | 'general';

export interface ServerNotificationRecord {
  id: string;
  timestamp: string;
  createdAt: string;
  title: string;
  message: string;
  type: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  read: boolean;
  readAt?: string;
  readBy?: string;
  targetId?: string;
  targetType?: NotificationTargetType;
  ownerRole?: string;
  userId?: string;
  actorName?: string;
  actorRole?: string;
  department?: string;
  dedupHash?: string;
  dedupKey?: string;
  metricName?: string;
  targetDate?: string;
  reviewCadence?: 'daily' | 'termly' | 'weekly';
}

export interface PushNotificationInput {
  id?: string;
  title: string;
  message: string;
  type?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  targetId?: string;
  targetType?: NotificationTargetType;
  ownerRole?: string;
  userId?: string;
  actorName?: string;
  actorRole?: string;
  department?: string;
  metricName?: string;
  targetDate?: string;
  reviewCadence?: 'daily' | 'termly' | 'weekly';
  dedupKey?: string;
  createdAt?: string;
  read?: boolean;
}

const LEGACY_FAKE_NOTIFICATION_IDS = new Set([
  'notif-prim-readers',
  'notif-chem-reagent',
  'notif-retention-audited',
  'notif-staff-audited',
  'notif-borehole-pump',
  'notif-pump',
  'notif-mech-issue',
  'notif-bus-ac',
  'notif-prim-cable',
]);

const FAKE_OR_TEST_PHRASES = [
  'primary library oxford phonics readers depletion alert',
  'secondary science store benedict qualitative reagent exhaustion',
  'student retention audited at 97.3%',
  'staff duty attendance audited',
  'campus borehole water system pressure calibration review',
  'campus water filtration system maintenance alert',
  'mechanical issue logged: transportation (mechanical)',
  'fleet operational alert: bus 04 sanden ac compressor seal',
  'primary phonics audio sound bar cable requisition',
  'clinic-exp-test',
  'test pupil',
  'qa test officer',
  'test template user',
  'admin template',
  'placeholder test report',
  'dummy data',
  'lorem ipsum',
];

function ensureDataDirectory(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonArraySafe(fileName: string): any[] {
  try {
    const filePath = path.join(DATA_DIR, fileName);
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readJsonObjectSafe(fileName: string): Record<string, any> {
  try {
    const filePath = path.join(DATA_DIR, fileName);
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function isFakeOrTestNotification(notif: Partial<ServerNotificationRecord>): boolean {
  if (!notif) return true;
  if (notif.id && LEGACY_FAKE_NOTIFICATION_IDS.has(notif.id)) return true;
  const hay = `${notif.title || ''} ${notif.message || ''} ${notif.actorName || ''}`.toLowerCase();
  return FAKE_OR_TEST_PHRASES.some((phrase) => hay.includes(phrase));
}

function toValidIso(value?: any, fallbackDate?: string): string {
  if (value) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (fallbackDate) {
    const d = new Date(fallbackDate.includes('T') ? fallbackDate : `${fallbackDate}T08:30:00.000Z`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

export function formatDynamicTimestamp(isoString?: string): string {
  if (!isoString) return 'Just now';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return isoString;

  const diffMs = Date.now() - ts;
  if (diffMs >= 0 && diffMs < 60 * 1000) return 'Just now';
  if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    return `${mins}m ago`;
  }
  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    const hrs = Math.max(1, Math.floor(diffMs / 3600000));
    return `${hrs}h ago`;
  }
  return formatToWAT(isoString);
}

function broadcastNotificationEvent(mutationType: string, payload: any): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(mutationType, payload);
    }
  } catch {
    // non-fatal
  }
}

function sortNotificationsNewestFirst(list: ServerNotificationRecord[]): ServerNotificationRecord[] {
  return [...list].sort((a, b) => {
    const ta = new Date(a.createdAt || a.targetDate || 0).getTime() || 0;
    const tb = new Date(b.createdAt || b.targetDate || 0).getTime() || 0;
    return tb - ta;
  });
}

function normalizePriority(val?: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  const upper = String(val || 'MEDIUM').toUpperCase().trim();
  if (upper === 'CRITICAL' || upper === 'URGENT') return 'CRITICAL';
  if (upper === 'HIGH') return 'HIGH';
  if (upper === 'LOW') return 'LOW';
  return 'MEDIUM';
}

function truncateText(text: string, maxLen = 180): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 3) + '...';
}

/**
 * Derives authentic operational notifications strictly from persisted real staff work
 * across all institutional data ledgers (no synthetic or hardcoded alerts).
 */
export function collectAuthenticStaffWorkNotifications(): ServerNotificationRecord[] {
  const derived: ServerNotificationRecord[] = [];
  const seenKeys = new Set<string>();

  const addDerived = (rec: ServerNotificationRecord) => {
    if (isFakeOrTestNotification(rec)) return;
    const key = rec.dedupKey || rec.id;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    derived.push({
      ...rec,
      timestamp: formatDynamicTimestamp(rec.createdAt),
    });
  };

  // 1. HOD & Departmental Reports (full_reports_ledger.json)
  const fullReports = readJsonArraySafe('full_reports_ledger.json');
  const seenReportTitles = new Set<string>();
  for (const r of fullReports) {
    if (!r || !r.id) continue;
    const dept = r.department || 'Academic Department';
    const hod = r.hodName || 'Department Head';
    const createdAt = toValidIso(r.updatedAt || r.createdAt, r.date);
    const status = String(r.status || 'Submitted');
    const isApproved = status.toLowerCase() === 'approved';
    const summary = truncateText(
      r.academicActivities || r.completedActivities || r.departmentAchievements || 'Departmental report logged.'
    );
    seenReportTitles.add(`${dept.toLowerCase()}::${r.date || ''}`);

    addDerived({
      id: `sw-rep-${r.id}`,
      dedupKey: `report:${r.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: isApproved
        ? `Report Approved: ${dept} (${r.code || r.date || ''})`
        : `Report Submitted: ${dept} (${r.code || r.date || ''})`,
      message: `${hod} submitted ${r.period || 'Daily'} report [${status}]. ${summary}`,
      type: isApproved ? 'report_approved' : 'report_submitted',
      priority: r.issuesRequiringHeadOfSchoolAttention &&
        !String(r.issuesRequiringHeadOfSchoolAttention).toLowerCase().startsWith('none')
        ? 'HIGH'
        : 'MEDIUM',
      read: false,
      targetId: String(r.id),
      targetType: 'report',
      ownerRole: 'ALL',
      actorName: hod,
      department: dept,
      metricName: `Department Report ${r.code || r.id}`,
      targetDate: String(r.date || createdAt.split('T')[0]),
    });
  }

  // 2. Budget & Expense Vouchers (vouchers_store.json)
  const vouchers = readJsonArraySafe('vouchers_store.json');
  for (const v of vouchers) {
    if (!v || (!v.id && !v.code)) continue;
    const vid = String(v.id || v.code);
    const createdAt = toValidIso(v.respondedAt || v.createdAt, v.date);
    const amountNum = Number(v.amount) || 0;
    const amountFmt = amountNum > 0 ? `₦${amountNum.toLocaleString()}` : '';
    const status = String(v.status || 'PENDING').toUpperCase();
    const requester = v.requestedBy || 'Staff Member';
    const dept = v.department || 'Operations';

    addDerived({
      id: `sw-vch-${vid}`,
      dedupKey: `voucher:${vid}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Voucher ${status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Returned' : 'Requisition'}: ${v.item || v.code || vid}`,
      message: `${requester} (${dept}) · ${v.code || vid}${amountFmt ? ` · ${amountFmt}` : ''}. ${truncateText(v.justification || v.item || '')}`,
      type: status === 'APPROVED' ? 'voucher_approved' : 'voucher_submitted',
      priority: String(v.urgency || '').toLowerCase() === 'critical'
        ? 'CRITICAL'
        : String(v.urgency || '').toLowerCase() === 'high' || status === 'PENDING'
        ? 'HIGH'
        : 'MEDIUM',
      read: false,
      targetId: vid,
      targetType: 'voucher',
      ownerRole: 'ALL',
      actorName: requester,
      department: dept,
      metricName: `Voucher ${v.code || vid}`,
      targetDate: String(v.date || createdAt.split('T')[0]),
    });
  }

  // 3. Task Assignments & Uploaded Staff Documents (task_assignments.json)
  const tasks = readJsonArraySafe('task_assignments.json');
  for (const t of tasks) {
    if (!t || !t.id) continue;
    const rawStr = `${t.title || ''} ${t.summary || ''} ${t.exceptionCode || ''} ${t.author || ''}`.toLowerCase();
    if (rawStr.includes('clinic-exp-test') || rawStr.includes('test pupil')) continue;
    const deptKey = `${String(t.department || '').toLowerCase()}::${t.submissionDate || ''}`;
    if (String(t.reportType || '').toLowerCase().includes('hod report') && seenReportTitles.has(deptKey)) {
      continue;
    }

    const createdAt = toValidIso(t.approvedAt || t.timestamp, t.submissionDate);
    const isApproved = String(t.status || '').toLowerCase() === 'approved';
    const author = t.author || 'Staff Member';
    const dept = t.department || 'Operations';

    addDerived({
      id: `sw-task-${t.id}`,
      dedupKey: `task:${t.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: isApproved ? `Task Approved: ${t.title}` : `Staff Work Uploaded: ${t.title}`,
      message: `${author} (${dept}) · ${t.status || 'Pending Review'}. ${truncateText(t.summary || '')}`,
      type: isApproved ? 'task_approved' : 'task_submitted',
      priority: normalizePriority(t.priority),
      read: false,
      targetId: String(t.id),
      targetType: 'task',
      ownerRole: 'ALL',
      actorName: author,
      actorRole: t.authorRole,
      department: dept,
      metricName: `Task ${t.id}`,
      targetDate: String(t.submissionDate || createdAt.split('T')[0]),
    });
  }

  // 4. Fleet Logs (fleet_logs.json)
  const fleetLogs = readJsonArraySafe('fleet_logs.json');
  for (const f of fleetLogs) {
    if (!f || !f.id) continue;
    const createdAt = toValidIso(f.updatedAt || f.createdAt || f.timestamp);
    const cost = Number(f.costIncurred) || 0;
    const driver = f.driverName || f.submittedBy || 'Fleet Officer';
    const vehicle = f.vehicleAssetCode || 'Fleet Asset';
    const logLabel = String(f.logType || 'LOG').replace(/_/g, ' ');

    addDerived({
      id: `sw-flt-${f.id}`,
      dedupKey: `fleet:${f.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Fleet ${logLabel}: ${vehicle} (${f.status || 'PENDING'})`,
      message: `${driver} logged ${logLabel.toLowerCase()} for ${vehicle}${cost > 0 ? ` (₦${cost.toLocaleString()})` : ''}. ${truncateText(f.justification || '')}`,
      type: 'fleet_log',
      priority: String(f.status || '').toUpperCase() === 'PENDING' ? 'HIGH' : 'LOW',
      read: false,
      targetId: String(f.id),
      targetType: 'fleet',
      ownerRole: 'ALL',
      actorName: driver,
      department: 'Transport & Fleet Logistics',
      metricName: `Fleet ${vehicle}`,
      targetDate: createdAt.split('T')[0],
    });
  }

  // 5. Fuel Procurement Ledger (fuel_procurement_store.json)
  const fuelEntries = readJsonArraySafe('fuel_procurement_store.json');
  for (const fp of fuelEntries) {
    if (!fp || !fp.id) continue;
    const createdAt = toValidIso(fp.createdAt, fp.date);
    const amount = Number(fp.amountPaid) || 0;
    const actor = fp.loggedBy || 'Logistics Coordinator';

    addDerived({
      id: `sw-fuel-${fp.id}`,
      dedupKey: `fuel:${fp.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Fuel Procurement: ${fp.liters || 0}L ${fp.fuelType || 'Fuel'}`,
      message: `${actor} recorded ${fp.liters || 0}L ${fp.fuelType || ''} at ${fp.vendorName || 'station'} (₦${amount.toLocaleString()}). ${truncateText(fp.notes || '')}`,
      type: 'fleet_log',
      priority: 'LOW',
      read: false,
      targetId: String(fp.id),
      targetType: 'fleet',
      ownerRole: 'ALL',
      actorName: actor,
      department: 'Transport & Fleet Logistics',
      metricName: `Fuel ${fp.id}`,
      targetDate: String(fp.date || createdAt.split('T')[0]),
    });
  }

  // 6. Staff Leave Requests & Approvals (staff_leave_ledger.json)
  const leaves = readJsonArraySafe('staff_leave_ledger.json');
  for (const lv of leaves) {
    if (!lv || !lv.id) continue;
    const createdAt = toValidIso(lv.updatedAt || lv.approvedAt || lv.createdAt, lv.startDateStr);
    const status = String(lv.approvalStatus || lv.status || 'PENDING').toUpperCase();
    const staffName = lv.staffName || lv.requestedBy || 'Staff Member';
    const leaveLabel = String(lv.leaveType || 'LEAVE').replace(/_/g, ' ');

    addDerived({
      id: `sw-lv-${lv.id}`,
      dedupKey: `leave:${lv.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Staff Leave (${status}): ${staffName} · ${leaveLabel}`,
      message: `${staffName} (${lv.department || 'Staff'}) ${lv.startDateStr || ''} to ${lv.endDateStr || ''}. ${truncateText(lv.reason || lv.executiveDirectiveNotes || '')}`,
      type: 'staff_leave',
      priority: status === 'PENDING' ? 'HIGH' : 'LOW',
      read: false,
      targetId: String(lv.id),
      targetType: 'leave',
      ownerRole: 'ALL',
      actorName: staffName,
      department: lv.department || 'Human Resources',
      metricName: `Staff Leave ${lv.id}`,
      targetDate: String(lv.startDateStr || createdAt.split('T')[0]),
    });
  }

  // 7. Continuous Improvements (continuous_improvements_store.json)
  const improvements = readJsonArraySafe('continuous_improvements_store.json');
  for (const imp of improvements) {
    if (!imp || !imp.id) continue;
    const createdAt = toValidIso(imp.respondedAt || imp.createdAt || imp.timestamp);
    const submitter = imp.submittedBy || 'Staff Member';
    const dept = imp.department || 'Operations';
    const status = String(imp.status || 'PENDING').toUpperCase();

    addDerived({
      id: `sw-imp-${imp.id}`,
      dedupKey: `improvement:${imp.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Operational Improvement (${status}): ${truncateText(imp.title || 'Submission', 70)}`,
      message: `${submitter} (${dept}) logged improvement: ${truncateText(imp.actionTaken || imp.after || imp.title || '')}`,
      type: 'improvement_submitted',
      priority: normalizePriority(imp.priority),
      read: false,
      targetId: String(imp.id),
      targetType: 'approval',
      ownerRole: 'ALL',
      actorName: submitter,
      department: dept,
      metricName: `Improvement ${imp.id}`,
      targetDate: createdAt.split('T')[0],
    });
  }

  // 8. Healing Bay Clinical Work (healing_bay_store.json: medicalReports, incidents, requisitions)
  const hb = readJsonObjectSafe('healing_bay_store.json');
  for (const rep of Array.isArray(hb.medicalReports) ? hb.medicalReports : []) {
    if (!rep || !rep.id) continue;
    const createdAt = toValidIso(rep.uploadedAt || rep.createdAt, rep.date);
    addDerived({
      id: `sw-med-${rep.id}`,
      dedupKey: `medical_report:${rep.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Healing Bay Report: ${rep.title || rep.fileName || 'Medical Report'}`,
      message: `${rep.uploadedBy || 'School Nurse'} archived clinical report for ${rep.studentName || 'learner'} (${rep.className || ''}). ${truncateText(rep.diagnosisSummary || rep.clinicalNotes || '')}`,
      type: 'healing_bay_report',
      priority: 'MEDIUM',
      read: false,
      targetId: String(rep.id),
      targetType: 'medical',
      ownerRole: 'ALL',
      actorName: rep.uploadedBy || 'School Nurse',
      department: 'Healing Bay / Clinic',
      metricName: `Medical Report ${rep.id}`,
      targetDate: String(rep.date || createdAt.split('T')[0]),
    });
  }

  for (const reqItem of Array.isArray(hb.requisitions) ? hb.requisitions : []) {
    if (!reqItem || !reqItem.id) continue;
    const createdAt = toValidIso(reqItem.createdAt, reqItem.requestedDate);
    addDerived({
      id: `sw-med-${reqItem.id}`,
      dedupKey: `medical_req:${reqItem.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Clinic Supply Requisition: ${reqItem.itemRequested || reqItem.code}`,
      message: `${reqItem.requestedBy || 'School Nurse'} requested ${reqItem.quantity || 'supplies'} (${reqItem.approvalStatus || 'Pending'}). ${truncateText(reqItem.reason || '')}`,
      type: 'healing_bay_requisition',
      priority: normalizePriority(reqItem.urgency),
      read: false,
      targetId: String(reqItem.id),
      targetType: 'medical',
      ownerRole: 'ALL',
      actorName: reqItem.requestedBy || 'School Nurse',
      department: 'Healing Bay / Clinic',
      metricName: `Clinic Requisition ${reqItem.id}`,
      targetDate: String(reqItem.requestedDate || createdAt.split('T')[0]),
    });
  }

  // 9. Live Issues (issues_store.json — exclude unflagged mock prefixes if any remain)
  const issues = readJsonArraySafe('issues_store.json');
  for (const iss of issues) {
    if (!iss || !iss.id) continue;
    if (String(iss.id).startsWith('iss-') && iss.source !== 'live') continue;
    const createdAt = toValidIso(iss.updatedAt || iss.createdAt, iss.dateReported);
    addDerived({
      id: `sw-iss-${iss.id}`,
      dedupKey: `issue:${iss.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Operational Issue (${iss.status || 'New'}): ${iss.title || iss.code}`,
      message: `${iss.reportedBy || 'Staff'} (${iss.department || 'Operations'}) · ${truncateText(iss.description || '')}`,
      type: 'issue_assigned',
      priority: normalizePriority(iss.priority),
      read: false,
      targetId: String(iss.id),
      targetType: 'issue',
      ownerRole: 'ALL',
      actorName: iss.reportedBy || 'Staff',
      department: iss.department || 'Operations',
      metricName: `Issue ${iss.code || iss.id}`,
      targetDate: String(iss.dateReported || createdAt.split('T')[0]),
    });
  }

  // 10. Live Complaints (complaints_store.json)
  const complaints = readJsonArraySafe('complaints_store.json');
  for (const cmp of complaints) {
    if (!cmp || !cmp.id) continue;
    const createdAt = toValidIso(cmp.updatedAt || cmp.createdAt, cmp.date);
    addDerived({
      id: `sw-cmp-${cmp.id}`,
      dedupKey: `complaint:${cmp.id}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Complaint Logged (${cmp.status || 'Received'}): ${cmp.title || cmp.code}`,
      message: `${cmp.submittedBy || 'Stakeholder'} (${cmp.department || 'Administration'}) · ${truncateText(cmp.description || '')}`,
      type: 'complaint_received',
      priority: normalizePriority(cmp.priority),
      read: false,
      targetId: String(cmp.id),
      targetType: 'complaint',
      ownerRole: 'ALL',
      actorName: cmp.submittedBy || 'Stakeholder',
      department: cmp.department || 'Administration',
      metricName: `Complaint ${cmp.code || cmp.id}`,
      targetDate: String(cmp.date || createdAt.split('T')[0]),
    });
  }

  // 11. Committed Daily Attendance Logs (daily_attendance_ledger.json)
  const dailyAtt = readJsonArraySafe('daily_attendance_ledger.json');
  for (const log of dailyAtt.slice(0, 5)) {
    if (!log || !log.dateStr) continue;
    const createdAt = toValidIso(log.updatedAt || log.date, log.dateStr);
    addDerived({
      id: `sw-att-${log.dateStr}`,
      dedupKey: `attendance:${log.dateStr}`,
      createdAt,
      timestamp: formatDynamicTimestamp(createdAt),
      title: `Daily Staff Roster Committed (${log.dateStr})`,
      message: `${log.recordedByName || 'Campus Administrator'} logged ${log.totalPresent || 0}/${log.totalScheduledExpected || 0} expected staff on duty (${log.overallAttendancePercentage ?? 100}% compliance).`,
      type: 'attendance_logged',
      priority: log.vendorContractBreach ? 'HIGH' : 'LOW',
      read: false,
      targetId: String(log.dateStr),
      targetType: 'attendance',
      ownerRole: 'ALL',
      actorName: log.recordedByName || 'Campus Administrator',
      department: 'Campus Administration',
      metricName: `Daily Roster ${log.dateStr}`,
      targetDate: String(log.dateStr),
    });
  }

  return sortNotificationsNewestFirst(derived).slice(0, 100);
}

/**
 * Reconciles notifications_store.json with real staff work ledgers, stripping any legacy fake items
 * while preserving read state (read/readAt/readBy) on matching records.
 */
export function syncAuthenticStaffWorkNotifications(options?: { forceWrite?: boolean }): ServerNotificationRecord[] {
  const authenticDerived = collectAuthenticStaffWorkNotifications();
  const existingRaw = readNotificationsFromStoreRaw();

  // Keep only non-fake existing records
  const cleanExisting = existingRaw.filter((n) => !isFakeOrTestNotification(n));
  const hadFakeRecords = cleanExisting.length !== existingRaw.length;

  const existingById = new Map<string, ServerNotificationRecord>();
  const existingByDedupKey = new Map<string, ServerNotificationRecord>();
  for (const item of cleanExisting) {
    existingById.set(item.id, item);
    if (item.dedupKey) existingByDedupKey.set(item.dedupKey, item);
  }

  const mergedMap = new Map<string, ServerNotificationRecord>();

  // Preserve real-time pushed notifications first
  for (const item of cleanExisting) {
    mergedMap.set(item.id, {
      ...item,
      timestamp: formatDynamicTimestamp(item.createdAt),
    });
  }

  // Reconcile derived staff work items (preserving read state if previously recorded)
  for (const derived of authenticDerived) {
    const match =
      existingById.get(derived.id) ||
      (derived.dedupKey ? existingByDedupKey.get(derived.dedupKey) : undefined);

    if (match) {
      mergedMap.set(match.id, {
        ...derived,
        id: match.id,
        read: Boolean(match.read),
        readAt: match.readAt,
        readBy: match.readBy,
        timestamp: formatDynamicTimestamp(match.createdAt || derived.createdAt),
      });
    } else {
      mergedMap.set(derived.id, derived);
    }
  }

  const merged = sortNotificationsNewestFirst(Array.from(mergedMap.values())).slice(0, 120);

  if (options?.forceWrite || hadFakeRecords || existingRaw.length === 0) {
    writeNotificationsToStore(merged);
  }

  return merged;
}

function readNotificationsFromStoreRaw(): ServerNotificationRecord[] {
  ensureDataDirectory();
  if (!fs.existsSync(NOTIFICATIONS_STORE_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(NOTIFICATIONS_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (err) {
    console.error('Failed to parse notifications store JSON:', err);
  }
  return [];
}

export function readNotificationsFromStore(): ServerNotificationRecord[] {
  const raw = readNotificationsFromStoreRaw();
  const clean = raw.filter((n) => !isFakeOrTestNotification(n));

  // If store is missing, empty, or contained legacy fake items, immediately replace with real staff work
  if (raw.length === 0 || clean.length !== raw.length) {
    return syncAuthenticStaffWorkNotifications({ forceWrite: true });
  }

  return sortNotificationsNewestFirst(
    clean.map((n) => ({
      ...n,
      timestamp: formatDynamicTimestamp(n.createdAt),
    }))
  );
}

export function writeNotificationsToStore(notifications: ServerNotificationRecord[]): void {
  ensureDataDirectory();
  try {
    fs.writeFileSync(NOTIFICATIONS_STORE_FILE, JSON.stringify(notifications, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write to notifications store file:', err);
  }
}

/**
 * Deterministic Cryptographic Hash Generator for Operational Alerts
 */
export function generateNotificationHash(components: {
  ownerRole?: string;
  alertType?: string;
  targetDate?: string;
  metricName?: string;
}): string {
  const normRole = (components.ownerRole || 'ALL').trim().toLowerCase();
  const normType = (components.alertType || 'general').trim().toLowerCase();
  const normDate = (components.targetDate || new Date().toISOString().split('T')[0]).trim();
  const normMetric = (components.metricName || 'general_alert').trim().toLowerCase();

  const preimage = `${normRole}::${normType}::${normDate}::${normMetric}`;
  return crypto.createHash('sha256').update(preimage).digest('hex');
}

/**
 * Unified server-side helper for all staff-work producers.
 * Persists real staff work notifications and broadcasts via SSE in real time.
 */
export function pushOperationalNotification(
  input: PushNotificationInput
): { created: boolean; duplicateDropped?: boolean; notification?: ServerNotificationRecord } {
  try {
    if (!input.title || !input.message) {
      return { created: false };
    }
    if (isFakeOrTestNotification(input)) {
      return { created: false };
    }

    const nowIso = input.createdAt || new Date().toISOString();
    const targetDate = input.targetDate || nowIso.split('T')[0];
    const ownerRole = input.ownerRole || 'ALL';
    const type = input.type || 'general';
    const metricName = input.metricName || input.title;

    const dedupHash = generateNotificationHash({
      ownerRole,
      alertType: type,
      targetDate,
      metricName,
    });

    const current = readNotificationsFromStore();

    const duplicate = current.find(
      (n) =>
        (input.dedupKey && n.dedupKey === input.dedupKey) ||
        n.dedupHash === dedupHash ||
        (n.title === input.title && n.targetId && input.targetId && n.targetId === input.targetId && n.type === type)
    );

    if (duplicate) {
      return { created: false, duplicateDropped: true, notification: duplicate };
    }

    const record: ServerNotificationRecord = {
      id: input.id || `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: formatDynamicTimestamp(nowIso),
      createdAt: nowIso,
      title: input.title,
      message: input.message,
      type,
      priority: normalizePriority(input.priority),
      read: Boolean(input.read),
      targetId: input.targetId,
      targetType: input.targetType || 'general',
      ownerRole,
      userId: input.userId,
      actorName: input.actorName,
      actorRole: input.actorRole,
      department: input.department,
      dedupHash,
      dedupKey: input.dedupKey,
      metricName,
      targetDate,
      reviewCadence: input.reviewCadence || 'daily',
    };

    const next = sortNotificationsNewestFirst([record, ...current]).slice(0, 150);
    writeNotificationsToStore(next);
    broadcastNotificationEvent('NOTIFICATION_CREATED', record);

    return { created: true, notification: record };
  } catch (err) {
    console.warn('[Notifications] Failed pushing operational notification:', err);
    return { created: false };
  }
}

/**
 * Filter notifications for caller based on role & user context:
 * Top-tier overseers (Chairman, Executive Director, Proprietress, Admin) see ALL records platform-wide.
 * Other roles see items intended for them or marked for 'ALL'.
 */
export function filterNotificationsForUser(
  notifications: ServerNotificationRecord[],
  role: string,
  userId?: string
): ServerNotificationRecord[] {
  if (isTopTierOverseer(role)) {
    return notifications;
  }

  const normRole = (role || '').toLowerCase().trim();
  return notifications.filter((notif) => {
    if (!notif.ownerRole || notif.ownerRole === 'ALL' || notif.ownerRole.toLowerCase() === 'all') {
      return true;
    }
    if (notif.userId && userId && notif.userId === userId) {
      return true;
    }
    const notifRole = notif.ownerRole.toLowerCase().trim();
    if (notifRole === normRole) {
      return true;
    }
    if (normRole.includes('nurse') && notifRole.includes('nurse')) {
      return true;
    }
    if (normRole.includes('hod') && notifRole.includes('hod')) {
      return true;
    }
    return false;
  });
}

// =========================================================================
// ROUTE ENDPOINTS
// =========================================================================

/**
 * GET /api/notifications
 * Returns active notifications filtered by the user's executive role context.
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const authSession = extractAuthSession(req);
    const allNotifications = readNotificationsFromStore();
    const filtered = filterNotificationsForUser(allNotifications, authSession.role, authSession.userId);
    const unreadCount = filtered.filter((n) => !n.read).length;

    return res.json({
      success: true,
      notifications: filtered,
      unreadCount,
      totalCount: filtered.length,
      scope: authSession.isTopTierOverseer ? 'GLOBAL_INSTITUTIONAL' : 'ROLE_ISOLATED',
      userRole: authSession.role,
    });
  } catch (err: any) {
    console.error('Error fetching notifications:', err);
    return res.status(500).json({ success: false, error: 'Internal server error fetching notifications.' });
  }
});

/**
 * POST /api/notifications/sync-staff-work
 * Reconciles notifications store against all persisted staff-work ledgers and strips any stale mock records.
 */
router.post('/sync-staff-work', (req: Request, res: Response) => {
  try {
    const authSession = extractAuthSession(req);
    const synced = syncAuthenticStaffWorkNotifications({ forceWrite: true });
    const filtered = filterNotificationsForUser(synced, authSession.role, authSession.userId);
    const unreadCount = filtered.filter((n) => !n.read).length;
    broadcastNotificationEvent('NOTIFICATION_SYNCED', { count: filtered.length });

    return res.json({
      success: true,
      message: `Synchronized ${synced.length} authentic staff work notifications.`,
      notifications: filtered,
      unreadCount,
      totalCount: filtered.length,
    });
  } catch (err: any) {
    console.error('Error syncing staff work notifications:', err);
    return res.status(500).json({ success: false, error: 'Failed to sync staff work notifications.' });
  }
});

/**
 * PUT /api/notifications/read-all
 * Persistently marks all scoped notifications as read in the database.
 */
router.put('/read-all', (req: Request, res: Response) => {
  try {
    const authSession = extractAuthSession(req);
    const allNotifications = readNotificationsFromStore();
    const isOverseer = authSession.isTopTierOverseer;
    const nowIso = new Date().toISOString();

    const updated = allNotifications.map((notif) => {
      const isCallerNotif =
        isOverseer ||
        !notif.ownerRole ||
        notif.ownerRole === 'ALL' ||
        notif.ownerRole.toLowerCase() === authSession.role.toLowerCase() ||
        (notif.userId && notif.userId === authSession.userId);

      if (isCallerNotif && !notif.read) {
        return {
          ...notif,
          read: true,
          readAt: nowIso,
          readBy: `${authSession.name} (${authSession.role})`,
        };
      }
      return notif;
    });

    writeNotificationsToStore(updated);
    const filtered = filterNotificationsForUser(updated, authSession.role, authSession.userId);
    const unreadCount = filtered.filter((n) => !n.read).length;

    return res.json({
      success: true,
      message: 'All notifications marked as read persistently.',
      notifications: filtered,
      unreadCount,
    });
  } catch (err: any) {
    console.error('Error marking all notifications as read:', err);
    return res.status(500).json({ success: false, error: 'Internal server error updating notifications.' });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Directly and persistently writes read status to notifications_store.json database.
 */
router.put('/:id/read', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: 'Notification ID is required.' });
    }

    const authSession = extractAuthSession(req);
    const allNotifications = readNotificationsFromStore();
    const targetIdx = allNotifications.findIndex((n) => n.id === id);

    if (targetIdx === -1) {
      return res.status(404).json({ success: false, error: `Notification #${id} not found.` });
    }

    allNotifications[targetIdx] = {
      ...allNotifications[targetIdx],
      read: true,
      readAt: new Date().toISOString(),
      readBy: `${authSession.name} (${authSession.role})`,
    };

    writeNotificationsToStore(allNotifications);

    const filtered = filterNotificationsForUser(allNotifications, authSession.role, authSession.userId);
    const unreadCount = filtered.filter((n) => !n.read).length;

    return res.json({
      success: true,
      message: `Notification #${id} marked as read persistently.`,
      notification: allNotifications[targetIdx],
      notifications: filtered,
      unreadCount,
    });
  } catch (err: any) {
    console.error(`Error updating read status for notification #${req.params.id}:`, err);
    return res.status(500).json({ success: false, error: 'Internal server error updating notification read status.' });
  }
});

/**
 * POST /api/notifications
 * Ingests a new operational notification with cryptographic deduplication.
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const authSession = extractAuthSession(req);
    const {
      title,
      message,
      type = 'general',
      priority = 'MEDIUM',
      targetId,
      targetType = 'general',
      ownerRole = authSession.role || 'ALL',
      userId,
      actorName = authSession.name,
      actorRole = authSession.role,
      department = authSession.department,
      metricName = title || 'General Operational Alert',
      targetDate = new Date().toISOString().split('T')[0],
      reviewCadence = 'daily',
      dedupKey,
    } = req.body || {};

    if (!title || !message) {
      return res.status(400).json({ success: false, error: 'Notification title and message are required.' });
    }

    const result = pushOperationalNotification({
      title,
      message,
      type,
      priority,
      targetId,
      targetType,
      ownerRole,
      userId: userId || authSession.userId,
      actorName,
      actorRole,
      department,
      metricName,
      targetDate,
      reviewCadence,
      dedupKey,
    });

    const allNotifications = readNotificationsFromStore();
    const filtered = filterNotificationsForUser(allNotifications, authSession.role, authSession.userId);
    const unreadCount = filtered.filter((n) => !n.read).length;

    if (result.duplicateDropped) {
      return res.status(200).json({
        success: true,
        duplicateDropped: true,
        message: 'Duplicate alert dropped silently to prevent redundant alerts.',
        notifications: filtered,
        unreadCount,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Notification created and persistently stored.',
      notification: result.notification,
      notifications: filtered,
      unreadCount,
    });
  } catch (err: any) {
    console.error('Error inserting notification:', err);
    return res.status(500).json({ success: false, error: 'Internal server error inserting notification.' });
  }
});

/**
 * DELETE /api/notifications/:id
 * Dismisses a specific notification persistently.
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const authSession = extractAuthSession(req);
    const allNotifications = readNotificationsFromStore();
    const next = allNotifications.filter((n) => n.id !== id);
    if (next.length === allNotifications.length) {
      return res.status(404).json({ success: false, error: `Notification #${id} not found.` });
    }
    writeNotificationsToStore(next);
    const filtered = filterNotificationsForUser(next, authSession.role, authSession.userId);
    return res.json({
      success: true,
      notifications: filtered,
      unreadCount: filtered.filter((n) => !n.read).length,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'Failed to delete notification.' });
  }
});

export default router;
