export type PayStructureType = 'SALARIED' | 'HOURLY' | 'PART_TIME_COACH' | 'SUBSTITUTE';
export type ClearanceStatus = 'CLEARED' | 'PENDING' | 'EXPIRED' | 'NOT_SUBMITTED';

export interface PersonnelCertification {
  id: string;
  name: string;
  issuer: string;
  issuedDate: string;
  expiryDate?: string;
  verified: boolean;
}

export interface PersonnelDossier {
  staffId: string;
  trcnNumber: string;
  highestQualification: string;
  certifications: PersonnelCertification[];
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

export interface HrPersonnelItem {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  position: string;
  department: string;
  status: string;
  classification?: string;
  qualificationLevel?: string;
  netMonthlySalary?: number;
  employmentCategory?: 'TEACHING' | 'NON_TEACHING';
  specificRole?: string;
  contractType?: string;
  dossier: PersonnelDossier;
  liveTelemetry: {
    attendanceDaysPresent: number;
    attendanceDaysExpected: number;
    lateArrivalsCount: number;
    attendanceRate: number;
    activeLeave: any | null;
    totalLeavesCount: number;
    latestAppraisalRating: number | null;
    pdHoursCompleted: number;
  };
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
  periodMonth: string;
  type:
    | 'EXTRA_CURRICULAR_STIPEND'
    | 'SUBSTITUTE_COVERAGE_BONUS'
    | 'LATE_ARRIVAL_DEDUCTION'
    | 'MISSED_COVERAGE_DEDUCTION'
    | 'OVERTIME_HOURS';
  hoursOrDays: number;
  amountNaira: number;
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
  pedagogicalOrOperationalScore: number;
  punctualityAndAttendanceScore: number;
  safeguardingAndComplianceScore: number;
  overallRating: number;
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
  meritRecommendation:
    | 'STANDARD_RETENTION'
    | 'MERIT_INCREMENT'
    | 'PROMOTION_ELIGIBLE'
    | 'PERFORMANCE_SUPPORT_PLAN';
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

export interface HrOverviewResponse {
  success: boolean;
  periodMonth: string;
  logsAnalyzed: number;
  personnelCount: number;
  personnel: HrPersonnelItem[];
  academicCalendar: AcademicCalendarPeriod[];
  leaves: any[];
  timeAdjustments: TimeAndStipendAdjustment[];
  payrollPreview: {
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
  };
  payrollRuns: PayrollRunRecord[];
  recruitmentRequisitions: RecruitmentRequisition[];
  recruitmentCandidates: RecruitmentCandidate[];
  appraisals: HrPerformanceReview[];
  schoolPolicies: SchoolPolicyDoc[];
  policyAcknowledgments: PolicyAckRecord[];
}

export function buildHrHeaders(currentUser?: { id?: string; name?: string; role?: string }) {
  return {
    'Content-Type': 'application/json',
    'x-user-role': currentUser?.role || 'Executive Director',
    'x-user-id': currentUser?.id || 'usr-director',
    'x-user-name': currentUser?.name || 'Executive Director',
  };
}

export function formatNaira(val: number | undefined): string {
  return `₦${Math.round(Number(val || 0)).toLocaleString('en-NG')}`;
}
