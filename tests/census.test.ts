import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveAttendanceCensus, fmtCount, fmtPct } from '../src/utils/census';
import { buildExecutiveBriefing } from '../src/utils/executiveBriefingGenerator';

test('no attendance record: nothing is invented (no 98%, no 298 present, no 0.966 x staff)', () => {
  const c = resolveAttendanceCensus(301, 63, undefined);
  assert.deepEqual([c.learners, c.staff], [301, 63]);
  assert.equal(c.studentLogged, false);
  assert.equal(c.studentRatePct, null);
  assert.equal(c.studentPresent, null);
  assert.equal(c.staffRatePct, null);
  assert.equal(c.staffPresent, null);
  assert.equal(fmtPct(c.studentRatePct), '—');
  assert.equal(fmtCount(c.staffPresent), '—');
});

test('the old bug: 84 present against a record of 87 can never exceed 100%, whatever the roster says', () => {
  const c = resolveAttendanceCensus(301, 63, { staffPresent: 84, staffTotal: 87, studentPresent: 298, studentTotal: 301, studentLate: 3 });
  assert.equal(c.staffRatePct, 96.6);
  assert.equal(c.studentRatePct, 99);
  assert.equal(c.studentAbsent, 3);
  assert.ok((c.staffRatePct as number) <= 100);
});

test('a record that lists more present than total is capped, not reported as >100%', () => {
  const c = resolveAttendanceCensus(301, 63, { staffPresent: 90, staffTotal: 63, studentPresent: 400, studentTotal: 301 });
  assert.equal(c.staffRatePct, 100);
  assert.equal(c.staffPresent, 63);
  assert.equal(c.studentRatePct, 100);
  assert.equal(c.studentPresent, 301);
});

const text = (segs: ReturnType<typeof buildExecutiveBriefing>) => segs.map((s) => s.text).join('');

test('briefing on an empty database says what is missing and contains no percentages', () => {
  const t = text(buildExecutiveBriefing({ dateStr: '2026-11-25', census: { enrolledLearners: null, activeStaff: null, staffAttendance: null, studentAttendance: null } }));
  assert.match(t, /rosters are empty/);
  assert.match(t, /No student attendance has been reported yet/);
  assert.match(t, /No staff roster has been logged yet/);
  assert.doesNotMatch(t, /%/);
  assert.doesNotMatch(t, /verified/i);
});

test('briefing uses the real figures and flags stale days; staff rate is present of scheduled', () => {
  const t = text(buildExecutiveBriefing({
    dateStr: '2026-11-25',
    census: {
      enrolledLearners: 301, activeStaff: 63,
      studentAttendance: { date: '2026-11-18', isToday: false, ratePct: 98, reportCount: 2 },
      staffAttendance: { date: '2026-11-25', isToday: true, present: 58, expected: 62, ratePct: 93.5, inconsistent: false },
    },
    retentionPct: null, reportsReceived: 13, resolvedIssuesCount: 0, pendingIssuesCount: 2, criticalIssuesCount: 0,
  }));
  assert.match(t, /301 active learners and 63 active staff/);
  assert.match(t, /98\.0%/);
  assert.match(t, /No student attendance has been reported for today yet/);
  assert.match(t, /58 of 62 scheduled staff \(93\.5%\) today/);
  assert.doesNotMatch(t, /retention/i, 'no retention sentence without a computed figure');
  assert.doesNotMatch(t, /projected|baseline/i);
  assert.match(t, /No high-priority matters are open/);
});

test('briefing warns when the staff record is inconsistent', () => {
  const segs = buildExecutiveBriefing({
    dateStr: '2026-11-25',
    census: { enrolledLearners: 301, activeStaff: 63, studentAttendance: null, staffAttendance: { date: '2026-11-25', isToday: true, present: 63, expected: 63, ratePct: 100, inconsistent: true } },
  });
  assert.ok(segs.some((s) => s.tone === 'warn' && /capped at 100%/.test(s.text)));
});
