import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { BoardMeeting, BoardAttendanceStatus } from '../shared/boardGovernance.js';
import { INITIAL_BOARD_MEETINGS } from '../src/data/mockBoardMeetings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
// JTIS_BOARD_MEETINGS_FILE lets tests point the store at a temp file.
const BOARD_MEETINGS_FILE = process.env.JTIS_BOARD_MEETINGS_FILE || path.join(DATA_DIR, 'board_meetings_store.json');

function ensureDataDir() {
  const dir = path.dirname(BOARD_MEETINGS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function readBoardMeetings(): BoardMeeting[] {
  ensureDataDir();
  try {
    if (fs.existsSync(BOARD_MEETINGS_FILE)) {
      const raw = fs.readFileSync(BOARD_MEETINGS_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        return data;
      }
    }
  } catch (err) {
    console.warn('Failed reading board meetings store, returning clean empty list:', err);
  }

  writeBoardMeetings([]);
  return [];
}

export function writeBoardMeetings(meetings: BoardMeeting[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(BOARD_MEETINGS_FILE, JSON.stringify(meetings, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write board meetings to disk:', err);
  }
}

// ---------------------------------------------------------------------------------------------
// Governance policy (enforced server-side; the client cannot override it)
// ---------------------------------------------------------------------------------------------
/** Who may ratify minutes (Board decision, Phase 2): the Chairman and the Executive Director. Quorum is still required. */
export const BOARD_RATIFIER_ROLES = ['Chairman', 'Executive Director', 'Executive Director (ED)'] as const;
/** Who may read or work with board dockets (they are marked "Strictly Confidential - Board Only"). */
export const BOARD_ACCESS_ROLES = ['Chairman', 'Executive Director', 'Executive Director (ED)', 'Proprietress', 'Head of School'] as const;

export class BoardGovernanceError extends Error {
  constructor(public code: 'NOT_FOUND' | 'ALREADY_RATIFIED' | 'QUORUM_NOT_MET' | 'ROLE_NOT_AUTHORIZED' | 'MEETING_LOCKED', message: string, public detail?: any) {
    super(message);
  }
}

const PRESENT = new Set(['present_in_person', 'present_virtual']);

/** Quorum = voting members recorded present (in person or virtual) versus the meeting's own quorumRequired. */
export function evaluateQuorum(meeting: BoardMeeting): { present: number; required: number; met: boolean } {
  const required = typeof meeting.quorumRequired === 'number' && meeting.quorumRequired > 0 ? meeting.quorumRequired : 4;
  const present = (meeting.attendance || []).filter((a) => a.isVotingMember && PRESENT.has(a.status)).length;
  return { present, required, met: present >= required };
}

/** Fields only the ratify endpoint may set. */
const SYSTEM_FIELDS: (keyof BoardMeeting)[] = ['id', 'code', 'createdAt', 'updatedAt', 'ratification'];

function stripSystemFields<T extends Partial<BoardMeeting>>(input: T): T {
  const clean: any = { ...(input || {}) };
  for (const f of SYSTEM_FIELDS) delete clean[f];
  if (clean.status === 'Minutes Ratified') delete clean.status; // only ratifyBoardMeeting() may set this
  return clean;
}

export function createBoardMeeting(input: Partial<BoardMeeting>): BoardMeeting {
  const data = stripSystemFields(input);
  const meetings = readBoardMeetings();
  const id = `bm-${Date.now()}`;
  const code = `BM-${new Date().getFullYear()}-${String(meetings.length + 1).padStart(2, '0')}`;

  const newMeeting: BoardMeeting = {
    id,
    code,
    title: data.title || 'Special Executive Board Session',
    meetingType: data.meetingType || 'Regular Board Session',
    date: data.date || new Date().toISOString().split('T')[0],
    startTime: data.startTime || '10:00 AM',
    endTime: data.endTime || '01:00 PM',
    venue: data.venue || 'Executive Boardroom, Senate Block A',
    presidingChair: data.presidingChair || 'Mr. Ajayi J. Bamidele (Chairman)',
    recordingSecretary: data.recordingSecretary || 'Barrister Chidi Nwosu (Board Secretary)',
    status: data.status || 'Scheduled',
    confidentiality: data.confidentiality || 'Strictly Confidential - Board Only',
    quorumRequired: typeof data.quorumRequired === 'number' ? data.quorumRequired : 4,
    attendance: Array.isArray(data.attendance) ? data.attendance : [],
    agenda: Array.isArray(data.agenda) ? data.agenda : [],
    executiveSummary: data.executiveSummary || '',
    minutesBody: data.minutesBody || '',
    resolutions: Array.isArray(data.resolutions) ? data.resolutions : [],
    actionItems: Array.isArray(data.actionItems) ? data.actionItems : [],
    ratification: { isRatified: false },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  meetings.unshift(newMeeting);
  writeBoardMeetings(meetings);
  return newMeeting;
}

export function updateBoardMeeting(id: string, updates: Partial<BoardMeeting>): BoardMeeting | null {
  const meetings = readBoardMeetings();
  const index = meetings.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const clean = stripSystemFields(updates);

  // Ratified minutes are sealed: only action-item progress and archiving remain editable.
  if (meetings[index].ratification?.isRatified) {
    const allowed = new Set(['actionItems', 'status']);
    const blocked = Object.keys(clean).filter((k) => !allowed.has(k));
    if (blocked.length || (clean.status && clean.status !== 'Archived')) {
      throw new BoardGovernanceError('MEETING_LOCKED', 'These minutes are ratified and sealed. Only action items and archiving can still change.', { blocked });
    }
  }

  meetings[index] = {
    ...meetings[index],
    ...clean,
    updatedAt: new Date().toISOString(),
  };

  writeBoardMeetings(meetings);
  return meetings[index];
}

export function updateMemberAttendance(
  meetingId: string,
  memberId: string,
  status: BoardAttendanceStatus,
  notes?: string
): BoardMeeting | null {
  const meetings = readBoardMeetings();
  const meeting = meetings.find((m) => m.id === meetingId);
  if (!meeting) return null;
  if (meeting.ratification?.isRatified) {
    throw new BoardGovernanceError('MEETING_LOCKED', 'Attendance cannot change after the minutes are ratified.');
  }

  const attIndex = meeting.attendance.findIndex((a) => a.memberId === memberId);
  const now = new Date();
  const timeStr = `${String(now.getHours() % 12 || 12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;

  if (attIndex !== -1) {
    meeting.attendance[attIndex] = {
      ...meeting.attendance[attIndex],
      status,
      timeLogged: status.startsWith('present') ? (meeting.attendance[attIndex].timeLogged || timeStr) : undefined,
      notes: notes !== undefined ? notes : meeting.attendance[attIndex].notes,
    };
  }

  meeting.updatedAt = new Date().toISOString();
  writeBoardMeetings(meetings);
  return meeting;
}

export function ratifyBoardMeeting(
  meetingId: string,
  caller: { name: string; role: string },
  digitalSealSeed?: string
): BoardMeeting {
  const role = String(caller?.role || '').trim().toLowerCase();
  if (!BOARD_RATIFIER_ROLES.some((r) => r.toLowerCase() === role)) {
    throw new BoardGovernanceError('ROLE_NOT_AUTHORIZED', `Role "${caller?.role || 'unknown'}" is not authorized to ratify board minutes.`);
  }

  const meetings = readBoardMeetings();
  const meeting = meetings.find((m) => m.id === meetingId);
  if (!meeting) throw new BoardGovernanceError('NOT_FOUND', 'Board meeting not found.');
  if (meeting.ratification?.isRatified) {
    throw new BoardGovernanceError('ALREADY_RATIFIED', 'These minutes are already ratified.');
  }

  const quorum = evaluateQuorum(meeting);
  if (!quorum.met) {
    throw new BoardGovernanceError(
      'QUORUM_NOT_MET',
      `Quorum not met: ${quorum.present} voting member(s) recorded present, ${quorum.required} required.`,
      quorum
    );
  }

  const seed = digitalSealSeed || `${meeting.code}-${meetingId}-${Date.now()}`;
  const sealHash = `SEAL-SHA256-${crypto.createHash('sha256').update(seed).digest('hex').substring(0, 32)}`;
  const taken = new Set(meetings.map((m) => m.ratification?.certificateRef).filter(Boolean));
  let certRef = '';
  do {
    certRef = `GOV-CERT-${new Date().getFullYear()}-${crypto.randomInt(1000, 10000)}`;
  } while (taken.has(certRef));

  meeting.status = 'Minutes Ratified';
  meeting.ratification = {
    isRatified: true,
    // Identity comes from the verified session, never from the request body.
    ratifiedBy: `${caller.name} (${caller.role})`,
    ratifiedDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
    digitalSealHash: sealHash,
    certificateRef: certRef,
  };
  meeting.updatedAt = new Date().toISOString();

  writeBoardMeetings(meetings);
  return meeting;
}
