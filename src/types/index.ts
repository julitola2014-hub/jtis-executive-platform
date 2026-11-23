export type Role =
  | 'Executive Director'
  | 'Director'
  | 'Chairman'
  | 'Proprietress'
  | 'Head of School'
  | 'Head of Primary'
  | 'HOD'
  | 'Fleet Officer'
  | 'Fleet Coordinator'
  | 'Admin Officer'
  | 'Academic Lead'
  | 'Operations Lead'
  | 'Teacher'
  | 'Staff'
  | 'Administrator'
  | 'Nurse';

export type DepartmentName =
  | 'Primary School'
  | 'Secondary School'
  | 'Science Department'
  | 'Humanities Department'
  | 'Business Studies'
  | 'Entrepreneurship & Tech'
  | 'Administrative & Secretarial'
  | 'Transport & Fleet Logistics'
  | 'Operations & Student Support'
  | 'Academic Quality & Records';

export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type IssueStatus =
  | 'New'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting for Action'
  | 'Escalated'
  | 'Resolved'
  | 'Closed';

export type ReportStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Returned for Correction';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: DepartmentName;
  title: string;
  avatarUrl?: string;
  phone?: string;
  reportsTo?: string;
  scopeOfWork?: string;
  canAccessTabs?: string[];
  restrictedScope?: string[];
  smsAlertsEnabled?: boolean;
  emailNotificationsEnabled?: boolean;
  dualSignOffAuthorized?: boolean;
  tempPasswordResetRequired?: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: Role | string;
  action: string;
  note?: string;
  statusChange?: {
    from: string;
    to: string;
  };
}

export interface Issue {
  id: string;
  code: string; // e.g. ISS-2026-092B
  title: string;
  description: string;
  category:
    | 'Fleet & Transport'
    | 'Transportation (mechanical)'
    | 'Infrastructure'
    | 'Academic'
    | 'Discipline'
    | 'Safety & Security'
    | 'Finance'
    | 'ICT & Systems'
    | 'Parent Complaint'
    | 'Staff Welfare';
  department: DepartmentName;
  reportedBy: string;
  reportedByRole: Role | string;
  assignedTo: string;
  assignedToDepartment: DepartmentName;
  priority: Priority;
  dateReported: string;
  daysPending: number;
  dueDate: string;
  status: IssueStatus;
  timeline: TimelineEvent[];
  resolutionNotes?: string;
  resolvedAt?: string;
  requiresChairmanAttention?: boolean;
  requiresDirectorAttention?: boolean;
  costEstimate?: number; // In Naira (₦)
  source?: 'live' | 'mock' | string;
}

export interface HODReport {
  id: string;
  code: string;
  department: DepartmentName;
  hodName: string;
  date: string;
  period: 'Daily' | 'Weekly' | 'Monthly' | 'Termly';
  status: ReportStatus;
  staffPresent: number;
  staffTotal: number;
  studentsAttendanceRate: number;
  academicActivities: string;
  completedActivities: string;
  pendingActivities: string;
  studentIssues: string;
  staffIssues: string;
  parentComplaints: string;
  infrastructureIssues: string;
  departmentAchievements: string;
  improvements: string;
  challenges: string;
  resourcesRequired: string;
  actionsTaken: string;
  issuesRequiringHeadOfSchoolAttention: string;
  recommendations: string;
  additionalNotes?: string;
  reviewedBy?: string;
  reviewComment?: string;
  reviewedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface Complaint {
  id: string;
  code: string;
  title: string;
  category:
    | 'Fleet & Bus Delay'
    | 'Parent'
    | 'Student'
    | 'Staff'
    | 'Academic'
    | 'Administrative'
    | 'Infrastructure'
    | 'Discipline'
    | 'Communication'
    | 'Other';
  submittedBy: string;
  complainantContact?: string;
  date: string;
  department: DepartmentName;
  assignedPerson: string;
  priority: Priority;
  status: 'Open' | 'Investigating' | 'Action Taken' | 'Resolved' | 'Closed';
  description: string;
  actionTaken?: string;
  resolution?: string;
  resolvedDate?: string;
}

export interface DailyImprovement {
  id: string;
  title: string;
  department: DepartmentName;
  date: string;
  before: string;
  actionTaken: string;
  after: string;
  evidence: string;
  submittedBy: string;
  verifiedBy?: string;
  status: 'Recorded' | 'Verified' | 'Highlighted';
}

export interface Achievement {
  id: string;
  title: string;
  category:
    | 'Academic'
    | 'Student'
    | 'Staff'
    | 'Department'
    | 'Competition'
    | 'Infrastructure'
    | 'Community'
    | 'School-wide';
  date: string;
  department: DepartmentName;
  submittedBy: string;
  description: string;
  recipientName?: string;
  evidence: string;
}

export interface Incident {
  id: string;
  code: string;
  title: string;
  date: string;
  time: string;
  location: string;
  peopleInvolved: string;
  department: DepartmentName;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  immediateAction: string;
  followUpAction: string;
  responsibleOfficer: string;
  status: 'Investigating' | 'Remediated' | 'Closed' | 'Escalated to Board';
}

export interface AttendanceRecord {
  date: string;
  studentPresent: number;
  studentAbsent: number;
  studentLate: number;
  studentTotal: number;
  staffPresent: number;
  staffAbsent: number;
  staffLate: number;
  staffTotal: number;
}

export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED' | 'LEFT';

export type FinancialClearanceStatus = 'Cleared' | 'Arrears' | 'Blocked';

export type AcademicTerm = 'First Term' | 'Second Term' | 'Third Term';

export interface StudentClearanceRecord {
  session: string;
  term: AcademicTerm | string;
  status: FinancialClearanceStatus;
  tuitionBalance: number;
  tuitionPaid: number;
  clearanceDate?: string;
  clearedBy?: string;
  lastReceiptNo?: string;
  notes?: string;
  clearanceRemarks?: string;
}

export interface StudentMovementRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  type: 'ENROLLMENT' | 'PROMOTION' | 'CLASS_CHANGE' | 'STATUS_CHANGE' | 'GRADUATION' | 'DEPARTURE';
  fromClass?: string;
  toClass?: string;
  fromStatus?: StudentStatus | string;
  toStatus?: StudentStatus | string;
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
  department: DepartmentName | string;
  academicAverage?: number;
  conduct?: string;
  remarks?: string;
}

export interface Student {
  id: string;
  admissionNo: string;
  fullName: string;
  gender: 'Male' | 'Female';
  className: string;
  section?: string;
  learnerType?: 'Transport' | 'Boarding' | 'None' | 'Day';
  department: DepartmentName;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  attendanceRate: number;
  academicAverage: number;
  conduct: 'Excellent' | 'Good' | 'Fair' | 'Needs Attention';
  activeIncidentsCount: number;
  achievementsCount: number;
  status?: StudentStatus;
  financialClearance?: FinancialClearanceStatus; // 'Cleared' | 'Arrears' | 'Blocked'
  tuitionBalance?: number; // Outstanding amount in ₦
  tuitionPaid?: number; // Total paid in ₦
  invoiceAmount?: number; // Total invoiced in ₦
  amountPaid?: number; // Total fee paid in ₦
  balance?: number; // Outstanding balance in ₦
  collectionPercentage?: number; // Fee collection percentage (0 - 100)
  invoiceNumber?: string;
  clearanceDate?: string;
  clearanceNotes?: string;
  clearanceRemarks?: string;
  lastReceiptNo?: string;
  lastPaymentDate?: string;
  clearedBy?: string;
  departureDate?: string;
  departureReason?: string;
  graduationYear?: string;
  previousClass?: string;
  promotionDate?: string;
  enrolledDate?: string;
  notes?: string;
  academicSession?: string;
  academicTerm?: AcademicTerm | string;
  clearanceSession?: string;
  clearanceTerm?: AcademicTerm | string;
  clearanceHistory?: StudentClearanceRecord[];
  location?: string;
  payStatus?: string;
  textBook?: string;
  noteBook?: string;
  returningOrNew?: string;
  customFields?: Record<string, any>;
}

export type AcademicTier = 'RED' | 'GREEN' | 'BLUE' | 'PROGRESSING';

export interface SubjectScore {
  subjectName: string;
  ca1: number; // 0 - 20 (1st CA)
  ca2: number; // 0 - 20 (2nd CA)
  currentExam: number; // 0 - 60 (Current Exam)
  currentTermTotal: number; // ca1 + ca2 + currentExam (0 - 100)
  secondTermScore?: number; // 2nd Term Score (0 - 100)
  finalScore: number; // Final Score (0 - 100)
  grade: string; // A1, B2, B3, C4, C5, C6, D7, E8, F9
  comment: string; // Subject teacher remarks
}

export interface LearnerTraits {
  participatesVerbally: boolean;
  strugglesWithExamExecution: boolean;
  creativeThinker: boolean;
  inattentive: boolean;
  homeworkConsistency?: 'High' | 'Moderate' | 'Low';
  teacherNotes?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface StudentReportCard {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  department: string;
  academicSession: string;
  term: string;
  subjects: SubjectScore[];
  averageScore: number;
  tier: AcademicTier;
  tierBadge: string;
  tierReason: string;
  coreSubjectsFailed: string[];
  learnerTraits: LearnerTraits;
  aiInsight?: {
    summary: string;
    strengths: string[];
    interventions: string[];
    hodRecommendation: string;
    examStrategy?: string;
    generatedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AcademicTierSummary {
  totalEvaluated: number;
  redCount: number;
  redPercentage: number;
  greenCount: number;
  greenPercentage: number;
  blueCount: number;
  bluePercentage: number;
  progressingCount: number;
  progressingPercentage: number;
  mathFailuresCount: number;
  englishFailuresCount: number;
  averageSchoolScore: number;
}

export type StaffClassification =
  | 'Permanent Full-Time'
  | 'Temporary Contract'
  | 'Probationary'
  | 'Bank/Relief Staff';

export interface TeacherAppointment {
  subject: string;
  section: 'Primary' | 'Secondary';
  governingDepartment: DepartmentName | string;
  classification?: StaffClassification;
  is30DayReviewFlagged?: boolean;
  probationReviewDueDate?: string;
  probationDaysRemaining?: number;
  isAttendanceExempt?: boolean;
  contractStartDate?: string;
  contractEndDate?: string;
}

export interface Teacher {
  id: string;
  staffId: string;
  fullName: string;
  gender: 'Male' | 'Female';
  email: string;
  phone: string;
  status: 'ACTIVE' | 'Active' | 'On Leave' | 'LEFT';
  classification?: StaffClassification;
  is30DayReviewFlagged?: boolean;
  probationReviewDueDate?: string;
  probationDaysRemaining?: number;
  isAttendanceExempt?: boolean;
  contractStartDate?: string;
  contractEndDate?: string;
  reliefDeploymentNote?: string;
  appointments: TeacherAppointment[];
  department?: DepartmentName | string;
  position?: string;
  role?: Role | string;
  attendanceRate?: number;
  qualificationLevel?: string;
  coreJobDescription?: string;
  baseTermlyKpiComplianceFloor?: number;
  kpiComplianceFloor?: number;
}

export interface StaffMember {
  id: string;
  staffId: string;
  fullName: string;
  name?: string;
  gender: 'Male' | 'Female';
  department: DepartmentName;
  position: string;
  role: Role | string;
  disposition?: string;
  sourceRole?: string;
  subjectArea?: string;
  netMonthlySalary?: number;
  email: string;
  phone: string;
  attendanceRate: number;
  reportsSubmitted: number;
  pendingActions: number;
  status: 'ACTIVE' | 'LEFT' | 'Active' | 'On Leave' | 'Excused' | 'Vacant';
  classification?: StaffClassification;
  qualificationLevel?: string;
  coreJobDescription?: string;
  baseTermlyKpiComplianceFloor?: number;
  kpiComplianceFloor?: number;
  kpiTrackingMetrics?: any;
  is30DayReviewFlagged?: boolean;
  probationReviewDueDate?: string;
  probationDaysRemaining?: number;
  probationStatus?: 'ACTIVE_PROBATION' | 'REVIEW_DUE' | 'CONFIRMED' | 'EXTENDED';
  isAttendanceExempt?: boolean;
  contractStartDate?: string;
  contractEndDate?: string;
  reliefDeploymentNote?: string;
  leaveReason?: string;
  reportsTo?: string;
  avatarUrl?: string;
  updatedAt?: string;
  attachments?: StaffAttachment[];
  appointments?: TeacherAppointment[];
}

export interface StaffAttachment {
  id: string;
  fileName: string;
  fileSize?: string;
  fileType: string;
  category: 'Appraisal Report' | 'Lesson Plan Review' | 'HOD Term Assessment' | 'Credential / Certificate' | 'Disciplinary / Commendation' | 'Other Form';
  uploadedAt: string;
  uploadedBy: string;
  notes?: string;
  fileDataUrl?: string;
}

export interface StaffLeaveRecord {
  id: string;
  staffId: string;
  staffName: string;
  department?: string;
  role?: string;
  leaveType: 'SICK_LEAVE' | 'MATERNITY' | 'ANNUAL' | 'CASUAL' | 'COMPASSIONATE' | 'SICK' | 'STUDY' | string;
  startDateStr?: string;
  endDateStr?: string;
  startDate?: string;
  endDate?: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  executiveDirectiveNotes?: string;
  reason?: string;
  requestedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  approvalDate?: string;
  rejectionReason?: string;
  daysRemaining?: number;
  totalDurationDays?: number;
  daysCount?: number;
  progressPct?: number;
  isActiveToday?: boolean;
  coverageTeacherName?: string;
  coveragePlanDetails?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StaffDisciplinaryQuery {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  category?: 'LATENESS_ABSENCE' | 'CLASSROOM_MANAGEMENT' | 'ACADEMIC_PACING' | 'EXAM_INTEGRITY' | 'CONDUCT' | 'COMMENDATION' | 'GENERAL_INQUIRY' | string;
  type?: 'QUERY' | 'WARNING' | 'VERBAL_WARNING' | 'COMMENDATION' | string;
  subject: string;
  dateIssued: string;
  issuedBy: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  severity?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  responseDeadline?: string;
  status: 'PENDING_REPLY' | 'REPLIED' | 'RESOLVED' | 'COMMENDED' | 'SANCTIONED';
  description: string;
  staffReply?: string;
  staffWrittenExplanation?: string;
  explanationDate?: string | null;
  replyDate?: string | null;
  executiveVerdict?: string;
  executiveVerdictRemarks?: string;
  executiveVerdictDate?: string | null;
  executiveVerdictBy?: string;
  verdictNotes?: string;
  verdictBy?: string;
  verdictDate?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface StaffCampusDuty {
  id: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  date?: string;
  dutyType?: string;
  staffId: string;
  staffName: string;
  department?: string;
  location?: string;
  zone?: string;
  shiftTime?: string;
  timeSlot?: string;
  weekNumber?: number;
  session?: string;
  term?: string;
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'SWAPPED' | 'ASSIGNED';
  supervisorRemarks?: string;
  supervisorNotes?: string;
  assignedBy?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  role: Role | string;
  action: string;
  record: string;
  previousValue?: string;
  newValue?: string;
  ipAddress?: string;
}

export interface AppNotification {
  id: string;
  timestamp: string;
  createdAt?: string;
  title: string;
  message: string;
  type:
    | 'report_submitted'
    | 'report_approved'
    | 'report_returned'
    | 'issue_assigned'
    | 'issue_escalated'
    | 'issue_resolved'
    | 'critical_alert'
    | 'complaint_received'
    | 'staff_movement'
    | 'voucher_submitted'
    | 'voucher_approved'
    | 'task_submitted'
    | 'task_approved'
    | 'fleet_log'
    | 'fleet_ops'
    | 'staff_leave'
    | 'attendance_logged'
    | 'improvement_submitted'
    | 'approval_granted'
    | 'approval_rejected'
    | 'healing_bay_ingestion'
    | 'healing_bay_report'
    | 'healing_bay_requisition'
    | 'general'
    | string;
  priority: Priority;
  read: boolean;
  readAt?: string;
  targetId?: string;
  targetType?:
    | 'report'
    | 'issue'
    | 'complaint'
    | 'fleet'
    | 'student'
    | 'staff'
    | 'medical'
    | 'voucher'
    | 'task'
    | 'leave'
    | 'attendance'
    | 'approval'
    | 'general';
  actorName?: string;
  department?: string;
}

// Fleet Operations Types (from JTOS Job Descriptions & KPIs)
export interface SchoolBus {
  id: string;
  busNumber: string; // e.g. BUS 1, BUS 2, Car 1
  vehicleName?: string;
  plateNumber: string;
  model: string;
  capacity: number;
  assignedDriver: string;
  designation?: string;
  assignedRoute: string;
  status: 'OPERATIONAL' | 'FAULTY' | 'Active' | 'In Transit' | 'Under Maintenance' | 'Standby';
  monthlyMaintenanceCost: number; // ₦
  monthlyRevenue: number; // ₦
  fuelCostMonth: number; // ₦
  lastMaintenanceDate: string;
  recurringMechanicalFaults?: string;
  operationalEfficiency: number; // e.g. 98%
  speedGpsStatus: 'Live Tracking' | 'Signal Offline' | 'Idle';
}

export interface DriverRosterItem {
  id: string;
  driverName: string;
  driverPhone: string;
  busNumber: string;
  routeName: string;
  morningDeparture: string;
  afternoonDeparture: string;
  attendance: 'Present' | 'Absent' | 'Substituted';
  routeCompliance: 'Compliant' | 'Deviation Logged';
  substituteDriver?: string;
  notes?: string;
}

// Master Prompt System Additions
export interface StrategicGoal {
  id: string;
  objective: string;
  category: 'Enrollment' | 'Academic' | 'Operations' | 'Leadership' | 'Financial';
  startingPosition: string;
  target: string;
  currentPosition: string;
  percentageAchieved: number;
  deadline: string;
  responsiblePerson: string;
  requiredActions: string;
  status: 'On Track' | 'At Risk' | 'Delayed' | 'Completed';
  obstacles: string;
  nextAction: string;
}

export interface PolicyComplianceItem {
  id: string;
  policyName: string;
  purpose: string;
  responsiblePerson: string;
  requiredProcedure: string;
  complianceStatus: 'Compliant' | 'Violation Logged' | 'Under Review';
  violationType?:
    | 'Accidental non-compliance'
    | 'Lack of knowledge'
    | 'Resource limitation'
    | 'Process failure'
    | 'Negligence'
    | 'Deliberate bypassing';
  department: DepartmentName;
  reason?: string;
  correctiveAction?: string;
  deadline?: string;
  isEscalated?: boolean;
}

export interface ObservationVectors {
  timeManagement: number; // 1 - 5 (pacing, punctuality, start-to-finish timing)
  instructionalRigour: number; // 1 - 5 (curriculum fidelity, concept mastery, depth)
  assessmentFeedback: number; // 1 - 5 (formative checks, question distribution, actionable feedback)
  classroomControl: number; // 1 - 5 (decorum, proactive discipline, student engagement)
}

export type DoubleLoopPhaseType =
  | 'Phase 1: Initial Observation'
  | 'Phase 2: Tail-End Re-observation'
  | 'Feedback/Correction Window';

export interface DoubleLoopObservationPhase {
  id: string;
  phase: DoubleLoopPhaseType;
  date: string;
  observerName: string;
  observerRole: string;
  observerDepartment: DepartmentName | string;
  subject: string;
  section: 'Primary' | 'Secondary';
  governingDepartment: DepartmentName | string;
  vectors: ObservationVectors;
  compositeScore: number; // 1.00 - 5.00
  strengths: string;
  areasForImprovement: string;
  qualitativeNotes?: string;
}

export interface FeedbackCorrectionWindow {
  dateOpened: string;
  agreedMilestones: string[];
  coachingDirectives: string;
  targetReObservationDate: string;
  resolved: boolean;
  verifiedByHOD: string;
}

export type GrowthStatus =
  | 'EXEMPLARY_ACCELERATION' // Delta >= +0.50
  | 'POSITIVE_RECOVERY'     // Delta >= +0.20
  | 'STAGNANT'              // Delta between -0.19 and +0.19
  | 'REGRESSION'            // Delta < -0.20
  | 'PENDING_PHASE_2';      // Awaiting tail-end observation

export interface SubjectDoubleLoopRecord {
  id: string;
  subject: string;
  section: 'Primary' | 'Secondary';
  governingDepartment: DepartmentName | string;
  supervisingHOD: string;
  phase1: DoubleLoopObservationPhase;
  feedbackCorrectionWindow: FeedbackCorrectionWindow;
  phase2?: DoubleLoopObservationPhase;
  growthDeltaIndex?: number; // Phase 2 composite - Phase 1 composite
  growthStatus: GrowthStatus;
  remedialResolved: boolean;
}

export interface MasterTeacherAppraisal {
  teacherId: string;
  teacherName: string;
  staffId: string;
  appointments: TeacherAppointment[];
  departmentsCovered: string[];
  supervisingHODs: string[];
  subjectScorecards: SubjectDoubleLoopRecord[];
  compositePhase1Score: number;
  compositePhase2Score?: number;
  overallGrowthDeltaIndex?: number;
  overallGrowthStatus: GrowthStatus;
  proportionalWeightBreakdown: Array<{
    department: string;
    subject: string;
    weight: number;
    phase1Score: number;
    phase2Score?: number;
    growthDelta?: number;
  }>;
  masterEndorsementStatus:
    | 'PENDING_PHASE_1'
    | 'IN_CORRECTION_WINDOW'
    | 'PENDING_PHASE_2'
    | 'RATIFIED_COMPLIANT'
    | 'EXECUTIVE_INTERVENTION_REQUIRED';
  executiveSignOff?: {
    hosVerified: boolean;
    hosNotes?: string;
    edRatified: boolean;
    edNotes?: string;
    chairmanApproved: boolean;
    proprietressApproved: boolean;
  };
  masterPerformanceIndex?: number;
  masterPerformanceBreakdown?: {
    dailyKpiScore: number;
    dailyKpiWeight: number;
    dailyKpiContribution: number;
    observationRubricsScore: number;
    observationRubricsWeight: number;
    observationRubricsContribution: number;
    complianceTimelineScore: number;
    complianceTimelineWeight: number;
    complianceTimelineContribution: number;
    ratingBand: string;
    integrityChecksum?: string;
  };
}

export interface ClassroomObservation {
  id: string;
  teacherName: string;
  className: string;
  subject: string;
  date: string;
  observer: string;
  lessonObjective: string;
  preparationRating: number; // 1 to 5
  engagementRating: number; // 1 to 5
  classroomManagementRating: number; // 1 to 5
  timeManagementRating: number; // 1 to 5
  strengths: string;
  areasForImprovement: string;
  agreedAction: string;
  followUpDate: string;
  status: 'Completed' | 'Feedback Shared' | 'Follow-up Due';
  // Double-Loop & Vector Extensions:
  phase?: DoubleLoopPhaseType;
  vectors?: ObservationVectors;
  governingDepartment?: DepartmentName | string;
  section?: 'Primary' | 'Secondary';
  compositeScore?: number;
}

// Subject Performance Tier Challenge Types (Requirement 4)
export type SubjectPerformanceTier = 'HIGH_FLYERS' | 'AVERAGE_LEARNERS' | 'LOW_FLYERS';

export interface SubjectStudentTierEntry {
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  ca1: number;
  ca2: number;
  currentExam: number;
  finalScore: number;
  grade: string;
  comment?: string;
  tier: SubjectPerformanceTier;
}

export type SubjectTierStudent = SubjectStudentTierEntry;

export interface SubjectChallengeHeatmapItem {
  subjectName: string;
  department: DepartmentName | string;
  section: 'Primary' | 'Secondary';
  totalLearners: number;
  averageScore: number;
  highFlyersCount: number; // >= 80%
  highFlyersPercentage: number;
  averageLearnersCount: number; // 50 - 79%
  averageLearnersPercentage: number;
  lowFlyersCount: number; // < 50%
  lowFlyersPercentage: number;
  isHighChallenge: boolean; // lowFlyersPercentage >= 20% or lowFlyersCount >= 3
  students: SubjectStudentTierEntry[];
}

export type SubjectChallengeHeatmap = SubjectChallengeHeatmapItem;

export interface OperationalSupplyItem {
  id: string;
  item: string;
  category: 'Teaching Materials' | 'Office & Paper' | 'Cleaning & Hygiene' | 'First Aid / Health' | 'Lab / Practical';
  openingBalance: number;
  purchases: number;
  usage: number;
  closingBalance: number;
  minLevel: number;
  reorderLevel: number;
  unit: string;
  status: 'Available' | 'Low Stock' | 'Out of Stock' | 'Reorder Required';
  responsiblePerson: string;
}

export interface MovementBookEntry {
  id: string;
  name: string;
  role: string;
  date: string;
  timeOut: string;
  timeIn: string;
  destination: string;
  purpose: string;
  authorizedBy: string;
  status: 'Out' | 'Returned';
}

export interface InquiryLead {
  id: string;
  date: string;
  parentName: string;
  phone: string;
  email?: string;
  source: 'Referral' | 'Social Media' | 'Banner/Signage' | 'Walk-in' | 'PTA / Event';
  classRequested: string;
  areaOfInquiry: string;
  status: 'New Inquiry' | 'Campus Tour Scheduled' | 'Assessment Pending' | 'Admitted / Enrolled' | 'Lost';
  followUpDate: string;
  conversionNotes: string;
}

export interface AdmissionExpectation {
  id: string;
  parentName: string;
  studentName: string;
  admissionNo: string;
  className: string;
  academicExpectations: string;
  disciplineExpectations: string;
  communicationExpectations: string;
  transportExpectations: string;
  preferredChannel: string;
  satisfactionStatus: 'Exceeded' | 'Met' | 'Action Needed';
}

export interface ClinicVisit {
  id: string;
  date: string;
  time: string;
  patientName: string;
  patientType: 'Student' | 'Staff' | 'Visitor';
  className?: string;
  reasonForVisit: string;
  treatmentProvided: string;
  medicationGiven: string;
  firstAidAdministered: boolean;
  parentContacted: boolean;
  nurseInCharge: string;
  status: 'Treated & Returned to Class' | 'Observing in Sick Bay' | 'Parent Picked Up';
}

export interface ManagementMeetingAgendaItem {
  id: string;
  category: 'INFORMATION' | 'DISCUSSION' | 'DECISION REQUIRED' | 'ACTION REQUIRED';
  topic: string;
  presenter: string;
  sourceMatter: string;
  notes: string;
  decisionTaken?: string;
  actionRequired?: string;
  assignedOwner?: string;
  deadline?: string;
}

// 1. Digital Requisition Workflow (HOD Expense Vouchers)
export type VoucherUrgency = 'Normal' | 'High' | 'Critical / Emergency';

export type VoucherStatus =
  | 'Pending HOS Review'
  | 'Pending Executive Approval'
  | 'HOS Endorsed - Pending ED Approval'
  | 'Pending Board Co-Approval (>₦500k)'
  | 'Pending ED Co-Approval (>₦500k)'
  | 'Approved & Disbursed'
  | 'Returned for Correction'
  | 'Rejected';

export interface ExpenseVoucherRequisition {
  id: string;
  code: string; // e.g. VCH-2026-042
  item: string;
  department: DepartmentName;
  amount: number; // In Naira (₦)
  urgency: VoucherUrgency;
  category:
    | 'Classroom Supplies'
    | 'Lab Chemicals & Equipment'
    | 'Printing & Books'
    | 'Instructional Aids'
    | 'Maintenance & Repairs'
    | 'Exam Materials'
    | 'Departmental Operations';
  justification: string;
  requestedBy: string;
  requestedByRole: Role | string;
  requestedByPhone?: string;
  date: string;
  createdAt: string; // ISO 8601 string for 60-minute Data Integrity Edit Window
  updatedAt?: string;
  lastEditedAt?: string;
  status: VoucherStatus;
  hosVetting: {
    status: 'Pending' | 'Endorsed' | 'Returned';
    vettedBy?: string; // e.g. ADEDAYO ADEWUNMI (Head of School)
    vettedAt?: string;
    comments?: string;
  };
  executiveVetting: {
    status: 'Pending' | 'Approved' | 'Rejected';
    approvedBy?: string; // e.g. Oluwaseun Bamidele (Executive Director)
    approvedAt?: string;
    comments?: string;
    disbursedDate?: string;
    disbursedAmount?: number;
  };
  boardCoApproval?: {
    status: 'Pending' | 'Approved' | 'Rejected';
    approvedBy?: string; // Chairman or Proprietress
    approvedAt?: string;
    role?: Role | string;
    comments?: string;
  };
  managerReviewNotes?: string;
  rejectionReason?: string;
  academicSession?: string;
  academicTerm?: AcademicTerm | string;
  smsAlertSent: boolean;
  smsSimulationAlert?: {
    recipients: { name: string; role: string; phone: string }[];
    sentAt: string;
    smsBody: string;
    deliveryStatus: 'Delivered (Simulated)' | 'Queued';
  };
}

// 2. Fleet & Fuel Audit Tracker (Logistics Dashboard)
// 2. Simplified Fuel & Diesel Procurement Ledger (Replaces Fleet/Green Energy Ledger)
export interface FuelProcurementEntry {
  id: string;
  date: string;
  fuelType: 'Diesel (AGO)' | 'Petrol (PMS)';
  liters: number;
  amountPaid: number; // In Naira (₦)
  vendorName: string; // e.g. NNPC Mega Station, TotalEnergies, Bovas Petroleum
  receiptImageUrl?: string; // Hidden from general staff
  loggedBy: string;
  notes?: string;
  createdAt: string;
}

// Multi-Tier Appraisal Routing Pipeline Data Model
export interface AppraisalRecord {
  id: string;
  teacherId: string;
  teacherName: string;
  department: DepartmentName;
  subject: string;
  session: string;
  term: AcademicTerm | string;
  status:
    | 'Pending HOD Evaluation'
    | 'Pending HOS Evaluation'
    | 'Pending ED Evaluation'
    | 'Pending Board Review'
    | 'Ratified & Approved';
  currentTier: 'HOD' | 'HOS' | 'ED' | 'Board' | 'Completed';
  createdAt: string;
  updatedAt: string;

  // Baseline Classroom Observation Record
  baselineObservation: {
    id: string;
    date: string;
    lessonObjectiveClarity: number; // 1-5
    studentEngagement: number; // 1-5
    masteryOfSubjectMatter: number; // 1-5
    useOfTeachingAids: number; // 1-5
    classroomManagement: number; // 1-5
    observerName: string;
    strengths?: string;
    areasForImprovement?: string;
  };

  // 1. HOD Tier Evaluation
  hodEvaluation?: {
    completedAt: string;
    hodName: string;
    curriculumComplianceRating: number; // 1-5
    markingFrequency: 'Weekly' | 'Bi-Weekly' | 'Monthly' | 'Behind Schedule';
    markingFrequencyRating: number; // 1-5
    tacticalClassroomExecution: string;
    notes?: string;
  };

  // 2. HOS Tier Evaluation
  hosEvaluation?: {
    completedAt: string;
    hosName: string;
    punctualityScore: number; // 1-5
    dressingAndConductRating: number; // 1-5
    assemblyParticipationScore: number; // 1-5
    parentCoordinationQuality: number; // 1-5
    hosRemarks: string;
  };

  // 3. ED Tier Evaluation
  edEvaluation?: {
    completedAt: string;
    edName: string;
    continuousAssessmentScore: number; // 1-5
    continuousAssessmentStatus: 'Fully Compliant' | 'Substantially Compliant' | 'Needs Improvement';
    contractRenewalRecommendation:
      | 'Recommended with Merit Increment'
      | 'Recommended for Renewal (Status Quo)'
      | 'Conditional Probationary Renewal'
      | 'Non-Renewal';
    trainingNeedsAnalysis: string;
    edNotes?: string;
  };

  // 4. Chairman & Proprietress Apex Tier
  boardEvaluation?: {
    completedAt: string;
    performanceBonusNaira: number; // ₦
    promotionAdjustment: string; // e.g. "Promoted to Senior Subject Tutor II"
    finalBoardDirectives: string;
    chairmanSignOff: boolean;
    proprietressSignOff: boolean;
    dualSignOffTimestamp?: string;
  };
}

export interface FuelAuditLogEntry {
  id: string;
  receiptNumber: string;
  date: string;
  createdAt: string; // ISO 8601 string for 60-minute Data Integrity Edit Window
  lastEditedAt?: string;
  vehiclePlate: string; // Plate number e.g. KWL 258 GO or 'CAMPUS-GEN-100KVA'
  vehicleName?: string;
  litersPurchased: number;
  cost: number; // In Naira (₦)
  currentMileage: number; // In KM (or Engine Running Hours for Generator)
  fuelType: 'Diesel (AGO)' | 'Petrol (PMS)';
  fillingStation: string;
  loggedBy: string; // Mrs. Victoria Adeyemi or Durowaiye Shola Samuel
  officerRole: 'Fleet Coordinator' | 'Fleet Data Officer' | string;
  purpose: string;
  costPerLiter: number;
}

// 3. Financial Transaction Record
export interface FinancialTransactionEntry {
  id: string;
  date: string;
  createdAt: string; // ISO 8601 string for 60-minute Data Integrity Edit Window
  lastEditedAt?: string;
  category: 'Tuition' | 'Bus Logistics' | 'Staff Payroll' | 'Facility & Utilities' | 'Lab Reagents' | 'ICT & Tech';
  description: string;
  type: 'INFLOW' | 'OUTFLOW';
  amount: number;
  status: 'Reconciled' | 'Pending Verification';
  authorizedBy: string;
  academicSession?: string;
  academicTerm?: AcademicTerm | string;
}

// 4. Multi-Format Document Parser & Uploader Data Models
export type DocumentSourceWorkflow = 'HOS' | 'HEAD_PRIMARY' | 'STAFF_SPREADSHEET' | 'AUTO_DETECT';
export type SupportedDocumentFormat = 'pdf' | 'docx' | 'xlsx';

export interface ExtractedAlertItem {
  title: string;
  description: string;
  category: Issue['category'];
  department: DepartmentName;
  priority: Priority;
  assignedTo?: string;
  costEstimate?: number;
  requiresChairmanAttention?: boolean;
  requiresDirectorAttention?: boolean;
}

export interface ExtractedImprovementItem {
  title: string;
  department: DepartmentName;
  date?: string;
  before: string;
  actionTaken: string;
  after: string;
  evidence: string;
  submittedBy?: string;
}

export interface ExtractedAchievementItem {
  title: string;
  category: Achievement['category'];
  date?: string;
  department: DepartmentName;
  submittedBy?: string;
  description: string;
  evidence: string;
  recipientName?: string;
}

export interface StructuredExtractedDataItem {
  topic: string;
  details: string;
}

export interface StructuredDocumentMetadata {
  student_attendance_count?: number;
  milestones_or_alerts?: string;
}

export type StructuredDocumentType = 'Head of School' | 'Head of Primary' | 'School Staff Members';

export interface StructuredDocumentOutput {
  document_type: StructuredDocumentType;
  metadata?: StructuredDocumentMetadata;
  extracted_data: StructuredExtractedDataItem[];
}

export interface ParsedDocumentResult {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: SupportedDocumentFormat;
  sourceWorkflow: DocumentSourceWorkflow;
  sourceTitle: string;
  rawExtractedText: string;
  summary: string;
  parsedAt: string;
  parsedBy: string;
  document_type?: StructuredDocumentType;
  metadata?: StructuredDocumentMetadata;
  extracted_data?: StructuredExtractedDataItem[];
  narrativeReport?: Omit<HODReport, 'id' | 'code' | 'status'> & {
    code?: string;
    status?: ReportStatus;
  };
  attendanceRecord?: AttendanceRecord;
  operationalAlerts?: ExtractedAlertItem[];
  improvements?: ExtractedImprovementItem[];
  achievements?: ExtractedAchievementItem[];
  metricUpdates?: {
    studentAttendanceRate?: number;
    staffAttendanceRate?: number;
    activeEnrolledCount?: number;
    totalStaffCount?: number;
    keyMetricsList?: Array<{ label: string; value: string | number; change?: string; trend?: 'up' | 'down' | 'neutral' }>;
  };
}

// =========================================================================
// Healing Bay Clinic & Healthcare Interfaces
// =========================================================================

export interface HealingBayVisit {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  nurseOnDuty: string;
  nurseId: string;
  date: string;
  timeIn: string;
  timeOut?: string;
  vitals: {
    temperature: string; // e.g. "37.2 °C"
    bp: string;          // e.g. "115/75 mmHg"
    pulse: string;       // e.g. "78 bpm"
  };
  symptoms: string;
  actionTaken: string;
  isolationCheck: boolean; // Yes/No if held for contagious symptoms
  isolationReason?: string;
  status: 'In Observation' | 'Discharged' | 'Referred to Hospital' | 'Isolated';
  notes?: string;
  parentContacted: boolean;
  createdAt: string;
}

export interface ClinicVital {
  id: string;
  patientId: string;
  fullName: string;
  section: 'Primary' | 'Secondary' | 'Boarding Hostel';
  bodyTemperature: number;
  symptoms: ('Fever' | 'Malaria' | 'Injury' | 'Cough' | 'Gastro' | 'Other')[];
  treatmentAction: string;
  medicationAdministered?: string;
  status: 'Resting in Bay' | 'Discharged to Class' | 'Emergency Referral Required';
  loggedByNurse?: string;
  watTimestamp: string;
  createdAt: string;
  isCrisisAlert?: boolean;
}

export interface StudentHealthFlag {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  conditionType: 'Allergy' | 'Chronic Condition' | 'Dietary Alert' | 'Emergency Protocol';
  conditionName: string;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE';
  emergencyProtocol: string;
  parentContact: string;
  active: boolean;
  flaggedDate: string;
  flaggedBy: string;
}

export interface IncidentReport {
  id: string;
  studentName: string;
  studentId?: string;
  className: string;
  date: string;
  time: string;
  locationOfIncident: string; // e.g. Playground, Science Lab, Football Pitch
  severity: 'Minor' | 'Moderate' | 'Severe' | 'Critical';
  equipmentInvolved: string;  // e.g. Monkey bars, Goalpost, Glassware
  incidentDescription: string;
  firstAidAdministered: string;
  reportedByNurse: string;
  supervisorNotified: boolean;
  parentNotified: boolean;
  preventativeRecommendations: string;
  status: 'Logged' | 'Under Investigation' | 'Safety Resolved';
  createdAt: string;
}

export interface MedicationRequisition {
  id: string;
  code: string;
  itemRequested: string;
  category: 'Oral Medication' | 'First Aid Supplies' | 'Diagnostic Consumables' | 'Topical & Antiseptic' | 'Emergency Equipment';
  quantity: string;
  currentStockLevel: string;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  requestedBy: string; // Nurse on duty
  requestedDate: string;
  reason: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected'; // Pending/Approved by Mr. Shola Durowaiye
  approvedBy?: string;
  approvedAt?: string;
  supervisorNotes?: string;
  createdAt: string;
}

export interface MedicalReport {
  id: string;
  title: string;
  targetSection: 'flags' | 'visits' | 'incidents' | 'immunizations' | 'appraisals';
  studentId?: string;
  studentName: string;
  admissionNo?: string;
  className?: string;
  patientType?: 'student' | 'staff';
  staffName?: string;
  date: string;
  hospitalOrClinic: string;
  doctorName?: string;
  diagnosisSummary: string;
  clinicalNotes?: string;
  fileName: string;
  fileType?: string;
  fileSize?: string;
  fileData?: string;
  uploadedBy: string;
  uploadedAt: string;
  linkedRecordId?: string;
}

export interface ClinicInventoryItem {
  id: string;
  name: string;
  category: 'Oral Medication' | 'Antiseptics' | 'Bandages & Dressings' | 'Emergency Inhalers' | 'Diagnostic Equipment' | 'Topical Creams';
  currentStock: number;
  unit: string;
  minimumThreshold: number;
  expiryDate: string;
  status: 'Adequate' | 'Low Stock' | 'Critical Depleted' | 'Expiring Soon';
  location: string;
}

export interface NurseHandoverNote {
  id: string;
  date: string;
  shift: 'Morning (07:00 - 13:00)' | 'Afternoon (13:00 - 18:00)' | 'Full Day Duty';
  nurseName: string;
  dutyNurseId: string;
  note: string;
  pinned: boolean;
  priority: 'CRITICAL' | 'HIGH' | 'ROUTINE';
  createdAt: string;
}

export interface HealthAppraisalRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  date: string;
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
  visionLeft: string; // e.g. "6/6", "6/9"
  visionRight: string; // e.g. "6/6"
  postureHearingRemarks?: string;
  screenedByNurse: string;
  notes?: string;
  createdAt: string;
}

export interface StudentImmunizationRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  vaccines: {
    bcg: boolean;
    opvPolio: boolean;
    pentavalent: boolean;
    measles: boolean;
    yellowFever: boolean;
    meningococcal: boolean;
    tetanusToxoid: boolean;
  };
  verificationStatus: 'Fully Verified' | 'Partially Verified' | 'Pending Card Review' | 'Medical Exemption';
  lastUpdatedDate: string;
  verifiedByNurse: string;
  remarks?: string;
}

// ============================================================================
// ACADEMIC SESSION TRANSITION & ARCHIVAL TYPES (SessionManager)
// ============================================================================

export interface SessionMetricsSnapshot {
  totalLearners: number;
  activeLearners: number;
  graduatedLearners: number;
  transferredOrLeft: number;
  departmentBreakdown: {
    earlyYears: number;
    primary: number;
    secondary: number;
  };
  overallAttendanceRate: number;
  academicAverage: number;
  financialMetrics: {
    totalTuitionBilled: number;
    totalTuitionCollected: number;
    outstandingArrears: number;
    collectionEfficiencyRate: number;
  };
  examClearanceRate: number;
  totalStaffActive: number;
  totalIncidentsCount: number;
  healingBayVisitsCount: number;
  fleetBusesOperational: number;
}

export interface SessionArchiveSnapshot {
  id: string;
  previousSession: string;
  newSession: string;
  archivedAt: string;
  archivedBy: string;
  archivedByRole: string;
  terminalTerm: AcademicTerm;
  metrics: SessionMetricsSnapshot;
  remedialDirectivesSummary?: string[];
  notes?: string;
  cohortsPromoted: boolean;
  promotionSummary?: {
    promotedCount: number;
    graduatedCount: number;
    year11To12Count: number;
    year6To7Count: number;
  };
}

export interface SessionManager {
  currentSession: string;
  currentTerm: AcademicTerm;
  availableSessions: string[];
  archivedSessions: SessionArchiveSnapshot[];
  isTransitioning: boolean;
  transitionToNewSession: (options?: {
    targetSession?: string;
    promoteCohorts?: boolean;
    notes?: string;
    resetTerms?: boolean;
  }) => Promise<{
    success: boolean;
    previousSession: string;
    newSession: string;
    archiveSnapshot: SessionArchiveSnapshot;
    promotedCount?: number;
    graduatedCount?: number;
    error?: string;
  }>;
  getArchivedSession: (sessionId: string) => SessionArchiveSnapshot | undefined;
}



