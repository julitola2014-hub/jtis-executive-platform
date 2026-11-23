import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  readStaffStore,
  writeStaffStore,
  deleteStaffMember,
  bulkDeleteStaffMembers,
} from '../staffStore';
import {
  StaffProfileModel,
  readStaffProfilesFromDisk,
  writeStaffProfilesToDisk,
  readDailyAttendanceFromDisk,
  mapSpecificRole,
  resolveContractType,
} from '../models/StaffRegistry';
import { readStaffLeavesFromDisk, writeStaffLeavesToDisk } from './staffLeave';
import { pushOperationalNotification } from './notifications';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const HR_SUITE_STORE_FILE = path.join(DATA_DIR, 'hr_suite_store.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[HrSuite] Mutation broadcast warning:', err);
  }
}

function hasExecutiveHrAuthority(req: Request): boolean {
  const role = ((req.headers['x-user-role'] as string) || '').trim().toLowerCase();
  const userId = ((req.headers['x-user-id'] as string) || '').trim().toLowerCase();
  if (!role && !userId) return true; // internal/system call fallback when no auth header injected
  return (
    role.includes('director') ||
    role.includes('chairman') ||
    role.includes('proprietress') ||
    role.includes('admin') ||
    role.includes('head of school') ||
    role.includes('hos') ||
    role.includes('hr') ||
    ['usr-director', 'usr-chairman', 'usr-proprietress', 'usr-admin', 'usr-hos'].some((id) =>
      userId.includes(id)
    )
  );
}

// =========================================================================
// TYPES & STORE STRUCTURE
// =========================================================================
export type PayStructureType = 'SALARIED' | 'HOURLY' | 'PART_TIME_COACH' | 'SUBSTITUTE';
export type ClearanceStatus = 'CLEARED' | 'PENDING' | 'EXPIRED' | 'NOT_SUBMITTED';

export interface PersonnelDossier {
  staffId: string;
  trcnNumber: string;
  highestQualification: string;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    issuedDate: string;
    expiryDate?: string;
    verified: boolean;
  }>;
  employmentContract: {
    contractType: 'PERMANENT' | 'FIXED_TERM' | 'PROBATIONARY' | 'PART_TIME' | 'SUBSTITUTE_BANK';
    startDate: string;
    endDate?: string;
    weeklyHours: number;
    probationEndDate?: string;
    documentRef: string;
    signed: boolean;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    address: string;
  };
  payConfig: {
    payStructure: PayStructureType;
    baseMonthlySalary: number;
    hourlyRate: number;
    dailySubstituteRate: number;
    housingAllowance: number;
    transportAllowance: number;
    responsibilityAllowance: number;
    extraCurricularStipend: number;
    bankName: string;
    accountNumber: string;
    taxId: string;
    pensionPfa: string;
    pensionPin: string;
    nhfEnrolled: boolean;
    payeExempt: boolean;
  };
  safeguarding: {
    dbsStatus: ClearanceStatus;
    dbsCertificateRef: string;
    dbsExpiryDate?: string;
    policeClearanceStatus: ClearanceStatus;
    medicalFitnessStatus: ClearanceStatus;
    referencesVerified: number;
    safeguardingTrainingDate?: string;
    lastVerifiedBy?: string;
  };
  personalDetails: {
    homeAddress: string;
    dateOfBirth?: string;
    nextOfKinEmail?: string;
  };
  updatedAt: string;
}

export interface AcademicCalendarPeriod {
  id: string;
  title: string;
  type: 'TERM_SESSION' | 'MID_TERM_BREAK' | 'LONG_VACATION' | 'PUBLIC_HOLIDAY' | 'INSET_PD_DAY';
  startDate: string;
  endDate: string;
  academicSession: string;
  termName: string;
  countsAsWorkingSchoolDays: boolean;
  notes?: string;
}

export interface TimeAndStipendAdjustment {
  id: string;
  staffId: string;
  staffName: string;
  periodMonth: string; // YYYY-MM
  type: 'EXTRA_CURRICULAR_STIPEND' | 'SUBSTITUTE_COVERAGE_BONUS' | 'LATE_ARRIVAL_DEDUCTION' | 'MISSED_COVERAGE_DEDUCTION' | 'OVERTIME_HOURS';
  hoursOrDays: number;
  amountNaira: number; // positive = earning, negative = deduction (or handled by type)
  reason: string;
  loggedBy: string;
  date: string;
  createdAt: string;
}

export interface PayrollLineItem {
  staffId: string;
  staffName: string;
  department: string;
  position: string;
  payStructure: PayStructureType;
  attendanceDaysPresent: number;
  attendanceDaysExpected: number;
  lateArrivalsCount: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  substituteCoverageDays: number;
  missedCoverageCount: number;
  basicPay: number;
  allowances: number;
  extraCurricularStipends: number;
  substituteCoverageStipends: number;
  grossEarnings: number;
  payeTax: number;
  employeePension: number;
  employerPension: number;
  nhfDeduction: number;
  attendanceAndLatenessDeduction: number;
  missedCoverageDeduction: number;
  unpaidLeaveDeduction: number;
  totalDeductions: number;
  netPayable: number;
  bankName: string;
  accountNumber: string;
  taxId: string;
  pensionPin: string;
}

export interface PayrollRunRecord {
  id: string;
  periodMonth: string;
  periodLabel: string;
  status: 'DRAFT' | 'FINALIZED' | 'DISBURSED';
  createdAt: string;
  finalizedAt?: string;
  finalizedBy?: string;
  totalStaffCount: number;
  totalGrossPay: number;
  totalPayeTax: number;
  totalEmployeePension: number;
  totalEmployerPension: number;
  totalNhf: number;
  totalAttendanceDeductions: number;
  totalStipendsPaid: number;
  totalNetPayable: number;
  items: PayrollLineItem[];
}

export interface RecruitmentRequisition {
  id: string;
  jobTitle: string;
  department: string;
  payStructure: PayStructureType;
  contractType: 'PERMANENT' | 'FIXED_TERM' | 'PART_TIME' | 'SUBSTITUTE_BANK';
  openingsCount: number;
  minimumQualification: string;
  justification: string;
  status: 'OPEN' | 'INTERVIEWING' | 'FILLED' | 'CLOSED';
  createdAt: string;
  createdBy: string;
}

export interface RecruitmentCandidate {
  id: string;
  requisitionId?: string;
  fullName: string;
  email: string;
  phone: string;
  roleApplied: string;
  department: string;
  payStructure: PayStructureType;
  proposedMonthlySalary: number;
  proposedHourlyRate: number;
  qualification: string;
  trcnNumber?: string;
  stage: 'APPLIED' | 'INTERVIEW' | 'CLEARANCE_REVIEW' | 'READY_TO_ONBOARD' | 'ONBOARDED' | 'DECLINED';
  documentsCollected: {
    cvAndApplication: boolean;
    academicCertificates: boolean;
    trcnOrTradeLicense: boolean;
    governmentId: boolean;
    medicalFitnessCert: boolean;
  };
  referenceChecks: Array<{
    id: string;
    refereeName: string;
    organization: string;
    contact: string;
    status: 'VERIFIED' | 'PENDING' | 'FLAGGED';
    notes: string;
  }>;
  safeguardingClearance: {
    dbsStatus: ClearanceStatus;
    dbsRef: string;
    policeClearanceStatus: ClearanceStatus;
    childSafeguardingSigned: boolean;
  };
  onboardedStaffId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HrPerformanceReview {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  position: string;
  reviewCycle: string;
  reviewerName: string;
  reviewDate: string;
  status: 'DRAFT' | 'SUBMITTED' | 'ACKNOWLEDGED' | 'RATIFIED';
  pedagogicalOrOperationalScore: number; // 1-5
  punctualityAndAttendanceScore: number; // 1-5
  safeguardingAndComplianceScore: number; // 1-5
  overallRating: number; // 1-5
  pdHoursCompleted: number;
  pdHoursTarget: number;
  milestones: Array<{
    id: string;
    title: string;
    targetDate: string;
    progressPct: number;
    status: 'COMPLETED' | 'ON_TRACK' | 'AT_RISK';
  }>;
  strengths: string;
  developmentPlan: string;
  meritRecommendation: 'STANDARD_RETENTION' | 'MERIT_INCREMENT' | 'PROMOTION_ELIGIBLE' | 'PERFORMANCE_SUPPORT_PLAN';
}

export interface SchoolPolicyDoc {
  id: string;
  code: string;
  title: string;
  category: 'SAFEGUARDING' | 'CONDUCT' | 'LEAVE_AND_ATTENDANCE' | 'PAYROLL_AND_TAX' | 'ACADEMIC_STANDARDS';
  version: string;
  effectiveDate: string;
  summary: string;
  mandatoryForAllStaff: boolean;
}

export interface PolicyAckRecord {
  id: string;
  policyId: string;
  staffId: string;
  staffName: string;
  acknowledgedAt: string;
}

export interface HrSuiteStoreData {
  personnelFiles: Record<string, PersonnelDossier>;
  academicCalendar: AcademicCalendarPeriod[];
  timeAdjustments: TimeAndStipendAdjustment[];
  payrollRuns: PayrollRunRecord[];
  recruitmentRequisitions: RecruitmentRequisition[];
  recruitmentCandidates: RecruitmentCandidate[];
  appraisals: HrPerformanceReview[];
  schoolPolicies: SchoolPolicyDoc[];
  policyAcknowledgments: PolicyAckRecord[];
}

function createInitialHrStore(): HrSuiteStoreData {
  return {
    personnelFiles: {},
    academicCalendar: [
      {
        id: 'CAL-2026-T1',
        title: 'First Term 2026/2027 Active Instruction',
        type: 'TERM_SESSION',
        startDate: '2026-09-07',
        endDate: '2026-12-11',
        academicSession: '2026/2027',
        termName: 'First Term',
        countsAsWorkingSchoolDays: true,
        notes: 'Core 14-week academic instruction window.',
      },
      {
        id: 'CAL-2026-MTB1',
        title: 'First Term Mid-Term Break',
        type: 'MID_TERM_BREAK',
        startDate: '2026-10-29',
        endDate: '2026-11-02',
        academicSession: '2026/2027',
        termName: 'First Term',
        countsAsWorkingSchoolDays: false,
        notes: 'Scheduled mid-term break; excluded from staff leave day deductions.',
      },
      {
        id: 'CAL-2026-VAC1',
        title: 'Christmas & End-of-Term Vacation',
        type: 'LONG_VACATION',
        startDate: '2026-12-12',
        endDate: '2027-01-10',
        academicSession: '2026/2027',
        termName: 'Term Break',
        countsAsWorkingSchoolDays: false,
        notes: 'Annual school holiday closure (rotational campus security remains active).',
      },
      {
        id: 'CAL-2027-T2',
        title: 'Second Term 2026/2027 Active Instruction',
        type: 'TERM_SESSION',
        startDate: '2027-01-11',
        endDate: '2027-04-02',
        academicSession: '2026/2027',
        termName: 'Second Term',
        countsAsWorkingSchoolDays: true,
        notes: 'Second term instructional calendar.',
      },
    ],
    timeAdjustments: [],
    payrollRuns: [],
    recruitmentRequisitions: [],
    recruitmentCandidates: [],
    appraisals: [],
    schoolPolicies: [
      {
        id: 'POL-SG-001',
        code: 'JTIS-POL-SG-01',
        title: 'Child Safeguarding, Protection & DBS Clearance Policy',
        category: 'SAFEGUARDING',
        version: 'v3.2',
        effectiveDate: '2026-09-01',
        summary: 'Mandatory background clearance, campus visitor escort, anti-bullying, and child safety reporting obligations for all teaching and support staff.',
        mandatoryForAllStaff: true,
      },
      {
        id: 'POL-LV-002',
        code: 'JTIS-POL-HR-02',
        title: 'Faculty Attendance, Punctuality & Substitute Coverage Handbook',
        category: 'LEAVE_AND_ATTENDANCE',
        version: 'v2.4',
        effectiveDate: '2026-09-01',
        summary: 'Defines 07:30 AM daily sign-in compliance, approved leave notice windows, substitute handover lesson plans, and payroll adjustment formulas.',
        mandatoryForAllStaff: true,
      },
      {
        id: 'POL-PAY-003',
        code: 'JTIS-POL-FIN-03',
        title: 'Remuneration, PAYE Tax & Pension Compliance Schedule',
        category: 'PAYROLL_AND_TAX',
        version: 'v2.1',
        effectiveDate: '2026-09-01',
        summary: 'Explains pay bands (salaried, hourly, coaches, substitute rates), statutory PAYE income tax calculation, 8% employee / 10% employer pension, and extra-curricular stipends.',
        mandatoryForAllStaff: true,
      },
      {
        id: 'POL-CON-004',
        code: 'JTIS-POL-GOV-04',
        title: 'Staff Code of Ethics & Academic Integrity Charter',
        category: 'CONDUCT',
        version: 'v4.0',
        effectiveDate: '2026-09-01',
        summary: 'Professional standards for assessment integrity, student confidentiality, respectful communication, and parent engagement.',
        mandatoryForAllStaff: true,
      },
    ],
    policyAcknowledgments: [],
  };
}

export function readHrSuiteStore(): HrSuiteStoreData {
  ensureDataDir();
  if (!fs.existsSync(HR_SUITE_STORE_FILE)) {
    const initial = createInitialHrStore();
    fs.writeFileSync(HR_SUITE_STORE_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(HR_SUITE_STORE_FILE, 'utf-8'));
    const fallback = createInitialHrStore();
    return {
      personnelFiles: parsed.personnelFiles || {},
      academicCalendar: Array.isArray(parsed.academicCalendar) && parsed.academicCalendar.length > 0 ? parsed.academicCalendar : fallback.academicCalendar,
      timeAdjustments: Array.isArray(parsed.timeAdjustments) ? parsed.timeAdjustments : [],
      payrollRuns: Array.isArray(parsed.payrollRuns) ? parsed.payrollRuns : [],
      recruitmentRequisitions: Array.isArray(parsed.recruitmentRequisitions) ? parsed.recruitmentRequisitions : [],
      recruitmentCandidates: Array.isArray(parsed.recruitmentCandidates) ? parsed.recruitmentCandidates : [],
      appraisals: Array.isArray(parsed.appraisals) ? parsed.appraisals : [],
      schoolPolicies: Array.isArray(parsed.schoolPolicies) && parsed.schoolPolicies.length > 0 ? parsed.schoolPolicies : fallback.schoolPolicies,
      policyAcknowledgments: Array.isArray(parsed.policyAcknowledgments) ? parsed.policyAcknowledgments : [],
    };
  } catch (err) {
    console.warn('[HrSuite] Error reading hr_suite_store.json:', err);
    return createInitialHrStore();
  }
}

export function writeHrSuiteStore(data: HrSuiteStoreData): void {
  ensureDataDir();
  fs.writeFileSync(HR_SUITE_STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// =========================================================================
// UNIFIED STAFF MERGE & CROSS-MODULE LINKING HELPERS
// =========================================================================
function inferPayStructure(staff: any): PayStructureType {
  const cls = String(staff.classification || '').toLowerCase();
  const pos = String(staff.position || staff.role || '').toLowerCase();
  if (cls.includes('bank') || cls.includes('relief') || pos.includes('substitute')) return 'SUBSTITUTE';
  if (pos.includes('coach') || pos.includes('part-time') || pos.includes('instructor')) return 'PART_TIME_COACH';
  if (
    staff.contractType === 'ON_CALL' ||
    pos.includes('plumber') ||
    pos.includes('welder') ||
    pos.includes('cleaner') ||
    pos.includes('driver') ||
    pos.includes('cook')
  ) {
    return staff.netMonthlySalary && staff.netMonthlySalary > 0 ? 'SALARIED' : 'HOURLY';
  }
  return 'SALARIED';
}

function buildDefaultDossier(staff: any, existing?: Partial<PersonnelDossier>): PersonnelDossier {
  const salary = Number(staff.netMonthlySalary || 185000);
  const payStructure = existing?.payConfig?.payStructure || inferPayStructure(staff);
  const cls = String(staff.classification || '').toLowerCase();
  const contractType =
    existing?.employmentContract?.contractType ||
    (cls.includes('probat')
      ? 'PROBATIONARY'
      : cls.includes('relief') || cls.includes('bank')
      ? 'SUBSTITUTE_BANK'
      : cls.includes('temp')
      ? 'FIXED_TERM'
      : 'PERMANENT');

  return {
    staffId: staff.staffId,
    trcnNumber: existing?.trcnNumber || '',
    highestQualification: existing?.highestQualification || staff.qualificationLevel || 'B.Sc / B.Ed',
    certifications: existing?.certifications || [],
    employmentContract: {
      contractType,
      startDate: existing?.employmentContract?.startDate || staff.contractStartDate || '2025-09-01',
      endDate: existing?.employmentContract?.endDate || staff.contractEndDate || '',
      weeklyHours: existing?.employmentContract?.weeklyHours || (payStructure === 'PART_TIME_COACH' ? 16 : 40),
      probationEndDate: existing?.employmentContract?.probationEndDate || staff.probationReviewDueDate || '',
      documentRef: existing?.employmentContract?.documentRef || `CTR-${staff.staffId}`,
      signed: existing?.employmentContract?.signed ?? true,
    },
    emergencyContact: {
      name: existing?.emergencyContact?.name || '',
      relationship: existing?.emergencyContact?.relationship || '',
      phone: existing?.emergencyContact?.phone || '',
      address: existing?.emergencyContact?.address || '',
    },
    payConfig: {
      payStructure,
      baseMonthlySalary: existing?.payConfig?.baseMonthlySalary ?? salary,
      hourlyRate: existing?.payConfig?.hourlyRate ?? Math.round(salary / 160),
      dailySubstituteRate: existing?.payConfig?.dailySubstituteRate ?? 5500,
      housingAllowance: existing?.payConfig?.housingAllowance ?? 0,
      transportAllowance: existing?.payConfig?.transportAllowance ?? 0,
      responsibilityAllowance: existing?.payConfig?.responsibilityAllowance ?? 0,
      extraCurricularStipend: existing?.payConfig?.extraCurricularStipend ?? 0,
      bankName: existing?.payConfig?.bankName || 'Zenith Bank Plc',
      accountNumber: existing?.payConfig?.accountNumber || '',
      taxId: existing?.payConfig?.taxId || '',
      pensionPfa: existing?.payConfig?.pensionPfa || 'Stanbic IBTC Pension',
      pensionPin: existing?.payConfig?.pensionPin || '',
      nhfEnrolled: existing?.payConfig?.nhfEnrolled ?? false,
      payeExempt: existing?.payConfig?.payeExempt ?? false,
    },
    safeguarding: {
      dbsStatus: existing?.safeguarding?.dbsStatus || 'PENDING',
      dbsCertificateRef: existing?.safeguarding?.dbsCertificateRef || '',
      dbsExpiryDate: existing?.safeguarding?.dbsExpiryDate || '',
      policeClearanceStatus: existing?.safeguarding?.policeClearanceStatus || 'PENDING',
      medicalFitnessStatus: existing?.safeguarding?.medicalFitnessStatus || 'CLEARED',
      referencesVerified: existing?.safeguarding?.referencesVerified ?? 2,
      safeguardingTrainingDate: existing?.safeguarding?.safeguardingTrainingDate || '',
      lastVerifiedBy: existing?.safeguarding?.lastVerifiedBy || '',
    },
    personalDetails: {
      homeAddress: existing?.personalDetails?.homeAddress || '',
      dateOfBirth: existing?.personalDetails?.dateOfBirth || '',
      nextOfKinEmail: existing?.personalDetails?.nextOfKinEmail || '',
    },
    updatedAt: existing?.updatedAt || new Date().toISOString(),
  };
}

/**
 * Merges staff_store.json and non-vendor staff_profiles_registry.json entries
 * without resurrecting deleted entries.
 */
function getUnifiedStaffRoster() {
  const staffStore = readStaffStore();
  const profiles = readStaffProfilesFromDisk();
  const profileByStaffId = new Map<string, any>();
  for (const p of profiles) {
    if (p.staffId) profileByStaffId.set(String(p.staffId).toUpperCase().trim(), p);
  }

  const seenStaffIds = new Set<string>();
  const unified: any[] = [];

  for (const s of staffStore) {
    const sid = String(s.staffId || s.id).toUpperCase().trim();
    seenStaffIds.add(sid);
    const prof = profileByStaffId.get(sid);
    const specificRole = prof?.specificRole || mapSpecificRole(s.role || '', s.position || '');
    const contractType = prof?.contractType || resolveContractType(specificRole);
    const employmentCategory = prof?.employmentCategory || (specificRole === 'Teacher' ? 'TEACHING' : 'NON_TEACHING');

    unified.push({
      ...s,
      staffId: s.staffId || s.id,
      fullName: s.fullName || (s as any).name || 'Staff Member',
      email: s.email || prof?.email || '',
      phone: s.phone || prof?.phoneNumber || '',
      specificRole,
      contractType,
      employmentCategory,
      shiftSquad: prof?.shiftSquad || 'STANDBY',
      isVendor: false,
    });
  }

  // Include any non-vendor profile entries that exist only in profiles registry
  for (const p of profiles) {
    const sid = String(p.staffId || '').toUpperCase().trim();
    if (!sid || p.isVendor || seenStaffIds.has(sid)) continue;
    unified.push({
      id: p.id || p.staffId,
      staffId: p.staffId,
      fullName: p.fullName || 'Staff Member',
      name: p.fullName || 'Staff Member',
      email: p.email || '',
      phone: p.phoneNumber || '',
      role: p.specificRole || 'Staff',
      position: p.position || p.specificRole || 'Staff',
      department: p.department || 'Operations',
      status: p.status || 'ACTIVE',
      netMonthlySalary: 185000,
      classification: p.contractType === 'ON_CALL' ? 'Bank/Relief Staff' : 'Permanent Full-Time',
      specificRole: p.specificRole || 'Teacher',
      contractType: p.contractType || 'CORE_WEEKDAY',
      employmentCategory: p.employmentCategory || 'TEACHING',
      shiftSquad: p.shiftSquad || 'STANDBY',
      isVendor: false,
      profileOnly: true,
    });
  }

  return unified;
}

/**
 * Nigerian PITA progressive monthly PAYE tax estimation
 */
function calculateMonthlyPayeNaira(monthlyGross: number, monthlyPension: number, monthlyNhf: number): number {
  if (monthlyGross <= 30000) return 0; // Minimum wage exemption
  const annualGross = monthlyGross * 12;
  const annualPension = monthlyPension * 12;
  const annualNhf = monthlyNhf * 12;
  const consolidatedRelief = Math.max(200000, annualGross * 0.01) + annualGross * 0.2;
  const taxableIncome = Math.max(0, annualGross - consolidatedRelief - annualPension - annualNhf);

  let remaining = taxableIncome;
  let annualTax = 0;
  const brackets: Array<[number, number]> = [
    [300000, 0.07],
    [300000, 0.11],
    [500000, 0.15],
    [500000, 0.19],
    [1600000, 0.21],
    [Infinity, 0.24],
  ];

  for (const [cap, rate] of brackets) {
    if (remaining <= 0) break;
    const chunk = Math.min(remaining, cap);
    annualTax += chunk * rate;
    remaining -= chunk;
  }

  return Math.round(annualTax / 12);
}

/**
 * Calculate school working days between two YYYY-MM-DD dates excluding weekends and non-working calendar breaks
 */
function calculateCalendarAwareSchoolDays(startStr: string, endStr: string, calendar: AcademicCalendarPeriod[]): {
  schoolDays: number;
  excludedBreakDays: number;
  calendarNote: string;
} {
  const start = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return { schoolDays: 1, excludedBreakDays: 0, calendarNote: 'Standard 1-day fallback' };
  }

  const nonWorkingPeriods = calendar.filter((c) => !c.countsAsWorkingSchoolDays);
  let schoolDays = 0;
  let excludedBreakDays = 0;
  const matchedBreaks = new Set<string>();

  const cursor = new Date(start);
  let safety = 0;
  while (cursor <= end && safety < 366) {
    safety++;
    const day = cursor.getUTCDay();
    const iso = cursor.toISOString().split('T')[0];
    if (day !== 0 && day !== 6) {
      const hitBreak = nonWorkingPeriods.find((b) => iso >= b.startDate && iso <= b.endDate);
      if (hitBreak) {
        excludedBreakDays++;
        matchedBreaks.add(hitBreak.title);
      } else {
        schoolDays++;
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const calendarNote =
    matchedBreaks.size > 0
      ? `Excludes scheduled break(s): ${Array.from(matchedBreaks).join(', ')}`
      : 'Full school calendar window';

  return { schoolDays: Math.max(0, schoolDays), excludedBreakDays, calendarNote };
}

/**
 * Compute live attendance & leave linkage summary per staff member for a YYYY-MM period
 */
function computeAttendanceAndLeaveLinkage(periodMonth: string, store: HrSuiteStoreData) {
  const dailyLogs = readDailyAttendanceFromDisk();
  const leaves = readStaffLeavesFromDisk();
  const periodLogs = dailyLogs.filter((l: any) => String(l.dateStr || '').startsWith(periodMonth));
  const activeLogs = periodLogs.length > 0 ? periodLogs : dailyLogs.slice(0, 22);

  const attStatsByStaff = new Map<
    string,
    { present: number; absent: number; offRoster: number; late: number; expected: number }
  >();

  for (const dayLog of activeLogs) {
    const records = Array.isArray(dayLog.records) ? dayLog.records : [];
    for (const rec of records) {
      const sid = String(rec.staffId || '').toUpperCase().trim();
      if (!sid) continue;
      if (!attStatsByStaff.has(sid)) {
        attStatsByStaff.set(sid, { present: 0, absent: 0, offRoster: 0, late: 0, expected: 0 });
      }
      const stat = attStatsByStaff.get(sid)!;
      const st = String(rec.attendanceStatus || '').toUpperCase();
      if (st === 'PRESENT' || st === 'ON_CALL_ACTIVE') {
        stat.present++;
        stat.expected++;
        const arrival = String(rec.arrivalTimestamp || '').toUpperCase();
        const notes = String(rec.adminNotes || '').toLowerCase();
        const isLate =
          notes.includes('late') ||
          arrival.includes('08:') ||
          arrival.includes('09:') ||
          arrival.includes('10:');
        if (isLate) stat.late++;
      } else if (st === 'ABSENT') {
        stat.absent++;
        stat.expected++;
      } else if (st === 'OFF_ROSTER') {
        stat.offRoster++;
      }
    }
  }

  // Substitute coverage & leave days per staff
  const paidLeaveByStaff = new Map<string, number>();
  const unpaidLeaveByStaff = new Map<string, number>();
  const subStipendsByStaff = new Map<string, { days: number; amount: number }>();

  for (const lv of leaves) {
    if (String(lv.approvalStatus || '').toUpperCase() !== 'APPROVED') continue;
    const startStr = String(lv.startDateStr || lv.startDate || '').slice(0, 10);
    const endStr = String(lv.endDateStr || lv.endDate || '').slice(0, 10);
    // Check overlap with periodMonth (or include active term leaves if periodLogs empty)
    const overlapsMonth =
      startStr.startsWith(periodMonth) ||
      endStr.startsWith(periodMonth) ||
      (startStr <= `${periodMonth}-31` && endStr >= `${periodMonth}-01`);
    if (!overlapsMonth) continue;

    const { schoolDays } = calculateCalendarAwareSchoolDays(startStr, endStr, store.academicCalendar);
    const days = lv.schoolDaysCount || schoolDays || 1;
    const sid = String(lv.staffId || '').toUpperCase().trim();

    if (lv.isPaidLeave === false || lv.leaveType === 'UNPAID') {
      unpaidLeaveByStaff.set(sid, (unpaidLeaveByStaff.get(sid) || 0) + days);
    } else {
      paidLeaveByStaff.set(sid, (paidLeaveByStaff.get(sid) || 0) + days);
    }

    if (lv.substituteStaffId && lv.coverageStatus !== 'MISSED') {
      const subId = String(lv.substituteStaffId).toUpperCase().trim();
      const rate = Number(lv.substituteDailyRate || 4500);
      const prev = subStipendsByStaff.get(subId) || { days: 0, amount: 0 };
      subStipendsByStaff.set(subId, {
        days: prev.days + days,
        amount: prev.amount + days * rate,
      });
    }
  }

  return { attStatsByStaff, paidLeaveByStaff, unpaidLeaveByStaff, subStipendsByStaff, logsAnalyzed: activeLogs.length };
}

function buildPayrollPreview(periodMonth: string, store: HrSuiteStoreData): {
  periodMonth: string;
  logsAnalyzed: number;
  items: PayrollLineItem[];
  totals: {
    totalStaffCount: number;
    totalGrossPay: number;
    totalPayeTax: number;
    totalEmployeePension: number;
    totalEmployerPension: number;
    totalNhf: number;
    totalAttendanceDeductions: number;
    totalStipendsPaid: number;
    totalNetPayable: number;
  };
} {
  const roster = getUnifiedStaffRoster().filter((s) => String(s.status || 'ACTIVE').toUpperCase() !== 'LEFT');
  const { attStatsByStaff, paidLeaveByStaff, unpaidLeaveByStaff, subStipendsByStaff, logsAnalyzed } =
    computeAttendanceAndLeaveLinkage(periodMonth, store);

  const items: PayrollLineItem[] = roster.map((staff) => {
    const sid = String(staff.staffId || staff.id).toUpperCase().trim();
    const dossier = buildDefaultDossier(staff, store.personnelFiles[sid]);
    const pay = dossier.payConfig;

    const att = attStatsByStaff.get(sid) || { present: 20, absent: 0, offRoster: 0, late: 0, expected: 20 };
    const workingDaysInMonth = 22;
    const paidLeaveDays = paidLeaveByStaff.get(sid) || 0;
    const unpaidLeaveDays = unpaidLeaveByStaff.get(sid) || 0;
    const subCover = subStipendsByStaff.get(sid) || { days: 0, amount: 0 };

    const periodAdj = store.timeAdjustments.filter(
      (a) => a.staffId.toUpperCase().trim() === sid && a.periodMonth === periodMonth
    );
    const manualExtraStipend = periodAdj
      .filter((a) => a.type === 'EXTRA_CURRICULAR_STIPEND' || a.type === 'OVERTIME_HOURS')
      .reduce((acc, a) => acc + Math.max(0, Number(a.amountNaira || 0)), 0);
    const manualSubBonus = periodAdj
      .filter((a) => a.type === 'SUBSTITUTE_COVERAGE_BONUS')
      .reduce((acc, a) => acc + Math.max(0, Number(a.amountNaira || 0)), 0);
    const manualLatePenalty = periodAdj
      .filter((a) => a.type === 'LATE_ARRIVAL_DEDUCTION')
      .reduce((acc, a) => acc + Math.abs(Number(a.amountNaira || 0)), 0);
    const missedCoverageItems = periodAdj.filter((a) => a.type === 'MISSED_COVERAGE_DEDUCTION');
    const manualMissedCoveragePenalty = missedCoverageItems.reduce(
      (acc, a) => acc + Math.abs(Number(a.amountNaira || 0)),
      0
    );

    let basicPay = 0;
    let allowances = 0;

    if (pay.payStructure === 'HOURLY') {
      const hours = Math.max(0, att.present) * 8 + periodAdj.filter((a) => a.type === 'OVERTIME_HOURS').reduce((acc, a) => acc + Number(a.hoursOrDays || 0), 0);
      basicPay = Math.round(hours * (pay.hourlyRate || 1200));
      allowances = Number(pay.transportAllowance || 0);
    } else if (pay.payStructure === 'PART_TIME_COACH') {
      const sessions = Math.max(8, Math.min(24, att.present));
      basicPay = Math.round(sessions * 4 * (pay.hourlyRate || 2500));
      allowances = Number(pay.transportAllowance || 0);
    } else if (pay.payStructure === 'SUBSTITUTE') {
      const coveredDays = Math.max(subCover.days, att.present > 0 ? Math.min(att.present, 10) : 0);
      basicPay = Math.round(coveredDays * (pay.dailySubstituteRate || 5500));
      allowances = 0;
    } else {
      // SALARIED
      const base = Number(pay.baseMonthlySalary || staff.netMonthlySalary || 185000);
      basicPay = Math.round(base * 0.55);
      allowances =
        Math.round(base * 0.45) +
        Number(pay.housingAllowance || 0) +
        Number(pay.transportAllowance || 0) +
        Number(pay.responsibilityAllowance || 0);
    }

    const extraCurricularStipends = Number(pay.extraCurricularStipend || 0) + manualExtraStipend;
    const substituteCoverageStipends = subCover.amount + manualSubBonus;
    const grossEarnings = basicPay + allowances + extraCurricularStipends + substituteCoverageStipends;

    // Automated deductions from Attendance + Leave + Tax
    const dailyRate = Math.round((basicPay + allowances) / workingDaysInMonth);
    const unpaidLeaveDeduction = unpaidLeaveDays * dailyRate;
    const unexcusedAbsencePenalty = Math.max(0, att.absent) * dailyRate;
    const autoLatePenalty = att.late * 1500;
    const attendanceAndLatenessDeduction = unexcusedAbsencePenalty + autoLatePenalty + manualLatePenalty;
    const missedCoverageDeduction = manualMissedCoveragePenalty;

    const pensionable = Math.max(0, basicPay + allowances - unpaidLeaveDeduction);
    const employeePension = pay.payStructure === 'SALARIED' ? Math.round(pensionable * 0.08) : 0;
    const employerPension = pay.payStructure === 'SALARIED' ? Math.round(pensionable * 0.1) : 0;
    const nhfDeduction = pay.nhfEnrolled ? Math.round(basicPay * 0.025) : 0;
    const payeTax = pay.payeExempt
      ? 0
      : calculateMonthlyPayeNaira(
          Math.max(0, grossEarnings - unpaidLeaveDeduction),
          employeePension,
          nhfDeduction
        );

    const totalDeductions =
      payeTax +
      employeePension +
      nhfDeduction +
      attendanceAndLatenessDeduction +
      missedCoverageDeduction +
      unpaidLeaveDeduction;

    const netPayable = Math.max(0, grossEarnings - totalDeductions);

    return {
      staffId: sid,
      staffName: staff.fullName,
      department: staff.department || 'Operations',
      position: staff.position || staff.role || 'Staff',
      payStructure: pay.payStructure,
      attendanceDaysPresent: att.present,
      attendanceDaysExpected: att.expected || workingDaysInMonth,
      lateArrivalsCount: att.late,
      paidLeaveDays,
      unpaidLeaveDays,
      substituteCoverageDays: subCover.days,
      missedCoverageCount: missedCoverageItems.length,
      basicPay,
      allowances,
      extraCurricularStipends,
      substituteCoverageStipends,
      grossEarnings,
      payeTax,
      employeePension,
      employerPension,
      nhfDeduction,
      attendanceAndLatenessDeduction,
      missedCoverageDeduction,
      unpaidLeaveDeduction,
      totalDeductions,
      netPayable,
      bankName: pay.bankName || 'Zenith Bank Plc',
      accountNumber: pay.accountNumber || 'Pending KYC',
      taxId: pay.taxId || 'Pending TIN',
      pensionPin: pay.pensionPin || 'Pending RSA PIN',
    };
  });

  const totals = items.reduce(
    (acc, item) => ({
      totalStaffCount: acc.totalStaffCount + 1,
      totalGrossPay: acc.totalGrossPay + item.grossEarnings,
      totalPayeTax: acc.totalPayeTax + item.payeTax,
      totalEmployeePension: acc.totalEmployeePension + item.employeePension,
      totalEmployerPension: acc.totalEmployerPension + item.employerPension,
      totalNhf: acc.totalNhf + item.nhfDeduction,
      totalAttendanceDeductions:
        acc.totalAttendanceDeductions +
        item.attendanceAndLatenessDeduction +
        item.missedCoverageDeduction +
        item.unpaidLeaveDeduction,
      totalStipendsPaid:
        acc.totalStipendsPaid + item.extraCurricularStipends + item.substituteCoverageStipends,
      totalNetPayable: acc.totalNetPayable + item.netPayable,
    }),
    {
      totalStaffCount: 0,
      totalGrossPay: 0,
      totalPayeTax: 0,
      totalEmployeePension: 0,
      totalEmployerPension: 0,
      totalNhf: 0,
      totalAttendanceDeductions: 0,
      totalStipendsPaid: 0,
      totalNetPayable: 0,
    }
  );

  return { periodMonth, logsAnalyzed, items, totals };
}

// =========================================================================
// EXPRESS ROUTER
// =========================================================================
const router = express.Router();

/**
 * GET /api/hr/overview
 * Unified interconnected School HR Suite state
 */
router.get('/overview', (req: Request, res: Response) => {
  try {
    const periodMonth = String(req.query.periodMonth || new Date().toISOString().slice(0, 7));
    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const leaves = readStaffLeavesFromDisk();
    const { attStatsByStaff, logsAnalyzed } = computeAttendanceAndLeaveLinkage(periodMonth, store);

    const personnel = roster.map((s) => {
      const sid = String(s.staffId || s.id).toUpperCase().trim();
      const dossier = buildDefaultDossier(s, store.personnelFiles[sid]);
      const att = attStatsByStaff.get(sid);
      const staffLeaves = leaves.filter((l: any) => String(l.staffId || '').toUpperCase().trim() === sid);
      const activeLeave = staffLeaves.find((l: any) => l.approvalStatus === 'APPROVED');
      const latestAppraisal = store.appraisals.find((a) => a.staffId.toUpperCase() === sid);

      const attRate =
        att && att.expected > 0 ? Number(((att.present / att.expected) * 100).toFixed(1)) : Number(s.attendanceRate || 100);

      return {
        ...s,
        dossier,
        liveTelemetry: {
          attendanceDaysPresent: att?.present ?? 0,
          attendanceDaysExpected: att?.expected ?? 0,
          lateArrivalsCount: att?.late ?? 0,
          attendanceRate: attRate,
          activeLeave: activeLeave || null,
          totalLeavesCount: staffLeaves.length,
          latestAppraisalRating: latestAppraisal?.overallRating ?? null,
          pdHoursCompleted: latestAppraisal?.pdHoursCompleted ?? 0,
        },
      };
    });

    const payrollPreview = buildPayrollPreview(periodMonth, store);

    return res.json({
      success: true,
      periodMonth,
      logsAnalyzed,
      personnelCount: personnel.length,
      personnel,
      academicCalendar: store.academicCalendar,
      leaves,
      timeAdjustments: store.timeAdjustments,
      payrollPreview,
      payrollRuns: store.payrollRuns,
      recruitmentRequisitions: store.recruitmentRequisitions,
      recruitmentCandidates: store.recruitmentCandidates,
      appraisals: store.appraisals,
      schoolPolicies: store.schoolPolicies,
      policyAcknowledgments: store.policyAcknowledgments,
    });
  } catch (err: any) {
    console.error('[HrSuite] Error loading overview:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/hr/staff/bulk-delete
 * Bulk-deletes selected staff across all institutional stores + Cloud SQL
 */
router.post('/staff/bulk-delete', async (req: Request, res: Response) => {
  if (!hasExecutiveHrAuthority(req)) {
    return res.status(403).json({
      success: false,
      error: 'Unauthorized: Bulk staff deletion requires Admin, Executive Director, Chairman, or Proprietress clearance.',
    });
  }

  try {
    const identifiers: string[] = Array.isArray(req.body?.staffIds)
      ? req.body.staffIds
      : Array.isArray(req.body?.identifiers)
      ? req.body.identifiers
      : [];

    if (identifiers.length === 0) {
      return res.status(400).json({ success: false, error: 'Select at least one staff member to delete.' });
    }

    const result = bulkDeleteStaffMembers(identifiers);

    // Clean up extended dossiers & pending leaves for deleted staff
    const deletedKeys = new Set(
      result.deletedStaff.flatMap((d: any) =>
        [d.id, d.staffId, d.fullName].filter(Boolean).map((v: any) => String(v).toUpperCase().trim())
      )
    );
    identifiers.forEach((id) => deletedKeys.add(String(id).toUpperCase().trim()));

    const store = readHrSuiteStore();
    for (const k of Object.keys(store.personnelFiles)) {
      if (deletedKeys.has(k.toUpperCase().trim())) {
        delete store.personnelFiles[k];
      }
    }
    writeHrSuiteStore(store);

    const leaves = readStaffLeavesFromDisk();
    const cleanedLeaves = leaves.filter(
      (l: any) => !deletedKeys.has(String(l.staffId || '').toUpperCase().trim())
    );
    if (cleanedLeaves.length !== leaves.length) {
      writeStaffLeavesToDisk(cleanedLeaves);
    }

    if (mongoose.connection?.readyState === 1 && deletedKeys.size > 0) {
      StaffProfileModel.deleteMany({ staffId: { $in: Array.from(deletedKeys) } }).catch(() => {});
    }

    const actor = String(req.headers['x-user-name'] || 'Executive Director');
    notifyMutation('STAFF_BULK_DELETED', {
      deletedCount: result.deletedCount,
      deletedIds: identifiers,
      remainingCount: result.remainingCount,
    });

    if (result.deletedCount > 0) {
      pushOperationalNotification({
        title: `Bulk Staff Removal (${result.deletedCount} Removed)`,
        message: `${actor} permanently removed ${result.deletedCount} staff record(s) from the institutional HR portal.`,
        type: 'general',
        priority: 'HIGH',
        targetType: 'staff',
        ownerRole: 'ALL',
        actorName: actor,
        department: 'Human Resources',
        metricName: `Staff Registry Cleanup (${result.deletedCount})`,
        targetDate: new Date().toISOString().split('T')[0],
      });
    }

    return res.json({
      ...result,
      staff: readStaffStore(),
    });
  } catch (err: any) {
    console.error('[HrSuite] Bulk delete error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/hr/staff/:id
 * Single staff removal across all stores
 */
router.delete('/staff/:id', async (req: Request, res: Response) => {
  if (!hasExecutiveHrAuthority(req)) {
    return res.status(403).json({
      success: false,
      error: 'Unauthorized: Staff deletion requires Executive or Admin clearance.',
    });
  }
  try {
    const id = decodeURIComponent(req.params.id);
    const result = deleteStaffMember(id);
    if (!result.success) {
      return res.status(404).json(result);
    }

    const store = readHrSuiteStore();
    const sid = String(result.deletedStaff?.staffId || id).toUpperCase().trim();
    delete store.personnelFiles[sid];
    writeHrSuiteStore(store);

    const leaves = readStaffLeavesFromDisk();
    const filteredLeaves = leaves.filter(
      (l: any) => String(l.staffId || '').toUpperCase().trim() !== sid
    );
    if (filteredLeaves.length !== leaves.length) {
      writeStaffLeavesToDisk(filteredLeaves);
    }

    if (mongoose.connection?.readyState === 1) {
      StaffProfileModel.deleteOne({ $or: [{ staffId: sid }, { id }] }).catch(() => {});
    }

    notifyMutation('STAFF_DELETED', {
      deletedStaff: result.deletedStaff,
      totalStaff: result.remainingCount,
    });

    return res.json({
      ...result,
      staff: readStaffStore(),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/hr/staff/sync-registry
 * Synchronizes staff_profiles_registry.json 1:1 with staff_store.json so ghost/seed names don't linger
 */
router.post('/staff/sync-registry', (_req: Request, res: Response) => {
  try {
    const staffStore = readStaffStore();
    const existingProfiles = readStaffProfilesFromDisk();
    const vendorEntry = existingProfiles.find((p: any) => p.staffId === 'VENDOR-SEC-OUTSOURCED' || p.isVendor);

    const syncedProfiles = staffStore.map((s: any, idx: number) => {
      const specificRole = mapSpecificRole(s.role || '', s.position || '');
      const contractType = resolveContractType(specificRole);
      const employmentCategory = specificRole === 'Teacher' ? 'TEACHING' : 'NON_TEACHING';
      return {
        fullName: s.fullName || s.name,
        staffId: s.staffId || s.id,
        email: s.email || '',
        phoneNumber: s.phone || '',
        employmentCategory,
        specificRole,
        contractType,
        department: s.department || 'Operations',
        position: s.position || s.role || '',
        gender: s.gender || 'Unspecified',
        shiftSquad: idx % 2 === 0 ? 'ALPHA' : 'BETA',
        expectedHeadcount: 1,
        isVendor: false,
        status: s.status || 'ACTIVE',
      };
    });

    if (vendorEntry) syncedProfiles.push(vendorEntry);
    writeStaffProfilesToDisk(syncedProfiles);

    notifyMutation('STAFF_REGISTRY_UPDATED', { totalStaff: staffStore.length, action: 'SYNC' });

    return res.json({
      success: true,
      message: `Synchronized ${staffStore.length} canonical staff records across directory and attendance check-in roster.`,
      count: syncedProfiles.length,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PUT /api/hr/personnel/:staffId
 * Updates a staff member's Digital Personnel File & core staff fields
 */
router.put('/personnel/:staffId', (req: Request, res: Response) => {
  try {
    const sid = decodeURIComponent(req.params.staffId).toUpperCase().trim();
    const body = req.body || {};
    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const staff = roster.find((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);

    if (!staff) {
      return res.status(404).json({ success: false, error: `Staff member ${sid} not found.` });
    }

    const currentDossier = buildDefaultDossier(staff, store.personnelFiles[sid]);
    const updatedDossier: PersonnelDossier = {
      ...currentDossier,
      trcnNumber: body.trcnNumber ?? currentDossier.trcnNumber,
      highestQualification: body.highestQualification ?? currentDossier.highestQualification,
      certifications: Array.isArray(body.certifications) ? body.certifications : currentDossier.certifications,
      employmentContract: { ...currentDossier.employmentContract, ...(body.employmentContract || {}) },
      emergencyContact: { ...currentDossier.emergencyContact, ...(body.emergencyContact || {}) },
      payConfig: { ...currentDossier.payConfig, ...(body.payConfig || {}) },
      safeguarding: { ...currentDossier.safeguarding, ...(body.safeguarding || {}) },
      personalDetails: { ...currentDossier.personalDetails, ...(body.personalDetails || {}) },
      updatedAt: new Date().toISOString(),
    };

    store.personnelFiles[sid] = updatedDossier;
    writeHrSuiteStore(store);

    // Sync core staff_store fields (qualification, salary, phone, email, status)
    const staffList = readStaffStore();
    const idx = staffList.findIndex((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);
    if (idx !== -1) {
      staffList[idx] = {
        ...staffList[idx],
        qualificationLevel: updatedDossier.highestQualification,
        netMonthlySalary: Number(updatedDossier.payConfig.baseMonthlySalary || staffList[idx].netMonthlySalary),
        phone: body.phone || staffList[idx].phone,
        email: body.email || staffList[idx].email,
        status: body.status || staffList[idx].status,
        updatedAt: new Date().toISOString(),
      } as any;
      writeStaffStore(staffList);
    }

    notifyMutation('STAFF_UPDATED', { staffId: sid });
    return res.json({ success: true, dossier: updatedDossier, message: `Personnel file for ${staff.fullName} saved.` });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Academic Calendar Routes (Calendar-Aware Leave & Vacation Tracking)
 */
router.get('/calendar', (_req: Request, res: Response) => {
  const store = readHrSuiteStore();
  return res.json({ success: true, calendar: store.academicCalendar });
});

router.post('/calendar', (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.title || !body.startDate || !body.endDate) {
      return res.status(400).json({ success: false, error: 'Title, start date, and end date are required.' });
    }
    const store = readHrSuiteStore();
    const entry: AcademicCalendarPeriod = {
      id: body.id || `CAL-${Date.now().toString().slice(-6)}`,
      title: String(body.title).trim(),
      type: body.type || 'MID_TERM_BREAK',
      startDate: String(body.startDate),
      endDate: String(body.endDate),
      academicSession: body.academicSession || '2026/2027',
      termName: body.termName || 'First Term',
      countsAsWorkingSchoolDays: body.countsAsWorkingSchoolDays !== undefined ? Boolean(body.countsAsWorkingSchoolDays) : body.type === 'TERM_SESSION',
      notes: body.notes || '',
    };
    const existingIdx = store.academicCalendar.findIndex((c) => c.id === entry.id);
    if (existingIdx >= 0) store.academicCalendar[existingIdx] = entry;
    else store.academicCalendar.push(entry);

    writeHrSuiteStore(store);
    return res.status(201).json({ success: true, entry, calendar: store.academicCalendar });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/calendar/:id', (req: Request, res: Response) => {
  const store = readHrSuiteStore();
  store.academicCalendar = store.academicCalendar.filter((c) => c.id !== req.params.id);
  writeHrSuiteStore(store);
  return res.json({ success: true, calendar: store.academicCalendar });
});

/**
 * PATCH /api/hr/leaves/:id/coverage
 * Assigns a substitute teacher, coverage daily stipend rate, and paid/unpaid flag to a leave request
 */
router.patch('/leaves/:id/coverage', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const leaves = readStaffLeavesFromDisk();
    const idx = leaves.findIndex((l: any) => l.id === id || l._id === id);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'Leave record not found.' });
    }
    const current = leaves[idx];
    const store = readHrSuiteStore();
    const { schoolDays, calendarNote } = calculateCalendarAwareSchoolDays(
      current.startDateStr || String(current.startDate).slice(0, 10),
      current.endDateStr || String(current.endDate).slice(0, 10),
      store.academicCalendar
    );

    const updated = {
      ...current,
      substituteStaffId: body.substituteStaffId !== undefined ? String(body.substituteStaffId).toUpperCase().trim() : current.substituteStaffId,
      substituteStaffName: body.substituteStaffName !== undefined ? String(body.substituteStaffName).trim() : current.substituteStaffName,
      substituteDailyRate: body.substituteDailyRate !== undefined ? Number(body.substituteDailyRate) : current.substituteDailyRate || 5000,
      coverageStatus: body.coverageStatus || (body.substituteStaffName ? 'ASSIGNED' : current.coverageStatus || 'UNASSIGNED'),
      isPaidLeave: body.isPaidLeave !== undefined ? Boolean(body.isPaidLeave) : current.isPaidLeave !== false,
      schoolDaysCount: schoolDays || current.schoolDaysCount || 1,
      calendarNote,
      updatedAt: new Date().toISOString(),
    };
    leaves[idx] = updated;
    writeStaffLeavesToDisk(leaves);
    notifyMutation('STAFF_LEAVE_UPDATED', updated);

    return res.json({ success: true, leave: updated, message: 'Substitute coverage & calendar leave parameters updated.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Attendance & Time Adjustments Linked to Payroll
 */
router.get('/attendance-summary', (req: Request, res: Response) => {
  const periodMonth = String(req.query.periodMonth || new Date().toISOString().slice(0, 7));
  const store = readHrSuiteStore();
  const preview = buildPayrollPreview(periodMonth, store);
  return res.json({
    success: true,
    periodMonth,
    logsAnalyzed: preview.logsAnalyzed,
    timeAdjustments: store.timeAdjustments.filter((a) => a.periodMonth === periodMonth),
    staffAttendancePayrollLink: preview.items.map((item) => ({
      staffId: item.staffId,
      staffName: item.staffName,
      department: item.department,
      payStructure: item.payStructure,
      daysPresent: item.attendanceDaysPresent,
      daysExpected: item.attendanceDaysExpected,
      lateArrivalsCount: item.lateArrivalsCount,
      paidLeaveDays: item.paidLeaveDays,
      unpaidLeaveDays: item.unpaidLeaveDays,
      substituteCoverageDays: item.substituteCoverageDays,
      extraCurricularStipends: item.extraCurricularStipends,
      substituteCoverageStipends: item.substituteCoverageStipends,
      attendanceAndLatenessDeduction: item.attendanceAndLatenessDeduction,
      missedCoverageDeduction: item.missedCoverageDeduction,
      unpaidLeaveDeduction: item.unpaidLeaveDeduction,
    })),
  });
});

router.post('/time-adjustments', (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.staffId || !body.type) {
      return res.status(400).json({ success: false, error: 'staffId and adjustment type are required.' });
    }
    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const sid = String(body.staffId).toUpperCase().trim();
    const staff = roster.find((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);

    const adj: TimeAndStipendAdjustment = {
      id: `ADJ-${Date.now().toString().slice(-6)}`,
      staffId: sid,
      staffName: staff?.fullName || body.staffName || sid,
      periodMonth: String(body.periodMonth || new Date().toISOString().slice(0, 7)),
      type: body.type,
      hoursOrDays: Number(body.hoursOrDays || 1),
      amountNaira: Number(body.amountNaira || 0),
      reason: String(body.reason || '').trim() || 'Operational attendance/stipend adjustment',
      loggedBy: String(req.headers['x-user-name'] || 'HR Directorate'),
      date: body.date || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };
    store.timeAdjustments.unshift(adj);
    writeHrSuiteStore(store);

    return res.status(201).json({ success: true, adjustment: adj });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/time-adjustments/:id', (req: Request, res: Response) => {
  const store = readHrSuiteStore();
  store.timeAdjustments = store.timeAdjustments.filter((a) => a.id !== req.params.id);
  writeHrSuiteStore(store);
  return res.json({ success: true });
});

/**
 * Payroll & Tax Engine Endpoints
 */
router.get('/payroll/preview', (req: Request, res: Response) => {
  const periodMonth = String(req.query.periodMonth || new Date().toISOString().slice(0, 7));
  const store = readHrSuiteStore();
  const preview = buildPayrollPreview(periodMonth, store);
  return res.json({ success: true, ...preview });
});

router.get('/payroll/runs', (_req: Request, res: Response) => {
  const store = readHrSuiteStore();
  return res.json({ success: true, runs: store.payrollRuns });
});

router.post('/payroll/run', (req: Request, res: Response) => {
  try {
    const periodMonth = String(req.body?.periodMonth || new Date().toISOString().slice(0, 7));
    const periodLabel = String(req.body?.periodLabel || `Payroll Cycle ${periodMonth}`);
    const finalizeNow = Boolean(req.body?.finalize);
    const store = readHrSuiteStore();
    const preview = buildPayrollPreview(periodMonth, store);
    const actor = String(req.headers['x-user-name'] || 'Executive Director');

    const run: PayrollRunRecord = {
      id: `PAY-${periodMonth.replace('-', '')}-${Date.now().toString().slice(-4)}`,
      periodMonth,
      periodLabel,
      status: finalizeNow ? 'FINALIZED' : 'DRAFT',
      createdAt: new Date().toISOString(),
      finalizedAt: finalizeNow ? new Date().toISOString() : undefined,
      finalizedBy: finalizeNow ? actor : undefined,
      ...preview.totals,
      items: preview.items,
    };

    store.payrollRuns = [run, ...store.payrollRuns.filter((r) => r.periodMonth !== periodMonth || r.status === 'DISBURSED')];
    writeHrSuiteStore(store);

    if (finalizeNow) {
      pushOperationalNotification({
        title: `Payroll Finalized: ${periodLabel}`,
        message: `${actor} finalized payroll for ${run.totalStaffCount} staff (Net: ₦${run.totalNetPayable.toLocaleString()}, PAYE Tax: ₦${run.totalPayeTax.toLocaleString()}).`,
        type: 'general',
        priority: 'MEDIUM',
        targetId: run.id,
        targetType: 'staff',
        ownerRole: 'ALL',
        actorName: actor,
        department: 'Finance & HR',
        metricName: `Payroll ${periodMonth}`,
        targetDate: new Date().toISOString().split('T')[0],
      });
    }

    return res.status(201).json({ success: true, run });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/payroll/:runId/finalize', (req: Request, res: Response) => {
  const store = readHrSuiteStore();
  const idx = store.payrollRuns.findIndex((r) => r.id === req.params.runId);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Payroll run not found.' });

  const actor = String(req.headers['x-user-name'] || 'Executive Director');
  store.payrollRuns[idx] = {
    ...store.payrollRuns[idx],
    status: req.body?.status === 'DISBURSED' ? 'DISBURSED' : 'FINALIZED',
    finalizedAt: new Date().toISOString(),
    finalizedBy: actor,
  };
  writeHrSuiteStore(store);
  return res.json({ success: true, run: store.payrollRuns[idx] });
});

/**
 * Recruitment, Safeguarding Clearances & Direct Onboarding
 */
router.get('/recruitment', (_req: Request, res: Response) => {
  const store = readHrSuiteStore();
  return res.json({
    success: true,
    requisitions: store.recruitmentRequisitions,
    candidates: store.recruitmentCandidates,
  });
});

router.post('/recruitment/requisitions', (req: Request, res: Response) => {
  const body = req.body || {};
  if (!body.jobTitle) return res.status(400).json({ success: false, error: 'Job title is required.' });
  const store = readHrSuiteStore();
  const reqItem: RecruitmentRequisition = {
    id: `REQ-${Date.now().toString().slice(-6)}`,
    jobTitle: String(body.jobTitle).trim(),
    department: body.department || 'Science Department',
    payStructure: body.payStructure || 'SALARIED',
    contractType: body.contractType || 'PERMANENT',
    openingsCount: Number(body.openingsCount || 1),
    minimumQualification: body.minimumQualification || 'B.Sc / B.Ed + TRCN',
    justification: body.justification || '',
    status: 'OPEN',
    createdAt: new Date().toISOString(),
    createdBy: String(req.headers['x-user-name'] || 'Executive Director'),
  };
  store.recruitmentRequisitions.unshift(reqItem);
  writeHrSuiteStore(store);
  return res.status(201).json({ success: true, requisition: reqItem });
});

router.post('/recruitment/candidates', (req: Request, res: Response) => {
  const body = req.body || {};
  if (!body.fullName || !body.roleApplied) {
    return res.status(400).json({ success: false, error: 'Candidate name and role applied are required.' });
  }
  const store = readHrSuiteStore();
  const candidate: RecruitmentCandidate = {
    id: `CAN-${Date.now().toString().slice(-6)}`,
    requisitionId: body.requisitionId || '',
    fullName: String(body.fullName).trim().toUpperCase(),
    email: String(body.email || '').trim().toLowerCase(),
    phone: String(body.phone || '').trim(),
    roleApplied: String(body.roleApplied).trim(),
    department: body.department || 'Science Department',
    payStructure: body.payStructure || 'SALARIED',
    proposedMonthlySalary: Number(body.proposedMonthlySalary || 195000),
    proposedHourlyRate: Number(body.proposedHourlyRate || 2500),
    qualification: body.qualification || 'B.Sc / B.Ed',
    trcnNumber: body.trcnNumber || '',
    stage: body.stage || 'CLEARANCE_REVIEW',
    documentsCollected: {
      cvAndApplication: Boolean(body.documentsCollected?.cvAndApplication ?? true),
      academicCertificates: Boolean(body.documentsCollected?.academicCertificates ?? false),
      trcnOrTradeLicense: Boolean(body.documentsCollected?.trcnOrTradeLicense ?? false),
      governmentId: Boolean(body.documentsCollected?.governmentId ?? false),
      medicalFitnessCert: Boolean(body.documentsCollected?.medicalFitnessCert ?? false),
    },
    referenceChecks: Array.isArray(body.referenceChecks) ? body.referenceChecks : [],
    safeguardingClearance: {
      dbsStatus: body.safeguardingClearance?.dbsStatus || 'PENDING',
      dbsRef: body.safeguardingClearance?.dbsRef || '',
      policeClearanceStatus: body.safeguardingClearance?.policeClearanceStatus || 'PENDING',
      childSafeguardingSigned: Boolean(body.safeguardingClearance?.childSafeguardingSigned ?? false),
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.recruitmentCandidates.unshift(candidate);
  writeHrSuiteStore(store);
  return res.status(201).json({ success: true, candidate });
});

router.patch('/recruitment/candidates/:id', (req: Request, res: Response) => {
  const store = readHrSuiteStore();
  const idx = store.recruitmentCandidates.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Candidate not found.' });
  const cur = store.recruitmentCandidates[idx];
  const body = req.body || {};
  store.recruitmentCandidates[idx] = {
    ...cur,
    ...body,
    documentsCollected: { ...cur.documentsCollected, ...(body.documentsCollected || {}) },
    safeguardingClearance: { ...cur.safeguardingClearance, ...(body.safeguardingClearance || {}) },
    referenceChecks: Array.isArray(body.referenceChecks) ? body.referenceChecks : cur.referenceChecks,
    updatedAt: new Date().toISOString(),
  };
  writeHrSuiteStore(store);
  return res.json({ success: true, candidate: store.recruitmentCandidates[idx] });
});

router.post('/recruitment/candidates/:id/onboard', (req: Request, res: Response) => {
  try {
    const store = readHrSuiteStore();
    const idx = store.recruitmentCandidates.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, error: 'Candidate not found.' });
    const cand = store.recruitmentCandidates[idx];
    if (cand.stage === 'ONBOARDED' && cand.onboardedStaffId) {
      return res.json({ success: true, alreadyOnboarded: true, candidate: cand });
    }

    const staffList = readStaffStore();
    const nextNum = staffList.length + 1;
    const prefix = cand.payStructure === 'SUBSTITUTE' ? 'STAFF-REL' : 'STAFF-TCH';
    const staffId = req.body?.staffId || `${prefix}-${String(nextNum).padStart(3, '0')}-${Date.now().toString().slice(-3)}`;

    const newStaff: any = {
      id: `staff-${Date.now()}`,
      staffId,
      fullName: cand.fullName,
      name: cand.fullName,
      gender: req.body?.gender || 'Female',
      department: cand.department,
      position: cand.roleApplied,
      role: cand.roleApplied.toLowerCase().includes('driver') || cand.roleApplied.toLowerCase().includes('cleaner') ? 'Staff' : 'Teacher',
      disposition: cand.payStructure === 'SUBSTITUTE' ? 'Bank/Relief Reserve' : 'Permanent Academic Faculty',
      classification: cand.payStructure === 'SUBSTITUTE' ? 'Bank/Relief Staff' : 'Permanent Full-Time',
      qualificationLevel: cand.qualification,
      netMonthlySalary: cand.proposedMonthlySalary,
      email: cand.email || `${cand.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@julitola.edu.ng`,
      phone: cand.phone || '+234 800 000 0000',
      attendanceRate: 100,
      reportsSubmitted: 0,
      pendingActions: 0,
      status: 'ACTIVE',
      reportsTo: 'Adedayo Adewunmi (Head of School)',
      appointments: [
        {
          subject: cand.roleApplied,
          section: 'Secondary',
          governingDepartment: cand.department,
          classification: cand.payStructure === 'SUBSTITUTE' ? 'Bank/Relief Staff' : 'Permanent Full-Time',
          isAttendanceExempt: cand.payStructure === 'SUBSTITUTE',
        },
      ],
      attachments: [],
    };

    staffList.unshift(newStaff);
    writeStaffStore(staffList);

    // Sync to staff_profiles_registry.json as well
    const profiles = readStaffProfilesFromDisk();
    const specificRole = mapSpecificRole(newStaff.role, newStaff.position);
    const contractType = resolveContractType(specificRole);
    profiles.unshift({
      fullName: newStaff.fullName,
      staffId: newStaff.staffId,
      email: newStaff.email,
      phoneNumber: newStaff.phone,
      employmentCategory: specificRole === 'Teacher' ? 'TEACHING' : 'NON_TEACHING',
      specificRole,
      contractType,
      department: newStaff.department,
      position: newStaff.position,
      gender: newStaff.gender,
      shiftSquad: 'ALPHA',
      expectedHeadcount: 1,
      isVendor: false,
      status: 'ACTIVE',
    });
    writeStaffProfilesToDisk(profiles);

    // Create linked Digital Personnel File
    store.personnelFiles[staffId] = buildDefaultDossier(newStaff, {
      trcnNumber: cand.trcnNumber || '',
      highestQualification: cand.qualification,
      payConfig: {
        ...buildDefaultDossier(newStaff).payConfig,
        payStructure: cand.payStructure,
        baseMonthlySalary: cand.proposedMonthlySalary,
        hourlyRate: cand.proposedHourlyRate,
      },
      safeguarding: {
        dbsStatus: cand.safeguardingClearance.dbsStatus,
        dbsCertificateRef: cand.safeguardingClearance.dbsRef,
        policeClearanceStatus: cand.safeguardingClearance.policeClearanceStatus,
        medicalFitnessStatus: cand.documentsCollected.medicalFitnessCert ? 'CLEARED' : 'PENDING',
        referencesVerified: cand.referenceChecks.filter((r) => r.status === 'VERIFIED').length,
        safeguardingTrainingDate: cand.safeguardingClearance.childSafeguardingSigned
          ? new Date().toISOString().split('T')[0]
          : '',
        lastVerifiedBy: String(req.headers['x-user-name'] || 'HR Directorate'),
      },
    });

    store.recruitmentCandidates[idx] = {
      ...cand,
      stage: 'ONBOARDED',
      onboardedStaffId: staffId,
      updatedAt: new Date().toISOString(),
    };
    writeHrSuiteStore(store);

    notifyMutation('STAFF_REGISTRY_UPDATED', { staffMember: newStaff, action: 'ONBOARD' });
    pushOperationalNotification({
      title: `New Staff Onboarded: ${newStaff.fullName}`,
      message: `${newStaff.fullName} (${staffId}) passed onboarding clearance and joined ${newStaff.department} as ${newStaff.position}.`,
      type: 'general',
      priority: 'MEDIUM',
      targetId: staffId,
      targetType: 'staff',
      ownerRole: 'ALL',
      actorName: String(req.headers['x-user-name'] || 'HR Directorate'),
      department: newStaff.department,
      metricName: `Staff Onboarding ${staffId}`,
      targetDate: new Date().toISOString().split('T')[0],
    });

    return res.status(201).json({
      success: true,
      staffMember: newStaff,
      candidate: store.recruitmentCandidates[idx],
      message: `${newStaff.fullName} successfully onboarded into active staff directory & payroll.`,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Performance Reviews & Appraisals
 */
router.get('/appraisals', (_req: Request, res: Response) => {
  const store = readHrSuiteStore();
  return res.json({ success: true, appraisals: store.appraisals });
});

router.post('/appraisals', (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.staffId) return res.status(400).json({ success: false, error: 'staffId is required.' });
    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const sid = String(body.staffId).toUpperCase().trim();
    const staff = roster.find((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);

    const pScore = Number(body.pedagogicalOrOperationalScore || 4);
    const aScore = Number(body.punctualityAndAttendanceScore || 4);
    const sScore = Number(body.safeguardingAndComplianceScore || 5);
    const overall = Number(((pScore + aScore + sScore) / 3).toFixed(2));

    const review: HrPerformanceReview = {
      id: `APR-${Date.now().toString().slice(-6)}`,
      staffId: sid,
      staffName: staff?.fullName || body.staffName || sid,
      department: staff?.department || body.department || 'Academics',
      position: staff?.position || staff?.role || 'Teacher',
      reviewCycle: body.reviewCycle || 'First Term 2026/2027',
      reviewerName: body.reviewerName || String(req.headers['x-user-name'] || 'Head of School'),
      reviewDate: body.reviewDate || new Date().toISOString().split('T')[0],
      status: body.status || 'SUBMITTED',
      pedagogicalOrOperationalScore: pScore,
      punctualityAndAttendanceScore: aScore,
      safeguardingAndComplianceScore: sScore,
      overallRating: overall,
      pdHoursCompleted: Number(body.pdHoursCompleted || 0),
      pdHoursTarget: Number(body.pdHoursTarget || 20),
      milestones: Array.isArray(body.milestones) ? body.milestones : [],
      strengths: String(body.strengths || ''),
      developmentPlan: String(body.developmentPlan || ''),
      meritRecommendation: body.meritRecommendation || 'STANDARD_RETENTION',
    };

    store.appraisals.unshift(review);
    writeHrSuiteStore(store);

    return res.status(201).json({ success: true, appraisal: review });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/appraisals/:id', (req: Request, res: Response) => {
  const store = readHrSuiteStore();
  const idx = store.appraisals.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Appraisal record not found.' });
  store.appraisals[idx] = { ...store.appraisals[idx], ...req.body };
  writeHrSuiteStore(store);
  return res.json({ success: true, appraisal: store.appraisals[idx] });
});

/**
 * Employee Self-Service Portal Endpoints
 */
router.get('/self-service', (req: Request, res: Response) => {
  try {
    const queryStaffId = String(req.query.staffId || '').toUpperCase().trim();
    const userName = String(req.headers['x-user-name'] || '').toUpperCase().trim();
    const roster = getUnifiedStaffRoster();

    const matchedStaff =
      (queryStaffId && roster.find((s) => String(s.staffId || s.id).toUpperCase().trim() === queryStaffId)) ||
      (userName && roster.find((s) => String(s.fullName || '').toUpperCase().includes(userName))) ||
      roster[0];

    const store = readHrSuiteStore();
    if (!matchedStaff) {
      return res.json({
        success: true,
        staff: null,
        dossier: null,
        payslips: [],
        leaves: [],
        appraisals: [],
        policies: store.schoolPolicies,
        acknowledgments: [],
      });
    }

    const sid = String(matchedStaff.staffId || matchedStaff.id).toUpperCase().trim();
    const dossier = buildDefaultDossier(matchedStaff, store.personnelFiles[sid]);
    const periodMonth = String(req.query.periodMonth || new Date().toISOString().slice(0, 7));
    const currentPreview = buildPayrollPreview(periodMonth, store);
    const liveSlip = currentPreview.items.find((i) => i.staffId === sid) || null;

    const historicalSlips = store.payrollRuns
      .map((run) => {
        const line = run.items.find((i) => i.staffId === sid);
        return line ? { runId: run.id, periodMonth: run.periodMonth, periodLabel: run.periodLabel, status: run.status, ...line } : null;
      })
      .filter(Boolean);

    const leaves = readStaffLeavesFromDisk().filter(
      (l: any) => String(l.staffId || '').toUpperCase().trim() === sid
    );
    const appraisals = store.appraisals.filter((a) => a.staffId.toUpperCase() === sid);
    const acknowledgments = store.policyAcknowledgments.filter((p) => p.staffId.toUpperCase() === sid);

    return res.json({
      success: true,
      staff: matchedStaff,
      dossier,
      liveProjectedPayslip: liveSlip ? { periodMonth, status: 'CURRENT_PROJECTION', ...liveSlip } : null,
      historicalPayslips: historicalSlips,
      leaves,
      appraisals,
      policies: store.schoolPolicies,
      acknowledgments,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/self-service/profile', (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const sid = String(body.staffId || '').toUpperCase().trim();
    if (!sid) return res.status(400).json({ success: false, error: 'staffId is required.' });

    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const staff = roster.find((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);
    if (!staff) return res.status(404).json({ success: false, error: 'Staff profile not found.' });

    const cur = buildDefaultDossier(staff, store.personnelFiles[sid]);
    const updated: PersonnelDossier = {
      ...cur,
      emergencyContact: { ...cur.emergencyContact, ...(body.emergencyContact || {}) },
      personalDetails: { ...cur.personalDetails, ...(body.personalDetails || {}) },
      payConfig: {
        ...cur.payConfig,
        bankName: body.bankName ?? cur.payConfig.bankName,
        accountNumber: body.accountNumber ?? cur.payConfig.accountNumber,
        taxId: body.taxId ?? cur.payConfig.taxId,
        pensionPin: body.pensionPin ?? cur.payConfig.pensionPin,
      },
      updatedAt: new Date().toISOString(),
    };
    store.personnelFiles[sid] = updated;
    writeHrSuiteStore(store);

    const staffList = readStaffStore();
    const sIdx = staffList.findIndex((s) => String(s.staffId || s.id).toUpperCase().trim() === sid);
    if (sIdx !== -1) {
      staffList[sIdx] = {
        ...staffList[sIdx],
        phone: body.phone || staffList[sIdx].phone,
        email: body.email || staffList[sIdx].email,
      };
      writeStaffStore(staffList);
    }

    return res.json({ success: true, dossier: updated, message: 'Personal details and emergency contacts updated.' });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/self-service/acknowledge-policy', (req: Request, res: Response) => {
  try {
    const { policyId, staffId, staffName } = req.body || {};
    if (!policyId || !staffId) {
      return res.status(400).json({ success: false, error: 'policyId and staffId are required.' });
    }
    const store = readHrSuiteStore();
    const sid = String(staffId).toUpperCase().trim();
    const exists = store.policyAcknowledgments.find((a) => a.policyId === policyId && a.staffId === sid);
    if (!exists) {
      store.policyAcknowledgments.unshift({
        id: `ACK-${Date.now().toString().slice(-6)}`,
        policyId,
        staffId: sid,
        staffName: staffName || sid,
        acknowledgedAt: new Date().toISOString(),
      });
      writeHrSuiteStore(store);
    }
    return res.json({ success: true, acknowledgments: store.policyAcknowledgments.filter((a) => a.staffId === sid) });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/hr/compliance-report
 * Audit-ready Compliance & Accreditation Report across safeguarding, tax/pension, attendance, and substitute coverage
 */
router.get('/compliance-report', (req: Request, res: Response) => {
  try {
    const periodMonth = String(req.query.periodMonth || new Date().toISOString().slice(0, 7));
    const store = readHrSuiteStore();
    const roster = getUnifiedStaffRoster();
    const leaves = readStaffLeavesFromDisk();
    const payrollPreview = buildPayrollPreview(periodMonth, store);

    let dbsClearedCount = 0;
    let policeClearedCount = 0;
    let trcnRecordedCount = 0;
    let emergencyContactCompleteCount = 0;
    const complianceExceptions: Array<{
      staffId: string;
      staffName: string;
      department: string;
      issues: string[];
    }> = [];

    for (const s of roster) {
      const sid = String(s.staffId || s.id).toUpperCase().trim();
      const d = buildDefaultDossier(s, store.personnelFiles[sid]);
      const issues: string[] = [];

      if (d.safeguarding.dbsStatus === 'CLEARED') dbsClearedCount++;
      else issues.push(`DBS Safeguarding: ${d.safeguarding.dbsStatus}`);

      if (d.safeguarding.policeClearanceStatus === 'CLEARED') policeClearedCount++;
      else issues.push(`Police Clearance: ${d.safeguarding.policeClearanceStatus}`);

      if (d.trcnNumber && d.trcnNumber.trim().length > 0) trcnRecordedCount++;
      else if (s.employmentCategory === 'TEACHING') issues.push('Missing TRCN Registration Number');

      if (d.emergencyContact.name && d.emergencyContact.phone) emergencyContactCompleteCount++;
      else issues.push('Incomplete Emergency Contact');

      if (issues.length > 0) {
        complianceExceptions.push({
          staffId: sid,
          staffName: s.fullName,
          department: s.department || 'Operations',
          issues,
        });
      }
    }

    const approvedLeaves = leaves.filter((l: any) => l.approvalStatus === 'APPROVED');
    const coveredLeaves = approvedLeaves.filter((l: any) => l.substituteStaffName || l.substituteStaffId);
    const uncoveredLeaves = approvedLeaves.filter((l: any) => !l.substituteStaffName && !l.substituteStaffId);

    const totalStaff = roster.length;
    const pct = (n: number) => (totalStaff > 0 ? Number(((n / totalStaff) * 100).toFixed(1)) : 0);

    return res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      periodMonth,
      metrics: {
        totalActiveStaff: totalStaff,
        dbsClearedCount,
        dbsCompliancePct: pct(dbsClearedCount),
        policeClearedCount,
        policeCompliancePct: pct(policeClearedCount),
        trcnRecordedCount,
        emergencyContactCompleteCount,
        emergencyContactPct: pct(emergencyContactCompleteCount),
        approvedLeavesCount: approvedLeaves.length,
        substituteCoveredCount: coveredLeaves.length,
        uncoveredLeavesCount: uncoveredLeaves.length,
        totalMonthlyPayeTax: payrollPreview.totals.totalPayeTax,
        totalEmployeePension: payrollPreview.totals.totalEmployeePension,
        totalEmployerPension: payrollPreview.totals.totalEmployerPension,
        totalNhfRemittance: payrollPreview.totals.totalNhf,
        totalAttendanceDeductions: payrollPreview.totals.totalAttendanceDeductions,
      },
      uncoveredLeaves,
      complianceExceptions,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
