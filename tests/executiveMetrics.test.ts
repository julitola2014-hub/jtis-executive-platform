import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExecutiveOverview,
  computeCensus,
  arrivalToMinutes,
  watDateString,
  type ExecutiveInputs,
} from '../server/executiveMetrics';

const NOW = new Date('2026-11-25T09:30:00Z'); // 10:30 WAT, Wednesday 25 Nov 2026
const TODAY = '2026-11-25';
const empty = (): ExecutiveInputs => ({ students: [], staff: [], attendanceDays: [], reports: [], vouchers: [], issues: [], fleetLogs: [], healingBay: {} });
const lens = (i: ExecutiveInputs, o?: any) => computeExecutiveOverview(i, NOW, o).lenses;
const byId = (ms: any[], id: string) => ms.find((m) => m.id === id);

test('a fresh, empty database shows no numbers anywhere: every metric is null and AWAITING, with the standard wording', () => {
  const o = computeExecutiveOverview(empty(), NOW);
  assert.equal(o.dateWAT, TODAY);
  assert.deepEqual(o.census, { enrolledLearners: null, activeStaff: null, staffAttendance: null, studentAttendance: null });
  for (const l of Object.values(o.lenses)) {
    for (const m of [...l.tiles, ...l.details]) {
      assert.equal(m.value, null, m.id);
      assert.equal(m.status, 'AWAITING', m.id);
      assert.match(m.caption, /^No records synced yet/, m.id);
      assert.equal(m.sample, 0, m.id);
    }
  }
});

test('census counts come from the rosters (active only), not from constants', () => {
  const i = empty();
  i.students = [...Array(7)].map((_, n) => ({ id: n, status: 'ACTIVE' })).concat([{ id: 99, status: 'GRADUATED' } as any]);
  i.staff = [...Array(3)].map((_, n) => ({ id: n, status: 'ACTIVE' })).concat([{ id: 9, status: 'INACTIVE' } as any]);
  const c = computeCensus(i, TODAY);
  assert.equal(c.enrolledLearners, 7);
  assert.equal(c.activeStaff, 3);
});

test('staff attendance can never exceed 100%, even when the source record says present > expected', () => {
  const i = empty();
  i.attendanceDays = [{ dateStr: TODAY, totalScheduledExpected: 63, totalPresent: 84, records: [] }];
  const a = computeCensus(i, TODAY).staffAttendance!;
  assert.equal(a.ratePct, 100);
  assert.equal(a.present, 63);
  assert.equal(a.inconsistent, true);
  assert.equal(a.isToday, true);
});

test('staff attendance uses the newest day and flags it when it is not today', () => {
  const i = empty();
  i.attendanceDays = [
    { dateStr: '2026-11-20', totalScheduledExpected: 60, totalPresent: 54, records: [] },
    { dateStr: '2026-11-23', totalScheduledExpected: 62, totalPresent: 58, records: [] },
  ];
  const a = computeCensus(i, TODAY).staffAttendance!;
  assert.deepEqual([a.date, a.present, a.expected, a.ratePct, a.isToday], ['2026-11-23', 58, 62, 93.5, false]);
});

test('student attendance averages the newest day\'s report rates and does not invent head-counts', () => {
  const i = empty();
  i.reports = [
    { date: '2026-11-24', studentsAttendanceRate: 90 },
    { date: '2026-11-25', studentsAttendanceRate: 98 },
    { date: '2026-11-25', studentsAttendanceRate: 96 },
    { date: '2026-11-25', studentsAttendanceRate: 0 }, // not a measurement
  ];
  const s = computeCensus(i, TODAY).studentAttendance!;
  assert.deepEqual([s.date, s.ratePct, s.reportCount, s.isToday], ['2026-11-25', 97, 2, true]);
  assert.equal('present' in s, false);
});

test('arrival times: 07:45 is on time, 07:46 is late; 12-hour, 24-hour and ISO (UTC to WAT) all parse', () => {
  assert.equal(arrivalToMinutes('07:45 AM'), 465);
  assert.equal(arrivalToMinutes('7:46 AM'), 466);
  assert.equal(arrivalToMinutes('12:05 AM'), 5);
  assert.equal(arrivalToMinutes('01:10 PM'), 13 * 60 + 10);
  assert.equal(arrivalToMinutes('08:15'), 495);
  assert.equal(arrivalToMinutes('2026-11-25T06:30:00Z'), 7 * 60 + 30); // 06:30Z = 07:30 WAT
  assert.equal(arrivalToMinutes('whenever'), null);
  assert.equal(arrivalToMinutes(undefined), null);
});

test('punctuality: counts only PRESENT staff with a readable arrival time, inside the 7-day window', () => {
  const i = empty();
  i.attendanceDays = [
    { dateStr: TODAY, records: [
      { attendanceStatus: 'PRESENT', arrivalTimestamp: '07:30 AM' },
      { attendanceStatus: 'PRESENT', arrivalTimestamp: '07:50 AM' },
      { attendanceStatus: 'PRESENT', arrivalTimestamp: '07:10 AM' },
      { attendanceStatus: 'PRESENT' }, // no arrival time: cannot be judged
      { attendanceStatus: 'ABSENT', arrivalTimestamp: '07:00 AM' },
    ] },
    { dateStr: '2026-11-01', records: [{ attendanceStatus: 'PRESENT', arrivalTimestamp: '09:00 AM' }] }, // outside the window
  ];
  const m = byId(lens(i).director.tiles, 'punctuality');
  assert.equal(m.value, 66.7);
  assert.equal(m.sample, 3);
  assert.equal(m.status, 'MISSED');
  assert.match(m.caption, /2 of 3/);
});

test('punctuality meets the 95% target when it does', () => {
  const i = empty();
  i.attendanceDays = [{ dateStr: TODAY, records: [...Array(19)].map(() => ({ attendanceStatus: 'PRESENT', arrivalTimestamp: '07:20 AM' })).concat([{ attendanceStatus: 'PRESENT', arrivalTimestamp: '08:05 AM' } as any]) }];
  const m = byId(lens(i).director.tiles, 'punctuality');
  assert.equal(m.value, 95);
  assert.equal(m.status, 'MET');
});

test('fee collection is paid / invoiced over invoiced learners only, capped per learner, and judged against 95%', () => {
  const i = empty();
  i.students = [
    { status: 'ACTIVE', invoiceAmount: 100_000, amountPaid: 100_000, balance: 0 },
    { status: 'ACTIVE', invoiceAmount: 100_000, amountPaid: 50_000, balance: 50_000 },
    { status: 'ACTIVE', invoiceAmount: 100_000, amountPaid: 150_000, balance: 0 }, // overpaid: counted as invoice only
    { status: 'ACTIVE', invoiceAmount: 0, amountPaid: 0, balance: 0 }, // no invoice: ignored
    { status: 'GRADUATED', invoiceAmount: 999_999, amountPaid: 0, balance: 999_999 }, // not active: ignored
  ];
  const c = lens(i).chairman;
  const fee = byId(c.tiles, 'fee-collection');
  assert.equal(fee.value, 83.3);
  assert.equal(fee.sample, 3);
  assert.equal(fee.status, 'MISSED');
  assert.equal(byId(c.details, 'outstanding-balance').value, 1);
});

test('money figures are masked (not computed) for roles without financial authority', () => {
  const i = empty();
  i.students = [{ status: 'ACTIVE', invoiceAmount: 100, amountPaid: 100, balance: 0 }];
  i.vouchers = [{ status: 'PENDING', amount: 1_000_000, date: TODAY }];
  const c = lens(i, { financeVisible: false }).chairman;
  for (const m of [byId(c.tiles, 'fee-collection'), byId(c.tiles, 'vouchers-awaiting'), byId(c.details, 'outstanding-balance')]) {
    assert.equal(m.value, null);
    assert.equal(m.status, 'RESTRICTED');
  }
});

test('vouchers: pending count, with the high-capital threshold described in the caption', () => {
  const i = empty();
  i.vouchers = [
    { status: 'PENDING', amount: 10_000, date: '2026-11-20' },
    { status: 'PENDING', amount: 500_000, date: '2026-11-22' },
    { status: 'APPROVED', amount: 2_000_000, date: '2026-11-21' },
  ];
  const m = byId(lens(i).chairman.tiles, 'vouchers-awaiting');
  assert.equal(m.value, 2);
  assert.match(m.caption, /1 at or above ₦500,000/);
});

test('issues resolved: resolved or closed over all issues', () => {
  const i = empty();
  i.issues = [{ status: 'Resolved' }, { status: 'Closed' }, { status: 'In Progress' }, { status: 'Under Review' }];
  const m = byId(lens(i).proprietress.tiles, 'issue-resolution');
  assert.equal(m.value, 50);
  assert.equal(m.sample, 4);
});

test('fleet: distinct vehicles and trips in the last 30 days, pending across all logs; empty store is AWAITING', () => {
  assert.equal(byId(lens(empty()).director.details, 'fleet-vehicles').status, 'AWAITING');
  const i = empty();
  i.fleetLogs = [
    { vehicleAssetCode: 'BUS-01', logType: 'TRIP_RECORD', status: 'APPROVED', timestamp: '2026-11-24T08:00:00Z' },
    { vehicleAssetCode: 'BUS-01', logType: 'FUEL_REQUISITION', status: 'PENDING', timestamp: '2026-11-20T08:00:00Z' },
    { vehicleAssetCode: 'BUS-05', logType: 'MAINTENANCE_LOG', status: 'PENDING', timestamp: '2026-11-10T08:00:00Z' },
    { vehicleAssetCode: 'BUS-09', logType: 'TRIP_RECORD', status: 'APPROVED', timestamp: '2026-09-01T08:00:00Z' }, // too old
  ];
  const d = lens(i).director.details;
  assert.equal(byId(d, 'fleet-vehicles').value, 2);
  assert.equal(byId(d, 'fleet-pending').value, 2);
  assert.equal(byId(d, 'fleet-trips').value, 1);
});

test('metrics with no data source stay AWAITING even when other data exists', () => {
  const i = empty();
  i.students = [{ status: 'ACTIVE', invoiceAmount: 1, amountPaid: 1, balance: 0 }];
  const l = lens(i);
  assert.equal(byId(l.director.tiles, 'observation-coverage').status, 'AWAITING');
  assert.equal(byId(l.director.tiles, 'route-compliance').status, 'AWAITING');
  assert.equal(byId(l.chairman.tiles, 'budget-variance').status, 'AWAITING');
  assert.equal(byId(l.proprietress.tiles, 'clinic-response').status, 'AWAITING');
  assert.ok(l.proprietress.notConnected.some((n) => /Parent satisfaction/.test(n.label)));
});

test('WAT date is used, not UTC: 23:30Z on the 24th is already the 25th in Lokoja', () => {
  assert.equal(watDateString(new Date('2026-11-24T23:30:00Z')), '2026-11-25');
});
