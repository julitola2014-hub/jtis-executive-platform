/**
 * 60-Minute Data Integrity Governance Utility
 * 
 * Enforces strict timestamp restrictions on transactional records:
 * Vouchers, Fleet Fuel Logs, and Financial Transaction Entries.
 * 
 * Editing remains active for exactly 1 hour (60 minutes) post-submission.
 * Once 60 minutes pass, the record is permanently locked to preserve audit integrity
 * and prevent retrospective ledger tampering.
 */

export const DATA_INTEGRITY_WINDOW_MINUTES = 60;
export const DATA_INTEGRITY_WINDOW_MS = DATA_INTEGRITY_WINDOW_MINUTES * 60 * 1000;

export interface IntegrityWindowStatus {
  isEditable: boolean;
  isLocked: boolean;
  minutesRemaining: number;
  secondsRemaining: number;
  formattedTimeRemaining: string;
  elapsedMinutes: number;
  createdDate: Date;
  submissionTimeString: string;
}

export function checkIntegrityWindow(createdAtStr?: string | number): IntegrityWindowStatus {
  if (!createdAtStr) {
    // If no timestamp, default to locked to preserve audit integrity
    return {
      isEditable: false,
      isLocked: true,
      minutesRemaining: 0,
      secondsRemaining: 0,
      formattedTimeRemaining: 'Locked',
      elapsedMinutes: 999,
      createdDate: new Date(0),
      submissionTimeString: 'Historical Record',
    };
  }

  let createdTimestamp: number;
  if (typeof createdAtStr === 'number') {
    createdTimestamp = createdAtStr;
  } else {
    // Parse ISO string or date string
    const parsed = new Date(createdAtStr).getTime();
    createdTimestamp = isNaN(parsed) ? Date.now() - (75 * 60 * 1000) : parsed;
  }

  const now = Date.now();
  const elapsedMs = Math.max(0, now - createdTimestamp);
  const remainingMs = DATA_INTEGRITY_WINDOW_MS - elapsedMs;

  const createdDate = new Date(createdTimestamp);
  const submissionTimeString = createdDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  if (remainingMs <= 0) {
    const elapsedMins = Math.floor(elapsedMs / 60000);
    return {
      isEditable: false,
      isLocked: true,
      minutesRemaining: 0,
      secondsRemaining: 0,
      formattedTimeRemaining: 'Locked (60m Window Expired)',
      elapsedMinutes: elapsedMins,
      createdDate,
      submissionTimeString,
    };
  }

  const minutesRemaining = Math.floor(remainingMs / 60000);
  const secondsRemaining = Math.floor((remainingMs % 60000) / 1000);
  const formattedTimeRemaining = `${minutesRemaining}m ${secondsRemaining.toString().padStart(2, '0')}s remaining`;

  return {
    isEditable: true,
    isLocked: false,
    minutesRemaining,
    secondsRemaining,
    formattedTimeRemaining,
    elapsedMinutes: Math.floor(elapsedMs / 60000),
    createdDate,
    submissionTimeString,
  };
}

let uniqueSequenceCounter = 0;

/**
 * Generates an unconditionally unique ID combining prefix, timestamp, monotonic sequence, and random entropy.
 * Prevents key collisions in React render trees even during rapid synchronous batch dispatches.
 */
export function generateUniqueId(prefix: string = 'id'): string {
  uniqueSequenceCounter += 1;
  return `${prefix}-${Date.now()}-${uniqueSequenceCounter}-${Math.random().toString(36).substring(2, 8)}`;
}
