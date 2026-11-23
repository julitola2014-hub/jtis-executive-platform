import { UserProfile, Role, DepartmentName } from '../types';

export interface RoleCredential {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // Cryptographically hashed SHA-256 (no cleartext passwords stored)
  tempPasswordResetRequired?: boolean;
  lastPasswordResetAt?: string;
  role: Role;
  department: DepartmentName;
  title: string;
  avatarUrl?: string;
  phone: string; // Phone number field for Global SMS routing
  reportsTo?: string;
  scopeOfWork: string;
  canAccessTabs: string[];
  restrictedScope: string[];
  defaultTab: string;
  badgeColor: string;
  badgeLabel?: string;
  smsAlertsEnabled: boolean; // Independent toggle: Global SMS text alerts (enabled by default)
  emailNotificationsEnabled: boolean; // Independent toggle: Email notifications (enabled by default)
  dualSignOffAuthorized?: boolean; // Dual sign-off authorization for Chairman & Proprietress
}

export const ROLE_CREDENTIALS: RoleCredential[] = [
  // 1. Mr. Ajayi J. Bamidele (Chairman) - Top-tier oversight & dual sign-off
  {
    id: 'usr-chairman',
    name: 'Mr. Ajayi J. Bamidele',
    email: 'chairman@julitola.edu.ng',
    passwordHash: '30f046891280ccfc763f42ea158908e87f24e4a21048492d5135d5ad65dc8a3d',
    role: 'Chairman',
    department: 'Administrative & Secretarial',
    title: 'Chairman, Board of Governors',
    avatarUrl: '/src/assets/images/avatar_chairman_1790928905303.jpg',
    phone: '+234 803 200 1199',
    reportsTo: 'Board of Governors (Apex Chair)',
    badgeColor: 'bg-purple-700 text-white',
    badgeLabel: 'Board Chairman',
    defaultTab: 'chairman-executive',
    scopeOfWork:
      'Top-tier oversight & dual sign-off authority. Apex institutional governance, board stewardship, high-value capital expenditure authorization, strategic retention governance (Active Roll 350 Benchmark), financial disbursements, and executive council sign-offs across all school operations.',
    canAccessTabs: [
      'dashboard',
      'chairman-executive',
      'chairman-report',
      'organogram',
      'director-ops',
      'departments',
      'finances',
      'budget-requisitions',
      'analytics',
      'retention-analytics',
      'strategic-goals',
      'policy-compliance',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'meeting-agenda',
      'hos-operations',
      'admin-movement',
      'fleet-ops',
      'fuel-procurement',
      'student-support',
      'hod-reports',
      'hos-review',
      'reports-center',
      'issues',
      'pending-actions',
      'escalations',
      'resolutions',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
      'healing-bay',
      'audit-log',
      'settings',
    ],
    restrictedScope: [],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: true,
  },

  // 2. Mrs. Grace T. Bamidele (Proprietress) - Top-tier oversight & dual sign-off
  {
    id: 'usr-proprietress',
    name: 'Mrs. Grace T. Bamidele',
    email: 'proprietress@julitola.edu.ng',
    passwordHash: '52ec12bad909b019ba73025bf4d3a86d9e18d635321b4100703387b211de13f7',
    role: 'Proprietress',
    department: 'Administrative & Secretarial',
    title: 'Proprietress & Co-Founder',
    avatarUrl: '/src/assets/images/avatar_director_1790928916257.jpg',
    phone: '+234 803 331 9922',
    reportsTo: 'Board of Governors / Executive Council',
    badgeColor: 'bg-amber-600 text-white',
    badgeLabel: 'Apex Proprietress',
    defaultTab: 'chairman-executive',
    scopeOfWork:
      'Top-tier oversight & dual sign-off authority with Chairman. Whole-school institutional vision, co-founder leadership, fiduciary stewardship, capital planning, student retention governance, and executive council approvals (Holds full apex privileges identical to Chairman).',
    canAccessTabs: [
      'dashboard',
      'chairman-executive',
      'chairman-report',
      'organogram',
      'director-ops',
      'departments',
      'finances',
      'budget-requisitions',
      'analytics',
      'retention-analytics',
      'strategic-goals',
      'policy-compliance',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'meeting-agenda',
      'hos-operations',
      'admin-movement',
      'fleet-ops',
      'fuel-procurement',
      'student-support',
      'hod-reports',
      'hos-review',
      'reports-center',
      'issues',
      'pending-actions',
      'escalations',
      'resolutions',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
      'healing-bay',
      'audit-log',
      'settings',
    ],
    restrictedScope: [],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: true,
  },

  // 3. Oluwaseun Bamidele (Executive Director) - Executive management
  {
    id: 'usr-director',
    name: 'Oluwaseun Bamidele',
    email: 'director@julitola.edu.ng',
    passwordHash: '0f3ce7e0089c456192433848162239c5bb386bcadf3c3e2bdb53915a0e5cc6fe',
    role: 'Executive Director',
    department: 'Administrative & Secretarial',
    title: 'Executive Director',
    avatarUrl: '/src/assets/images/avatar_director_1790928916257.jpg',
    phone: '+234 802 331 4455',
    reportsTo: 'Board of Governors / Chairman & Proprietress',
    badgeColor: 'bg-indigo-600 text-white',
    badgeLabel: 'Executive Directorate',
    defaultTab: 'chairman-executive',
    scopeOfWork:
      'Executive management, operational strategy implementation, financial disbursements, senior personnel contracts, bursary coordination, institutional accountability, and executive coordination between administration and academic leadership.',
    canAccessTabs: [
      'dashboard',
      'chairman-executive',
      'chairman-report',
      'organogram',
      'director-ops',
      'departments',
      'finances',
      'budget-requisitions',
      'analytics',
      'retention-analytics',
      'strategic-goals',
      'policy-compliance',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'meeting-agenda',
      'hos-operations',
      'admin-movement',
      'fleet-ops',
      'fuel-procurement',
      'student-support',
      'hod-reports',
      'hos-review',
      'reports-center',
      'issues',
      'pending-actions',
      'escalations',
      'resolutions',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
      'healing-bay',
      'audit-log',
      'settings',
    ],
    restrictedScope: [],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 4. ADEDAYO ADEWUNMI (Head of School) - Full school academic operations
  {
    id: 'usr-hos',
    name: 'ADEDAYO ADEWUNMI',
    email: 'hos@julitola.edu.ng',
    passwordHash: '431def8a2c221075f2edefab1f491b089313f1887ccf425bbe5a096ffe2cd362',
    role: 'Head of School',
    department: 'Academic Quality & Records',
    title: 'Head of School (HOS)',
    avatarUrl: '/src/assets/images/avatar_head_of_school_1790928928335.jpg',
    phone: '+234 805 771 8822',
    reportsTo: 'Oluwaseun Bamidele (Executive Director) & Mrs. Grace T. Bamidele (Proprietress)',
    badgeColor: 'bg-blue-600 text-white',
    badgeLabel: 'Academic Leadership',
    defaultTab: 'hos-operations',
    scopeOfWork:
      'Full school academic operations: Whole-school pedagogical leadership, syllabus delivery pacing, daily morning inspection checklist, reviewing and approving HOD reports (HOS Review Queue), classroom appraisals, student conduct, attendance monitoring, and academic quality assurance.',
    canAccessTabs: [
      'dashboard',
      'hos-operations',
      'hod-reports',
      'hos-review',
      'reports-center',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'student-support',
      'admin-movement',
      'departments',
      'student-insights',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
      'issues',
      'pending-actions',
      'escalations',
      'resolutions',
      'complaints',
      'budget-requisitions',
      'organogram',
    ],
    restrictedScope: [
      'Chairman Executive Board Minutes & Confidential Briefings',
      'Executive Financial Bank Ledgers & P&L Statement Approvals',
      'Student Enrollment / Official Ledger Editing (Admin Only)',
      'Staff Compensation & Formal Contracts Management',
      'Audit Log Full Clearing & System RBAC Configuration',
      'Fleet Vehicle Overhaul & Disposal Contracts',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 5. AIYEJUGBAGBE GRACE (Head Primary) - Primary section oversight
  {
    id: 'usr-hod-primary',
    name: 'AIYEJUGBAGBE GRACE',
    email: 'primary.hod@julitola.edu.ng',
    passwordHash: 'faf1f41511565c8c06ffc544a442037c79ac0c2183fb5bc721fd9de7c143abdc',
    role: 'HOD',
    department: 'Primary School',
    title: 'Head Primary (HOP)',
    phone: '+234 803 661 2299',
    reportsTo: 'ADEDAYO ADEWUNMI (Head of School)',
    badgeColor: 'bg-emerald-600 text-white',
    badgeLabel: 'Head Primary',
    defaultTab: 'departments',
    scopeOfWork:
      'Primary section oversight: Early Years and Grades 1–6 academic supervision, foundational literacy/numeracy pacing, submitting daily/weekly Primary HOD reports, monitoring primary classroom teachers, pupil attendance tracking, raising primary requisitions, and pastoral pupil care.',
    canAccessTabs: [
      'dashboard',
      'departments',
      'hod-reports',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'budget-requisitions',
      'issues',
      'pending-actions',
      'resolutions',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
    ],
    restrictedScope: [
      'Secondary School subject curriculum files',
      'Chairman Executive View & Board Reports',
      'HOS Whole-School Review & Approvals Queue',
      'School-wide Bank Accounts & Financial P&L',
      'Student Official Admission Ledger (Admin Only)',
      'Fleet Logistics Routes & Driver Assignments',
      'Audit Log & System Global Configuration',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 6. SHEIDU OKEHI MOHAMMED (HOD Science) - Science department context
  {
    id: 'usr-hod-science',
    name: 'SHEIDU OKEHI MOHAMMED',
    email: 'science.hod@julitola.edu.ng',
    passwordHash: 'caa005a0bc1ea422553c3ac1a97329491ac04a2746412f5d5a871b3c1ff23150',
    role: 'HOD',
    department: 'Science Department',
    title: 'Head of Department, Science',
    phone: '+234 806 443 9011',
    reportsTo: 'ADEDAYO ADEWUNMI (Head of School)',
    badgeColor: 'bg-cyan-700 text-white',
    badgeLabel: 'HOD Science',
    defaultTab: 'departments',
    scopeOfWork:
      'Science department context: Physics, Chemistry, Biology, Basic Science, and ICT laboratories oversight, safety protocol enforcement, laboratory equipment defect logging, submitting Science HOD reports, and STEM competitions.',
    canAccessTabs: [
      'dashboard',
      'departments',
      'hod-reports',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'budget-requisitions',
      'issues',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
    ],
    restrictedScope: [
      'Primary School curriculum registers',
      'Humanities & Business syllabus registries',
      'Executive financial bank disbursements',
      'Fleet vehicle management & route logistics',
      'Audit Log & system configuration',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 7. OLUMORIN FOLASHADE ESTHER (HOD Business) - Business department context
  {
    id: 'usr-hod-business',
    name: 'OLUMORIN FOLASHADE ESTHER',
    email: 'business.hod@julitola.edu.ng',
    passwordHash: 'bf62f258b2f4b3a46972ec471e74f4c529a0be7a29953e3cf62efd7b2c0bb0f5',
    role: 'HOD',
    department: 'Business Studies',
    title: 'Head of Department, Business',
    phone: '+234 809 332 4410',
    reportsTo: 'ADEDAYO ADEWUNMI (Head of School)',
    badgeColor: 'bg-teal-700 text-white',
    badgeLabel: 'HOD Business',
    defaultTab: 'departments',
    scopeOfWork:
      'Business department context: Financial accounting, commerce, economics, and business studies curriculum delivery, commercial project tracking, submitting Business HOD reports, raising departmental requisitions, and commercial student mentorship.',
    canAccessTabs: [
      'dashboard',
      'departments',
      'hod-reports',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'budget-requisitions',
      'issues',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
    ],
    restrictedScope: [
      'Science laboratory registers & chemical safety files',
      'Primary School teacher evaluations',
      'Executive disbursement bank accounts',
      'Fleet bus operations & driver rosters',
      'Whole-school administrative settings',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 8. AKINOLA PECULIAR MARY (HOD Humanities) - Humanities department context
  {
    id: 'usr-hod-humanities',
    name: 'AKINOLA PECULIAR MARY',
    email: 'humanities.hod@julitola.edu.ng',
    passwordHash: '78054a8608ef274c146d3ad701ac601678921fc9b885751d97bb69cd35b93ed0',
    role: 'HOD',
    department: 'Humanities Department',
    title: 'Head of Department, Humanities',
    phone: '+234 807 552 1109',
    reportsTo: 'ADEDAYO ADEWUNMI (Head of School)',
    badgeColor: 'bg-purple-700 text-white',
    badgeLabel: 'HOD Humanities',
    defaultTab: 'departments',
    scopeOfWork:
      'Humanities department context: English language, literature in English, government, history, CRS/IRS, debate teams, literary competitions, submitting Humanities HOD reports, and faculty curriculum accountability.',
    canAccessTabs: [
      'dashboard',
      'departments',
      'hod-reports',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'budget-requisitions',
      'issues',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
    ],
    restrictedScope: [
      'Science lab records & safety protocols',
      'Business accounting registries',
      'School-wide banking & P&L statements',
      'Fleet route logistics & bus maintenance',
      'Administrative admissions ledger',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 9. DUROWAIYE SHOLA SAMUEL (HOD Entrepreneur & Fleet Operations/Data Management Officer & Healing Bay Clinic Supervisor)
  {
    id: 'usr-fleet-data',
    name: 'DUROWAIYE SHOLA SAMUEL',
    email: 'entrepreneur.fleet@julitola.edu.ng',
    passwordHash: '1f10a9ac97def1b4d791fb2447bbffea9295370ec8b05217015e3edecd4be43a',
    role: 'HOD',
    department: 'Entrepreneurship & Tech',
    title: 'HOD Entrepreneur, Logistics Data Officer & Clinic Supervisor (Mr. Shola Durowaiye)',
    phone: '+234 803 998 2234',
    reportsTo: 'Oluwaseun Bamidele (Director) & ADEDAYO ADEWUNMI (HOS)',
    badgeColor: 'bg-amber-700 text-white',
    badgeLabel: 'HOD & Clinic Supervisor',
    defaultTab: 'healing-bay',
    scopeOfWork:
      'Entrepreneurship & Procurement Data Management Officer plus Full Read/Write Oversight and Approval Authority over the Healing Bay Clinic: Authorizing medication requisitions, supervising the school nurses (James Esther Ifeoluwa, Suleiman Queen Esther, Yusuf Blessing Adomu), reviewing incident injury reports, and maintaining medical inventory compliance.',
    canAccessTabs: [
      'dashboard',
      'departments',
      'hod-reports',
      'classroom-obs',
      'appraisals',
      'my-kpis',
      'fleet-ops',
      'fuel-procurement',
      'healing-bay',
      'budget-requisitions',
      'issues',
      'pending-actions',
      'resolutions',
      'complaints',
      'students',
      'staff',
      'attendance',
      'improvements',
      'achievements',
      'incidents',
    ],
    restrictedScope: [
      'Chairman Executive Board Financial Briefings',
      'Whole-school institutional bank accounts',
      'Staff compensation and payroll agreements',
      'Confidential board minutes & governance council',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 10. Ms. Damilola Sikirullahi (Admin Officer) - Administrative, secretarial, & data entry capabilities
  {
    id: 'usr-admin',
    name: 'Ms. Damilola Sikirullahi',
    email: 'admin@julitola.edu.ng',
    passwordHash: '6051fc84a7a0d74c225fb18a496b09952da5642e60723ecae543298edd7d82d6',
    role: 'Admin Officer',
    department: 'Administrative & Secretarial',
    title: 'School Administrative Officer',
    phone: '+234 802 111 8899',
    reportsTo: 'Oluwaseun Bamidele (Executive Director) & Mrs. Grace T. Bamidele (Proprietress)',
    badgeColor: 'bg-orange-600 text-white',
    badgeLabel: 'Administration & Admissions',
    defaultTab: 'students',
    scopeOfWork:
      'Administrative, secretarial, & data entry capabilities: Official student enrollment & admissions ledger, pupil registration records, digital campus movement book, student support/sick bay clinic registry, operational supply store inventory, staff directory maintenance, policy compliance, tuition fee tracking, and front-desk parent correspondence.',
    canAccessTabs: [
      'dashboard',
      'students',
      'admin-movement',
      'student-support',
      'hos-operations',
      'policy-compliance',
      'staff',
      'attendance',
      'complaints',
      'my-kpis',
      'issues',
      'pending-actions',
      'resolutions',
      'budget-requisitions',
      'finances',
      'audit-log',
      'settings',
    ],
    restrictedScope: [
      'Chairman Executive Confidential Reports & Board Resolutions',
      'HOS Academic Lesson Appraisals Queue',
      'Strategic Governance Board Dockets & Council Meetings',
      'Executive Director & Proprietress Personal Compensation Contracts',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 11. Mrs. Victoria Adeyemi (Fleet Coordinator)
  {
    id: 'usr-fleet-coord',
    name: 'Mrs. Victoria Adeyemi',
    email: 'fleet.coord@julitola.edu.ng',
    passwordHash: 'fe7abee0c8659626e15a830d6e58b5055c680567bf3423e83eb8dfa394a803f2',
    role: 'Fleet Coordinator',
    department: 'Transport & Fleet Logistics',
    title: 'Logistics Procurement & Fuel Coordinator',
    phone: '+234 802 441 8890',
    reportsTo: 'DUROWAIYE SHOLA SAMUEL (Fleet Data Officer) & Oluwaseun Bamidele (Director)',
    badgeColor: 'bg-sky-600 text-white',
    badgeLabel: 'Fuel Coordinator',
    defaultTab: 'fuel-procurement',
    scopeOfWork:
      'Logistics procurement and fuel/diesel purchasing administration: Tracking generator fuel replenishment, bus refueling vouchers, vendor reconciliation, and cash receipt imaging.',
    canAccessTabs: ['fuel-procurement', 'fleet-ops', 'my-kpis', 'issues', 'complaints'],
    restrictedScope: [
      'Whole-school academic grading and instructional curriculum',
      'Student admissions & academic records',
      'School-wide financial disbursements and bank accounts',
      'Staff payroll contracts & compensation',
      'Classroom appraisals & HOD reports approval',
      'Audit Log & institutional system configuration',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 12. James Esther Ifeoluwa (School Nurse)
  {
    id: 'usr-nurse-esther',
    name: 'James Esther Ifeoluwa',
    email: 'esther.james@julitola.edu.ng',
    passwordHash: '0224312de157afeee556af5dd22404e943326aca7d73b662c0ccdd982580dcbd',
    role: 'Nurse',
    department: 'Operations & Student Support',
    title: 'Registered School Nurse & Health Officer (Nurse 1)',
    phone: '+234 803 712 3401',
    reportsTo: 'DUROWAIYE SHOLA SAMUEL (Mr. Shola Durowaiye)',
    badgeColor: 'bg-rose-600 text-white',
    badgeLabel: 'Healing Bay Nurse',
    defaultTab: 'healing-bay',
    scopeOfWork:
      'Dedicated Healing Bay Portal clinical operations: Student triage, clinical intake, observation room care, vital signs, and healthcare compliance.',
    canAccessTabs: ['healing-bay', 'my-kpis'],
    restrictedScope: [
      'Student Tuition Fees, Invoices & Financial Ledgers (STRICT MASKING)',
      'Student Academic Grade Books & Curriculum Records (STRICT MASKING)',
      'Staff Compensation, Payroll & HR Folders (STRICT MASKING)',
      'Executive Strategic Governance & Board Dockets',
      'Administrative Movement & Fleet Dispatch Operations',
      'Audit Log RBAC Global System Settings',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 13. Suleiman Queen Esther (School Nurse)
  {
    id: 'usr-nurse-queen',
    name: 'Suleiman Queen Esther',
    email: 'queen.suleiman@julitola.edu.ng',
    passwordHash: '9e82bd2ce46af5ae627fe22b37f662632d5e7c608062d41c17ba89add53a8641',
    role: 'Nurse',
    department: 'Operations & Student Support',
    title: 'Registered School Nurse & Health Officer (Nurse 2)',
    phone: '+234 802 813 4502',
    reportsTo: 'DUROWAIYE SHOLA SAMUEL (Mr. Shola Durowaiye)',
    badgeColor: 'bg-rose-600 text-white',
    badgeLabel: 'Healing Bay Nurse',
    defaultTab: 'healing-bay',
    scopeOfWork:
      'Dedicated Healing Bay Portal clinical operations: Student pediatric triage, observation room care, vital signs recording, and medication consumable requisitions.',
    canAccessTabs: ['healing-bay', 'my-kpis'],
    restrictedScope: [
      'Student Tuition Fees, Invoices & Financial Ledgers (STRICT MASKING)',
      'Student Academic Grade Books & Curriculum Records (STRICT MASKING)',
      'Staff Compensation, Payroll & HR Folders (STRICT MASKING)',
      'Executive Strategic Governance & Board Dockets',
      'Administrative Movement & Fleet Dispatch Operations',
      'Audit Log RBAC Global System Settings',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },

  // 14. Yusuf Blessing Adomu (School Nurse)
  {
    id: 'usr-nurse-blessing',
    name: 'Yusuf Blessing Adomu',
    email: 'blessing.yusuf@julitola.edu.ng',
    passwordHash: 'e0d9278bb787a4c1097a30b14bd70479fc37d3818e8c0073dbc860baa08bca2b',
    role: 'Nurse',
    department: 'Operations & Student Support',
    title: 'Registered School Nurse & Health Officer (Nurse 3)',
    phone: '+234 805 914 5603',
    reportsTo: 'DUROWAIYE SHOLA SAMUEL (Mr. Shola Durowaiye)',
    badgeColor: 'bg-rose-600 text-white',
    badgeLabel: 'Healing Bay Nurse',
    defaultTab: 'healing-bay',
    scopeOfWork:
      'Dedicated Healing Bay Portal clinical operations: Pupil health complaints assessment, vitals checking, immediate first-aid dispatch, and medication replenishment logging.',
    canAccessTabs: ['healing-bay', 'my-kpis'],
    restrictedScope: [
      'Student Tuition Fees, Invoices & Financial Ledgers (STRICT MASKING)',
      'Student Academic Grade Books & Curriculum Records (STRICT MASKING)',
      'Staff Compensation, Payroll & HR Folders (STRICT MASKING)',
      'Executive Strategic Governance & Board Dockets',
      'Administrative Movement & Fleet Dispatch Operations',
      'Audit Log RBAC Global System Settings',
    ],
    smsAlertsEnabled: true,
    emailNotificationsEnabled: true,
    dualSignOffAuthorized: false,
  },
];

/**
 * Searches for a role credential by email, username, phone, prefix, ID, name, or role alias.
 */
export const findCredentialByEmailOrUsername = (query: string): RoleCredential | undefined => {
  if (!query) return undefined;
  const q = query.trim().toLowerCase();

  // 1. Direct match on email, ID, or phone
  const exact = ROLE_CREDENTIALS.find(
    (c) =>
      c.email.toLowerCase() === q ||
      c.id.toLowerCase() === q ||
      c.phone.replace(/[^0-9]/g, '') === q.replace(/[^0-9]/g, '')
  );
  if (exact) return exact;

  // 2. Exact match on clean username prefix
  const byPrefix = ROLE_CREDENTIALS.find((c) => {
    const prefix = c.email.split('@')[0].toLowerCase();
    return prefix === q;
  });
  if (byPrefix) return byPrefix;

  // 3. Normalized alias mapping
  if (q === 'chairman' || q === 'bamidele' || q === 'ajayi' || q === 'ajayi j. bamidele' || q === 'chair') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-chairman');
  }
  if (q === 'proprietress' || q === 'grace' || q === 'mrs bamidele' || q === 'grace bamidele') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-proprietress');
  }
  if (q === 'director' || q === 'ed' || q === 'seun' || q === 'oluwaseun' || q === 'oluwaseun bamidele' || q === 'executive director') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-director');
  }
  if (q === 'hos' || q === 'head of school' || q === 'adewunmi' || q === 'adedayo' || q === 'adedayo adewunmi') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-hos');
  }
  if (q === 'primary' || q === 'hop' || q === 'head primary' || q === 'aiyejugbagbe' || q === 'aiyejugbagbe grace') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-hod-primary');
  }
  if (q === 'science' || q === 'science hod' || q === 'sheidu' || q === 'okehi' || q === 'sheidu okehi mohammed') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-hod-science');
  }
  if (q === 'business' || q === 'business hod' || q === 'olumorin' || q === 'folashade' || q === 'olumorin folashade esther') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-hod-business');
  }
  if (q === 'humanities' || q === 'humanities hod' || q === 'akinola' || q === 'peculiar' || q === 'akinola peculiar mary') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-hod-humanities');
  }
  if (q === 'fleet data' || q === 'durowaiye' || q === 'shola' || q === 'durowaiye shola samuel' || q === 'clinic supervisor') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-fleet-data');
  }
  if (q === 'admin' || q === 'admin officer' || q === 'damilola' || q === 'sikirullahi' || q === 'damilola sikirullahi') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-admin');
  }
  if (q === 'coordinator' || q === 'fleet coordinator' || q === 'victoria' || q === 'victoria adeyemi') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-fleet-coord');
  }
  if (q === 'nurse esther' || q === 'esther' || q === 'esther ifeoluwa' || q === 'nurse 1') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-nurse-esther');
  }
  if (q === 'nurse queen' || q === 'queen' || q === 'queen esther' || q === 'nurse 2') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-nurse-queen');
  }
  if (q === 'nurse blessing' || q === 'blessing' || q === 'blessing adomu' || q === 'nurse 3') {
    return ROLE_CREDENTIALS.find((c) => c.id === 'usr-nurse-blessing');
  }

  // 4. Fuzzy match on name or title
  return ROLE_CREDENTIALS.find(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.role.toLowerCase() === q ||
      c.title.toLowerCase().includes(q)
  );
};
