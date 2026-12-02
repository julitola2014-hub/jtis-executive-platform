/**
 * Executive overview: every figure on the executive dashboards, computed from the records the system actually holds.
 *
 * Contract:
 *  - pure functions over plain arrays (so they are unit-tested with fixtures); loadExecutiveInputs() reads the stores
 *  - no defaults, no estimates, no "fallback to the official number". Empty input gives value null and status AWAITING.
 *  - rates are computed from the numerator and denominator of the SAME records, so they can never exceed 100%
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  ExecutiveOverview,
  OverviewMetric,
  LensOverview,
  CensusOverview,
  MetricStatus,
  NotConnected,
} from '../shared/executiveOverview.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, 'data');

export const ARRIVAL_CUTOFF_MINUTES = 7 * 60 + 45; // 07:45 WAT, the rigid arrival cutoff used by the lateness tracker
export const HIGH_CAPITAL_THRESHOLD_NGN = 500_000; // expenditure at or above this needs dual executive sign-off
export const PUNCTUALITY_WINDOW_DAYS = 7;
export const FLEET_WINDOW_DAYS = 30;

export interface ExecutiveInputs {
  students: any[];
  staff: any[];
  attendanceDays: any[]; // staff attendance, one entry per day (attendance_store.json)
  reports: any[]; // HOD / HOS reports (full_reports_ledger.json)
  vouchers: any[];
  issues: any[];
  fleetLogs: any[];
  healingBay: { visits?: any[]; incidents?: any[]; healthFlags?: any[] };
}

// ---------------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------------
const num = (v: any): number => {
  const n = typeof v === 'string' ? parseFloat(v.replace(/,/g, '')) : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const isActive = (s: any) => String(s?.status ?? 'ACTIVE').toUpperCase() === 'ACTIVE';
const round1 = (n: number) => Math.round(n * 10) / 10;
const pct = (part: number, whole: number): number | null => (whole > 0 ? round1(Math.min(100, Math.max(0, (part / whole) * 100))) : null);

/** YYYY-MM-DD in Africa/Lagos (WAT, UTC+1, no DST). */
export function watDateString(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
function watMinutesOfDay(d: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return h * 60 + m;
}
/** "07:32 AM", "08:15", "07:50:00" or an ISO timestamp -> minutes after midnight WAT, or null if unreadable. */
export function arrivalToMinutes(raw: any): number | null {
  if (raw == null || raw === '') return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : watMinutesOfDay(raw);
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : watMinutesOfDay(d);
  }
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return h * 60 + min;
}
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000);
}
const dateOf = (x: any): string | null => {
  const v = x?.dateStr ?? x?.date ?? x?.timestamp ?? x?.createdAt;
  if (!v) return null;
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};

const NO_RECORDS = 'No records synced yet';

function awaiting(id: string, label: string, unit: OverviewMetric['unit'], why: string, source: string, equation: string, target?: string): OverviewMetric {
  return { id, label, value: null, unit, status: 'AWAITING', target, caption: why ? `${NO_RECORDS}. ${why}` : NO_RECORDS, equation, sample: 0, asOf: null, source };
}
function judged(value: number, target: number, cmp: '>=' | '<='): MetricStatus {
  return cmp === '>=' ? (value >= target ? 'MET' : 'MISSED') : value <= target ? 'MET' : 'MISSED';
}

// ---------------------------------------------------------------------------------------------
// census
// ---------------------------------------------------------------------------------------------
export function computeCensus(i: ExecutiveInputs, today: string): CensusOverview {
  const learners = i.students.filter(isActive).length;
  const staff = i.staff.filter(isActive).length;

  // Staff attendance: the newest day that has a roster record. present/expected come from the SAME record.
  const days = i.attendanceDays.map((d) => ({ d, date: dateOf(d) })).filter((x) => x.date).sort((a, b) => (a.date! < b.date! ? 1 : -1));
  let staffAttendance: CensusOverview['staffAttendance'] = null;
  const latest = days.find((x) => num(x.d.totalScheduledExpected) > 0);
  if (latest) {
    const expected = num(latest.d.totalScheduledExpected);
    const present = num(latest.d.totalPresent);
    staffAttendance = {
      date: latest.date!,
      isToday: latest.date === today,
      present: Math.min(present, expected),
      expected,
      ratePct: pct(present, expected) ?? 0,
      inconsistent: present > expected,
    };
  }

  // Student attendance: HOD/HOS reports carry a rate, not head-counts. Average the rates of the newest day's reports.
  const withRate = i.reports.map((r) => ({ r, date: dateOf(r), rate: Number(r?.studentsAttendanceRate) })).filter((x) => x.date && Number.isFinite(x.rate) && x.rate > 0);
  let studentAttendance: CensusOverview['studentAttendance'] = null;
  if (withRate.length) {
    const newest = withRate.map((x) => x.date!).sort().pop()!;
    const same = withRate.filter((x) => x.date === newest);
    studentAttendance = {
      date: newest,
      isToday: newest === today,
      ratePct: round1(Math.min(100, same.reduce((s, x) => s + x.rate, 0) / same.length)),
      reportCount: same.length,
    };
  }

  return { enrolledLearners: learners || null, activeStaff: staff || null, staffAttendance, studentAttendance };
}

// ---------------------------------------------------------------------------------------------
// individual metrics
// ---------------------------------------------------------------------------------------------
export function punctualityMetric(i: ExecutiveInputs, today: string): OverviewMetric {
  const id = 'punctuality';
  const label = 'On-time staff arrival';
  const equation = 'Present staff arriving at or before 07:45 WAT / present staff with a recorded arrival time × 100';
  const source = 'Staff attendance roster (attendance_store)';
  let onTime = 0, total = 0, newest: string | null = null;
  for (const day of i.attendanceDays) {
    const date = dateOf(day);
    if (!date) continue;
    const age = daysBetween(date, today);
    if (age < 0 || age >= PUNCTUALITY_WINDOW_DAYS) continue;
    for (const r of day.records || []) {
      if (String(r.attendanceStatus).toUpperCase() !== 'PRESENT') continue;
      const mins = arrivalToMinutes(r.arrivalTimestamp);
      if (mins == null) continue;
      total++;
      if (mins <= ARRIVAL_CUTOFF_MINUTES) onTime++;
      if (!newest || date > newest) newest = date;
    }
  }
  const value = pct(onTime, total);
  if (value == null) return awaiting(id, label, 'percent', `No staff arrival times were logged in the last ${PUNCTUALITY_WINDOW_DAYS} days.`, source, equation, '95% or higher');
  return { id, label, value, unit: 'percent', status: judged(value, 95, '>='), target: '95% or higher', caption: `${onTime} of ${total} logged arrivals were by 07:45, over the last ${PUNCTUALITY_WINDOW_DAYS} days (to ${newest}).`, equation, sample: total, asOf: newest, source };
}

export function feeCollectionMetric(i: ExecutiveInputs, today: string): OverviewMetric {
  const id = 'fee-collection';
  const label = 'Fee collection';
  const equation = 'Sum of amounts paid / sum of amounts invoiced, across active learners with an invoice × 100';
  const source = 'Learner records (invoice and payment fields)';
  let invoiced = 0, paid = 0, n = 0;
  for (const s of i.students.filter(isActive)) {
    const inv = num(s.invoiceAmount);
    if (inv <= 0) continue;
    invoiced += inv;
    paid += Math.min(num(s.amountPaid), inv);
    n++;
  }
  const value = pct(paid, invoiced);
  if (value == null) return awaiting(id, label, 'percent', 'No learner has an invoice recorded.', source, equation, '95% or higher');
  return { id, label, value, unit: 'percent', status: judged(value, 95, '>='), target: '95% or higher', caption: `Based on ${n} learners with an invoice on their record.`, equation, sample: n, asOf: today, source };
}

export function vouchersAwaitingMetric(i: ExecutiveInputs): OverviewMetric {
  const id = 'vouchers-awaiting';
  const label = 'Vouchers awaiting decision';
  const equation = 'Vouchers with status PENDING';
  const source = 'Budget vouchers store';
  if (!i.vouchers.length) return awaiting(id, label, 'count', 'No vouchers have been raised.', source, equation);
  const pending = i.vouchers.filter((v) => String(v.status).toUpperCase() === 'PENDING');
  const high = pending.filter((v) => num(v.amount) >= HIGH_CAPITAL_THRESHOLD_NGN).length;
  const newest = i.vouchers.map(dateOf).filter(Boolean).sort().pop() || null;
  return { id, label, value: pending.length, unit: 'count', status: 'INFO', caption: `${pending.length} of ${i.vouchers.length} vouchers are pending; ${high} at or above ₦500,000 need dual sign-off.`, equation, sample: i.vouchers.length, asOf: newest, source };
}

export function outstandingBalanceMetric(i: ExecutiveInputs, today: string): OverviewMetric {
  const id = 'outstanding-balance';
  const label = 'Learners with a balance';
  const equation = 'Active learners whose recorded balance is above zero';
  const source = 'Learner records';
  const withInvoice = i.students.filter(isActive).filter((s) => num(s.invoiceAmount) > 0);
  if (!withInvoice.length) return awaiting(id, label, 'count', 'No learner has an invoice recorded.', source, equation);
  const owing = withInvoice.filter((s) => num(s.balance) > 0).length;
  return { id, label, value: owing, unit: 'count', status: 'INFO', caption: `${owing} of ${withInvoice.length} invoiced learners have an outstanding balance.`, equation, sample: withInvoice.length, asOf: today, source };
}

export function activeLearnersMetric(i: ExecutiveInputs, today: string): OverviewMetric {
  const id = 'active-learners';
  const label = 'Learners on the roster';
  const equation = 'Learner records with status ACTIVE';
  const source = 'Learner records';
  const n = i.students.filter(isActive).length;
  if (!n) return awaiting(id, label, 'count', 'The learner roster is empty.', source, equation);
  return { id, label, value: n, unit: 'count', status: 'INFO', caption: `${n} active learner records.`, equation, sample: n, asOf: today, source };
}

export function issueResolutionMetric(i: ExecutiveInputs): OverviewMetric {
  const id = 'issue-resolution';
  const label = 'Issues resolved';
  const equation = 'Issues with status Resolved or Closed / all logged issues × 100';
  const source = 'Issues register';
  if (!i.issues.length) return awaiting(id, label, 'percent', 'No issues have been logged.', source, equation);
  const done = i.issues.filter((x) => /^(resolved|closed|completed)$/i.test(String(x.status))).length;
  const open = i.issues.length - done;
  const newest = i.issues.map((x) => dateOf({ date: x.updatedAt ?? x.dateReported ?? x.createdAt })).filter(Boolean).sort().pop() || null;
  return { id, label, value: pct(done, i.issues.length), unit: 'percent', status: 'INFO', caption: `${done} of ${i.issues.length} logged issues are resolved; ${open} still open.`, equation, sample: i.issues.length, asOf: newest, source };
}

export function fleetMetrics(i: ExecutiveInputs, today: string): OverviewMetric[] {
  const source = 'Fleet logs store';
  const base = (id: string, label: string, equation: string) => ({ id, label, equation });
  if (!i.fleetLogs.length) {
    return [
      awaiting('fleet-vehicles', 'Vehicles with logs', 'count', 'No fuel, maintenance or trip logs have been filed.', source, `Distinct vehicles with a log in the last ${FLEET_WINDOW_DAYS} days`),
      awaiting('fleet-pending', 'Logs awaiting approval', 'count', 'No fuel, maintenance or trip logs have been filed.', source, 'Fleet logs with status PENDING'),
      awaiting('fleet-trips', 'Trips logged', 'count', 'No fuel, maintenance or trip logs have been filed.', source, `Trip records in the last ${FLEET_WINDOW_DAYS} days`),
    ];
  }
  const recent = i.fleetLogs.filter((l) => {
    const d = dateOf(l);
    if (!d) return false;
    const age = daysBetween(d, today);
    return age >= 0 && age < FLEET_WINDOW_DAYS;
  });
  const newest = i.fleetLogs.map(dateOf).filter(Boolean).sort().pop() || null;
  const vehicles = new Set(recent.map((l) => String(l.vehicleAssetCode || '').trim()).filter(Boolean));
  const pending = i.fleetLogs.filter((l) => String(l.status).toUpperCase() === 'PENDING').length;
  const trips = recent.filter((l) => String(l.logType).toUpperCase() === 'TRIP_RECORD').length;
  return [
    { ...base('fleet-vehicles', 'Vehicles with logs', `Distinct vehicles with a log in the last ${FLEET_WINDOW_DAYS} days`), value: vehicles.size, unit: 'count', status: 'INFO', caption: `${vehicles.size} vehicles appear in ${recent.length} logs from the last ${FLEET_WINDOW_DAYS} days.`, sample: recent.length, asOf: newest, source },
    { ...base('fleet-pending', 'Logs awaiting approval', 'Fleet logs with status PENDING'), value: pending, unit: 'count', status: 'INFO', caption: `${pending} of ${i.fleetLogs.length} fleet logs are waiting for approval.`, sample: i.fleetLogs.length, asOf: newest, source },
    { ...base('fleet-trips', 'Trips logged', `Trip records in the last ${FLEET_WINDOW_DAYS} days`), value: trips, unit: 'count', status: 'INFO', caption: `${trips} trip records in the last ${FLEET_WINDOW_DAYS} days.`, sample: recent.length, asOf: newest, source },
  ];
}

export function clinicMetrics(i: ExecutiveInputs, today: string): OverviewMetric[] {
  const source = 'Healing Bay store';
  const hb = i.healingBay || {};
  const parts: [string, string, any[] | undefined, string][] = [
    ['clinic-visits', 'Clinic visits logged', hb.visits, 'Healing Bay visit records'],
    ['clinic-incidents', 'Incidents logged', hb.incidents, 'Healing Bay incident reports'],
    ['clinic-flags', 'Health flags on record', hb.healthFlags, 'Learner health flag records'],
  ];
  return parts.map(([id, label, arr, equation]) => {
    if (!arr || !arr.length) return awaiting(id, label, 'count', 'Nothing has been logged in the Healing Bay.', source, equation);
    const newest = arr.map(dateOf).filter(Boolean).sort().pop() || null;
    return { id, label, value: arr.length, unit: 'count', status: 'INFO', caption: `${arr.length} records in the Healing Bay store.`, equation, sample: arr.length, asOf: newest, source } as OverviewMetric;
  });
}

// ---------------------------------------------------------------------------------------------
// assembly
// ---------------------------------------------------------------------------------------------
const restricted = (m: OverviewMetric): OverviewMetric => ({ ...m, value: null, status: 'RESTRICTED', caption: 'Restricted to financial authority roles.', sample: 0, asOf: null });

export function computeExecutiveOverview(i: ExecutiveInputs, now: Date = new Date(), opts: { financeVisible?: boolean } = {}): ExecutiveOverview {
  const today = watDateString(now);
  const financeVisible = opts.financeVisible !== false;
  const money = (m: OverviewMetric) => (financeVisible ? m : restricted(m));

  const director: LensOverview = {
    tiles: [
      awaiting('observation-coverage', 'Classroom observation coverage', 'percent', 'Observation sessions are not stored on the server yet.', 'None connected', 'Observed sessions / scheduled core periods × 100', '100%'),
      punctualityMetric(i, today),
      awaiting('route-compliance', 'Fleet route compliance', 'percent', 'No route or GPS telemetry source is connected.', 'None connected', 'Compliant route waypoints / monitored stops × 100', '100% geo-fence adherence'),
    ],
    details: fleetMetrics(i, today),
    notConnected: [],
  };

  const notConnectedChairman: NotConnected[] = [
    { label: 'Budget variance', reason: 'No approved budget is on record to compare spending against.' },
    { label: 'Statutory audit status', reason: 'No audit or accreditation records are stored in the system.' },
    { label: 'Ministry accreditation', reason: 'No accreditation records are stored in the system.' },
  ];
  const chairman: LensOverview = {
    tiles: [
      money(feeCollectionMetric(i, today)),
      awaiting('budget-variance', 'Budget variance', 'percent', 'No approved budget is on record to compare spending against.', 'None connected', 'Actual spend vs approved budget', 'Within ±5% to 10%'),
      money(vouchersAwaitingMetric(i)),
    ],
    details: [money(outstandingBalanceMetric(i, today))],
    notConnected: notConnectedChairman,
  };

  const proprietress: LensOverview = {
    tiles: [
      activeLearnersMetric(i, today),
      issueResolutionMetric(i),
      awaiting('clinic-response', 'Clinic emergency response time', 'count', 'Response times are not recorded in the Healing Bay yet.', 'None connected', 'Minutes from alert to first response', '10 minutes or less'),
    ],
    details: clinicMetrics(i, today),
    notConnected: [
      { label: 'Year-on-year enrolment growth', reason: 'No prior-year enrolment figures are stored.' },
      { label: 'Parent satisfaction', reason: 'No survey results are stored.' },
      { label: 'Teacher retention', reason: 'No retention records are stored.' },
      { label: 'Meal service and kitchen inspection', reason: 'No inspection records are stored.' },
    ],
  };

  return {
    generatedAt: now.toISOString(),
    dateWAT: today,
    census: computeCensus(i, today),
    lenses: { director, chairman, proprietress },
  };
}

// ---------------------------------------------------------------------------------------------
// loading from the stores
// ---------------------------------------------------------------------------------------------
function readJson<T>(file: string, fallback: T): T {
  try {
    const p = path.join(DATA_DIR, file);
    return fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf-8')) as T) : fallback;
  } catch {
    return fallback;
  }
}
const arr = (v: any): any[] => (Array.isArray(v) ? v : []);

/** Reads the live JSON stores. (When the data moves to Supabase Postgres, only this function changes.) */
export function loadExecutiveInputs(): ExecutiveInputs {
  const studentFile = readJson<any>('student_records_persistent.json', {});
  return {
    students: arr(studentFile?.students),
    staff: arr(readJson('staff_store.json', [])),
    attendanceDays: arr(readJson('attendance_store.json', [])),
    reports: arr(readJson('full_reports_ledger.json', [])),
    vouchers: arr(readJson('budget_vouchers.json', [])),
    issues: arr(readJson('issues_store.json', [])),
    fleetLogs: arr(readJson('fleet_logs.json', [])),
    healingBay: readJson<any>('healing_bay_store.json', {}),
  };
}
