import mongoose, { Schema, Document, Model } from 'mongoose';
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

export interface IStaffProfile extends Document {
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

export const StaffProfileSchema = new Schema<IStaffProfile>(
  {
    fullName: { type: String, required: true, trim: true },
    staffId: { type: String, required: true, unique: true, index: true, uppercase: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phoneNumber: { type: String, trim: true, default: '' },
    employmentCategory: {
      type: String,
      enum: ['TEACHING', 'NON_TEACHING'],
      required: true,
      index: true,
    },
    specificRole: {
      type: String,
      enum: [
        'Teacher',
        'Cleaner',
        'Fleet Operator',
        'Cook',
        'Nurse',
        'In-House Security',
        'Police',
        'Vigilante',
        'Hunter',
        'Plumber',
        'Welder',
      ],
      required: true,
      index: true,
    },
    contractType: {
      type: String,
      enum: ['CORE_WEEKDAY', 'ROTATIONAL_SHIFT', 'ON_CALL'],
      required: true,
      index: true,
    },
    department: { type: String, default: 'General Operations' },
    position: { type: String, default: '' },
    gender: { type: String, default: 'Unspecified' },
    shiftSquad: { type: String, enum: ['ALPHA', 'BETA', 'STANDBY'], default: 'ALPHA' },
    expectedHeadcount: { type: Number, default: 1 },
    isVendor: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'PROBATION'],
      default: 'ACTIVE',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound Index for high-performance scheduling queries
StaffProfileSchema.index({ employmentCategory: 1, contractType: 1 });
StaffProfileSchema.index({ specificRole: 1, contractType: 1 });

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

export interface IDailyAttendance extends Document {
  date: Date;
  dateStr: string; // YYYY-MM-DD
  termWeek: number;
  academicSession?: string;
  academicTerm?: string;
  recordedBy: mongoose.Types.ObjectId | string;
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

export const AttendanceRecordSubSchema = new Schema<IAttendanceRecord>(
  {
    staffId: { type: String, required: true, index: true },
    staffName: { type: String, default: '' },
    employmentCategory: { type: String, enum: ['TEACHING', 'NON_TEACHING'] },
    specificRole: { type: String },
    contractType: { type: String, enum: ['CORE_WEEKDAY', 'ROTATIONAL_SHIFT', 'ON_CALL'] },
    attendanceStatus: {
      type: String,
      enum: ['PRESENT', 'ABSENT', 'OFF_ROSTER', 'ON_CALL_ACTIVE'],
      required: true,
    },
    arrivalTimestamp: { type: Schema.Types.Mixed, default: null },
    adminNotes: { type: String, trim: true, default: '' },
    actualHeadcountPresent: { type: Number },
    expectedHeadcount: { type: Number },
    vendorContractBreach: { type: Boolean, default: false },
  },
  { _id: false }
);

export const DailyAttendanceSchema = new Schema<IDailyAttendance>(
  {
    date: {
      type: Date,
      required: true,
      index: true,
      set: (val: any) => {
        const d = new Date(val);
        d.setUTCHours(0, 0, 0, 0);
        return d;
      },
    },
    dateStr: {
      type: String,
      required: true,
      index: true,
    },
    termWeek: { type: Number, required: true, min: 1, max: 20 },
    academicSession: { type: String, default: 'Session 2026/2027' },
    academicTerm: { type: String, default: 'First Term' },
    recordedBy: { type: Schema.Types.Mixed, required: true },
    recordedByName: { type: String, default: 'Campus Administrator' },
    records: [AttendanceRecordSubSchema],
    outsourcedSecurity: {
      vendorName: { type: String, default: 'Outsourced Security Guard Force' },
      expectedHeadcount: { type: Number, default: 5 },
      actualHeadcountPresent: { type: Number, default: 5 },
      headcountShortfallReason: { type: String, default: '' },
      vendorContractBreach: { type: Boolean, default: false },
      loggedAt: { type: Schema.Types.Mixed },
    },
    actualHeadcountPresent: { type: Number, default: 5 },
    headcountShortfallReason: { type: String, default: '' },
    vendorContractBreach: { type: Boolean, default: false },
    totalScheduledExpected: { type: Number, default: 0 },
    totalPresent: { type: Number, default: 0 },
    totalAbsent: { type: Number, default: 0 },
    totalOffRoster: { type: Number, default: 0 },
    totalOnCallActive: { type: Number, default: 0 },
    overallAttendancePercentage: { type: Number, default: 100.0 },
    teachingAttendancePercentage: { type: Number, default: 100.0 },
    nonTeachingAttendancePercentage: { type: Number, default: 100.0 },
  },
  {
    timestamps: true,
  }
);

// Compound Indices for high-performance executive queries
DailyAttendanceSchema.index({ date: 1, termWeek: 1 }, { unique: true });
DailyAttendanceSchema.index({ date: 1, 'records.contractType': 1 });
DailyAttendanceSchema.index({ dateStr: 1 });
DailyAttendanceSchema.index({ date: 1, vendorContractBreach: 1 });

// Export Mongoose Models
export const StaffProfileModel: Model<IStaffProfile> =
  (mongoose.models.StaffProfile as Model<IStaffProfile>) ||
  mongoose.model<IStaffProfile>('StaffProfile', StaffProfileSchema);

export const DailyAttendanceModel: Model<IDailyAttendance> =
  (mongoose.models.DailyAttendance as Model<IDailyAttendance>) ||
  mongoose.model<IDailyAttendance>('DailyAttendance', DailyAttendanceSchema);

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
