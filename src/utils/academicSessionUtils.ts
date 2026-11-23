import { AcademicTerm } from '../types';

export const ACTIVE_ACADEMIC_SESSION = 'Session 2026/2027';
export const ACTIVE_ACADEMIC_TERM: AcademicTerm = 'First Term';
export const ACTIVE_COMBINED_SESSION_VARIABLE = 'Session 2026/2027 - FIRST TERM';

/**
 * Normalizes an academic session string into canonical "Session YYYY/YYYY" format.
 * Examples:
 * - "2026/2027 Session" -> "Session 2026/2027"
 * - "2026/2027" -> "Session 2026/2027"
 * - "Session 2026/2027 - FIRST TERM" -> "Session 2026/2027"
 */
export function normalizeAcademicSession(raw?: string | null): string {
  if (!raw) return ACTIVE_ACADEMIC_SESSION;
  const clean = String(raw).trim();
  const match = clean.match(/(\d{4})\s*[\/\-]\s*(\d{4})/);
  if (match) {
    return `Session ${match[1]}/${match[2]}`;
  }
  return clean.startsWith('Session ') ? clean : `Session ${clean}`;
}

/**
 * Normalizes an academic term string into canonical AcademicTerm ('First Term' | 'Second Term' | 'Third Term').
 */
export function normalizeAcademicTerm(raw?: string | null): AcademicTerm {
  if (!raw) return ACTIVE_ACADEMIC_TERM;
  const norm = String(raw).toUpperCase().trim();
  if (norm.includes('2ND') || norm.includes('SECOND') || norm.includes('TERM 2')) {
    return 'Second Term';
  }
  if (norm.includes('3RD') || norm.includes('THIRD') || norm.includes('TERM 3')) {
    return 'Third Term';
  }
  return 'First Term';
}

/**
 * Parses and maps arbitrary session and term strings into canonical session, term, and combined dashboard label.
 */
export function parseSessionAndTerm(rawSession?: string | null, rawTerm?: string | null): {
  session: string;
  term: AcademicTerm;
  combinedLabel: string;
} {
  let sessionStr = rawSession || '';
  let termStr = rawTerm || '';

  if (sessionStr.includes(' - ') || sessionStr.includes(' · ') || sessionStr.toUpperCase().includes('TERM')) {
    const parts = sessionStr.split(/[\-\·]/).map((s) => s.trim());
    if (parts.length >= 2) {
      sessionStr = parts[0];
      if (!termStr) termStr = parts[1];
    }
  }

  const session = normalizeAcademicSession(sessionStr);
  const term = normalizeAcademicTerm(termStr);
  return {
    session,
    term,
    combinedLabel: `${session} - ${term.toUpperCase()}`,
  };
}

/**
 * Evaluates whether a given student or record's academicSession and academicTerm map
 * to the active target session and term variables.
 */
export function matchesSessionAndTerm(
  itemSession?: string | null,
  itemTerm?: string | null,
  targetSession: string = ACTIVE_ACADEMIC_SESSION,
  targetTerm: string = ACTIVE_ACADEMIC_TERM
): boolean {
  if (!itemSession && !itemTerm) return true;
  const normItemSession = normalizeAcademicSession(itemSession);
  const normTargetSession = normalizeAcademicSession(targetSession);
  const normItemTerm = normalizeAcademicTerm(itemTerm);
  const normTargetTerm = normalizeAcademicTerm(targetTerm);

  const sessionMatch = !itemSession || normItemSession === normTargetSession;
  const termMatch = !itemTerm || normItemTerm === normTargetTerm;
  return sessionMatch && termMatch;
}
