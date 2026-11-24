import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const STAFF_PROFILES_FILE = path.join(DATA_DIR, 'staff_profiles_registry.json');
const DAILY_ATTENDANCE_FILE = path.join(DATA_DIR, 'daily_attendance_ledger.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// -------------------------------------------------------------
// 1. Staff Profile Interfaces & Enums
// -------------------------------------------------------------
export type EmploymentCategory = 'TEACHING' | 'NON_TEACHING';

export type SpecificRole =
  | 'Teacher'
  | 'Cleaner'
  | 'Fleet Operator'
  | 'Cook'
  | 'Nurse'
  | 'In-House Security'
  | 'Police'
  | 'Vigilante'
  | 'Hunter'
  | 'Plumber'
  | 'Welder';

export type ContractType = 'CORE_WEEKDAY' | 'ROTATIONAL_SHIFT' | 'ON_CALL';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'OFF_ROSTER' | 'ON_CALL_ACTIVE';

export interface IStaffProfile {
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string;
  employmentCategory: EmploymentCategory;
  specificRole: SpecificRole;
  contractType: ContractType;
  department?: string;
  position?: string;
  gender?: string;
  shiftSquad?: 'ALPHA' | 'BETA' | 'STANDBY';
  expectedHeadcount?: number; // Shift requirement (5 for Outsourced Security Guard Force)
  isVendor?: boolean;
  status: 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'PROBATION';
  createdAt: Date;
  updatedAt: Date;
}


// Compound Index for high-performance scheduling queries

// -------------------------------------------------------------
// 2. Daily Attendance Interfaces & Schema
// -------------------------------------------------------------
export interface IOutsourcedSecurityLog {
  vendorName: string;
  expectedHeadcount: number;
  actualHeadcountPresent: number;
  headcountShortfallReason?: string;
  vendorContractBreach: boolean;
  loggedAt?: Date | string;
}

export interface IAttendanceRecord {
  staffId: string;
  staffName?: string;
  employmentCategory?: EmploymentCategory;
  specificRole?: SpecificRole;
  contractType?: ContractType;
  attendanceStatus: AttendanceStatus;
  arrivalTimestamp?: string | Date;
  adminNotes?: string;
  actualHeadcountPresent?: number;
  expectedHeadcount?: number;
  vendorContractBreach?: boolean;
}

export interface IDailyAttendance {
  date: Date;
  dateStr: string; // YYYY-MM-DD
  termWeek: number;
  academicSession?: string;
  academicTerm?: string;
  recordedBy: string;
  recordedByName?: string;
  records: IAttendanceRecord[];
  outsourcedSecurity?: IOutsourcedSecurityLog;
  actualHeadcountPresent?: number;
  headcountShortfallReason?: string;
  vendorContractBreach?: boolean;
  totalScheduledExpected: number;
  totalPresent: number;
  totalAbsent: number;
  totalOffRoster: number;
  totalOnCallActive: number;
  overallAttendancePercentage: number;
  teachingAttendancePercentage: number;
  nonTeachingAttendancePercentage: number;
  createdAt: Date;
  updatedAt: Date;
}



// Compound Indices for high-performance executive queries

// -------------------------------------------------------------
// 3. Fallback Disk Ledger Persistence & Cross-Platform Utilities
// -------------------------------------------------------------
export function readStaffProfilesFromDisk(): any[] {
  ensureDataDir();
  if (!fs.existsSync(STAFF_PROFILES_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(STAFF_PROFILES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[StaffRegistry] Error reading profiles from disk:', err);
    return [];
  }
}

export function writeStaffProfilesToDisk(profiles: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(STAFF_PROFILES_FILE, JSON.stringify(profiles, null, 2), 'utf-8');
  } catch (err) {
    console.error('[StaffRegistry] Error writing profiles to disk:', err);
  }
}

export function readDailyAttendanceFromDisk(): any[] {
  ensureDataDir();
  if (!fs.existsSync(DAILY_ATTENDANCE_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(DAILY_ATTENDANCE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[StaffRegistry] Error reading daily attendance from disk:', err);
    return [];
  }
}

export function writeDailyAttendanceToDisk(logs: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(DAILY_ATTENDANCE_FILE, JSON.stringify(logs, null, 2), 'utf-8');
  } catch (err) {
    console.error('[StaffRegistry] Error writing daily attendance to disk:', err);
  }
}

/**
 * Normalizes a role or title string to one of the 11 institutional specific roles
 */
export function mapSpecificRole(roleStr: string, positionStr: string = ''): SpecificRole {
  const combined = `${roleStr} ${positionStr}`.toLowerCase();

  if (combined.includes('plumber') || combined.includes('water plant')) return 'Plumber';
  if (combined.includes('welder') || combined.includes('fabricat')) return 'Welder';
  if (combined.includes('nurse') || combined.includes('healing bay')) return 'Nurse';
  if (combined.includes('driver') || combined.includes('fleet') || combined.includes('mechanic') || combined.includes('transit'))
    return 'Fleet Operator';
  if (combined.includes('cleaner') || combined.includes('janitor') || combined.includes('caregiver')) return 'Cleaner';
  if (combined.includes('cook') || combined.includes('kitchen') || combined.includes('cater')) return 'Cook';
  if (combined.includes('police')) return 'Police';
  if (combined.includes('vigilante')) return 'Vigilante';
  if (combined.includes('hunter')) return 'Hunter';
  if (combined.includes('security') || combined.includes('guard') || combined.includes('gate')) return 'In-House Security';

  return 'Teacher';
}

/**
 * Determines ContractType based on SpecificRole
 */
export function resolveContractType(specificRole: SpecificRole): ContractType {
  if (specificRole === 'Plumber' || specificRole === 'Welder') {
    return 'ON_CALL';
  }
  if (
    specificRole === 'Cleaner' ||
    specificRole === 'Fleet Operator' ||
    specificRole === 'Cook' ||
    specificRole === 'Nurse' ||
    specificRole === 'In-House Security' ||
    specificRole === 'Police' ||
    specificRole === 'Vigilante' ||
    specificRole === 'Hunter'
  ) {
    return 'ROTATIONAL_SHIFT';
  }
  return 'CORE_WEEKDAY';
}
