import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { BoardMeeting, BoardAttendanceStatus } from '../src/types/boardGovernance';
import { INITIAL_BOARD_MEETINGS } from '../src/data/mockBoardMeetings';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const BOARD_MEETINGS_FILE = path.join(DATA_DIR, 'board_meetings_store.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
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

export function createBoardMeeting(data: Partial<BoardMeeting>): BoardMeeting {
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
    ratification: data.ratification || { isRatified: false },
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

  meetings[index] = {
    ...meetings[index],
    ...updates,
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
  ratifiedBy: string,
  digitalSealSeed?: string
): BoardMeeting | null {
  const meetings = readBoardMeetings();
  const meeting = meetings.find((m) => m.id === meetingId);
  if (!meeting) return null;

  const seed = digitalSealSeed || `${meeting.code}-${meetingId}-${Date.now()}`;
  const sealHash = `SEAL-SHA256-${crypto.createHash('sha256').update(seed).digest('hex').substring(0, 32)}`;
  const certRef = `GOV-CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  meeting.status = 'Minutes Ratified';
  meeting.ratification = {
    isRatified: true,
    ratifiedBy: ratifiedBy || 'Mr. Ajayi J. Bamidele (Chairman of the Board)',
    ratifiedDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
    digitalSealHash: sealHash,
    certificateRef: certRef,
  };
  meeting.updatedAt = new Date().toISOString();

  writeBoardMeetings(meetings);
  return meeting;
}
