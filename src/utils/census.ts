/**
 * Attendance census for dashboards that work from the in-session attendance record.
 *
 * Rules: learner and staff totals are the real roster counts. Attendance figures come ONLY from a logged record, and each
 * rate uses the numerator and denominator of that same record (so it can never exceed 100%). With no record the values
 * are null and screens show "—". Nothing is defaulted, masked or estimated.
 */
export interface AttendanceRecordLike {
  studentPresent?: number;
  studentTotal?: number;
  studentLate?: number;
  staffPresent?: number;
  staffTotal?: number;
}

export interface AttendanceCensus {
  learners: number;
  staff: number;
  studentLogged: boolean;
  studentPresent: number | null;
  studentAbsent: number | null;
  studentLate: number | null;
  studentRatePct: number | null;
  staffLogged: boolean;
  staffPresent: number | null;
  staffTotal: number | null;
  staffAbsent: number | null;
  staffRatePct: number | null;
}

const rate = (part: number, whole: number): number => Math.round(Math.min(100, Math.max(0, (part / whole) * 100)) * 10) / 10;

export function resolveAttendanceCensus(rosterLearners: number, rosterStaff: number, record?: AttendanceRecordLike | null): AttendanceCensus {
  const st = Number(record?.studentTotal) || 0;
  const sp = Number(record?.studentPresent) || 0;
  const ft = Number(record?.staffTotal) || 0;
  const fp = Number(record?.staffPresent) || 0;
  const studentLogged = st > 0;
  const staffLogged = ft > 0;
  return {
    learners: rosterLearners,
    staff: rosterStaff,
    studentLogged,
    studentPresent: studentLogged ? Math.min(sp, st) : null,
    studentAbsent: studentLogged ? Math.max(0, st - sp) : null,
    studentLate: studentLogged ? Number(record?.studentLate) || 0 : null,
    studentRatePct: studentLogged ? rate(sp, st) : null,
    staffLogged,
    staffPresent: staffLogged ? Math.min(fp, ft) : null,
    staffTotal: staffLogged ? ft : null,
    staffAbsent: staffLogged ? Math.max(0, ft - fp) : null,
    staffRatePct: staffLogged ? rate(fp, ft) : null,
  };
}

/** "—" when there is no value, otherwise the number. */
export const fmtCount = (n: number | null | undefined): string => (n == null ? '—' : String(n));
export const fmtPct = (n: number | null | undefined): string => (n == null ? '—' : `${n}%`);
