/**
 * Julitola International Schools (JTIS) Institutional KPI Schema & Governance Contracts
 * JTOS (Julitola OmniSchool Operating System) Workspace Backend
 *
 * "Decisions First, Data Second" Design Philosophy:
 * Strictly enforces that no arbitrary numeric data can be collected or recorded without:
 * 1. associatedDecision: Explaining the specific strategic decision this metric exists to support.
 * 2. decisionOwnerRole: Strictly restricted to executive-level governance titles:
 *    ('Chairman' | 'Executive Director' | 'Principal' | 'Fleet Manager' | 'Head of School' | 'Proprietress').
 * 3. reviewCadence: Explaining how frequently this owner makes or reviews the decision:
 *    ('daily' | 'weekly' | 'termly' | 'quarterly').
 * 4. Tracking metadata: lastReviewedAt and actionTriggered flag.
 */

import { z } from 'zod';

// ============================================================================
// 1. INSTITUTIONAL CONSTANTS & WAT DATE RESOLUTION
// ============================================================================

export function getActiveWATDate(): {
  dateStr: string;
  ordinalStr: string;
  isoDate: string;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const parts = formatter.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Sunday';
  const day = parts.find((p) => p.type === 'day')?.value || '18';
  const month = parts.find((p) => p.type === 'month')?.value || 'October';
  const year = parts.find((p) => p.type === 'year')?.value || '2026';

  const dayNum = parseInt(day, 10);
  const mod100 = dayNum % 100;
  const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][dayNum % 10] || 'th');

  return {
    dateStr: `${weekday}, ${dayNum} ${month} ${year}`,
    ordinalStr: `${weekday}, ${dayNum}${suffix} ${month} ${year}`,
    isoDate: now.toISOString().slice(0, 10),
  };
}

const currentWAT = getActiveWATDate();

export const JTOS_INSTITUTIONAL_STANDARDS = {
  institution: 'Julitola International Schools (JTIS)',
  consultancyFramework: 'Julitola International Schools (JTIS) Institutional Standards',
  frameworkVersion: '2026.10-Q4-DECISION-FIRST',
  activeSession: '2026/2027 Academic Session',
  activeDashboardDate: currentWAT.dateStr,
  activeDashboardDateOrdinal: currentWAT.ordinalStr,
  complianceBaselineMultiplier: 1.0,
} as const;

export const JTIS_INSTITUTIONAL_STANDARDS = JTOS_INSTITUTIONAL_STANDARDS;

// ============================================================================
// 2. "DECISIONS FIRST, DATA SECOND" CORE GOVERNANCE CONTRACTS
// ============================================================================

/**
 * Strictly restricted to executive-level governance titles
 */
export const ExecutiveGovernanceRoleSchema = z.enum([
  'Chairman',
  'Executive Director',
  'Principal',
  'Fleet Manager',
  'Head of School',
  'Proprietress',
]);
export type ExecutiveGovernanceRole = z.infer<typeof ExecutiveGovernanceRoleSchema>;

/**
 * Review Cadence Enum explaining how frequently this owner makes/reviews the decision
 */
export const ReviewCadenceSchema = z.enum(['daily', 'weekly', 'termly', 'quarterly']);
export type ReviewCadence = z.infer<typeof ReviewCadenceSchema>;

/**
 * Accountable Metric Schema:
 * Disallows arbitrary numeric data collection. Every metric MUST explicitly state:
 * - associatedDecision (string)
 * - decisionOwnerRole (ExecutiveGovernanceRole)
 * - reviewCadence (ReviewCadence)
 * - lastReviewedAt (string/ISO)
 * - actionTriggered (boolean)
 */
export const AccountableMetricSchema = z.object({
  id: z.string().optional(),
  metricKey: z.string().min(2),
  metricLabel: z.string().min(3),
  currentValue: z.number(),
  targetBaseline: z.number(),
  comparisonOperator: z.enum(['GTE', 'LTE', 'EQ', 'RANGE']).default('GTE'),
  acceptableRange: z
    .object({
      min: z.number(),
      max: z.number(),
    })
    .optional(),
  unit: z.string().default('%'),
  associatedDecision: z
    .string()
    .min(10, 'Every metric must explicitly explain the specific strategic decision it exists to support ("Decisions First, Data Second").'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema,
  reviewCadence: ReviewCadenceSchema,
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  mandatoryDirectiveOnBreach: z.string().optional(),
  notes: z.string().optional(),
});
export type AccountableMetric = z.infer<typeof AccountableMetricSchema>;

/**
 * Mongoose Schema Definition Descriptor for MongoDB / Mongoose ODM environments
 */
export const AccountableMetricMongooseSchemaDefinition = {
  metricKey: { type: String, required: true, index: true },
  metricLabel: { type: String, required: true },
  currentValue: { type: Number, required: true },
  targetBaseline: { type: Number, required: true },
  comparisonOperator: {
    type: String,
    enum: ['GTE', 'LTE', 'EQ', 'RANGE'],
    default: 'GTE',
  },
  acceptableRange: {
    min: { type: Number },
    max: { type: Number },
  },
  unit: { type: String, default: '%' },
  associatedDecision: {
    type: String,
    required: [true, 'Associated decision is strictly mandatory under Decisions First, Data Second architecture'],
  },
  decisionOwnerRole: {
    type: String,
    enum: ['Chairman', 'Executive Director', 'Principal', 'Fleet Manager', 'Head of School', 'Proprietress'],
    required: true,
    index: true,
  },
  reviewCadence: {
    type: String,
    enum: ['daily', 'weekly', 'termly', 'quarterly'],
    required: true,
  },
  lastReviewedAt: { type: Date, default: Date.now },
  actionTriggered: { type: Boolean, default: false },
  mandatoryDirectiveOnBreach: { type: String },
  notes: { type: String },
};

/**
 * Authoritative Catalog of Pre-configured Accountable Institutional Metrics
 */
export const ACCOUNTABLE_OPERATIONAL_METRICS_CATALOG: AccountableMetric[] = [
  {
    metricKey: 'staff_attendance_rate',
    metricLabel: 'Faculty & Administrative Staff Attendance Rate',
    currentValue: 90.0,
    targetBaseline: 90.0,
    comparisonOperator: 'GTE',
    unit: '%',
    associatedDecision:
      'Determine whether emergency relief teacher deployment or disciplinary review is mandated to maintain continuous classroom pedagogical coverage.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Deploy designated bank/relief teachers to unstaffed classrooms within 30 minutes and issue 24-hour attendance rectification queries.',
  },
  {
    metricKey: 'transit_route_optimization',
    metricLabel: 'School Bus Transit Route Optimization & On-Time Arrival',
    currentValue: 95.0,
    targetBaseline: 95.0,
    comparisonOperator: 'GTE',
    unit: '%',
    associatedDecision:
      'Approve emergency traffic corridor diversion, fuel replenishment, or dispatch backup fleet units to eliminate transit delays.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'daily',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Activate secondary arterial route bypass, deploy Standby Bus 06, and broadcast automated SMS transit updates to affected parents.',
  },
  {
    metricKey: 'healing_bay_emergency_response',
    metricLabel: 'Healing Bay Clinical Emergency Response Latency',
    currentValue: 4.2,
    targetBaseline: 10.0,
    comparisonOperator: 'LTE',
    unit: 'minutes',
    associatedDecision:
      'Ratify emergency hospital medical referral, ambulance dispatch, and immediate parental emergency notifications.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Initiate Level-1 clinical trauma escort to partner hospital and dispatch executive telephonic briefing to parents and Proprietress.',
  },
  {
    metricKey: 'terminal_fee_collection_efficiency',
    metricLabel: 'Tuition Fee Recovery & Revenue Floor Efficiency',
    currentValue: 96.8,
    targetBaseline: 95.0,
    comparisonOperator: 'GTE',
    unit: '%',
    associatedDecision:
      'Decide whether to authorize structured installment agreements, enforce exam gate clearance protocols, or allocate bursary subsidies.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'weekly',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Convene mandatory finance conference with fee defaulter guardians and issue formal conditional promissory notes before assessment window.',
  },
  {
    metricKey: 'internal_exam_pass_rate',
    metricLabel: 'Internal Continuous Assessment Pass Rate Floor',
    currentValue: 88.5,
    targetBaseline: 85.0,
    comparisonOperator: 'GTE',
    unit: '%',
    associatedDecision:
      'Mandate compulsory weekend booster clinics, lesson plan curriculum revisions, or teacher instructional intervention.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'termly',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Schedule mandatory 4-week intensive remedial clinics in Science and Mathematics, and reassign senior subject peer mentors.',
  },
  {
    metricKey: 'student_retention_index',
    metricLabel: 'Year-on-Year Student Retention & Cohort Stability',
    currentValue: 97.3,
    targetBaseline: 95.0,
    comparisonOperator: 'GTE',
    unit: '%',
    associatedDecision:
      'Approve targeted tuition discount packages, family retention incentives, and academic support consultations to curb withdrawal.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'quarterly',
    lastReviewedAt: new Date().toISOString(),
    actionTriggered: false,
    mandatoryDirectiveOnBreach:
      'Convene executive parent advisory roundtable and offer sibling loyalty retention packages to families signaling withdrawal.',
  },
];

// ============================================================================
// 3. PROFILE-SPECIFIC DECISION SCHEMAS
// ============================================================================

export const AdminOfficerDailyLogSchema = z.object({
  officerName: z.string().default('Ms. Skirullahi Damilola'),
  staffId: z.string().default('STAFF-ADM-004'),
  logDate: z.string().default(currentWAT.ordinalStr),
  documentAccuracyScore: z.number().min(0).max(1),
  communicationEfficiencyScore: z.number().min(0).max(1),
  communicationReviewOnTimeRate: z.number().min(0).max(1),
  studentEnrollmentDossiersProcessed: z.number().int().min(0).default(0),
  dossiersDefectFreeRate: z.number().min(0).max(1).default(1.0),
  hrStaffDossierComplianceRate: z.number().min(0).max(1).default(1.0),
  stockReconciliationAccuracy: z.number().min(0).max(1).default(1.0),
  feeBillingInputPunctuality: z.number().min(0).max(1).default(1.0),
  associatedDecision: z
    .string()
    .default(
      'Verify pupil admission dossiers and tuition inputs to decide if student clearance credentials may be issued.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
  reviewCadence: ReviewCadenceSchema.default('daily'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type AdminOfficerDailyLog = z.infer<typeof AdminOfficerDailyLogSchema>;

export const FleetOperationsDailyLogSchema = z.object({
  officerName: z.string().default('Mrs. Victoria Adeyemi'),
  staffId: z.string().default('STAFF-OPS-011'),
  logDate: z.string().default(currentWAT.ordinalStr),
  rosterPreparedBeforeOpsRate: z.number().min(0).max(1),
  operationalPunctualityRate: z.number().min(0).max(1),
  routeDeviationsMonthlyCount: z.number().int().min(0),
  routeComplianceRate: z.number().min(0).max(1),
  emergencyResponseMinutes: z.number().min(0),
  activeBusesDispatched: z.number().int().min(0).default(6),
  driverPreTripChecklistCompleted: z.boolean().default(true),
  standbyBusStandbyReady: z.boolean().default(true),
  passengerManifestVerified: z.boolean().default(true),
  fuelVoucherMatchedGpsKilometers: z.boolean().default(true),
  associatedDecision: z
    .string()
    .default(
      'Authorise daily bus morning departure release or deploy standby vehicle upon route corridor delay.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Fleet Manager'),
  reviewCadence: ReviewCadenceSchema.default('daily'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type FleetOperationsDailyLog = z.infer<typeof FleetOperationsDailyLogSchema>;

export const FleetDataManagementDailyLogSchema = z.object({
  officerName: z.string().default('Mr. Shola Samuel Durowaiye'),
  staffId: z.string().default('STAFF-DAT-012'),
  logDate: z.string().default(currentWAT.ordinalStr),
  maintenanceRecordAccuracy: z.number().min(0).max(1),
  serverIntegrationRate: z.number().min(0).max(1),
  monthlyRecommendationsCount: z.number().int().min(0),
  dataSecurityIncidentsCount: z.number().int().min(0),
  gpsTelemetryUptime: z.number().min(0).max(1).default(1.0),
  digitalFuelLedgerMatched: z.boolean().default(true),
  telemetryLatencySeconds: z.number().min(0).default(1.5),
  associatedDecision: z
    .string()
    .default(
      'Approve vehicle maintenance overhaul requisitions and digital telemetry security protocol.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Fleet Manager'),
  reviewCadence: ReviewCadenceSchema.default('weekly'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type FleetDataManagementDailyLog = z.infer<typeof FleetDataManagementDailyLogSchema>;

export const AcademicLeadRoleTypeSchema = z.enum(['Academic Lead', 'HOD']);
export type AcademicLeadRoleType = z.infer<typeof AcademicLeadRoleTypeSchema>;

export const AcademicLeadDailyLogSchema = z.object({
  officerName: z.string(),
  staffId: z.string(),
  roleType: AcademicLeadRoleTypeSchema,
  department: z.string().default('Academics'),
  logDate: z.string().default(currentWAT.ordinalStr),
  internalPassRate: z.number().min(0).max(1),
  externalPassRate: z.number().min(0).max(1),
  studentAttendanceRate: z.number().min(0).max(1),
  curriculumCoverageRate: z.number().min(0).max(1),
  observationComplianceRate: z.number().min(0).max(1),
  annualScoreImprovementRate: z.number().min(-1).max(2),
  examProcessingAccuracy: z.number().min(0).max(1),
  lessonPlanSubmissionPunctuality: z.number().min(0).max(1).default(1.0),
  remedialInterventionActive: z.boolean().default(true),
  associatedDecision: z
    .string()
    .default(
      'Ratify scheme of work curriculum pacing and approve mandatory remedial intervention for struggling cohorts.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Executive Director'),
  reviewCadence: ReviewCadenceSchema.default('weekly'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type AcademicLeadDailyLog = z.infer<typeof AcademicLeadDailyLogSchema>;

export const OperationsSupportDailyLogSchema = z.object({
  officerName: z.string().default('Kola Olukaye'),
  staffId: z.string().default('STAFF-OPS-006'),
  logDate: z.string().default(currentWAT.ordinalStr),
  healthEmergencyResponseMinutes: z.number().min(0),
  welfareResolutionHours: z.number().min(0),
  budgetVariancePercent: z.number(),
  mealServicePunctualityRate: z.number().min(0).max(1),
  kitchenInspectionScore: z.number().min(0).max(1),
  complianceAuditsScore: z.number().min(0).max(1),
  generatorUptimeRate: z.number().min(0).max(1).default(1.0),
  waterSanitationCheckPassed: z.boolean().default(true),
  securityPerimeterClearance: z.boolean().default(true),
  associatedDecision: z
    .string()
    .default(
      'Approve emergency facilities repairs, student welfare resolutions, and health clinic equipment dispatches.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
  reviewCadence: ReviewCadenceSchema.default('daily'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type OperationsSupportDailyLog = z.infer<typeof OperationsSupportDailyLogSchema>;

export const HeadOfSchoolDailyLogSchema = z.object({
  officerName: z.string().default('Head of School'),
  staffId: z.string().default('STAFF-HOS-001'),
  roleTitle: z.string().default('Head of School (HOS)'),
  logDate: z.string().default(currentWAT.ordinalStr),
  internalPassRate: z.number().min(0).max(1),
  externalPassRate: z.number().min(0).max(1),
  studentAttendanceRate: z.number().min(0).max(1),
  yoyEnrollmentGrowth: z.number().min(0),
  feeCollectionEfficiency: z.number().min(0).max(1),
  budgetAdherenceVariance: z.number().min(0),
  reportSubmissionAccuracy: z.number().min(0).max(1),
  educationAuthorityComplianceRate: z.number().min(0).max(1),
  teacherRetentionRate: z.number().min(0).max(1).default(0.98),
  parentSatisfactionIndex: z.number().min(0).max(1).default(0.95),
  associatedDecision: z
    .string()
    .default(
      'Certify statutory school operational standing and execute board governance directives across all departments.'
    ),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
  reviewCadence: ReviewCadenceSchema.default('daily'),
  lastReviewedAt: z.string().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().default(false),
  notes: z.string().optional(),
});
export type HeadOfSchoolDailyLog = z.infer<typeof HeadOfSchoolDailyLogSchema>;

// Standards Constants
export const ADMIN_OFFICER_STANDARDS = {
  docAccuracyWeight: 0.25,
  communicationEfficiencyThreshold: 0.2,
  communicationReviewTarget: 1.0,
};

export const FLEET_OPERATIONS_STANDARDS = {
  rosterPreparationTarget: 1.0,
  minOperationalPunctuality: 0.95,
  maxRouteDeviationsMonthly: 3,
  minRouteComplianceRate: 0.95,
  maxEmergencyResponseMinutes: 30,
};

export const FLEET_DATA_MANAGEMENT_STANDARDS = {
  maintenanceRecordAccuracyRange: { min: 0.95, max: 1.0 },
  serverIntegrationTarget: 1.0,
  minMonthlyRecommendations: 2,
  maxDataSecurityIncidents: 0,
};

export const ACADEMIC_LEAD_STANDARDS = {
  minInternalPassRateAcademicLead: 0.9,
  minInternalPassRateHOD: 0.85,
  minExternalPassRate: 0.75,
  minStudentAttendanceRate: 0.7,
  curriculumCoverageTarget: 1.0,
  observationComplianceTarget: 1.0,
  targetAnnualScoreImprovement: 0.1,
  examProcessingAccuracyTarget: 0.99,
};

export const OPERATIONS_SUPPORT_STANDARDS = {
  maxHealthEmergencyResponseMinutes: 10,
  maxWelfareResolutionHours: 48,
  allowedBudgetVariancePercent: 5,
  minMealServicePunctuality: 0.98,
  minKitchenInspectionScore: 0.95,
  complianceAuditsTarget: 1.0,
};

export const HEAD_OF_SCHOOL_STANDARDS = {
  internalPassRateThreshold: 0.85,
  externalPassRateThreshold: 0.75,
  minStudentAttendanceRate: 0.7,
  yoyEnrollmentGrowthBaseline: 0.9,
  feeCollectionEfficiencyFloor: 0.95,
  maxBudgetAdherenceVariance: 0.1,
  reportSubmissionAccuracyTarget: 1.0,
  educationAuthorityComplianceTarget: 1.0,
};

// ============================================================================
// 4. COMPLIANCE EVALUATION RESULT INTERFACES
// ============================================================================

export type MetricEvaluationStatus = 'OPTIMAL' | 'ACCEPTABLE' | 'DEFICIENT' | 'CRITICAL_BREACH';

export interface EvaluatedMetricBoundary {
  metricKey: string;
  metricLabel: string;
  actualValue: number | string | boolean;
  benchmarkRequirement: string;
  isCompliant: boolean;
  boundaryStatus: MetricEvaluationStatus;
  deviation: number;
  assignedWeight: number;
  calculatedScore: number;
  observationNote: string;
  associatedDecision: string;
  decisionOwnerRole: ExecutiveGovernanceRole;
  reviewCadence: ReviewCadence;
}

export interface ProfileComplianceEvaluation {
  profileKey:
    | 'administrative_officer'
    | 'fleet_operations_coordinator'
    | 'fleet_data_management_officer'
    | 'academic_lead_hod'
    | 'operations_support_lead'
    | 'head_of_school'
    | 'hos';
  officerName: string;
  staffId: string;
  roleTitle: string;
  logDate: string;
  evaluatedAt: string;
  boundaries: EvaluatedMetricBoundary[];
  totalAssignedWeight: number;
  unweightedComplianceScore: number;
  weightedComplianceScore: number;
  boundaryGateDiscount: number;
  absoluteComplianceMultiplier: number;
  complianceGrade: 'EXEMPLARY' | 'COMPLIANT' | 'NEEDS_IMPROVEMENT' | 'NON_COMPLIANT';
  criticalBreachesCount: number;
  remedialDirectives: string[];
}

// ============================================================================
// 5. EVALUATION ENGINES WITH DECISION BINDINGS
// ============================================================================

export function validateAndScoreAdministrativeLog(rawLog: unknown): ProfileComplianceEvaluation {
  const log = AdminOfficerDailyLogSchema.parse(rawLog);
  const boundaries: EvaluatedMetricBoundary[] = [];

  const docAccWeight = ADMIN_OFFICER_STANDARDS.docAccuracyWeight;
  const docAccCompliant = log.documentAccuracyScore >= 0.95;
  boundaries.push({
    metricKey: 'documentAccuracyScore',
    metricLabel: 'Document & Dossier Accuracy Rate',
    actualValue: log.documentAccuracyScore,
    benchmarkRequirement: 'Target >= 0.95 (Assigned Weight: 0.25)',
    isCompliant: docAccCompliant,
    boundaryStatus: log.documentAccuracyScore >= 0.95 ? 'OPTIMAL' : log.documentAccuracyScore >= 0.85 ? 'ACCEPTABLE' : 'DEFICIENT',
    deviation: +(log.documentAccuracyScore - 1.0).toFixed(4),
    assignedWeight: docAccWeight,
    calculatedScore: +(log.documentAccuracyScore * docAccWeight).toFixed(4),
    observationNote: docAccCompliant
      ? 'Document accuracy meets institutional fidelity benchmark.'
      : 'Document accuracy fell below 95%; verify pupil admission dossiers.',
    associatedDecision: 'Determine student admission file completeness prior to issuing student registry credentials.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
  });

  const commEffThreshold = ADMIN_OFFICER_STANDARDS.communicationEfficiencyThreshold;
  const commEffCompliant = log.communicationEfficiencyScore >= commEffThreshold;
  boundaries.push({
    metricKey: 'communicationEfficiencyScore',
    metricLabel: 'Communication Efficiency Benchmark',
    actualValue: log.communicationEfficiencyScore,
    benchmarkRequirement: `Strict Threshold >= ${commEffThreshold.toFixed(2)} (20%)`,
    isCompliant: commEffCompliant,
    boundaryStatus: commEffCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: +(log.communicationEfficiencyScore - commEffThreshold).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(commEffCompliant ? 0.25 : Math.max(0, log.communicationEfficiencyScore / commEffThreshold) * 0.25).toFixed(4),
    observationNote: commEffCompliant
      ? `Communication efficiency satisfies mandatory threshold.`
      : `CRITICAL: Communication efficiency breached lower threshold of 20%.`,
    associatedDecision: 'Decide whether to reassign front-desk executive correspondence duties.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'weekly',
  });

  const commRevTarget = ADMIN_OFFICER_STANDARDS.communicationReviewTarget;
  const commRevCompliant = log.communicationReviewOnTimeRate >= commRevTarget;
  boundaries.push({
    metricKey: 'communicationReviewOnTimeRate',
    metricLabel: 'Communication Review Timeliness Target',
    actualValue: log.communicationReviewOnTimeRate,
    benchmarkRequirement: `Mandatory Target = ${commRevTarget.toFixed(2)} (100% on time)`,
    isCompliant: commRevCompliant,
    boundaryStatus: commRevCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.communicationReviewOnTimeRate - commRevTarget).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(log.communicationReviewOnTimeRate * 0.25).toFixed(4),
    observationNote: commRevCompliant
      ? '100% of executive communications reviewed on schedule.'
      : 'Communication review target missed.',
    associatedDecision: 'Decide whether to escalate pending ministerial or parent correspondence to Chairman office.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'weekly',
  });

  const adminOpsAverage = +(
    (log.hrStaffDossierComplianceRate +
      log.stockReconciliationAccuracy +
      log.feeBillingInputPunctuality) /
    3
  ).toFixed(4);
  const adminOpsCompliant = adminOpsAverage >= 0.9;
  boundaries.push({
    metricKey: 'administrativeOperationsComposite',
    metricLabel: 'General Admin Operations (Stock, HR, Fee Entries)',
    actualValue: adminOpsAverage,
    benchmarkRequirement: 'Target >= 0.90 composite',
    isCompliant: adminOpsCompliant,
    boundaryStatus: adminOpsAverage >= 0.95 ? 'OPTIMAL' : adminOpsAverage >= 0.85 ? 'ACCEPTABLE' : 'DEFICIENT',
    deviation: +(adminOpsAverage - 1.0).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(adminOpsAverage * 0.25).toFixed(4),
    observationNote: adminOpsCompliant
      ? 'Administrative cross-functional operations in high fidelity.'
      : 'Stock reconciliation or HR file audit requires managerial attention.',
    associatedDecision: 'Decide if emergency physical stock audit is required before approving departmental requisitions.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'weekly',
  });

  return computeFinalMultiplier(
    'administrative_officer',
    log.officerName,
    log.staffId,
    'School Administrative Officer',
    log.logDate,
    boundaries
  );
}

export function validateAndScoreFleetOperationsLog(rawLog: unknown): ProfileComplianceEvaluation {
  const log = FleetOperationsDailyLogSchema.parse(rawLog);
  const boundaries: EvaluatedMetricBoundary[] = [];

  const rosterTarget = FLEET_OPERATIONS_STANDARDS.rosterPreparationTarget;
  const rosterCompliant = log.rosterPreparedBeforeOpsRate >= rosterTarget;
  boundaries.push({
    metricKey: 'rosterPreparedBeforeOpsRate',
    metricLabel: 'Roster Preparation Before Operations',
    actualValue: log.rosterPreparedBeforeOpsRate,
    benchmarkRequirement: `Target = ${rosterTarget.toFixed(2)} (100% before ops)`,
    isCompliant: rosterCompliant,
    boundaryStatus: rosterCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.rosterPreparedBeforeOpsRate - rosterTarget).toFixed(4),
    assignedWeight: 0.2,
    calculatedScore: +(log.rosterPreparedBeforeOpsRate * 0.2).toFixed(4),
    observationNote: rosterCompliant
      ? 'Bus driver rosters certified prior to dispatch.'
      : 'Roster not finalized before transit departure window.',
    associatedDecision: 'Authorize vehicle morning dispatch clearance or hold fleet pending driver verification.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'daily',
  });

  const punctualityMin = FLEET_OPERATIONS_STANDARDS.minOperationalPunctuality;
  const punctualityCompliant = log.operationalPunctualityRate >= punctualityMin;
  boundaries.push({
    metricKey: 'operationalPunctualityRate',
    metricLabel: 'Operational Departure & Arrival Punctuality',
    actualValue: log.operationalPunctualityRate,
    benchmarkRequirement: `Minimum >= ${punctualityMin.toFixed(2)} (95% on-time)`,
    isCompliant: punctualityCompliant,
    boundaryStatus: log.operationalPunctualityRate >= 0.98 ? 'OPTIMAL' : punctualityCompliant ? 'ACCEPTABLE' : 'DEFICIENT',
    deviation: +(log.operationalPunctualityRate - punctualityMin).toFixed(4),
    assignedWeight: 0.2,
    calculatedScore: +(Math.min(1, log.operationalPunctualityRate / punctualityMin) * 0.2).toFixed(4),
    observationNote: punctualityCompliant
      ? `On-time route departures achieved at ${(log.operationalPunctualityRate * 100).toFixed(1)}%.`
      : `Punctuality breached standard: ${(log.operationalPunctualityRate * 100).toFixed(1)}% < 95%.`,
    associatedDecision: 'Decide whether to deploy secondary standby buses to prevent pupil late arrival.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'daily',
  });

  const maxDev = FLEET_OPERATIONS_STANDARDS.maxRouteDeviationsMonthly;
  const deviationsCompliant = log.routeDeviationsMonthlyCount <= maxDev;
  boundaries.push({
    metricKey: 'routeDeviationsMonthlyCount',
    metricLabel: 'Monthly Route Deviations Count',
    actualValue: log.routeDeviationsMonthlyCount,
    benchmarkRequirement: `Ceiling <= ${maxDev} deviations/month`,
    isCompliant: deviationsCompliant,
    boundaryStatus: log.routeDeviationsMonthlyCount === 0 ? 'OPTIMAL' : deviationsCompliant ? 'ACCEPTABLE' : 'CRITICAL_BREACH',
    deviation: log.routeDeviationsMonthlyCount - maxDev,
    assignedWeight: 0.2,
    calculatedScore: +(deviationsCompliant ? 0.2 : 0.05),
    observationNote: deviationsCompliant
      ? `${log.routeDeviationsMonthlyCount} monthly route deviations within ceiling.`
      : `EXCEEDED: ${log.routeDeviationsMonthlyCount} deviations exceeds max monthly limit of ${maxDev}.`,
    associatedDecision: 'Determine driver route reassignment or initiate disciplinary telemetry review.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'weekly',
  });

  const minRouteComp = FLEET_OPERATIONS_STANDARDS.minRouteComplianceRate;
  const routeCompCompliant = log.routeComplianceRate >= minRouteComp;
  boundaries.push({
    metricKey: 'routeComplianceRate',
    metricLabel: 'Corridor & Stop Route Compliance Rate',
    actualValue: log.routeComplianceRate,
    benchmarkRequirement: `Minimum >= ${minRouteComp.toFixed(2)} (95%)`,
    isCompliant: routeCompCompliant,
    boundaryStatus: log.routeComplianceRate >= 0.98 ? 'OPTIMAL' : routeCompCompliant ? 'ACCEPTABLE' : 'DEFICIENT',
    deviation: +(log.routeComplianceRate - minRouteComp).toFixed(4),
    assignedWeight: 0.2,
    calculatedScore: +(routeCompCompliant ? 0.2 : 0.1),
    observationNote: routeCompCompliant
      ? `Route adherence measured at ${(log.routeComplianceRate * 100).toFixed(1)}%.`
      : `Route compliance fell below 95% threshold.`,
    associatedDecision: 'Approve permanent GPS geofenced route modifications for transit safety.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'termly',
  });

  const maxEmergencyMins = FLEET_OPERATIONS_STANDARDS.maxEmergencyResponseMinutes;
  const emergencyCompliant = log.emergencyResponseMinutes <= maxEmergencyMins;
  boundaries.push({
    metricKey: 'emergencyResponseMinutes',
    metricLabel: 'Fleet Breakdown / Emergency Response Time',
    actualValue: log.emergencyResponseMinutes,
    benchmarkRequirement: `Ceiling <= ${maxEmergencyMins} minutes`,
    isCompliant: emergencyCompliant,
    boundaryStatus: log.emergencyResponseMinutes <= 15 ? 'OPTIMAL' : emergencyCompliant ? 'ACCEPTABLE' : 'CRITICAL_BREACH',
    deviation: log.emergencyResponseMinutes - maxEmergencyMins,
    assignedWeight: 0.2,
    calculatedScore: +(emergencyCompliant ? 0.2 : 0.0),
    observationNote: emergencyCompliant
      ? `Incident response deployed in ${log.emergencyResponseMinutes} mins.`
      : `CRITICAL: Emergency response took ${log.emergencyResponseMinutes} mins (> 30-min SLA).`,
    associatedDecision: 'Decide whether to execute immediate mechanical overhaul or ground transport route.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'daily',
  });

  return computeFinalMultiplier(
    'fleet_operations_coordinator',
    log.officerName,
    log.staffId,
    'Fleet Operations Coordinator',
    log.logDate,
    boundaries
  );
}

export function validateAndScoreFleetDataManagementLog(rawLog: unknown): ProfileComplianceEvaluation {
  const log = FleetDataManagementDailyLogSchema.parse(rawLog);
  const boundaries: EvaluatedMetricBoundary[] = [];
  const range = FLEET_DATA_MANAGEMENT_STANDARDS.maintenanceRecordAccuracyRange;
  const accCompliant = log.maintenanceRecordAccuracy >= range.min && log.maintenanceRecordAccuracy <= range.max;

  boundaries.push({
    metricKey: 'maintenanceRecordAccuracy',
    metricLabel: 'Maintenance & Service Record Accuracy',
    actualValue: log.maintenanceRecordAccuracy,
    benchmarkRequirement: `Acceptable Range: 95%-100%`,
    isCompliant: accCompliant,
    boundaryStatus: accCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: 0,
    assignedWeight: 0.25,
    calculatedScore: accCompliant ? 0.25 : 0.1,
    observationNote: accCompliant ? 'Maintenance records verified.' : 'Fidelity deficit in maintenance logs.',
    associatedDecision: 'Approve vendor mechanical maintenance payouts and preventive service intervals.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'weekly',
  });

  const serverCompliant = log.serverIntegrationRate >= 1.0;
  boundaries.push({
    metricKey: 'serverIntegrationRate',
    metricLabel: 'Fleet-to-Server Live Integration Rate',
    actualValue: log.serverIntegrationRate,
    benchmarkRequirement: '100% of buses synchronized',
    isCompliant: serverCompliant,
    boundaryStatus: serverCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: 0,
    assignedWeight: 0.25,
    calculatedScore: serverCompliant ? 0.25 : 0.15,
    observationNote: serverCompliant ? '100% buses reporting live.' : 'Telemetry offline for bus subset.',
    associatedDecision: 'Determine whether to replace GPS transponders and halt un-tracked routes.',
    decisionOwnerRole: 'Fleet Manager',
    reviewCadence: 'daily',
  });

  const recsCompliant = log.monthlyRecommendationsCount >= 2;
  boundaries.push({
    metricKey: 'monthlyRecommendationsCount',
    metricLabel: 'Monthly Data Optimization Recommendations',
    actualValue: log.monthlyRecommendationsCount,
    benchmarkRequirement: 'Minimum >= 2 recommendations',
    isCompliant: recsCompliant,
    boundaryStatus: recsCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: 0,
    assignedWeight: 0.25,
    calculatedScore: recsCompliant ? 0.25 : 0.1,
    observationNote: recsCompliant ? 'Sufficient optimization proposals.' : 'Recommendations backlog.',
    associatedDecision: 'Adopt fleet efficiency modifications or route fuel allocation revisions.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'quarterly',
  });

  const securityCompliant = log.dataSecurityIncidentsCount === 0;
  boundaries.push({
    metricKey: 'dataSecurityIncidentsCount',
    metricLabel: 'Data & Server Security Incidents',
    actualValue: log.dataSecurityIncidentsCount,
    benchmarkRequirement: 'Strict 0 incidents',
    isCompliant: securityCompliant,
    boundaryStatus: securityCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: log.dataSecurityIncidentsCount,
    assignedWeight: 0.25,
    calculatedScore: securityCompliant ? 0.25 : 0.0,
    observationNote: securityCompliant ? 'Zero telemetry incidents.' : 'CRITICAL DATA BREACH DETECTED!',
    associatedDecision: 'Revoke compromised API keys and initiate institutional cybersecurity audit.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'daily',
  });

  return computeFinalMultiplier(
    'fleet_data_management_officer',
    log.officerName,
    log.staffId,
    'Fleet Data Management Officer',
    log.logDate,
    boundaries
  );
}

export function validateAndScoreAcademicLeadLog(rawLog: unknown): ProfileComplianceEvaluation {
  const log = AcademicLeadDailyLogSchema.parse(rawLog);
  const boundaries: EvaluatedMetricBoundary[] = [];
  const minInternalPass = log.roleType === 'Academic Lead' ? 0.9 : 0.85;
  const internalPassCompliant = log.internalPassRate >= minInternalPass;

  boundaries.push({
    metricKey: 'internalPassRate',
    metricLabel: `Internal Term Pass Rate (${log.roleType})`,
    actualValue: log.internalPassRate,
    benchmarkRequirement: `>= ${(minInternalPass * 100).toFixed(0)}%`,
    isCompliant: internalPassCompliant,
    boundaryStatus: internalPassCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.internalPassRate - minInternalPass).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(internalPassCompliant ? 0.25 : 0.15),
    observationNote: internalPassCompliant ? 'Satisfies academic baseline.' : 'Internal examination score deficit.',
    associatedDecision: 'Deploy weekend remedial teachers or restructure teacher subject allocations.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'termly',
  });

  const attCompliant = log.studentAttendanceRate >= 0.7;
  boundaries.push({
    metricKey: 'studentAttendanceRate',
    metricLabel: 'Classroom Student Attendance Rate',
    actualValue: log.studentAttendanceRate,
    benchmarkRequirement: '>= 70%',
    isCompliant: attCompliant,
    boundaryStatus: attCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: +(log.studentAttendanceRate - 0.7).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(attCompliant ? 0.25 : 0.05),
    observationNote: attCompliant ? 'Classroom attendance nominal.' : 'Severe absenteeism detected.',
    associatedDecision: 'Trigger welfare officer home visitations and issue warning notices.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
  });

  const currCompliant = log.curriculumCoverageRate >= 1.0;
  boundaries.push({
    metricKey: 'curriculumCoverageRate',
    metricLabel: 'Syllabus & Curriculum Completion Rate',
    actualValue: log.curriculumCoverageRate,
    benchmarkRequirement: '100% coverage',
    isCompliant: currCompliant,
    boundaryStatus: currCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.curriculumCoverageRate - 1.0).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(currCompliant ? 0.25 : 0.15),
    observationNote: currCompliant ? '100% syllabus covered.' : 'Pacing lag behind term calendar.',
    associatedDecision: 'Authorize extra-period booster classes before mock exam period.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'weekly',
  });

  const examCompliant = log.examProcessingAccuracy >= 0.99;
  boundaries.push({
    metricKey: 'examProcessingAccuracy',
    metricLabel: 'Continuous Assessment Processing Accuracy',
    actualValue: log.examProcessingAccuracy,
    benchmarkRequirement: '>= 99%',
    isCompliant: examCompliant,
    boundaryStatus: examCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: +(log.examProcessingAccuracy - 0.99).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(examCompliant ? 0.25 : 0.0),
    observationNote: examCompliant ? 'Report card computation verified.' : 'Transcript calculation discrepancies detected.',
    associatedDecision: 'Withhold student terminal report releases until certified by Principal sign-off.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'termly',
  });

  return computeFinalMultiplier(
    'academic_lead_hod',
    log.officerName,
    log.staffId,
    `${log.roleType} (${log.department})`,
    log.logDate,
    boundaries
  );
}

export function validateAndScoreOperationsSupportLog(rawLog: unknown): ProfileComplianceEvaluation {
  const log = OperationsSupportDailyLogSchema.parse(rawLog);
  const boundaries: EvaluatedMetricBoundary[] = [];

  const emergCompliant = log.healthEmergencyResponseMinutes <= 10;
  boundaries.push({
    metricKey: 'healthEmergencyResponseMinutes',
    metricLabel: 'Healing Bay / Health Emergency Dispatch Response',
    actualValue: log.healthEmergencyResponseMinutes,
    benchmarkRequirement: '<= 10 minutes',
    isCompliant: emergCompliant,
    boundaryStatus: emergCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: log.healthEmergencyResponseMinutes - 10,
    assignedWeight: 0.35,
    calculatedScore: +(emergCompliant ? 0.35 : 0.05),
    observationNote: emergCompliant ? 'Response within 10-min SLA.' : 'CRITICAL: Health emergency response delayed.',
    associatedDecision: 'Authorise outside medical hospital ambulance dispatch and notify Trustees immediately.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
  });

  const welfareCompliant = log.welfareResolutionHours <= 48;
  boundaries.push({
    metricKey: 'welfareResolutionHours',
    metricLabel: 'Staff/Learner Welfare Grievance Resolution Time',
    actualValue: log.welfareResolutionHours,
    benchmarkRequirement: '<= 48 hours',
    isCompliant: welfareCompliant,
    boundaryStatus: welfareCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: log.welfareResolutionHours - 48,
    assignedWeight: 0.35,
    calculatedScore: +(welfareCompliant ? 0.35 : 0.15),
    observationNote: welfareCompliant ? 'Welfare issue resolved in standard time.' : 'Grievance resolution exceeded SLA.',
    associatedDecision: 'Convene administrative welfare panel to adjudicate staff/student dispute.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'weekly',
  });

  const budgetCompliant = Math.abs(log.budgetVariancePercent) <= 5;
  boundaries.push({
    metricKey: 'budgetVariancePercent',
    metricLabel: 'Requisition & Operational Budget Variance',
    actualValue: `${log.budgetVariancePercent}%`,
    benchmarkRequirement: 'Within ±5%',
    isCompliant: budgetCompliant,
    boundaryStatus: budgetCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: Math.abs(log.budgetVariancePercent) - 5,
    assignedWeight: 0.3,
    calculatedScore: +(budgetCompliant ? 0.3 : 0.1),
    observationNote: budgetCompliant ? 'Budget variance strictly contained.' : 'Fiscal variance exceeded allowable 5%.',
    associatedDecision: 'Freeze non-essential procurement vouchers pending Chairman review.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'weekly',
  });

  return computeFinalMultiplier(
    'operations_support_lead',
    log.officerName,
    log.staffId,
    'Operations & Support Lead',
    log.logDate,
    boundaries
  );
}

export function validateAndScoreHeadOfSchoolLog(rawInput: unknown): ProfileComplianceEvaluation {
  const raw = rawInput && typeof rawInput === 'object' ? (rawInput as Record<string, unknown>) : {};
  let rawBudget = raw.budgetAdherenceVariance ?? raw.budgetVariance ?? raw.budgetVariancePercent ?? 0.05;
  if (typeof rawBudget === 'number' && rawBudget > 1) {
    rawBudget = rawBudget / 100;
  }

  const normalizedInput = {
    officerName: raw.officerName ?? raw.name ?? 'Head of School',
    staffId: raw.staffId ?? 'STAFF-HOS-001',
    roleTitle: raw.roleTitle ?? raw.role ?? 'Head of School (HOS)',
    logDate: raw.logDate ?? currentWAT.ordinalStr,
    internalPassRate: raw.internalPassRate ?? raw.internalPassRateThreshold ?? 0.85,
    externalPassRate: raw.externalPassRate ?? raw.externalPassRateThreshold ?? 0.75,
    studentAttendanceRate: raw.studentAttendanceRate ?? raw.minStudentAttendanceRate ?? raw.attendanceRate ?? 0.7,
    yoyEnrollmentGrowth: raw.yoyEnrollmentGrowth ?? raw.yoyEnrollmentGrowthBaseline ?? raw.enrollmentGrowth ?? 0.9,
    feeCollectionEfficiency: raw.feeCollectionEfficiency ?? raw.feeCollectionEfficiencyFloor ?? raw.feeCollectionRate ?? 0.95,
    budgetAdherenceVariance: rawBudget,
    reportSubmissionAccuracy: raw.reportSubmissionAccuracy ?? raw.reportSubmissionAccuracyTarget ?? raw.reportAccuracy ?? 1.0,
    educationAuthorityComplianceRate:
      raw.educationAuthorityComplianceRate ??
      raw.educationAuthorityComplianceTarget ??
      raw.complianceAuditsScore ??
      raw.complianceRate ??
      1.0,
    teacherRetentionRate: raw.teacherRetentionRate ?? 0.98,
    parentSatisfactionIndex: raw.parentSatisfactionIndex ?? 0.95,
    notes: raw.notes ?? raw.remarks ?? raw.executiveRemarks,
  };

  const log = HeadOfSchoolDailyLogSchema.parse(normalizedInput);
  const boundaries: EvaluatedMetricBoundary[] = [];

  const internalPassCompliant = log.internalPassRate >= HEAD_OF_SCHOOL_STANDARDS.internalPassRateThreshold;
  boundaries.push({
    metricKey: 'internalPassRate',
    metricLabel: 'Termly Internal Examinations Pass Rate',
    actualValue: log.internalPassRate,
    benchmarkRequirement: '>= 85%',
    isCompliant: internalPassCompliant,
    boundaryStatus: internalPassCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.internalPassRate - 0.85).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(internalPassCompliant ? 0.25 : 0.15),
    observationNote: internalPassCompliant ? 'Internal examination pass rate meets target.' : 'Internal pass rate deficit.',
    associatedDecision: 'Determine academic remediation pacing and curriculum realignment for JSS and SSS tiers.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'termly',
  });

  const feeCompliant = log.feeCollectionEfficiency >= HEAD_OF_SCHOOL_STANDARDS.feeCollectionEfficiencyFloor;
  boundaries.push({
    metricKey: 'feeCollectionEfficiency',
    metricLabel: 'Fee Collection & Tuition Efficiency Floor',
    actualValue: log.feeCollectionEfficiency,
    benchmarkRequirement: 'Floor >= 95%',
    isCompliant: feeCompliant,
    boundaryStatus: feeCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: +(log.feeCollectionEfficiency - 0.95).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(feeCompliant ? 0.25 : 0.05),
    observationNote: feeCompliant ? 'Tuition recovery sustained.' : 'Fee recovery shortfall under 95% floor.',
    associatedDecision: 'Enforce bursary collection hold or approve deferred parental installment agreement.',
    decisionOwnerRole: 'Chairman',
    reviewCadence: 'weekly',
  });

  const attCompliant = log.studentAttendanceRate >= HEAD_OF_SCHOOL_STANDARDS.minStudentAttendanceRate;
  boundaries.push({
    metricKey: 'studentAttendanceRate',
    metricLabel: 'Institutional Student Attendance Rate',
    actualValue: log.studentAttendanceRate,
    benchmarkRequirement: '>= 70%',
    isCompliant: attCompliant,
    boundaryStatus: attCompliant ? 'OPTIMAL' : 'DEFICIENT',
    deviation: +(log.studentAttendanceRate - 0.7).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(attCompliant ? 0.25 : 0.15),
    observationNote: attCompliant ? 'Attendance nominal.' : 'Attendance below threshold.',
    associatedDecision: 'Initiate truant learner counseling and parental compliance inquiry.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
  });

  const eduAuthCompliant = log.educationAuthorityComplianceRate >= 1.0;
  boundaries.push({
    metricKey: 'educationAuthorityComplianceRate',
    metricLabel: 'State & Federal Education Authority Compliance Audits',
    actualValue: log.educationAuthorityComplianceRate,
    benchmarkRequirement: '100% compliance certified',
    isCompliant: eduAuthCompliant,
    boundaryStatus: eduAuthCompliant ? 'OPTIMAL' : 'CRITICAL_BREACH',
    deviation: +(log.educationAuthorityComplianceRate - 1.0).toFixed(4),
    assignedWeight: 0.25,
    calculatedScore: +(eduAuthCompliant ? 0.25 : 0.0),
    observationNote: eduAuthCompliant ? 'Full statutory compliance.' : 'Statutory audit citations detected.',
    associatedDecision: 'Order immediate rectification of facility/curriculum regulatory citations before inspection closure.',
    decisionOwnerRole: 'Executive Director',
    reviewCadence: 'quarterly',
  });

  return computeFinalMultiplier('head_of_school', log.officerName, log.staffId, 'Head of School (HOS)', log.logDate, boundaries);
}

function computeFinalMultiplier(
  profileKey: ProfileComplianceEvaluation['profileKey'],
  officerName: string,
  staffId: string,
  roleTitle: string,
  logDate: string,
  boundaries: EvaluatedMetricBoundary[]
): ProfileComplianceEvaluation {
  const totalWeight = boundaries.reduce((acc, b) => acc + b.assignedWeight, 0);
  const weightedSum = boundaries.reduce((acc, b) => acc + b.calculatedScore, 0);
  const unweightedSum = boundaries.reduce((acc, b) => acc + (b.isCompliant ? 1 : 0), 0);
  const unweightedScore = +(unweightedSum / boundaries.length).toFixed(4);

  const criticalBreaches = boundaries.filter((b) => b.boundaryStatus === 'CRITICAL_BREACH').length;
  const deficientCount = boundaries.filter((b) => b.boundaryStatus === 'DEFICIENT').length;
  const penaltyDiscount = criticalBreaches * 0.15 + deficientCount * 0.05;

  const rawMultiplier = Math.max(0, weightedSum / (totalWeight || 1) - penaltyDiscount);
  const absoluteComplianceMultiplier = +Math.min(1.0, rawMultiplier).toFixed(4);

  let complianceGrade: ProfileComplianceEvaluation['complianceGrade'] = 'COMPLIANT';
  if (absoluteComplianceMultiplier >= 0.95 && criticalBreaches === 0) {
    complianceGrade = 'EXEMPLARY';
  } else if (absoluteComplianceMultiplier >= 0.85 && criticalBreaches === 0) {
    complianceGrade = 'COMPLIANT';
  } else if (absoluteComplianceMultiplier >= 0.7) {
    complianceGrade = 'NEEDS_IMPROVEMENT';
  } else {
    complianceGrade = 'NON_COMPLIANT';
  }

  const remedialDirectives: string[] = [];
  boundaries.forEach((b) => {
    if (!b.isCompliant) {
      remedialDirectives.push(`[${b.decisionOwnerRole} - ${b.metricLabel}]: ${b.observationNote} Required Decision: ${b.associatedDecision}`);
    }
  });
  if (remedialDirectives.length === 0) {
    remedialDirectives.push('All evaluated operational boundaries comply with institutional standards.');
  }

  return {
    profileKey,
    officerName,
    staffId,
    roleTitle,
    logDate,
    evaluatedAt: new Date().toISOString(),
    boundaries,
    totalAssignedWeight: +totalWeight.toFixed(2),
    unweightedComplianceScore: unweightedScore,
    weightedComplianceScore: +weightedSum.toFixed(4),
    boundaryGateDiscount: +penaltyDiscount.toFixed(4),
    absoluteComplianceMultiplier,
    complianceGrade,
    criticalBreachesCount: criticalBreaches,
    remedialDirectives,
  };
}

export function evaluateLogByProfileType(
  profileType: string,
  rawLogData: unknown,
  executiveRemarks?: string
): ProfileComplianceEvaluation {
  const norm = String(profileType || '').toLowerCase().trim();
  if (norm.includes('admin') || norm.includes('damilola')) {
    return validateAndScoreAdministrativeLog(rawLogData);
  }
  if (norm.includes('fleet_operations') || norm.includes('victoria')) {
    return validateAndScoreFleetOperationsLog(rawLogData);
  }
  if (norm.includes('fleet_data') || norm.includes('shola')) {
    return validateAndScoreFleetDataManagementLog(rawLogData);
  }
  if (norm.includes('academic') || norm.includes('hod')) {
    return validateAndScoreAcademicLeadLog(rawLogData);
  }
  if (norm.includes('operations') || norm.includes('kola')) {
    return validateAndScoreOperationsSupportLog(rawLogData);
  }
  return validateAndScoreHeadOfSchoolLog(rawLogData);
}

export interface GeminiScoringPayload {
  systemInstruction: string;
  userPrompt: string;
  contextPayload: {
    institutionalFramework: string;
    activeDashboardDate: string;
    profileKey: string;
    officerName: string;
    staffId: string;
    roleTitle: string;
    absoluteComplianceMultiplier: number;
    complianceGrade: string;
    criticalBreachesCount: number;
    rawLogProvided: Record<string, unknown>;
    boundaryAuditMatrix: Array<{
      metric: string;
      actual: unknown;
      target: string;
      compliant: boolean;
      status: string;
      score: number;
      weight: number;
    }>;
    remedialDirectives: string[];
  };
}

export function buildGeminiScoringPayload(
  profileType: string,
  rawLogData: Record<string, unknown>,
  executiveRemarks?: string
): GeminiScoringPayload {
  const evaluation = evaluateLogByProfileType(profileType, rawLogData, executiveRemarks);
  const systemInstruction = `You are the Lead Institutional Auditor and Governance Evaluator for Julitola International Schools (JTIS).
Certify operational compliance under Decisions First, Data Second architecture.`;

  const userPrompt = `Validate Daily Operational Log for ${evaluation.officerName} (${evaluation.roleTitle}).
Date: ${evaluation.logDate}
Calculated Absolute Compliance Multiplier: ${evaluation.absoluteComplianceMultiplier.toFixed(4)}`;

  return {
    systemInstruction,
    userPrompt,
    contextPayload: {
      institutionalFramework: JTOS_INSTITUTIONAL_STANDARDS.consultancyFramework,
      activeDashboardDate: evaluation.logDate,
      profileKey: evaluation.profileKey,
      officerName: evaluation.officerName,
      staffId: evaluation.staffId,
      roleTitle: evaluation.roleTitle,
      absoluteComplianceMultiplier: evaluation.absoluteComplianceMultiplier,
      complianceGrade: evaluation.complianceGrade,
      criticalBreachesCount: evaluation.criticalBreachesCount,
      rawLogProvided: rawLogData,
      boundaryAuditMatrix: evaluation.boundaries.map((b) => ({
        metric: b.metricLabel,
        actual: b.actualValue,
        target: b.benchmarkRequirement,
        compliant: b.isCompliant,
        status: b.boundaryStatus,
        score: b.calculatedScore,
        weight: b.assignedWeight,
      })),
      remedialDirectives: evaluation.remedialDirectives,
    },
  };
}

// ============================================================================
// 6. MULTI-DEPARTMENT TEACHER APPOINTMENTS & APPRAISAL MODELS
// ============================================================================

export const TeacherSectionSchema = z.enum(['Primary', 'Secondary']);
export type TeacherSection = z.infer<typeof TeacherSectionSchema>;

export const StaffClassificationSchema = z.enum([
  'Permanent Full-Time',
  'Temporary Contract',
  'Probationary',
  'Bank/Relief Staff',
]);
export type StaffClassification = z.infer<typeof StaffClassificationSchema>;

export const TeacherAppointmentSchema = z.object({
  subject: z.string(),
  section: TeacherSectionSchema,
  governingDepartment: z.string(),
  classification: StaffClassificationSchema.optional(),
  is30DayReviewFlagged: z.boolean().default(false),
  probationReviewDueDate: z.string().optional(),
  probationDaysRemaining: z.number().optional(),
  isAttendanceExempt: z.boolean().default(false),
  contractStartDate: z.string().optional(),
  contractEndDate: z.string().optional(),
  associatedDecision: z
    .string()
    .default('Evaluate teacher subject suitability and allocate instructional periods.'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
});
export type TeacherAppointment = z.infer<typeof TeacherAppointmentSchema>;

export const TeacherModelSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  fullName: z.string(),
  gender: z.enum(['Male', 'Female']),
  email: z.string().optional(),
  phone: z.string().optional(),
  status: z.enum(['ACTIVE', 'Active', 'On Leave', 'LEFT']).default('ACTIVE'),
  classification: StaffClassificationSchema.default('Permanent Full-Time'),
  is30DayReviewFlagged: z.boolean().default(false),
  probationReviewDueDate: z.string().optional(),
  probationDaysRemaining: z.number().optional(),
  isAttendanceExempt: z.boolean().default(false),
  contractStartDate: z.string().optional(),
  contractEndDate: z.string().optional(),
  reliefDeploymentNote: z.string().optional(),
  appointments: z.array(TeacherAppointmentSchema).min(1),
  department: z.string().optional(),
  position: z.string().optional(),
  role: z.string().default('Teacher'),
  associatedDecision: z.string().default('Authorize classroom deployment and timetable allocation.'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
});
export type TeacherModel = z.infer<typeof TeacherModelSchema>;

export const ObservationVectorsSchema = z.object({
  timeManagement: z.number().min(1).max(5),
  instructionalRigour: z.number().min(1).max(5),
  assessmentFeedback: z.number().min(1).max(5),
  classroomControl: z.number().min(1).max(5),
});
export type ObservationVectors = z.infer<typeof ObservationVectorsSchema>;

export const DoubleLoopObservationPhaseSchema = z.object({
  id: z.string(),
  phase: z.enum(['Phase 1: Initial Observation', 'Phase 2: Tail-End Re-observation', 'Feedback/Correction Window']),
  date: z.string(),
  observerName: z.string(),
  observerRole: z.string(),
  observerDepartment: z.string(),
  subject: z.string(),
  section: TeacherSectionSchema,
  governingDepartment: z.string(),
  vectors: ObservationVectorsSchema,
  compositeScore: z.number().min(1).max(5),
  strengths: z.string(),
  areasForImprovement: z.string(),
  qualitativeNotes: z.string().optional(),
});
export type DoubleLoopObservationPhase = z.infer<typeof DoubleLoopObservationPhaseSchema>;

export const FeedbackCorrectionWindowSchema = z.object({
  dateOpened: z.string(),
  agreedMilestones: z.array(z.string()),
  coachingDirectives: z.string(),
  targetReObservationDate: z.string(),
  resolved: z.boolean().default(false),
  verifiedByHOD: z.string(),
});
export type FeedbackCorrectionWindow = z.infer<typeof FeedbackCorrectionWindowSchema>;

export const GrowthStatusSchema = z.enum([
  'EXEMPLARY_ACCELERATION',
  'POSITIVE_RECOVERY',
  'STAGNANT',
  'REGRESSION',
  'PENDING_PHASE_2',
]);
export type GrowthStatus = z.infer<typeof GrowthStatusSchema>;

export const SubjectDoubleLoopRecordSchema = z.object({
  id: z.string(),
  subject: z.string(),
  section: TeacherSectionSchema,
  governingDepartment: z.string(),
  supervisingHOD: z.string(),
  phase1: DoubleLoopObservationPhaseSchema,
  feedbackCorrectionWindow: FeedbackCorrectionWindowSchema,
  phase2: DoubleLoopObservationPhaseSchema.optional(),
  growthDeltaIndex: z.number().optional(),
  growthStatus: GrowthStatusSchema.default('PENDING_PHASE_2'),
  remedialResolved: z.boolean().default(false),
});
export type SubjectDoubleLoopRecord = z.infer<typeof SubjectDoubleLoopRecordSchema>;

export const MasterTeacherAppraisalSchema = z.object({
  teacherId: z.string(),
  teacherName: z.string(),
  staffId: z.string(),
  appointments: z.array(TeacherAppointmentSchema),
  departmentsCovered: z.array(z.string()),
  supervisingHODs: z.array(z.string()),
  subjectScorecards: z.array(SubjectDoubleLoopRecordSchema),
  compositePhase1Score: z.number(),
  compositePhase2Score: z.number().optional(),
  overallGrowthDeltaIndex: z.number().optional(),
  overallGrowthStatus: GrowthStatusSchema,
  proportionalWeightBreakdown: z.array(
    z.object({
      department: z.string(),
      subject: z.string(),
      weight: z.number(),
      phase1Score: z.number(),
      phase2Score: z.number().optional(),
      growthDelta: z.number().optional(),
    })
  ),
  masterEndorsementStatus: z.enum([
    'PENDING_PHASE_1',
    'IN_CORRECTION_WINDOW',
    'PENDING_PHASE_2',
    'RATIFIED_COMPLIANT',
    'EXECUTIVE_INTERVENTION_REQUIRED',
  ]),
  executiveSignOff: z
    .object({
      hosVerified: z.boolean().default(false),
      hosNotes: z.string().optional(),
      edRatified: z.boolean().default(false),
      edNotes: z.string().optional(),
      chairmanApproved: z.boolean().default(false),
      proprietressApproved: z.boolean().default(false),
    })
    .optional(),
  masterPerformanceIndex: z.number().optional(),
  associatedDecision: z
    .string()
    .default('Decide contract renewal, promotion, or pedagogical probationary intervention.'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Executive Director'),
});
export type MasterTeacherAppraisal = z.infer<typeof MasterTeacherAppraisalSchema>;

export function calculateVectorCompositeScore(vectors: ObservationVectors): number {
  const sum =
    vectors.timeManagement +
    vectors.instructionalRigour +
    vectors.assessmentFeedback +
    vectors.classroomControl;
  return +(sum / 4).toFixed(2);
}

export function calculateGrowthDelta(
  phase1Score: number,
  phase2Score: number
): { growthDeltaIndex: number; growthStatus: GrowthStatus } {
  const growthDeltaIndex = +(phase2Score - phase1Score).toFixed(2);
  let growthStatus: GrowthStatus;

  if (growthDeltaIndex >= 0.5) {
    growthStatus = 'EXEMPLARY_ACCELERATION';
  } else if (growthDeltaIndex >= 0.2) {
    growthStatus = 'POSITIVE_RECOVERY';
  } else if (growthDeltaIndex >= -0.19) {
    growthStatus = 'STAGNANT';
  } else {
    growthStatus = 'REGRESSION';
  }

  return { growthDeltaIndex, growthStatus };
}

export function normalizeDepartmentDomain(dept?: string | null): string {
  if (!dept) return '';
  const d = dept.toLowerCase().trim();
  if (d.includes('primary')) return 'Primary School';
  if (d.includes('science')) return 'Science Department';
  if (d.includes('business')) return 'Business Studies';
  if (d.includes('humanities')) return 'Humanities Department';
  if (d.includes('tech') || d.includes('entrepreneur')) return 'Entrepreneurship & Tech';
  if (d.includes('admin')) return 'Administrative & Secretarial';
  if (d.includes('fleet') || d.includes('transport')) return 'Transport & Fleet Logistics';
  if (d.includes('ops') || d.includes('support')) return 'Operations & Student Support';
  if (d.includes('quality') || d.includes('academic')) return 'Academic Quality & Records';
  return dept.trim();
}

export function teacherHasDepartmentAppointment(
  teacher: { appointments?: any[]; department?: string },
  deptName: string
): boolean {
  const targetNorm = normalizeDepartmentDomain(deptName);
  if (!targetNorm) return true;

  if (Array.isArray(teacher.appointments) && teacher.appointments.length > 0) {
    return teacher.appointments.some((appt) => {
      const apptNorm = normalizeDepartmentDomain(appt.governingDepartment);
      return apptNorm === targetNorm;
    });
  }

  return normalizeDepartmentDomain(teacher.department) === targetNorm;
}

export function aggregateMultiDepartmentMasterAppraisal(
  teacher: {
    id: string;
    fullName: string;
    staffId: string;
    appointments: any[];
  },
  subjectScorecards: SubjectDoubleLoopRecord[]
): MasterTeacherAppraisal {
  const totalSubjects = teacher.appointments.length || 1;
  const weightPerSubject = +(1 / totalSubjects).toFixed(4);

  const departmentsCoveredSet = new Set<string>();
  const supervisingHODsSet = new Set<string>();

  teacher.appointments.forEach((appt) => {
    departmentsCoveredSet.add(normalizeDepartmentDomain(appt.governingDepartment));
  });

  subjectScorecards.forEach((sc) => {
    departmentsCoveredSet.add(normalizeDepartmentDomain(sc.governingDepartment));
    if (sc.supervisingHOD) supervisingHODsSet.add(sc.supervisingHOD);
  });

  let weightedPhase1Sum = 0;
  let weightedPhase2Sum = 0;
  let phase2Count = 0;

  const proportionalWeightBreakdown = teacher.appointments.map((appt) => {
    const card = subjectScorecards.find(
      (c) =>
        (c.subject || '').toLowerCase().trim() === (appt.subject || '').toLowerCase().trim() ||
        (c.governingDepartment || '').toLowerCase().includes((appt.governingDepartment || '').toLowerCase())
    );

    const phase1Score = card ? card.phase1.compositeScore : 0;
    const phase2Score = card?.phase2 ? card.phase2.compositeScore : undefined;
    const growthDelta = card?.growthDeltaIndex !== undefined ? card.growthDeltaIndex : undefined;

    weightedPhase1Sum += phase1Score * weightPerSubject;
    if (phase2Score !== undefined) {
      weightedPhase2Sum += phase2Score * weightPerSubject;
      phase2Count++;
    }

    return {
      department: appt.governingDepartment,
      subject: appt.subject,
      weight: weightPerSubject,
      phase1Score,
      phase2Score,
      growthDelta,
    };
  });

  const compositePhase1Score = +weightedPhase1Sum.toFixed(2);
  const compositePhase2Score = phase2Count > 0 ? +weightedPhase2Sum.toFixed(2) : undefined;

  let overallGrowthDeltaIndex: number | undefined;
  let overallGrowthStatus: GrowthStatus = 'PENDING_PHASE_2';

  if (compositePhase2Score !== undefined) {
    const deltaRes = calculateGrowthDelta(compositePhase1Score, compositePhase2Score);
    overallGrowthDeltaIndex = deltaRes.growthDeltaIndex;
    overallGrowthStatus = deltaRes.growthStatus;
  }

  let masterEndorsementStatus: MasterTeacherAppraisal['masterEndorsementStatus'] = 'PENDING_PHASE_1';
  if (subjectScorecards.length === 0) {
    masterEndorsementStatus = 'PENDING_PHASE_1';
  } else if (phase2Count < teacher.appointments.length) {
    const hasUnresolvedCorrection = subjectScorecards.some((sc) => !sc.feedbackCorrectionWindow.resolved);
    masterEndorsementStatus = hasUnresolvedCorrection ? 'IN_CORRECTION_WINDOW' : 'PENDING_PHASE_2';
  } else if (overallGrowthDeltaIndex !== undefined && overallGrowthDeltaIndex < -0.2) {
    masterEndorsementStatus = 'EXECUTIVE_INTERVENTION_REQUIRED';
  } else {
    masterEndorsementStatus = 'RATIFIED_COMPLIANT';
  }

  return {
    teacherId: teacher.id,
    teacherName: teacher.fullName,
    staffId: teacher.staffId,
    appointments: teacher.appointments,
    departmentsCovered: Array.from(departmentsCoveredSet),
    supervisingHODs: Array.from(supervisingHODsSet),
    subjectScorecards,
    compositePhase1Score,
    compositePhase2Score,
    overallGrowthDeltaIndex,
    overallGrowthStatus,
    proportionalWeightBreakdown,
    masterEndorsementStatus,
    associatedDecision: 'Ratify teacher multi-department performance evaluation and career development.',
    decisionOwnerRole: 'Executive Director',
    executiveSignOff: {
      hosVerified: masterEndorsementStatus === 'RATIFIED_COMPLIANT',
      edRatified: masterEndorsementStatus === 'RATIFIED_COMPLIANT',
      chairmanApproved: false,
      proprietressApproved: false,
    },
  };
}

export const MpiRatingBandSchema = z.enum([
  'EXEMPLARY_COMPLIANCE',
  'COMMENDABLE_PROFICIENCY',
  'SATISFACTORY_PROGRESS',
  'EXECUTIVE_INTERVENTION_REQUIRED',
]);
export type MpiRatingBand = z.infer<typeof MpiRatingBandSchema>;

export const MasterPerformanceIndexRecordSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  staffName: z.string(),
  department: z.string(),
  calculationTimestamp: z.string(),
  effectiveDate: z.string(),
  dailyKpiScore: z.number(),
  dailyKpiWeight: z.literal(0.4),
  dailyKpiWeightedScore: z.number(),
  observationRubricsScore: z.number(),
  observationRubricsWeight: z.literal(0.4),
  observationRubricsWeightedScore: z.number(),
  complianceTimelineScore: z.number(),
  complianceTimelineWeight: z.literal(0.2),
  complianceTimelineWeightedScore: z.number(),
  masterPerformanceIndex: z.number(),
  ratingBand: MpiRatingBandSchema,
  isUnalterable: z.literal(true),
  ratifiedBy: z.string().optional(),
  ratifiedAt: z.string().optional(),
  integritySeal: z
    .object({
      hash: z.string(),
      previousBlockHash: z.string(),
      algorithm: z.literal('SHA-256'),
      locked: z.literal(true),
    })
    .optional(),
  associatedDecision: z
    .string()
    .optional()
    .default('Ratify institutional merit compensation increment or execute faculty improvement plan.'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.optional().default('Executive Director'),
  reviewCadence: ReviewCadenceSchema.optional().default('termly'),
  lastReviewedAt: z.string().optional().default(() => new Date().toISOString()),
  actionTriggered: z.boolean().optional().default(false),
});
export type MasterPerformanceIndexRecord = z.infer<typeof MasterPerformanceIndexRecordSchema>;

export function calculateMasterPerformanceIndex(
  dailyKpiScore: number,
  observationRubricsScore: number,
  complianceTimelineScore: number
): {
  mpiScore: number;
  ratingBand: MpiRatingBand;
  dailyKpiWeightedScore: number;
  observationRubricsWeightedScore: number;
  complianceTimelineWeightedScore: number;
} {
  const normalizedObservation =
    observationRubricsScore <= 5.0 ? +((observationRubricsScore / 5.0) * 100).toFixed(2) : observationRubricsScore;

  const clampedDailyKpi = Math.min(100, Math.max(0, dailyKpiScore));
  const clampedObs = Math.min(100, Math.max(0, normalizedObservation));
  const clampedTimeline = Math.min(100, Math.max(0, complianceTimelineScore));

  const dailyKpiWeightedScore = +(clampedDailyKpi * 0.4).toFixed(2);
  const observationRubricsWeightedScore = +(clampedObs * 0.4).toFixed(2);
  const complianceTimelineWeightedScore = +(clampedTimeline * 0.2).toFixed(2);

  const mpiScore = +(dailyKpiWeightedScore + observationRubricsWeightedScore + complianceTimelineWeightedScore).toFixed(2);

  let ratingBand: MpiRatingBand = 'SATISFACTORY_PROGRESS';
  if (mpiScore >= 90.0) {
    ratingBand = 'EXEMPLARY_COMPLIANCE';
  } else if (mpiScore >= 80.0) {
    ratingBand = 'COMMENDABLE_PROFICIENCY';
  } else if (mpiScore >= 70.0) {
    ratingBand = 'SATISFACTORY_PROGRESS';
  } else {
    ratingBand = 'EXECUTIVE_INTERVENTION_REQUIRED';
  }

  return {
    mpiScore,
    ratingBand,
    dailyKpiWeightedScore,
    observationRubricsWeightedScore,
    complianceTimelineWeightedScore,
  };
}

export const StaffProfileKpiSchema = z.object({
  staffId: z.string(),
  fullName: z.string(),
  qualificationLevel: z.string().default('B.Sc / B.Ed'),
  classification: StaffClassificationSchema.default('Permanent Full-Time'),
  coreJobDescription: z.string().default('Standard academic pedagogy and lesson syllabus pacing.'),
  baseTermlyKpiComplianceFloor: z.number().min(50).max(100).default(85),
  department: z.string(),
  position: z.string().default('Teacher'),
  role: z.string().default('Teacher'),
  appointments: z.array(TeacherAppointmentSchema).default([]),
  associatedDecision: z
    .string()
    .default('Confirm probationary employment status or issue permanent tenure letter.'),
  decisionOwnerRole: ExecutiveGovernanceRoleSchema.default('Principal'),
  reviewCadence: ReviewCadenceSchema.default('termly'),
});
export type StaffProfileKpi = z.infer<typeof StaffProfileKpiSchema>;

export interface StaffKpiTrackingMetrics {
  staffId: string;
  fullName: string;
  qualificationLevel: string;
  classification: StaffClassification;
  coreJobDescription: string;
  baseTermlyKpiComplianceFloor: number;
  department: string;
  appointmentsCount: number;
  calculatedMetrics: {
    minimumClassroomObservationScore: number;
    pedagogicalRigorTarget: number;
    attendancePunctualityFloor: number;
    syllabusCoverageVelocity: number;
    weeklyLogComplianceThreshold: number;
    riskThreshold: number;
  };
  associatedDecision: string;
  decisionOwnerRole: ExecutiveGovernanceRole;
  reviewCadence: ReviewCadence;
  generatedAt: string;
}

export function mapStaffProfileToKpiTrackingMetrics(profile: {
  staffId: string;
  fullName: string;
  qualificationLevel?: string;
  classification?: StaffClassification;
  coreJobDescription?: string;
  baseTermlyKpiComplianceFloor?: number;
  department: string;
  appointments?: any[];
}): StaffKpiTrackingMetrics {
  const complianceFloor = profile.baseTermlyKpiComplianceFloor ?? 85;
  const normalizedFloor = +(complianceFloor / 100).toFixed(2);
  const isBankRelief = profile.classification === 'Bank/Relief Staff';

  return {
    staffId: profile.staffId,
    fullName: profile.fullName,
    qualificationLevel: profile.qualificationLevel || 'B.Sc / B.Ed',
    classification: profile.classification || 'Permanent Full-Time',
    coreJobDescription:
      profile.coreJobDescription || 'Standard academic pedagogy, classroom management, and lesson syllabus pacing.',
    baseTermlyKpiComplianceFloor: complianceFloor,
    department: profile.department,
    appointmentsCount: profile.appointments?.length || 1,
    calculatedMetrics: {
      minimumClassroomObservationScore: +((complianceFloor / 100) * 5.0).toFixed(2),
      pedagogicalRigorTarget: normalizedFloor,
      attendancePunctualityFloor: isBankRelief ? 0 : normalizedFloor,
      syllabusCoverageVelocity: normalizedFloor,
      weeklyLogComplianceThreshold: normalizedFloor,
      riskThreshold: +(Math.max(50, complianceFloor - 15) / 100).toFixed(2),
    },
    associatedDecision:
      'Evaluate staff member pedagogical rigor and decide suitability for ongoing classroom assignment or relief reallocation.',
    decisionOwnerRole: 'Principal',
    reviewCadence: 'daily',
    generatedAt: new Date().toISOString(),
  };
}
