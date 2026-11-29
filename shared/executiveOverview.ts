/**
 * Shape of GET /api/executive/overview, shared by the server (which computes it from the real data stores)
 * and the dashboards (which render it). Rule of the whole feature: a number is either computed from records
 * that exist, or it is null and the screen says "No records synced yet". Nothing is estimated or defaulted.
 */
export type MetricUnit = 'percent' | 'count';
export type MetricStatus =
  | 'MET' // has a target and meets it
  | 'MISSED' // has a target and misses it
  | 'INFO' // real figure with no target to judge against
  | 'AWAITING' // no records (or no data source connected yet)
  | 'RESTRICTED'; // exists, but this role may not see it

export interface OverviewMetric {
  id: string;
  label: string;
  /** null when there is nothing to compute from. Never a placeholder number. */
  value: number | null;
  unit: MetricUnit;
  status: MetricStatus;
  /** Plain-language target, e.g. "95% or higher". Absent when there is no target. */
  target?: string;
  /** One sentence: what the number is based on (records counted, date), or why it is empty. */
  caption: string;
  /** How it is calculated, for the drill-down. */
  equation: string;
  /** Records behind the figure. 0 when awaiting. */
  sample: number;
  /** Date (YYYY-MM-DD, WAT) of the newest record used. */
  asOf: string | null;
  /** Which store it is read from. */
  source: string;
}

export interface NotConnected {
  label: string;
  reason: string;
}

export interface LensOverview {
  tiles: OverviewMetric[];
  details: OverviewMetric[];
  notConnected: NotConnected[];
}

export interface AttendanceSnapshot {
  date: string;
  isToday: boolean;
  present: number;
  expected: number;
  ratePct: number;
  /** present exceeded expected in the source record; the rate was capped at 100 and should be checked. */
  inconsistent: boolean;
}

export interface StudentAttendanceSnapshot {
  date: string;
  isToday: boolean;
  /** Average of the attendance rates in that day's reports. */
  ratePct: number;
  reportCount: number;
}

export interface CensusOverview {
  enrolledLearners: number | null;
  activeStaff: number | null;
  staffAttendance: AttendanceSnapshot | null;
  studentAttendance: StudentAttendanceSnapshot | null;
}

export interface ExecutiveOverview {
  generatedAt: string;
  dateWAT: string;
  census: CensusOverview;
  lenses: {
    director: LensOverview;
    chairman: LensOverview;
    proprietress: LensOverview;
  };
}
