export type BoardMeetingStatus =
  | 'Scheduled'
  | 'In Session'
  | 'Adjourned'
  | 'Minutes Ratified'
  | 'Archived';

export type BoardMeetingType =
  | 'Regular Board Session'
  | 'Emergency Executive Session'
  | 'Audit & Risk Committee'
  | 'Annual Strategic Retreat'
  | 'Academic Governance Council';

export type BoardConfidentiality =
  | 'Strictly Confidential - Board Only'
  | 'Executive Oversight & Council'
  | 'Institutional Archive';

export type BoardAttendanceStatus =
  | 'present_in_person'
  | 'present_virtual'
  | 'apology_excused'
  | 'absent_unexcused';

export interface BoardMember {
  id: string;
  name: string;
  title: string;
  role: string;
  email: string;
  phone: string;
  isVotingMember: boolean;
  avatarColor: string;
}

export interface BoardAttendanceRecord {
  memberId: string;
  memberName: string;
  title: string;
  isVotingMember: boolean;
  status: BoardAttendanceStatus;
  timeLogged?: string;
  notes?: string;
}

export interface BoardAgendaItem {
  id: string;
  itemNumber: number;
  title: string;
  category:
    | 'Strategic Review'
    | 'Financial & Budget'
    | 'Academic & Quality'
    | 'Compliance & Risk'
    | 'Executive Matters'
    | 'Any Other Business';
  presenter: string;
  allocatedMinutes: number;
  docketSummary: string;
  deliberationNotes?: string;
}

export interface BoardResolution {
  id: string;
  code: string; // e.g. RES-2026/04-01
  title: string;
  motionMovedBy: string;
  motionSecondedBy: string;
  outcome: 'Unanimous Approval' | 'Passed by Majority' | 'Deferred for Audit' | 'Rejected';
  voteBreakdown: {
    yes: number;
    no: number;
    abstain: number;
  };
  mandateText: string;
  accountableExecutive: string;
  implementationDeadline: string;
}

export interface BoardActionItem {
  id: string;
  task: string;
  assignedTo: string;
  deadline: string;
  priority: 'Critical' | 'High' | 'Normal';
  status: 'Pending' | 'In Progress' | 'Completed';
  progressNotes?: string;
}

export interface BoardMeetingRatification {
  isRatified: boolean;
  ratifiedBy?: string;
  ratifiedDate?: string;
  digitalSealHash?: string;
  certificateRef?: string;
}

export interface BoardMeeting {
  id: string;
  code: string; // e.g. "BM-2026-Q2-01"
  title: string;
  meetingType: BoardMeetingType;
  date: string; // YYYY-MM-DD
  startTime: string; // "10:00 AM"
  endTime: string; // "01:30 PM"
  venue: string;
  presidingChair: string;
  recordingSecretary: string;
  status: BoardMeetingStatus;
  confidentiality: BoardConfidentiality;
  quorumRequired: number; // e.g. 5
  attendance: BoardAttendanceRecord[];
  agenda: BoardAgendaItem[];
  executiveSummary: string;
  minutesBody: string;
  resolutions: BoardResolution[];
  actionItems: BoardActionItem[];
  ratification: BoardMeetingRatification;
  createdAt: string;
  updatedAt: string;
}

export const OFFICIAL_BOARD_MEMBERS: BoardMember[] = [
  {
    id: 'bm-chairman',
    name: 'Mr. Ajayi J. Bamidele',
    title: 'Chairman, Board of Governors',
    role: 'Board Chairman',
    email: 'chairman@julitola.edu.ng',
    phone: '+234 803 200 1199',
    isVotingMember: true,
    avatarColor: 'bg-purple-700 text-white',
  },
  {
    id: 'bm-proprietress',
    name: 'Mrs. Grace T. Bamidele',
    title: 'Proprietress & Co-Founder',
    role: 'Apex Proprietress',
    email: 'proprietress@julitola.edu.ng',
    phone: '+234 803 331 9922',
    isVotingMember: true,
    avatarColor: 'bg-amber-600 text-white',
  },
  {
    id: 'bm-ed',
    name: 'Engr. Oluwaseun Bamidele',
    title: 'Executive Director & Chief Operating Trustee',
    role: 'Executive Director',
    email: 'ed@julitola.edu.ng',
    phone: '+234 802 110 4455',
    isVotingMember: true,
    avatarColor: 'bg-indigo-700 text-white',
  },
  {
    id: 'bm-sec',
    name: 'Barrister Chidi Nwosu',
    title: 'Legal Counsel & Board Secretary',
    role: 'Board Secretary',
    email: 'secretary@julitola.edu.ng',
    phone: '+234 803 555 7711',
    isVotingMember: true,
    avatarColor: 'bg-slate-700 text-white',
  },
  {
    id: 'bm-audit',
    name: 'Alhaji Ibrahim Sanusi',
    title: 'Chair, Board Audit, Finance & Risk Committee',
    role: 'Independent Governor',
    email: 'audit.chair@julitola.edu.ng',
    phone: '+234 803 988 2211',
    isVotingMember: true,
    avatarColor: 'bg-emerald-700 text-white',
  },
  {
    id: 'bm-academic',
    name: 'Prof. (Mrs.) Ngozi Okafor',
    title: 'Chair, Academic Standards & Quality Committee',
    role: 'Non-Executive Governor',
    email: 'academic.governance@julitola.edu.ng',
    phone: '+234 802 443 8899',
    isVotingMember: true,
    avatarColor: 'bg-teal-700 text-white',
  },
  {
    id: 'bm-hos',
    name: 'Mrs. Funke Balogun',
    title: 'Head of School / Chief Academic Officer (In Attendance)',
    role: 'Head of School (Officer)',
    email: 'hos@julitola.edu.ng',
    phone: '+234 803 440 2211',
    isVotingMember: false,
    avatarColor: 'bg-blue-700 text-white',
  },
  {
    id: 'bm-cfo',
    name: 'Mr. Babatunde Raji',
    title: 'Chief Financial Officer & Bursar (In Attendance)',
    role: 'Bursar & Finance Lead (Officer)',
    email: 'bursar@julitola.edu.ng',
    phone: '+234 805 771 9900',
    isVotingMember: false,
    avatarColor: 'bg-rose-700 text-white',
  },
];
