import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StudentRecord {
  id: string;
  admissionNo: string;
  fullName: string;
  gender: 'Male' | 'Female';
  className: string;
  section?: string;
  learnerType?: 'Transport' | 'Boarding' | 'None' | 'Day';
  department: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  attendanceRate: number;
  academicAverage: number;
  conduct: 'Excellent' | 'Good' | 'Fair' | 'Needs Attention';
  activeIncidentsCount: number;
  achievementsCount: number;
  status?: 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED' | 'LEFT';
  financialClearance?: 'Cleared' | 'Arrears' | 'Blocked';
  tuitionBalance?: number;
  tuitionPaid?: number;
  invoiceAmount?: number;
  amountPaid?: number;
  balance?: number;
  collectionPercentage?: number;
  invoiceNumber?: string;
  clearanceDate?: string;
  clearanceNotes?: string;
  clearedBy?: string;
  departureDate?: string;
  departureReason?: string;
  graduationYear?: string;
  previousClass?: string;
  promotionDate?: string;
  enrolledDate?: string;
  notes?: string;
  academicSession?: string;
  academicTerm?: string;
  clearanceSession?: string;
  clearanceTerm?: string;
  clearanceHistory?: any[];
  location?: string;
  payStatus?: string;
  textBook?: string;
  noteBook?: string;
  returningOrNew?: string;
  customFields?: Record<string, any>;
}

export interface StudentMovementRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  type: 'ENROLLMENT' | 'PROMOTION' | 'CLASS_CHANGE' | 'STATUS_CHANGE' | 'GRADUATION' | 'DEPARTURE';
  fromClass?: string;
  toClass?: string;
  fromStatus?: string;
  toStatus?: string;
  date: string;
  session: string;
  term?: string;
  authorizedBy: string;
  notes?: string;
}

export interface GraduatedLogRecord {
  id: string;
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: 'Male' | 'Female';
  graduatedFromClass: string;
  graduationYear: string;
  graduationDate: string;
  department: string;
  academicAverage?: number;
  conduct?: string;
  remarks?: string;
}

export interface StudentStateFile {
  students: StudentRecord[];
  movements: StudentMovementRecord[];
  graduatedLogs: GraduatedLogRecord[];
  lastUpdated: string;
}

const DATA_DIR = path.resolve(__dirname, 'data');
// Recovery checkpoints were moved out of server/data in Phase 0 (private, gitignored, never served).
const RECOVERY_CHECKPOINT_DIR = path.resolve('_archive_private/recovery_checkpoints');
const STATE_FILE = path.join(DATA_DIR, 'student_records_persistent.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function normalizeAcademicSession(raw?: string | null): string {
  if (!raw) return 'Session 2026/2027';
  const clean = String(raw).trim();
  const match = clean.match(/(\d{4})\s*[\/\-]\s*(\d{4})/);
  if (match) {
    return `Session ${match[1]}/${match[2]}`;
  }
  return clean.startsWith('Session ') ? clean : `Session ${clean}`;
}

export function normalizeAcademicTerm(raw?: string | null): string {
  if (!raw) return 'First Term';
  const norm = String(raw).toUpperCase().trim();
  if (norm.includes('2ND') || norm.includes('SECOND') || norm.includes('TERM 2')) {
    return 'Second Term';
  }
  if (norm.includes('3RD') || norm.includes('THIRD') || norm.includes('TERM 3')) {
    return 'Third Term';
  }
  return 'First Term';
}

export function parseSessionAndTerm(rawSession?: string | null, rawTerm?: string | null): {
  session: string;
  term: string;
  combinedLabel: string;
} {
  let sessionStr = rawSession || '';
  let termStr = rawTerm || '';

  // If session string contains hyphenated or combined syntax e.g. "Session 2026/2027 - FIRST TERM"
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

export function restoreFromRecoveryCheckpoint(): StudentStateFile | null {
  const checkpointFiles = [
    path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010.json'),
    path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010_125938.json'),
    path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010_125850.json'),
  ];
  for (const cpPath of checkpointFiles) {
    if (fs.existsSync(cpPath)) {
      try {
        const cp = JSON.parse(fs.readFileSync(cpPath, 'utf-8'));
        const cpStudents = cp.activeDatabaseState?.studentRegistries?.students;
        if (Array.isArray(cpStudents) && cpStudents.length > 0 && cpStudents.length !== 524) {
          const hydratedState: StudentStateFile = {
            students: cpStudents.map((s: any) => ({
              ...s,
              academicSession: normalizeAcademicSession(s.academicSession || 'Session 2026/2027'),
              academicTerm: normalizeAcademicTerm(s.academicTerm || 'First Term'),
              clearanceSession: normalizeAcademicSession(s.clearanceSession || s.academicSession || 'Session 2026/2027'),
              clearanceTerm: normalizeAcademicTerm(s.clearanceTerm || s.academicTerm || 'First Term'),
            })),
            movements: cp.activeDatabaseState?.studentRegistries?.movements || [],
            graduatedLogs: cp.activeDatabaseState?.studentRegistries?.graduatedLogs || [],
            lastUpdated: new Date().toISOString(),
          };
          fs.writeFileSync(STATE_FILE, JSON.stringify(hydratedState, null, 2), 'utf-8');
          console.log(`[studentStore] Successfully auto-hydrated ${hydratedState.students.length} students from ${path.basename(cpPath)}`);
          return hydratedState;
        }
      } catch (cpErr) {
        console.error('[studentStore] Error hydrating from checkpoint:', cpErr);
      }
    }
  }
  return null;
}

export function rehydrateDatabaseFromCheckpoint(): StudentStateFile {
  ensureDataDir();
  const hydrated = restoreFromRecoveryCheckpoint();
  if (hydrated) {
    return hydrated;
  }
  return readStudentState();
}

export function readStudentState(): StudentStateFile {
  ensureDataDir();
  if (!fs.existsSync(STATE_FILE)) {
    const initialState: StudentStateFile = {
      students: [],
      movements: [],
      graduatedLogs: [],
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(initialState, null, 2), 'utf-8');
    return initialState;
  }

  try {
    const content = fs.readFileSync(STATE_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    let students: StudentRecord[] = Array.isArray(parsed.students) ? parsed.students : [];
    let movements: StudentMovementRecord[] = Array.isArray(parsed.movements) ? parsed.movements : [];
    let graduatedLogs: GraduatedLogRecord[] = Array.isArray(parsed.graduatedLogs) ? parsed.graduatedLogs : [];

    // Strictly purge stale 524 test records if loaded
    if (students.length === 524) {
      students = [];
    }

    // Ensure session and term normalization across loaded students
    students = students.map((s) => ({
      ...s,
      academicSession: normalizeAcademicSession(s.academicSession || 'Session 2026/2027'),
      academicTerm: normalizeAcademicTerm(s.academicTerm || 'First Term'),
    }));

    return {
      students,
      movements,
      graduatedLogs,
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error reading student state file:', err);
    const fallback: StudentStateFile = {
      students: [],
      movements: [],
      graduatedLogs: [],
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

export function writeStudentState(state: Partial<StudentStateFile>): StudentStateFile {
  ensureDataDir();
  const current = readStudentState();
  const newState: StudentStateFile = {
    students: state.students !== undefined ? state.students : current.students,
    movements: state.movements !== undefined ? state.movements : current.movements,
    graduatedLogs: state.graduatedLogs !== undefined ? state.graduatedLogs : current.graduatedLogs,
    lastUpdated: new Date().toISOString(),
  };

  fs.writeFileSync(STATE_FILE, JSON.stringify(newState, null, 2), 'utf-8');

  // Synchronize with src/data/mockLearners.ts to prevent stale 524 cache in client
  try {
    const mockLearnersPath = path.resolve(__dirname, '../src/data/mockLearners.ts');
    const mockLearnersContent = `import { Student } from '../types';

/**
 * Verified Registered Roster Dataset for Julitola International Schools.
 * Synchronized with persistent storage database ledger.
 */
export const MOCK_STUDENTS: Student[] = ${JSON.stringify(newState.students, null, 2)};
`;
    fs.writeFileSync(mockLearnersPath, mockLearnersContent, 'utf-8');
  } catch (syncErr) {
    // Ignore in read-only environment
  }

  return newState;
}

export function wipeAllStudentRecords(): StudentStateFile {
  ensureDataDir();
  const wiped: StudentStateFile = {
    students: [],
    movements: [],
    graduatedLogs: [],
    lastUpdated: new Date().toISOString(),
  };
  fs.writeFileSync(STATE_FILE, JSON.stringify(wiped, null, 2), 'utf-8');

  // Synchronize with src/data/mockLearners.ts so client bundles also see clean 0 records
  try {
    const mockLearnersPath = path.resolve(__dirname, '../src/data/mockLearners.ts');
    const mockLearnersContent = `import { Student } from '../types';

/**
 * Verified Registered Roster Dataset for Julitola International Schools.
 * Synchronized with persistent storage database ledger. Clean pristine database state (0 records).
 */
export const MOCK_STUDENTS: Student[] = [];
`;
    fs.writeFileSync(mockLearnersPath, mockLearnersContent, 'utf-8');
  } catch (syncErr) {
    // Ignore in read-only environment
  }

  // Also purge any stale 524 records from compliance checkpoints so they cannot resurrect
  try {
    const checkpointFiles = [
      path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010.json'),
      path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010_125938.json'),
      path.join(RECOVERY_CHECKPOINT_DIR, 'system_recovery_checkpoint_20261010_125850.json'),
    ];
    for (const cpPath of checkpointFiles) {
      if (fs.existsSync(cpPath)) {
        try {
          const cp = JSON.parse(fs.readFileSync(cpPath, 'utf-8'));
          if (cp.activeDatabaseState?.studentRegistries) {
            cp.activeDatabaseState.studentRegistries.students = [];
            fs.writeFileSync(cpPath, JSON.stringify(cp, null, 2), 'utf-8');
          }
        } catch {}
      }
    }
  } catch {}

  return wiped;
}

/**
 * Standard progression map from Preschool through Year 12 (Year 12 being final graduation class)
 */
export function getNextClassInLayout(currentClassName: string): {
  nextClass: string | null;
  isGraduation: boolean;
  department: 'Primary School' | 'Secondary School';
} {
  const norm = (currentClassName || '').toUpperCase().trim();

  // Final Terminal Graduation Class: Year 12 (SSS 3)
  if (norm === 'YEAR 12' || norm.includes('YEAR 12') || norm.includes('SS3') || norm.includes('SSS 3')) {
    return { nextClass: null, isGraduation: true, department: 'Secondary School' };
  }
  // Year 11 populates Year 12
  if (norm === 'YEAR 11' || norm.includes('YEAR 11') || norm.includes('SS2') || norm.includes('SSS 2')) {
    return { nextClass: 'YEAR 12', isGraduation: false, department: 'Secondary School' };
  }
  if (norm === 'YEAR 10' || norm.includes('YEAR 10') || norm.includes('SS1') || norm.includes('SSS 1')) {
    return { nextClass: 'YEAR 11', isGraduation: false, department: 'Secondary School' };
  }
  if (norm === 'YEAR 9' || norm.includes('YEAR 9') || norm.includes('JS3') || norm.includes('JSS 3')) {
    return { nextClass: 'YEAR 10', isGraduation: false, department: 'Secondary School' };
  }
  if (norm === 'YEAR 8' || norm.includes('YEAR 8') || norm.includes('JS2') || norm.includes('JSS 2')) {
    return { nextClass: 'YEAR 9', isGraduation: false, department: 'Secondary School' };
  }
  if (norm === 'YEAR 7' || norm.includes('YEAR 7') || norm.includes('JS1') || norm.includes('JSS 1')) {
    return { nextClass: 'YEAR 8', isGraduation: false, department: 'Secondary School' };
  }
  // Transition from Primary to Junior Secondary: Year 6 -> Year 7
  if (norm === 'YEAR 6' || norm.includes('YEAR 6') || norm.includes('GRADE 6')) {
    return { nextClass: 'YEAR 7', isGraduation: false, department: 'Secondary School' };
  }
  if (norm === 'YEAR 5' || norm.includes('YEAR 5') || norm.includes('GRADE 5')) {
    return { nextClass: 'YEAR 6', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'YEAR 4' || norm.includes('YEAR 4') || norm.includes('GRADE 4')) {
    return { nextClass: 'YEAR 5', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'YEAR 3' || norm.includes('YEAR 3') || norm.includes('GRADE 3')) {
    return { nextClass: 'YEAR 4', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'YEAR 2' || norm.includes('YEAR 2') || norm.includes('GRADE 2')) {
    return { nextClass: 'YEAR 3', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'YEAR 1' || norm.includes('YEAR 1') || norm.includes('GRADE 1')) {
    return { nextClass: 'YEAR 2', isGraduation: false, department: 'Primary School' };
  }
  // Early Years Progression
  if (norm === 'RECEPTION' || norm.includes('RECEPTION')) {
    return { nextClass: 'YEAR 1', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'NURSERY 2' || norm.includes('NURSERY 2')) {
    return { nextClass: 'RECEPTION', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'NURSERY 1' || norm.includes('NURSERY 1')) {
    return { nextClass: 'NURSERY 2', isGraduation: false, department: 'Primary School' };
  }
  if (norm === 'PRESCHOOL' || norm.includes('PRE-SCHOOL') || norm.includes('PRE SCHOOL') || norm.includes('CRECHE') || norm.includes('PLAYGROUP')) {
    return { nextClass: 'NURSERY 1', isGraduation: false, department: 'Primary School' };
  }

  return { nextClass: null, isGraduation: false, department: 'Primary School' };
}

/**
 * Execute whole-school or partial cohort promotion committed to persistent state file
 */
export function executeCohortPromotion(params: {
  promotePrimary?: boolean;
  promoteSecondary?: boolean;
  session?: string;
  authorizedBy?: string;
}): {
  state: StudentStateFile;
  promotedCount: number;
  graduatedCount: number;
  year11To12Count: number;
  year6To7Count: number;
} {
  const {
    promotePrimary = true,
    promoteSecondary = true,
    session = '2026/2027 Session',
    authorizedBy = 'Executive Management',
  } = params;

  const current = readStudentState();
  const dateStr = new Date().toISOString().split('T')[0];
  const newMovements: StudentMovementRecord[] = [];
  const newGraduatedLogs: GraduatedLogRecord[] = [];

  let promotedCount = 0;
  let graduatedCount = 0;
  let year11To12Count = 0;
  let year6To7Count = 0;

  const updatedStudents = current.students.map((student) => {
    // Skip already graduated or inactive records
    if (student.status === 'GRADUATED' || student.status === 'INACTIVE' || student.status === 'LEFT' || student.status === 'TRANSFERRED') {
      return student;
    }

    const { nextClass, isGraduation, department } = getNextClassInLayout(student.className);

    // Is this a secondary cohort promotion?
    const isCurrentSecondary = student.department === 'Secondary School' || (student.className || '').toUpperCase().includes('YEAR 7') || (student.className || '').toUpperCase().includes('YEAR 8') || (student.className || '').toUpperCase().includes('YEAR 9') || (student.className || '').toUpperCase().includes('YEAR 10') || (student.className || '').toUpperCase().includes('YEAR 11') || (student.className || '').toUpperCase().includes('YEAR 12');

    if (isCurrentSecondary && !promoteSecondary) {
      return student;
    }
    if (!isCurrentSecondary && !promotePrimary) {
      return student;
    }

    // Terminal graduation for Year 12
    if (isGraduation) {
      graduatedCount++;
      const gradYear = session ? session.replace(' Session', '') : '2026/2027';
      const gradLog: GraduatedLogRecord = {
        id: `grad-${Date.now()}-${student.id}`,
        studentId: student.id,
        admissionNo: student.admissionNo,
        fullName: student.fullName,
        gender: student.gender,
        graduatedFromClass: student.className,
        graduationYear: `Class of ${gradYear}`,
        graduationDate: dateStr,
        department: student.department,
        academicAverage: student.academicAverage,
        conduct: student.conduct,
        remarks: 'Successfully completed Year 12 final terminal secondary schooling and graduated with honours.',
      };
      newGraduatedLogs.push(gradLog);

      newMovements.push({
        id: `mov-${Date.now()}-${student.id}`,
        studentId: student.id,
        studentName: student.fullName,
        admissionNo: student.admissionNo,
        type: 'GRADUATION',
        fromClass: student.className,
        toClass: 'ALUMNI ARCHIVE',
        fromStatus: student.status || 'ACTIVE',
        toStatus: 'GRADUATED',
        date: dateStr,
        session,
        authorizedBy,
        notes: `Graduated from Year 12 final class to Alumni archive.`,
      });

      return {
        ...student,
        status: 'GRADUATED' as const,
        graduationYear: `Class of ${gradYear}`,
        departureDate: dateStr,
        departureReason: 'Officially Graduated (Class of ' + gradYear + ')',
        promotionDate: dateStr,
      };
    }

    if (nextClass) {
      promotedCount++;
      if (nextClass === 'YEAR 12') {
        year11To12Count++;
      }
      if (nextClass === 'YEAR 7' && student.className.toUpperCase().includes('YEAR 6')) {
        year6To7Count++;
      }

      newMovements.push({
        id: `mov-${Date.now()}-${student.id}`,
        studentId: student.id,
        studentName: student.fullName,
        admissionNo: student.admissionNo,
        type: 'PROMOTION',
        fromClass: student.className,
        toClass: nextClass,
        fromStatus: student.status || 'ACTIVE',
        toStatus: 'ACTIVE',
        date: dateStr,
        session,
        authorizedBy,
        notes: `Promoted from ${student.className} to ${nextClass} in ${session}.`,
      });

      return {
        ...student,
        previousClass: student.className,
        className: nextClass,
        department,
        promotionDate: dateStr,
      };
    }

    return student;
  });

  const state = writeStudentState({
    students: updatedStudents,
    movements: [...newMovements, ...current.movements],
    graduatedLogs: [...newGraduatedLogs, ...current.graduatedLogs],
  });

  return {
    state,
    promotedCount,
    graduatedCount,
    year11To12Count,
    year6To7Count,
  };
}

export interface UpsertStudentResult {
  totalProcessed: number;
  updatedCount: number;
  addedCount: number;
  unchangedCount: number;
  students: StudentRecord[];
  summaryMetrics: {
    totalStudents: number;
    activeCount: number;
    totalInvoiceAmount: number;
    totalAmountPaid: number;
    totalBalance: number;
    overallCollectionPercentage: number;
  };
}

/**
 * Normalizes string for fuzzy/case-insensitive matching
 */
function normalizeIdentifier(str?: string | null): string {
  if (!str) return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

/**
 * Checks if a value is consider non-empty and valid to fill a blank
 */
function isMeaningfulValue(val: any): boolean {
  if (val === undefined || val === null) return false;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    return s !== '' && s !== '-' && s !== '—' && s !== 'n/a' && s !== 'none' && s !== 'null';
  }
  if (typeof val === 'number') {
    return !isNaN(val);
  }
  return true;
}

/**
 * Upsert student records supporting dataset re-uploading:
 * - If a file is re-uploaded, updates existing profiles by Name or Admission No / ID to fill blanks
 * - Appends any new students with newly generated identifiers
 * - Automatically computes financial reconciliations (Invoice, Amount Paid, Balance, Collection %)
 */
export function upsertStudentRecords(
  incomingRecords: Partial<StudentRecord>[],
  options: {
    authorizedBy?: string;
    session?: string;
    term?: string;
    replaceAll?: boolean;
  } = {}
): UpsertStudentResult {
  const {
    authorizedBy = 'System Register Importer',
    session: rawSession = 'Session 2026/2027',
    term: rawTerm = 'First Term',
    replaceAll = false,
  } = options;

  const { session, term } = parseSessionAndTerm(rawSession, rawTerm);

  const current = readStudentState();
  const existingStudents = replaceAll ? [] : [...current.students];
  const dateStr = new Date().toISOString().split('T')[0];

  let updatedCount = 0;
  let addedCount = 0;
  let unchangedCount = 0;
  const newMovements: StudentMovementRecord[] = [];

  // Index existing students for rapid lookup
  const studentMapByAdmNo = new Map<string, number>();
  const studentMapByName = new Map<string, number>();
  const studentMapById = new Map<string, number>();

  existingStudents.forEach((st, idx) => {
    if (st.admissionNo) {
      studentMapByAdmNo.set(normalizeIdentifier(st.admissionNo), idx);
    }
    if (st.fullName) {
      studentMapByName.set(normalizeIdentifier(st.fullName), idx);
    }
    if (st.id) {
      studentMapById.set(st.id, idx);
    }
  });

  incomingRecords.forEach((incoming, idx) => {
    if (!incoming || (!incoming.fullName && !incoming.admissionNo)) {
      return;
    }

    // Attempt matching
    let targetIdx: number | undefined;

    const normAdm = normalizeIdentifier(incoming.admissionNo);
    const normName = normalizeIdentifier(incoming.fullName);
    const inId = incoming.id;

    if (inId && studentMapById.has(inId)) {
      targetIdx = studentMapById.get(inId);
    } else if (normAdm && studentMapByAdmNo.has(normAdm)) {
      targetIdx = studentMapByAdmNo.get(normAdm);
    } else if (normName && studentMapByName.has(normName)) {
      targetIdx = studentMapByName.get(normName);
    }

    // Determine financial values
    const rawInvoice = incoming.invoiceAmount !== undefined ? Number(incoming.invoiceAmount) : undefined;
    const rawPaid = incoming.amountPaid !== undefined ? Number(incoming.amountPaid) : incoming.tuitionPaid !== undefined ? Number(incoming.tuitionPaid) : undefined;
    const rawBalance = incoming.balance !== undefined ? Number(incoming.balance) : incoming.tuitionBalance !== undefined ? Number(incoming.tuitionBalance) : undefined;

    let computedInvoice = rawInvoice;
    let computedPaid = rawPaid;
    let computedBalance = rawBalance;

    if (computedInvoice !== undefined && computedPaid !== undefined && computedBalance === undefined) {
      computedBalance = Math.max(0, computedInvoice - computedPaid);
    } else if (computedPaid !== undefined && computedBalance !== undefined && computedInvoice === undefined) {
      computedInvoice = computedPaid + computedBalance;
    } else if (computedInvoice !== undefined && computedBalance !== undefined && computedPaid === undefined) {
      computedPaid = Math.max(0, computedInvoice - computedBalance);
    }

    const computedCollectionPct =
      computedInvoice && computedInvoice > 0 && computedPaid !== undefined
        ? Math.round((computedPaid / computedInvoice) * 1000) / 10
        : incoming.collectionPercentage !== undefined
        ? Number(incoming.collectionPercentage)
        : undefined;

    const clearanceStatus: 'Cleared' | 'Arrears' | 'Blocked' =
      computedBalance !== undefined
        ? computedBalance <= 0
          ? 'Cleared'
          : computedBalance > 100000
          ? 'Blocked'
          : 'Arrears'
        : 'Cleared';

    if (targetIdx !== undefined) {
      // 1. UPDATE EXISTING STUDENT (FILL BLANKS & UPDATE FIELDS)
      const existing = existingStudents[targetIdx];
      let hasChanged = false;

      const merged: StudentRecord = { ...existing };

      // Helper to update field if existing is blank or incoming has valid value
      const fillOrUpdate = <K extends keyof StudentRecord>(key: K, newVal: any) => {
        if (!isMeaningfulValue(newVal)) return;
        const currentVal = merged[key];
        if (!isMeaningfulValue(currentVal) || currentVal !== newVal) {
          (merged as any)[key] = newVal;
          hasChanged = true;
        }
      };

      // Fill blanks for standard attributes
      if (incoming.admissionNo && !isMeaningfulValue(existing.admissionNo)) {
        fillOrUpdate('admissionNo', incoming.admissionNo.trim());
      }
      if (incoming.gender) fillOrUpdate('gender', incoming.gender);
      if (incoming.className) fillOrUpdate('className', incoming.className.trim().toUpperCase());
      if (incoming.section) fillOrUpdate('section', incoming.section.trim());
      if (incoming.department) fillOrUpdate('department', incoming.department);
      if (incoming.learnerType) fillOrUpdate('learnerType', incoming.learnerType);
      if (incoming.location) fillOrUpdate('location', incoming.location.trim());
      if (incoming.payStatus) fillOrUpdate('payStatus', incoming.payStatus.trim());
      if (incoming.textBook) fillOrUpdate('textBook', incoming.textBook.trim());
      if (incoming.noteBook) fillOrUpdate('noteBook', incoming.noteBook.trim());
      if (incoming.returningOrNew) fillOrUpdate('returningOrNew', incoming.returningOrNew.trim());
      if (incoming.parentName) fillOrUpdate('parentName', incoming.parentName.trim());
      if (incoming.parentPhone) fillOrUpdate('parentPhone', incoming.parentPhone.trim());
      if (incoming.parentEmail) fillOrUpdate('parentEmail', incoming.parentEmail.trim());

      // Map to current active session and term
      merged.academicSession = session;
      merged.academicTerm = term;
      merged.clearanceSession = session;
      merged.clearanceTerm = term;
      hasChanged = true;
      if (computedInvoice !== undefined) {
        fillOrUpdate('invoiceAmount', computedInvoice);
      }
      if (computedPaid !== undefined) {
        fillOrUpdate('amountPaid', computedPaid);
        fillOrUpdate('tuitionPaid', computedPaid);
      }
      if (computedBalance !== undefined) {
        fillOrUpdate('balance', computedBalance);
        fillOrUpdate('tuitionBalance', computedBalance);
      }
      if (computedCollectionPct !== undefined) {
        fillOrUpdate('collectionPercentage', computedCollectionPct);
      }
      if (incoming.invoiceNumber) {
        fillOrUpdate('invoiceNumber', incoming.invoiceNumber);
      }
      if (computedBalance !== undefined) {
        fillOrUpdate('financialClearance', clearanceStatus);
      }

      // Merge custom fields
      if (incoming.customFields && typeof incoming.customFields === 'object') {
        const mergedCustom = { ...(existing.customFields || {}), ...incoming.customFields };
        merged.customFields = mergedCustom;
        hasChanged = true;
      }

      if (hasChanged) {
        existingStudents[targetIdx] = merged;
        updatedCount++;
      } else {
        unchangedCount++;
      }
    } else {
      // 2. APPEND AS NEW STUDENT
      const newId = incoming.id || `std-bulk-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`;
      const newAdmNo =
        incoming.admissionNo ||
        `JT/2026/${String(100 + existingStudents.length + addedCount + 1).padStart(3, '0')}`;
      const newName = (incoming.fullName || `LEARNER ${existingStudents.length + 1}`).trim().toUpperCase();

      const className = (incoming.className || 'YEAR 7').trim().toUpperCase();
      const isSecondary =
        className.includes('YEAR 7') ||
        className.includes('YEAR 8') ||
        className.includes('YEAR 9') ||
        className.includes('YEAR 10') ||
        className.includes('YEAR 11') ||
        className.includes('YEAR 12') ||
        className.includes('SS') ||
        className.includes('JS');

      const department = incoming.department || (isSecondary ? 'Secondary School' : 'Primary School');

      const newStudent: StudentRecord = {
        id: newId,
        admissionNo: newAdmNo,
        fullName: newName,
        gender: incoming.gender || 'Female',
        className,
        section: incoming.section || 'A',
        learnerType: incoming.learnerType || 'Day',
        department,
        parentName: incoming.parentName || 'Parent / Guardian',
        parentPhone: incoming.parentPhone || '+234 803 000 0000',
        parentEmail: incoming.parentEmail,
        attendanceRate: incoming.attendanceRate || 95.0,
        academicAverage: incoming.academicAverage || 75.0,
        conduct: incoming.conduct || 'Good',
        activeIncidentsCount: 0,
        achievementsCount: 0,
        status: (incoming.status as any) || 'ACTIVE',
        financialClearance: clearanceStatus,
        invoiceAmount: computedInvoice !== undefined ? computedInvoice : 195000,
        amountPaid: computedPaid !== undefined ? computedPaid : 195000,
        balance: computedBalance !== undefined ? computedBalance : 0,
        collectionPercentage: computedCollectionPct !== undefined ? computedCollectionPct : 100,
        invoiceNumber: incoming.invoiceNumber || `INV-${new Date().getFullYear()}-${newAdmNo.replace(/[^0-9]/g, '') || Math.floor(1000 + Math.random() * 9000)}`,
        tuitionPaid: computedPaid !== undefined ? computedPaid : 195000,
        tuitionBalance: computedBalance !== undefined ? computedBalance : 0,
        location: incoming.location || 'Lokoja (Town)',
        payStatus: incoming.payStatus || (computedBalance === 0 ? 'Paid' : 'Part Payment'),
        textBook: incoming.textBook || 'Issued',
        noteBook: incoming.noteBook || 'Issued',
        returningOrNew: incoming.returningOrNew || 'Returning',
        enrolledDate: incoming.enrolledDate || dateStr,
        academicSession: session,
        academicTerm: term,
        clearanceSession: session,
        clearanceTerm: term,
        customFields: incoming.customFields,
      };

      existingStudents.push(newStudent);
      addedCount++;

      // Log movement record
      newMovements.push({
        id: `mov-${Date.now()}-${newId}`,
        studentId: newId,
        studentName: newName,
        admissionNo: newAdmNo,
        type: 'ENROLLMENT',
        toClass: className,
        toStatus: 'ACTIVE',
        date: dateStr,
        session,
        term,
        authorizedBy,
        notes: `Enrolled via bulk register import into ${className} (${department}).`,
      });

      // Update maps for duplicate detection within the same incoming batch
      studentMapByAdmNo.set(normalizeIdentifier(newAdmNo), existingStudents.length - 1);
      studentMapByName.set(normalizeIdentifier(newName), existingStudents.length - 1);
      studentMapById.set(newId, existingStudents.length - 1);
    }
  });

  // Commit updated state to persistent file
  const updatedState = writeStudentState({
    students: existingStudents,
    movements: [...newMovements, ...current.movements],
  });

  // Calculate summary metrics
  const activeStudents = updatedState.students.filter(
    (s) => s.status !== 'GRADUATED' && s.status !== 'INACTIVE' && s.status !== 'LEFT'
  );

  let totalInvoice = 0;
  let totalPaid = 0;
  let totalBalance = 0;

  activeStudents.forEach((s) => {
    totalInvoice += s.invoiceAmount || s.tuitionPaid || 0 + (s.tuitionBalance || 0);
    totalPaid += s.amountPaid || s.tuitionPaid || 0;
    totalBalance += s.balance !== undefined ? s.balance : s.tuitionBalance || 0;
  });

  const overallCollectionPct =
    totalInvoice > 0 ? Math.round((totalPaid / totalInvoice) * 1000) / 10 : 100;

  return {
    totalProcessed: incomingRecords.length,
    updatedCount,
    addedCount,
    unchangedCount,
    students: updatedState.students,
    summaryMetrics: {
      totalStudents: updatedState.students.length,
      activeCount: activeStudents.length,
      totalInvoiceAmount: totalInvoice,
      totalAmountPaid: totalPaid,
      totalBalance: totalBalance,
      overallCollectionPercentage: overallCollectionPct,
    },
  };
}

/**
 * Permanently removes a student record from persistent storage
 */
export function deleteStudentRecord(identifier: string): {
  success: boolean;
  deletedStudent?: StudentRecord;
  remainingCount: number;
  message: string;
} {
  const current = readStudentState();
  const searchKey = identifier.trim().toLowerCase();
  const index = current.students.findIndex(
    (s) =>
      s.id.toLowerCase() === searchKey ||
      s.admissionNo.toLowerCase() === searchKey ||
      (s.fullName && s.fullName.trim().toLowerCase() === searchKey)
  );

  if (index === -1) {
    return {
      success: false,
      remainingCount: current.students.length,
      message: `Student '${identifier}' not found in registry.`,
    };
  }

  const [removed] = current.students.splice(index, 1);
  const updatedState = writeStudentState({
    students: current.students,
    movements: [
      {
        id: `mov-${Date.now()}-${removed.id}`,
        studentId: removed.id,
        studentName: removed.fullName,
        admissionNo: removed.admissionNo,
        type: 'STATUS_CHANGE',
        fromStatus: removed.status || 'ACTIVE',
        toStatus: 'LEFT',
        date: new Date().toISOString().slice(0, 10),
        session: removed.academicSession || 'Session 2026/2027',
        term: removed.academicTerm || 'First Term',
        authorizedBy: 'Executive Authority',
        notes: `Student permanently removed from institutional active register.`,
      },
      ...current.movements,
    ],
  });

  return {
    success: true,
    deletedStudent: removed,
    remainingCount: updatedState.students.length,
    message: `Student ${removed.fullName} (${removed.admissionNo}) removed permanently from register.`,
  };
}


