import { Role } from '../types';

export interface StaffKPI {
  id: string;
  title: string;
  targetDescription: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  isHigherBetter: boolean;
  status: 'ON_TARGET' | 'AT_RISK' | 'OFF_TARGET';
  desirableGoal: string;
  alertReason?: string;
  correctiveAction?: string;
  category:
    | 'Enrollment & Admin'
    | 'Academics & Quality'
    | 'Inventory & Supplies'
    | 'Finances & Fees'
    | 'Strategic SLA'
    | 'Department Operations';
}

export interface RoleJDProfile {
  role: Role;
  userId?: string;
  jobTitle: string;
  department: string;
  reportsTo: string;
  mandate: string;
  coreResponsibilities: string[];
  authorizedScopes: string[];
  restrictedScopes: string[];
  kpis: StaffKPI[];
}

export const ROLE_JD_PROFILES: Record<string, RoleJDProfile> = {
  // 1. School Admin Officer (Ms. Damilola Sikirullahi)
  'Admin Officer': {
    role: 'Admin Officer',
    userId: 'usr-admin-officer',
    jobTitle: 'School Administrative Officer',
    department: 'Administrative & Secretarial',
    reportsTo: 'Oluwaseun Bamidele (Executive Director)',
    mandate:
      'Manage pupil/student admissions and enrollment dossiers, execute HR staff onboarding documentation, maintain physical inventory and stock issuance/subtraction, and administer overall fee billings and financial inputs.',
    coreResponsibilities: [
      'Official student enrollment and document verification into institutional roster',
      'HR staff onboarding, bio-data records, and employment compliance files',
      'Inventory custody, physical stock reconciliation, stock addition and issuance',
      'Fee invoice generation, billing dispatch, and overall financial input tracking',
    ],
    authorizedScopes: [
      'Student Enrollment & Admission Record Management',
      'Staff Onboarding & HR File Administration',
      'Stock & Inventory Issuance, Addition, Subtraction & Auditing',
      'Full Financial Inflow & Expense Input Management',
    ],
    restrictedScopes: [
      'Academic syllabus determination and teacher lesson grading (reserved for HOS & HODs)',
    ],
    kpis: [
      {
        id: 'kpi-adm-1',
        title: 'Student Enrollment File Completion Rate',
        targetDescription: 'Full bio-data, parent agreement, medical clearance on file',
        targetValue: 100,
        currentValue: 96,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% of newly admitted pupils with complete documented dossier',
        category: 'Enrollment & Admin',
      },
      {
        id: 'kpi-adm-2',
        title: 'Staff Onboarding & Dossier Compliance',
        targetDescription: 'TRCN certification, appointment letters, and bank details',
        targetValue: 100,
        currentValue: 94,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% verified staff credentials prior to classroom deployment',
        category: 'Enrollment & Admin',
      },
      {
        id: 'kpi-adm-3',
        title: 'Inventory & Stock Physical Reconciliation',
        targetDescription: 'Bi-weekly count vs ledger balance across school supplies',
        targetValue: 100,
        currentValue: 78,
        unit: '%',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: 'Zero stock variance across science consumables and classroom books',
        alertReason:
          'Science lab consumables and Year 8 textbooks have 2 unverified physical count discrepancies.',
        correctiveAction:
          'Conduct immediate physical stock audit with storekeeper and submit signed reconciliation report by Friday 4:00 PM.',
        category: 'Inventory & Supplies',
      },
      {
        id: 'kpi-adm-4',
        title: 'Termly Fee Invoice Dispatch & Follow-up',
        targetDescription: 'Bills dispatched to parents and receipt confirmations logged',
        targetValue: 98,
        currentValue: 91,
        unit: '%',
        isHigherBetter: true,
        status: 'AT_RISK',
        desirableGoal: '98% of enrolled families with verified invoice dispatch delivery',
        alertReason:
          '9% of Term 1 balance invoices remain unacknowledged by secondary school parents.',
        correctiveAction:
          'Trigger automated Web3Forms billing reminders and SMS alerts to the 24 pending parent contacts.',
        category: 'Finances & Fees',
      },
    ],
  },

  // 2. Head of School (Adedayo Adewunmi)
  'Head of School': {
    role: 'Head of School',
    userId: 'usr-hos',
    jobTitle: 'Head of School (HOS)',
    department: 'Academic Quality & Records',
    reportsTo: 'Oluwaseun Bamidele (Executive Director)',
    mandate:
      'Direct overall instructional quality, coordinate with Head of Primary and all secondary HODs, execute teacher classroom observations, monitor syllabus pace, and review student fee clearance summary. (No stock issuance, no staff onboarding, no full financial ledger).',
    coreResponsibilities: [
      'Conducting weekly classroom lesson observations and teacher performance grading',
      'Supervising Head of Primary and HODs (Science, Humanities, Business) for syllabus pacing',
      'Monitoring student academic pass rates, literacy/numeracy benchmarks, and exam readiness',
      'Reviewing student tuition collection summary and debtor list for academic exam clearance',
    ],
    authorizedScopes: [
      'Instructional Leadership & Classroom Observation Grading',
      'Coordination of Head of Primary, HODs, and Teaching Faculty',
      'Curriculum Delivery, Timetabling & Academic Performance Benchmarking',
      'Student Tuition & Outstanding Balance Summary (for Exam Clearance)',
      'Stock Inventory View-Only (cannot add, issue, or subtract)',
    ],
    restrictedScopes: [
      'Student Enrollment (restricted to Admin & Executive Director)',
      'Staff Onboarding (restricted to Admin & Executive Director)',
      'Stock Inventory Issuance & Modification (View-Only; Issuance restricted to Admin)',
      'Overall School Finances, Payroll, Vendor Contracts & Operating Expenses (restricted to Admin & Executive Director)',
    ],
    kpis: [
      {
        id: 'kpi-hos-1',
        title: 'Teacher Classroom Lesson Observations',
        targetDescription: 'Target of 15 formal lesson observations conducted per week',
        targetValue: 15,
        currentValue: 11,
        unit: 'obs/wk',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: '15 classroom evaluations weekly across Primary and Secondary',
        alertReason:
          '4 classroom observations behind schedule for Week 4 due to administrative meetings.',
        correctiveAction:
          'Schedule 4 makeup lesson observations in Senior Secondary Sciences and Humanities before Thursday noon.',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-hos-2',
        title: 'Term Syllabus Delivery Across Academic Heads',
        targetDescription: 'Cumulative syllabus coverage benchmark for mid-term',
        targetValue: 92,
        currentValue: 88,
        unit: '%',
        isHigherBetter: true,
        status: 'AT_RISK',
        desirableGoal: '≥92% syllabus coverage milestone achieved across all departments',
        alertReason:
          'Junior Secondary Mathematics and Year 9 Basic Technology are trailing syllabus timeline by 4%.',
        correctiveAction:
          'Direct HOD Science and Mathematics to institute zero-period remedial tutorial blocks for lagging topics.',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-hos-3',
        title: 'Student Academic Pass Rate Benchmark',
        targetDescription: 'Proportion of students scoring above 65% in Continuous Assessments',
        targetValue: 85,
        currentValue: 89.4,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥85% student cohort achieving credit and distinction benchmarks',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-hos-4',
        title: 'Coordination Syncs with Academic Heads',
        targetDescription: 'Weekly structured academic synchronization with Primary Head & HODs',
        targetValue: 100,
        currentValue: 100,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% weekly academic alignment with Head of Primary and all 3 HODs',
        category: 'Department Operations',
      },
      {
        id: 'kpi-hos-5',
        title: 'Student Fee Clearance Exam Readiness Rate',
        targetDescription: 'Students cleared on tuition payment for upcoming mid-term exams',
        targetValue: 90,
        currentValue: 88.3,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥90% student fee clearance prior to exam docket distribution',
        category: 'Finances & Fees',
      },
    ],
  },

  // 3. Head of Primary / HOD Primary (Grace Femmy)
  'HOD-Primary': {
    role: 'HOD',
    userId: 'usr-hod-primary',
    jobTitle: 'Head of Primary School',
    department: 'Primary School',
    reportsTo: 'Adedayo Adewunmi (Head of School)',
    mandate:
      'Manage Primary School and Early Years instructional delivery, foundation literacy and numeracy, primary teacher lesson preparation, and submit departmental budget requisitions.',
    coreResponsibilities: [
      'Supervising Early Years (Reception, Nursery) and Primary (Years 1 to 6) teachers',
      'Conducting weekly phonics, spelling, and mental arithmetic reading assessments',
      'Reviewing weekly primary teacher lesson notes and classroom teaching aids',
      'Raising departmental budget and teaching material requisitions for Primary usage',
    ],
    authorizedScopes: [
      'Primary School & Early Years Curriculum and Teacher Supervision',
      'Primary Classroom Lesson Evaluations and Pupil Welfare',
      'Primary Departmental Budget Requisitions for Classroom Materials',
    ],
    restrictedScopes: [
      'Secondary School Curriculum (reserved for Secondary HODs)',
      'Student Enrollment (restricted to Admin & Executive Director)',
      'Overall School Finances, Staff Payroll & Operating Ledgers',
      'Central Stock Inventory Issuance',
    ],
    kpis: [
      {
        id: 'kpi-prim-1',
        title: 'Phonics & Early Reading Literacy Benchmark',
        targetDescription: 'Pupils achieving age-appropriate phonics decoding scores',
        targetValue: 90,
        currentValue: 82,
        unit: '%',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: '≥90% of Nursery 2 and Year 1 pupils meeting Jolly Phonics Level 3',
        alertReason:
          'Nursery 2B and Year 1A cohorts are 8% below the expected blending and phonics milestone.',
        correctiveAction:
          'Deploy specialized phonics flashcard sets and assign literacy support assistant for daily 20-min reading drills.',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-prim-2',
        title: 'Primary Lesson Plan Review & Timeliness',
        targetDescription: 'Lesson plans submitted and reviewed every Friday by 3:00 PM',
        targetValue: 100,
        currentValue: 100,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% of primary lesson plans vetted before Monday morning classes',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-prim-3',
        title: 'Primary Pupil Daily Attendance Rate',
        targetDescription: 'Average daily attendance across Reception through Year 6',
        targetValue: 95,
        currentValue: 96.2,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥95% primary attendance rate maintained throughout term',
        category: 'Department Operations',
      },
      {
        id: 'kpi-prim-4',
        title: 'Primary Department Budget Requisition Execution',
        targetDescription: 'Budget submissions aligned with approved departmental cap',
        targetValue: 100,
        currentValue: 95,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: 'Accurate costed requisitions submitted 2 weeks prior to term usage',
        category: 'Finances & Fees',
      },
    ],
  },

  // 4. HOD Science (Okehi Sheidu)
  'HOD-Science': {
    role: 'HOD',
    userId: 'usr-hod-science',
    jobTitle: 'Head of Department, Science',
    department: 'Science Department',
    reportsTo: 'Adedayo Adewunmi (Head of School)',
    mandate:
      'Direct science instruction across Physics, Chemistry, Biology, and Basic Science; oversee laboratory safety and mandatory practical sessions; raise science departmental budget requisitions.',
    coreResponsibilities: [
      'Managing science teaching faculty and laboratory technicians',
      'Scheduling and supervising hands-on chemistry, physics, and biology practical sessions',
      'Ensuring continuous assessment (CA) grading and WAEC/NECO syllabus coverage',
      'Raising budget requisitions for science consumables, reagents, and apparatus',
    ],
    authorizedScopes: [
      'Science Curriculum, Laboratory Operations & Science Teacher Mentoring',
      'Science Department Continuous Assessment (CA) & Practical Schedules',
      'Science Departmental Budget Requisitions for Lab Chemicals & Equipment',
    ],
    restrictedScopes: [
      'Humanities, Business, and Primary curricula',
      'Student Enrollment (restricted to Admin & Executive Director)',
      'Overall School Finances, Tuition Ledgers & Staff Payroll',
      'Central Stock Inventory Issuance',
    ],
    kpis: [
      {
        id: 'kpi-sci-1',
        title: 'Laboratory Practical Sessions Executed',
        targetDescription: 'Mandatory practical sessions in Chemistry, Physics, Biology',
        targetValue: 12,
        currentValue: 7,
        unit: 'sessions',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: '12 completed lab experiments per month across SS1–SS3 classes',
        alertReason:
          '5 laboratory practicals behind schedule due to delayed reagent preparation and power scheduling.',
        correctiveAction:
          'Reschedule missed titration practicals for SS2 on Wednesday and Friday laboratory double-periods.',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-sci-2',
        title: 'Science Syllabus Delivery Rate',
        targetDescription: 'Cumulative curriculum topics covered against WAEC syllabus',
        targetValue: 85,
        currentValue: 76,
        unit: '%',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: '≥85% of Term 1 curriculum completed before mid-term assessments',
        alertReason:
          'SS2 Chemistry (Stoichiometry & Redox) and SS1 Physics (Motion) are trailing syllabus by 9%.',
        correctiveAction:
          'Institute compulsory weekend laboratory workshop and supplementary digital problem-solving modules.',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-sci-3',
        title: 'Science Continuous Assessment Grading Timeliness',
        targetDescription: 'Test scripts graded and uploaded to portal within 48 hours',
        targetValue: 100,
        currentValue: 100,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% of weekly test marks entered into Academic Quality records',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-sci-4',
        title: 'Science Department Budget Requisition Accuracy',
        targetDescription: 'Requisitions submitted within departmental allocation',
        targetValue: 95,
        currentValue: 90,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: 'Itemized laboratory costing submitted to Admin with zero variance',
        category: 'Finances & Fees',
      },
    ],
  },

  // 5. HOD Humanities (Peculiar Eniolorunda)
  'HOD-Humanities': {
    role: 'HOD',
    userId: 'usr-hod-humanities',
    jobTitle: 'Head of Department, Humanities',
    department: 'Humanities Department',
    reportsTo: 'Adedayo Adewunmi (Head of School)',
    mandate:
      'Direct humanities, language, literature, and social sciences instruction; spearhead debate and essay competitions; submit departmental budget requisitions.',
    coreResponsibilities: [
      'Supervising teachers of English, Literature, Government, History, and CRS/IRS',
      'Conducting language essay writing assessments and speech debate mentoring',
      'Ensuring continuous assessment marking and reading circle activities',
      'Submitting departmental budget requisitions for books and library texts',
    ],
    authorizedScopes: [
      'Humanities Curriculum, Language Arts & Humanities Faculty Supervision',
      'Debate Club Coaching & Literary Competitions',
      'Humanities Departmental Budget Requisitions for Books & Materials',
    ],
    restrictedScopes: [
      'Science, Business, and Primary curricula',
      'Student Enrollment & Staff Onboarding (Admin only)',
      'Overall School Finances, Tuition Ledgers & Staff Payroll',
      'Central Stock Inventory Issuance',
    ],
    kpis: [
      {
        id: 'kpi-hum-1',
        title: 'Essay Writing & Language Arts Benchmark',
        targetDescription: 'Students scoring credit grade in formal composition exercises',
        targetValue: 88,
        currentValue: 91,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥88% of secondary students demonstrating proficient composition skills',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-hum-2',
        title: 'Humanities Syllabus Coverage',
        targetDescription: 'Curriculum delivery against termly academic scheme of work',
        targetValue: 85,
        currentValue: 86,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥85% of termly syllabus modules completed on time',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-hum-3',
        title: 'Inter-House Debate & Speech Coaching Sessions',
        targetDescription: 'Target of 4 structured debate sessions per month',
        targetValue: 4,
        currentValue: 2,
        unit: 'sessions',
        isHigherBetter: true,
        status: 'AT_RISK',
        desirableGoal: '4 competitive debate training blocks completed every month',
        alertReason:
          '2 debate training sessions postponed due to timetable clash with sports practice.',
        correctiveAction:
          'Conduct makeup debate session on Wednesday afternoon 3:30 PM with Junior Secondary speakers.',
        category: 'Department Operations',
      },
    ],
  },

  // 6. HOD Business Studies (Folasade Olumorin)
  'HOD-Business': {
    role: 'HOD',
    userId: 'usr-hod-business',
    jobTitle: 'Head of Department, Business Studies',
    department: 'Business Studies',
    reportsTo: 'Adedayo Adewunmi (Head of School)',
    mandate:
      'Direct instruction across Accounting, Commerce, Economics, and Business Studies; oversee student entrepreneurial trade exhibitions; raise departmental budget requisitions.',
    coreResponsibilities: [
      'Supervising teachers of Accounting, Commerce, Economics, and Business Studies',
      'Organizing student mock commercial ventures and business plan presentations',
      'Continuous assessment grading and WAEC commercial track preparation',
      'Submitting departmental budget requisitions for commercial practice materials',
    ],
    authorizedScopes: [
      'Business Studies, Commerce & Accounting Curriculum Management',
      'Student Entrepreneurial Projects and CA Recordkeeping',
      'Business Departmental Budget Requisitions',
    ],
    restrictedScopes: [
      'Science, Humanities, and Primary curricula',
      'Student Enrollment & Staff Onboarding (Admin only)',
      'Overall School Finances, Tuition Ledgers & Staff Payroll',
      'Central Stock Inventory Issuance',
    ],
    kpis: [
      {
        id: 'kpi-bus-1',
        title: 'Commercial Curriculum Delivery Pace',
        targetDescription: 'Syllabus coverage across Business Studies and Accounting',
        targetValue: 85,
        currentValue: 87,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥85% syllabus delivery rate on schedule',
        category: 'Academics & Quality',
      },
      {
        id: 'kpi-bus-2',
        title: 'Practical Entrepreneurial Project Execution',
        targetDescription: 'Year 10 & 11 student commercial venture project milestones',
        targetValue: 100,
        currentValue: 75,
        unit: '%',
        isHigherBetter: true,
        status: 'OFF_TARGET',
        desirableGoal: '100% of student groups submitting vetted business venture plan',
        alertReason:
          'Year 10 commercial group project submissions are delayed by 2 weeks.',
        correctiveAction:
          'Mandate double-period workshop on Thursday to finalize group business models and financial forecasts.',
        category: 'Department Operations',
      },
    ],
  },

  // 7. Executive Director (Oluwaseun Bamidele)
  'Executive Director': {
    role: 'Executive Director',
    userId: 'usr-director',
    jobTitle: 'Executive Director',
    department: 'Administrative & Secretarial',
    reportsTo: 'Mr. Ajayi. J. Bamidele (Chairman)',
    mandate:
      'Hold comprehensive institutional authority to oversee, correct, add, remove, and audit all operations. Super-administrator override across academics, staffing, inventory, finances, and governance.',
    coreResponsibilities: [
      'Strategic executive direction and oversight of Julitola International Schools operational standards',
      'Full administrative authority into changing, adding, removing, or correcting any record',
      'Cross-departmental SLA compliance, fiscal sustainability, and staff accountability',
      'Direct supervision of Head of School, Administrative Officer, and Fleet Coordinator',
    ],
    authorizedScopes: [
      'UNIVERSAL OVERRIDE: Full authority to modify, add, remove, or correct any record',
      'Student Enrollment & Staff Onboarding Authorization',
      'Stock Inventory Full Management & Write-offs',
      'Complete School Financial Ledger, P&L, Payroll & Operating Expenses',
      'Academic Policy, Observations, Timetabling & Strategic Governance',
    ],
    restrictedScopes: [],
    kpis: [
      {
        id: 'kpi-ed-1',
        title: 'JTOS Strategic Plan Execution Rate',
        targetDescription: 'Completion of 2026/2027 institutional expansion roadmap',
        targetValue: 90,
        currentValue: 92,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥90% of strategic roadmap milestones executed within budget',
        category: 'Strategic SLA',
      },
      {
        id: 'kpi-ed-2',
        title: 'Cross-Department SLA Adherence Score',
        targetDescription: 'Turnaround speed and compliance across all 9 school departments',
        targetValue: 90,
        currentValue: 91.5,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥90% of operational requests resolved within SLA timeline',
        category: 'Strategic SLA',
      },
      {
        id: 'kpi-ed-3',
        title: 'Institutional Operating Budget Variance',
        targetDescription: 'Actual expenditures vs allocated quarterly budget',
        targetValue: 5,
        currentValue: 3.8,
        unit: '% var',
        isHigherBetter: false,
        status: 'ON_TARGET',
        desirableGoal: '<5% variance between planned budget and actual spending',
        category: 'Finances & Fees',
      },
      {
        id: 'kpi-ed-4',
        title: 'Accreditation & Regulatory Compliance Score',
        targetDescription: 'Ministry of Education and WAEC/NECO accreditation audits',
        targetValue: 100,
        currentValue: 98,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% compliance across statutory educational regulations',
        category: 'Strategic SLA',
      },
    ],
  },

  // 8. Chairman (Mr. Ajayi. J. Bamidele)
  Chairman: {
    role: 'Chairman',
    userId: 'usr-chairman',
    jobTitle: 'Chairman, Board of Governors',
    department: 'Administrative & Secretarial',
    reportsTo: 'Board of Governors / Trustees',
    mandate:
      'Apex institutional governance, capital strategy, long-term fiduciary stability, executive director accountability, and overall institutional vision.',
    coreResponsibilities: [
      'Presiding over Board of Governors and executive policy decisions',
      'Long-term capital project allocations and expansion planning',
      'Institutional fiduciary health and board-level risk management',
      'Ensuring alignment with the founding charter and community trust',
    ],
    authorizedScopes: [
      'Apex Board Governance & Strategic Policy Approval',
      'Full Institutional Financial Inflows, Surplus, and Capital Reserves Review',
      'Executive Leadership Appointments & Major Institutional Directives',
    ],
    restrictedScopes: [
      'Day-to-day routine classroom lesson grading (delegated to HOS & HODs)',
    ],
    kpis: [
      {
        id: 'kpi-chair-1',
        title: 'Institutional Financial Health & Surplus Margin',
        targetDescription: 'Net operating surplus margin supporting capital reserves',
        targetValue: 25,
        currentValue: 30.3,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥25% operating surplus to fund campus STEM expansion projects',
        category: 'Finances & Fees',
      },
      {
        id: 'kpi-chair-2',
        title: 'Overall Student Cohort Retention Rate',
        targetDescription: 'Student year-on-year re-enrollment across all grades',
        targetValue: 92,
        currentValue: 94.8,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥92% student retention from Primary Year 6 into Secondary Year 7',
        category: 'Strategic SLA',
      },
      {
        id: 'kpi-chair-3',
        title: 'Board Audit Resolution & Governance Compliance',
        targetDescription: 'Resolution of all external audit recommendations',
        targetValue: 100,
        currentValue: 100,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% governance resolution rate across all board meetings',
        category: 'Strategic SLA',
      },
    ],
  },

  // 9. Proprietress (Mrs. Grace T. Bamidele) - Same privileges as Chairman
  Proprietress: {
    role: 'Proprietress',
    userId: 'usr-proprietress',
    jobTitle: 'Proprietress & Co-Founder',
    department: 'Administrative & Secretarial',
    reportsTo: 'Board of Governors / Executive Council',
    mandate:
      'Apex institutional ownership and strategic governance, institutional vision, fiduciary stewardship, student retention governance, and executive oversight alongside the Chairman and Executive Director (Same privileges as Chairman).',
    coreResponsibilities: [
      'Presiding over institutional vision, founding charter, and values preservation',
      'Strategic capital investments, campus expansion, and STEM infrastructure funding',
      'High-level fiduciary stewardship, operating surplus, and fiscal stability',
      'Executive director accountability and whole-school student retention governance',
    ],
    authorizedScopes: [
      'Apex Proprietress Governance & Strategic Policy Approval',
      'Full Institutional Financial Inflows, Surplus, and Capital Reserves Review',
      'Executive Leadership Appointments & Major Institutional Directives',
      'Universal Executive Override across All School Departments',
    ],
    restrictedScopes: [],
    kpis: [
      {
        id: 'kpi-prop-1',
        title: 'Institutional Financial Health & Surplus Margin',
        targetDescription: 'Net operating surplus margin supporting capital reserves',
        targetValue: 25,
        currentValue: 30.3,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥25% operating surplus to fund campus STEM expansion projects',
        category: 'Finances & Fees',
      },
      {
        id: 'kpi-prop-2',
        title: 'Overall Student Cohort Retention Rate',
        targetDescription: 'Student year-on-year re-enrollment across all grades',
        targetValue: 92,
        currentValue: 94.8,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '≥92% student retention from Primary Year 6 into Secondary Year 7',
        category: 'Strategic SLA',
      },
      {
        id: 'kpi-prop-3',
        title: 'Institutional Values & Compliance Index',
        targetDescription: 'Statutory compliance and educational excellence governance index',
        targetValue: 100,
        currentValue: 100,
        unit: '%',
        isHigherBetter: true,
        status: 'ON_TARGET',
        desirableGoal: '100% adherence to Julitola standards of excellence',
        category: 'Strategic SLA',
      },
    ],
  },
};

/**
 * Returns the JD & KPI profile for a given role or specific user ID
 */
export function getRoleJDProfile(role: Role, userId?: string): RoleJDProfile {
  if (role === 'Proprietress') {
    return ROLE_JD_PROFILES['Proprietress'];
  }

  // Check specific HOD user ID mappings
  if (role === 'HOD') {
    if (userId === 'usr-hod-primary') return ROLE_JD_PROFILES['HOD-Primary'];
    if (userId === 'usr-hod-science') return ROLE_JD_PROFILES['HOD-Science'];
    if (userId === 'usr-hod-humanities') return ROLE_JD_PROFILES['HOD-Humanities'];
    if (userId === 'usr-hod-business') return ROLE_JD_PROFILES['HOD-Business'];
    return ROLE_JD_PROFILES['HOD-Primary'];
  }

  if (role === 'Administrator' || role === 'Admin Officer') {
    return ROLE_JD_PROFILES['Admin Officer'];
  }

  if (ROLE_JD_PROFILES[role]) {
    return ROLE_JD_PROFILES[role];
  }

  // Fallback to Admin profile
  return ROLE_JD_PROFILES['Admin Officer'];
}
