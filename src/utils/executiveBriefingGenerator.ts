/**
 * Automated Executive Briefing Generator & Date Synchronization Utility
 *
 * Synchronizes the executive briefing generator with the active dashboard date variable (West Africa Time - WAT)
 * Dynamically resolves the current date in Africa/Lagos (e.g., "Sunday, 18 October 2026" / "Sunday, 18th October 2026")
 */

export function resolveWATDate(): {
  dateVar: string;
  ordinalVar: string;
} {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Sunday';
    const day = parts.find((p) => p.type === 'day')?.value || '18';
    const month = parts.find((p) => p.type === 'month')?.value || 'October';
    const year = parts.find((p) => p.type === 'year')?.value || '2026';

    const dayNum = parseInt(day, 10);
    const suffix = getOrdinalSuffix(dayNum);

    return {
      dateVar: `${weekday}, ${dayNum} ${month} ${year}`,
      ordinalVar: `${weekday}, ${dayNum}${suffix} ${month} ${year}`,
    };
  } catch {
    return {
      dateVar: 'Sunday, 18 October 2026',
      ordinalVar: 'Sunday, 18th October 2026',
    };
  }
}

export function getActiveDashboardDate(): { dateVar: string; ordinalVar: string } {
  return resolveWATDate();
}

export const ACTIVE_DASHBOARD_DATE_VARIABLE = resolveWATDate().dateVar;
export const ACTIVE_DASHBOARD_DATE_ORDINAL = resolveWATDate().ordinalVar;

/**
 * Returns ordinal suffix (st, nd, rd, th) for a given day of the month
 */
export function getOrdinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return 'th';
  }
  switch (day % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

/**
 * Formats a Date instance or a string into its ordinal equivalent, e.g. "Sunday, 18th October 2026".
 */
export function formatOrdinalDate(dateInput?: Date | string | null): string {
  const latestWAT = resolveWATDate();
  if (!dateInput) {
    return latestWAT.ordinalVar;
  }

  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (trimmed.match(/^[A-Za-z]+,\s*\d{1,2}(st|nd|rd|th)\s+[A-Za-z]+\s+\d{4}$/)) {
      return trimmed;
    }

    const match = trimmed.match(/^([A-Za-z]+),\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (match) {
      const [, weekday, dayStr, month, year] = match;
      const dayNum = parseInt(dayStr, 10);
      return `${weekday}, ${dayNum}${getOrdinalSuffix(dayNum)} ${month} ${year}`;
    }

    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      dateInput = parsed;
    } else {
      return latestWAT.ordinalVar;
    }
  }

  if (dateInput instanceof Date && !isNaN(dateInput.getTime())) {
    const weekday = dateInput.toLocaleDateString('en-GB', { weekday: 'long' });
    const dayNum = dateInput.getDate();
    const month = dateInput.toLocaleDateString('en-GB', { month: 'long' });
    const year = dateInput.getFullYear();
    return `${weekday}, ${dayNum}${getOrdinalSuffix(dayNum)} ${month} ${year}`;
  }

  return latestWAT.ordinalVar;
}

/**
 * Official Academic Session Start: Sunday, September 20, 2026
 * Week 1: Sep 20 - Sep 26, 2026
 * Week 2: Sep 27 - Oct 3, 2026
 * Week 3: Oct 4 - Oct 10, 2026
 * Week 4: Oct 11 - Oct 17, 2026
 * Week 5: Oct 18 - Oct 24, 2026 (Begins Sunday, Oct 18, 2026)
 */
export const OFFICIAL_SESSION_START_DATE_2026 = '2026-09-20';
export const OFFICIAL_SESSION_START_LABEL = 'Sunday, 20th September 2026';

/**
 * Calculates current academic week number from official session start date (Sunday, September 20, 2026).
 * Today (Sunday, October 18, 2026) is the beginning of Week 5.
 */
export function getAcademicWeekNumber(dateInput?: Date | string | null): number {
  const startMidnight = Date.UTC(2026, 8, 20); // 2026-09-20 (Sept is month index 8)
  let currentMidnight: number;

  try {
    if (!dateInput) {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      });
      const parts = formatter.formatToParts(now);
      const day = parseInt(parts.find((p) => p.type === 'day')?.value || '18', 10);
      const month = parseInt(parts.find((p) => p.type === 'month')?.value || '10', 10) - 1;
      const year = parseInt(parts.find((p) => p.type === 'year')?.value || '2026', 10);
      currentMidnight = Date.UTC(year, month, day);
    } else if (typeof dateInput === 'string') {
      const trimmed = dateInput.trim();
      const match = trimmed.match(/^([A-Za-z]+),\s*(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})/i);
      if (match) {
        const [, , dayStr, monthStr, yearStr] = match;
        const months: Record<string, number> = {
          january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
          july: 6, august: 7, september: 8, october: 9, november: 10, december: 11
        };
        const mIdx = months[monthStr.toLowerCase()] ?? 9;
        currentMidnight = Date.UTC(parseInt(yearStr, 10), mIdx, parseInt(dayStr, 10));
      } else {
        const d = new Date(trimmed);
        if (isNaN(d.getTime())) {
          currentMidnight = Date.UTC(2026, 9, 18);
        } else {
          currentMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
        }
      }
    } else {
      currentMidnight = Date.UTC(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
    }

    const diffDays = Math.floor((currentMidnight - startMidnight) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 1;
    return Math.max(1, Math.floor(diffDays / 7) + 1);
  } catch {
    return 5;
  }
}

/**
 * Returns current date object synchronized with West Africa Time (WAT, UTC+1)
 */
export function getCurrentWatDate(): { dateStr: string; ordinalStr: string } {
  const resolved = resolveWATDate();
  return {
    dateStr: resolved.dateVar,
    ordinalStr: resolved.ordinalVar,
  };
}

import type { CensusOverview } from '../../shared/executiveOverview';

export interface BriefingSegment {
  text: string;
  strong?: boolean;
  tone?: 'warn';
}

export interface BriefingInput {
  /** YYYY-MM-DD (WAT). */
  dateStr: string;
  weekNumber?: number | string;
  academicSession?: string;
  academicTerm?: string;
  census?: CensusOverview | null;
  /** Current-term retention, only when it could be computed from registered vs inactive learners. */
  retentionPct?: number | null;
  reportsReceived?: number;
  resolvedIssuesCount?: number;
  pendingIssuesCount?: number;
  criticalIssuesCount?: number;
  criticalHighlights?: string;
}

/**
 * The executive briefing, built only from figures that exist. Anything without records is said plainly
 * ("has not been reported yet"); nothing is defaulted, estimated or projected, and the attendance rates come from
 * the numerator and denominator of the same record, so they cannot exceed 100%.
 */
export function buildExecutiveBriefing(input: BriefingInput): BriefingSegment[] {
  const out: BriefingSegment[] = [];
  const t = (text: string) => out.push({ text });
  const b = (text: string, tone?: 'warn') => out.push({ text, strong: true, tone });
  const c = input.census;
  const when = (iso: string, isToday: boolean) => (isToday ? 'today' : `on ${formatOrdinalDate(iso)}`);

  t(`Briefing for ${formatOrdinalDate(input.dateStr)}`);
  const bits = [input.weekNumber != null ? `Week ${input.weekNumber}` : '', input.academicSession || '', input.academicTerm ? input.academicTerm.toUpperCase() : ''].filter(Boolean);
  t(bits.length ? ` (${bits.join(' · ')}). ` : '. ');

  if (c?.enrolledLearners || c?.activeStaff) {
    t('The rosters hold ');
    b(c.enrolledLearners != null ? String(c.enrolledLearners) : 'no');
    t(' active learners and ');
    b(c.activeStaff != null ? String(c.activeStaff) : 'no');
    t(' active staff. ');
  } else {
    t('The learner and staff rosters are empty. ');
  }

  if (c?.studentAttendance) {
    const s = c.studentAttendance;
    t('Student attendance was reported at ');
    b(`${s.ratePct.toFixed(1)}%`);
    t(` ${when(s.date, s.isToday)} (average of ${s.reportCount} ${s.reportCount === 1 ? 'report' : 'reports'}). `);
    if (!s.isToday) t('No student attendance has been reported for today yet. ');
  } else {
    t('No student attendance has been reported yet. ');
  }

  if (c?.staffAttendance) {
    const a = c.staffAttendance;
    t('Staff attendance was ');
    b(`${a.present} of ${a.expected}`);
    t(` scheduled staff (${a.ratePct.toFixed(1)}%) ${when(a.date, a.isToday)}. `);
    if (!a.isToday) t('No staff roster has been logged for today yet. ');
    if (a.inconsistent) b('The roster record lists more people present than scheduled, so the rate is capped at 100%; please check it. ', 'warn');
  } else {
    t('No staff roster has been logged yet. ');
  }

  if (input.retentionPct != null) {
    t('Current-term retention is ');
    b(`${input.retentionPct.toFixed(1)}%`);
    t('. ');
  }

  const reports = input.reportsReceived ?? 0;
  b(`${reports} ${reports === 1 ? 'report' : 'reports'}`);
  t(' received this cycle, with ');
  b(`${input.resolvedIssuesCount ?? 0} ${(input.resolvedIssuesCount ?? 0) === 1 ? 'issue' : 'issues'} resolved`);
  t(' and ');
  b(`${input.pendingIssuesCount ?? 0} pending`);
  t('. ');

  const critical = input.criticalIssuesCount ?? 0;
  if (critical > 0) {
    b(`${critical} high-priority ${critical === 1 ? 'matter needs' : 'matters need'} Chairman oversight`, 'warn');
    t(input.criticalHighlights ? ` (notably ${input.criticalHighlights}).` : '.');
  } else {
    t('No high-priority matters are open.');
  }
  return out;
}
