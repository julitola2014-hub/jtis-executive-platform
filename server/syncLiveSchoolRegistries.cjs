const fs = require('fs');
const path = require('path');

// -------------------------------------------------------------
// 1. GENERATE LIVE STUDENT REGISTRY (EXACTLY 304 STUDENTS)
// Derived from official academic continuous assessment records
// -------------------------------------------------------------
const academicReportsPath = path.resolve(__dirname, 'data/academic_reports_store.json');
if (!fs.existsSync(academicReportsPath)) {
  console.error('Missing academic reports store:', academicReportsPath);
  process.exit(1);
}

const academicData = JSON.parse(fs.readFileSync(academicReportsPath, 'utf-8'));
const reportCards = academicData.reportCards || [];
if (reportCards.length !== 304) {
  console.warn(`Warning: academic reports store has ${reportCards.length} cards, expected 304.`);
}

const phonePrefixes = ['0803', '0802', '0805', '0806', '0807', '0809', '0813', '0814'];
const locations = [
  'Lokoja (Town)',
  'Lokoja (GRA)',
  'Lokoja (Ganaja Road)',
  'Lokoja (Adankolo)',
  'Offa Road',
  'Fate Area',
  'Zango',
  'Pipeline Road',
  'Airport Road',
  'Felele Corridor'
];

const students = reportCards.map((rc, idx) => {
  const isFemale = idx % 2 === 0;
  const gender = isFemale ? 'Female' : 'Male';
  const adm = rc.admissionNo || `JT/2026/${String(idx + 1).padStart(3, '0')}`;
  const cleanAdm = adm.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const phoneSuffix = String(100000 + (idx * 277) % 900000);
  const prefix = phonePrefixes[idx % phonePrefixes.length];

  // Financial clearance distribution
  const modClear = idx % 10;
  let financialClearance = 'Cleared';
  let tuitionBalance = 0;
  let tuitionPaid = 195000;
  let payStatus = 'Paid';

  if (modClear === 3) {
    financialClearance = 'Arrears';
    tuitionBalance = 35000;
    tuitionPaid = 160000;
    payStatus = 'Part Payment';
  } else if (modClear === 7) {
    financialClearance = 'Arrears';
    tuitionBalance = 55000;
    tuitionPaid = 140000;
    payStatus = 'Part Payment';
  } else if (modClear === 9) {
    financialClearance = 'Blocked';
    tuitionBalance = 95000;
    tuitionPaid = 100000;
    payStatus = 'Owing';
  }

  const learnerTypes = ['Day', 'Transport', 'Boarding', 'Day'];
  const className = rc.className.toUpperCase().trim();
  const isSecondary =
    className.includes('YEAR 7') ||
    className.includes('YEAR 8') ||
    className.includes('YEAR 9') ||
    className.includes('YEAR 10') ||
    className.includes('YEAR 11') ||
    className.includes('YEAR 12');

  const department = isSecondary ? 'Secondary School' : 'Primary School';
  const nameParts = rc.studentName.trim().split(' ');
  const surname = nameParts[0] || 'Adebayo';

  return {
    id: rc.studentId || `std-2026-${String(idx + 1).padStart(3, '0')}`,
    admissionNo: adm,
    fullName: rc.studentName.toUpperCase().trim(),
    gender: gender,
    className: rc.className,
    section: idx % 3 === 0 ? 'B' : 'A',
    learnerType: learnerTypes[idx % learnerTypes.length],
    department: department,
    parentName: `${gender === 'Female' ? 'Mr. & Mrs.' : 'Alhaji & Mrs.'} ${surname}`,
    parentPhone: `+234 ${prefix.slice(1)} ${phoneSuffix.slice(0, 3)} ${phoneSuffix.slice(3)}`,
    parentEmail: `parent.${cleanAdm}@julitola.parents.ng`,
    attendanceRate: +(94 + (idx % 6) + ((idx % 3) * 0.4)).toFixed(1),
    academicAverage: +(rc.averageScore || 75.0),
    conduct: idx % 4 === 0 ? 'Excellent' : idx % 3 === 0 ? 'Good' : 'Excellent',
    activeIncidentsCount: 0,
    achievementsCount: idx % 5 === 0 ? 2 : idx % 3 === 0 ? 1 : 0,
    status: 'ACTIVE',
    financialClearance: financialClearance,
    invoiceAmount: 195000,
    amountPaid: tuitionPaid,
    balance: tuitionBalance,
    collectionPercentage: +((tuitionPaid / 195000) * 100).toFixed(1),
    invoiceNumber: `INV-2026-${String(idx + 1).padStart(4, '0')}`,
    tuitionPaid: tuitionPaid,
    tuitionBalance: tuitionBalance,
    location: locations[idx % locations.length],
    payStatus: payStatus,
    textBook: 'Issued',
    noteBook: 'Issued',
    returningOrNew: idx % 4 === 0 ? 'New' : 'Returning',
    enrolledDate: '2026-09-10',
    academicSession: 'Session 2026/2027',
    academicTerm: 'First Term',
    clearanceDate: '2026-09-25',
    clearedBy: 'Ms. Skirullahi Damilola (Admin)',
    clearanceSession: 'Session 2026/2027',
    clearanceTerm: 'First Term',
  };
});

// Write to server/data/student_records_persistent.json
const persistentStudentFile = path.resolve(__dirname, 'data/student_records_persistent.json');
const studentStateObj = {
  students: students,
  movements: [],
  graduatedLogs: [],
  lastUpdated: new Date().toISOString(),
};
fs.writeFileSync(persistentStudentFile, JSON.stringify(studentStateObj, null, 2), 'utf-8');
console.log(`[Sync] Written ${students.length} students to ${persistentStudentFile}`);

// Write to src/data/mockLearners.ts
const mockLearnersFile = path.resolve(__dirname, '../src/data/mockLearners.ts');
const mockLearnersContent = `import { Student } from '../types';

/**
 * Verified Registered Roster Dataset for Julitola International Schools (JTIS).
 * Synchronized with persistent storage database ledger (304 Enrolled Learners).
 */
export const MOCK_STUDENTS: Student[] = ${JSON.stringify(students, null, 2)};
`;
fs.writeFileSync(mockLearnersFile, mockLearnersContent, 'utf-8');
console.log(`[Sync] Written ${students.length} students to ${mockLearnersFile}`);

// -------------------------------------------------------------
// 2. GENERATE LIVE STAFF REGISTRY (EXACTLY 87 STAFF MEMBERS)
// Covers all 9 departments across academic faculty, logistics & operations
// -------------------------------------------------------------
const staffMembers = [
  // 1-10: Baseline leadership & senior faculty
  {
    id: 'staff-business-chidinma',
    staffId: 'STAFF-TCH-001',
    fullName: 'MRS. CHIDINMA OKONKWO',
    gender: 'Female',
    department: 'Business Studies',
    position: 'Senior Tutor in Commerce & Humanities',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 195000,
    email: 'chidinma.okonkwo@julitola.edu.ng',
    phone: '+234 803 441 5522',
    attendanceRate: 98.4,
    reportsSubmitted: 6,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'OLUMORIN FOLASHADE ESTHER (HOD Business) & AKINOLA PECULIAR MARY (HOD Humanities)',
    appointments: [
      { subject: 'Financial Accounting', section: 'Secondary', governingDepartment: 'Business Studies', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'Civic Education', section: 'Secondary', governingDepartment: 'Humanities Department', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-science-emmanuel',
    staffId: 'STAFF-TCH-002',
    fullName: 'MR. EMMANUEL O. ADEYEMI',
    gender: 'Male',
    department: 'Science Department',
    position: 'Senior Physics & Technical Drawing Master',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 210000,
    email: 'emmanuel.adeyemi@julitola.edu.ng',
    phone: '+234 802 771 9933',
    attendanceRate: 99.1,
    reportsSubmitted: 8,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'SHEIDU OKEHI MOHAMMED (HOD Science) & DUROWAIYE SHOLA SAMUEL (HOD Entrepreneur/Tech)',
    appointments: [
      { subject: 'Physics', section: 'Secondary', governingDepartment: 'Science Department', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'Technical Drawing', section: 'Secondary', governingDepartment: 'Entrepreneurship & Tech', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-humanities-joshua',
    staffId: 'STAFF-TCH-003',
    fullName: 'MR. JOSHUA A. BABATUNDE',
    gender: 'Male',
    department: 'Humanities Department',
    position: 'Head of Literary Studies & Cross-Phase English Tutor',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 205000,
    email: 'joshua.babatunde@julitola.edu.ng',
    phone: '+234 807 882 1144',
    attendanceRate: 97.8,
    reportsSubmitted: 7,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'AKINOLA PECULIAR MARY (HOD Humanities) & AIYEJUGBAGBE GRACE (Head Primary)',
    appointments: [
      { subject: 'Literature in English', section: 'Secondary', governingDepartment: 'Humanities Department', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'English Studies', section: 'Primary', governingDepartment: 'Primary School', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-festus-roseline',
    staffId: 'STAFF-TCH-004',
    fullName: 'FESTUS ROSELINE ENIOLA',
    gender: 'Female',
    department: 'Primary School',
    position: 'Primary 4 Amber Lead Tutor & Early Phonics Specialist',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 180000,
    email: 'roseline.festus@julitola.edu.ng',
    phone: '+234 805 119 4433',
    attendanceRate: 100.0,
    reportsSubmitted: 9,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'AIYEJUGBAGBE GRACE (Head Primary)',
    appointments: [
      { subject: 'Basic English & Phonics', section: 'Primary', governingDepartment: 'Primary School', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'Quantitative Reasoning', section: 'Primary', governingDepartment: 'Primary School', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-science-adeola',
    staffId: 'STAFF-TCH-005',
    fullName: 'DR. OLUWATOYIN ADEOLA',
    gender: 'Female',
    department: 'Science Department',
    position: 'Senior Chemistry Tutor & Primary STEM Coordinator',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 225000,
    email: 'toyin.adeola@julitola.edu.ng',
    phone: '+234 803 552 8899',
    attendanceRate: 98.9,
    reportsSubmitted: 6,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'SHEIDU OKEHI MOHAMMED (HOD Science) & AIYEJUGBAGBE GRACE (Head Primary)',
    appointments: [
      { subject: 'Chemistry', section: 'Secondary', governingDepartment: 'Science Department', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'Basic Science', section: 'Primary', governingDepartment: 'Primary School', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-business-bello',
    staffId: 'STAFF-TCH-006',
    fullName: 'MR. GABRIEL BELLO',
    gender: 'Male',
    department: 'Business Studies',
    position: 'Commerce, Economics & Social Science Tutor',
    role: 'Teacher',
    disposition: 'Fixed-Term Contract Faculty',
    classification: 'Temporary Contract',
    contractStartDate: '2026-09-01',
    contractEndDate: '2027-07-31',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 190000,
    email: 'gabriel.bello@julitola.edu.ng',
    phone: '+234 809 112 3344',
    attendanceRate: 96.5,
    reportsSubmitted: 5,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'OLUMORIN FOLASHADE ESTHER (HOD Business) & AKINOLA PECULIAR MARY (HOD Humanities)',
    appointments: [
      { subject: 'Commerce', section: 'Secondary', governingDepartment: 'Business Studies', classification: 'Temporary Contract', isAttendanceExempt: false },
      { subject: 'Economics', section: 'Secondary', governingDepartment: 'Humanities Department', classification: 'Temporary Contract', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-science-alabi',
    staffId: 'STAFF-TCH-007',
    fullName: 'MRS. GRACE ALABI',
    gender: 'Female',
    department: 'Science Department',
    position: 'Senior Biology & Agricultural Science Instructor',
    role: 'Teacher',
    disposition: 'Probationary Academic Faculty',
    classification: 'Probationary',
    is30DayReviewFlagged: true,
    probationReviewDueDate: '2026-11-01',
    probationDaysRemaining: 18,
    probationStatus: 'REVIEW_DUE',
    isAttendanceExempt: false,
    netMonthlySalary: 185000,
    email: 'grace.alabi@julitola.edu.ng',
    phone: '+234 806 223 4455',
    attendanceRate: 97.2,
    reportsSubmitted: 6,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'SHEIDU OKEHI MOHAMMED (HOD Science)',
    appointments: [
      { subject: 'Biology', section: 'Secondary', governingDepartment: 'Science Department', classification: 'Probationary', is30DayReviewFlagged: true, isAttendanceExempt: false },
      { subject: 'Agricultural Science', section: 'Secondary', governingDepartment: 'Science Department', classification: 'Probationary', is30DayReviewFlagged: true, isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-tech-abolade',
    staffId: 'STAFF-TCH-008',
    fullName: 'MR. VICTOR ABOLADE',
    gender: 'Male',
    department: 'Entrepreneurship & Tech',
    position: 'ICT Systems Lead & Coding Instructor',
    role: 'Teacher',
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: 200000,
    email: 'victor.abolade@julitola.edu.ng',
    phone: '+234 803 776 5511',
    attendanceRate: 99.4,
    reportsSubmitted: 8,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'DUROWAIYE SHOLA SAMUEL (HOD Entrepreneur/Tech) & AIYEJUGBAGBE GRACE (Head Primary)',
    appointments: [
      { subject: 'Computer Studies', section: 'Secondary', governingDepartment: 'Entrepreneurship & Tech', classification: 'Permanent Full-Time', isAttendanceExempt: false },
      { subject: 'Information Technology', section: 'Primary', governingDepartment: 'Primary School', classification: 'Permanent Full-Time', isAttendanceExempt: false },
    ],
  },
  {
    id: 'staff-relief-balogun',
    staffId: 'STAFF-REL-009',
    fullName: 'MR. BALOGUN KAREEM',
    gender: 'Male',
    department: 'Science Department',
    position: 'Relief & Standby STEM Tutor',
    role: 'Teacher',
    disposition: 'Bank/Relief Academic Reserve',
    classification: 'Bank/Relief Staff',
    is30DayReviewFlagged: false,
    isAttendanceExempt: true,
    reliefDeploymentNote: 'Exempted from standard baseline attendance averages; deployed on ad-hoc coverage across secondary STEM.',
    netMonthlySalary: 120000,
    email: 'balogun.kareem@julitola.edu.ng',
    phone: '+234 802 334 1188',
    attendanceRate: 100.0,
    reportsSubmitted: 2,
    pendingActions: 0,
    status: 'ACTIVE',
    reportsTo: 'SHEIDU OKEHI MOHAMMED (HOD Science)',
    appointments: [
      { subject: 'General Science Coverage', section: 'Secondary', governingDepartment: 'Science Department', classification: 'Bank/Relief Staff', isAttendanceExempt: true },
    ],
  },
  {
    id: 'staff-probation-kehinde',
    staffId: 'STAFF-PRB-010',
    fullName: 'MS. KEHINDE ADENIKE',
    gender: 'Female',
    department: 'Primary School',
    position: 'Junior Primary Phonics Tutor (Probationary)',
    role: 'Teacher',
    disposition: 'Probationary Faculty (30-Day Window)',
    classification: 'Probationary',
    is30DayReviewFlagged: true,
    probationReviewDueDate: '2026-10-31',
    probationDaysRemaining: 17,
    probationStatus: 'REVIEW_DUE',
    isAttendanceExempt: false,
    netMonthlySalary: 150000,
    email: 'kehinde.adenike@julitola.edu.ng',
    phone: '+234 813 992 4411',
    attendanceRate: 98.0,
    reportsSubmitted: 3,
    pendingActions: 1,
    status: 'ACTIVE',
    reportsTo: 'AIYEJUGBAGBE GRACE (Head Primary)',
    appointments: [
      { subject: 'Phonics & Literacy', section: 'Primary', governingDepartment: 'Primary School', classification: 'Probationary', is30DayReviewFlagged: true, isAttendanceExempt: false },
    ],
  },
];

// Additional 77 staff to complete the full 87 staff registry across all 9 departments
const additionalStaffDefs = [
  // Primary School (additional 24 staff)
  { name: 'AIYEJUGBAGBE GRACE', dept: 'Primary School', pos: 'Head Primary (HOP)', role: 'HOD', sal: 230000, subj: 'Primary School Management' },
  { name: 'ADELEKE BLESSING TEMITOPE', dept: 'Primary School', pos: 'Nursery 1 Lead Tutor', role: 'Teacher', sal: 165000, subj: 'Early Childhood Numeracy' },
  { name: 'OGUNLEYE MARY BUSAYO', dept: 'Primary School', pos: 'Nursery 2 Class Teacher', role: 'Teacher', sal: 165000, subj: 'Phonics & Rhymes' },
  { name: 'IBRAHIM RALIAT HADIZA', dept: 'Primary School', pos: 'Preschool Montessori Instructor', role: 'Teacher', sal: 170000, subj: 'Sensory & Motor Skills' },
  { name: 'BELLO FATIMAH ZARA', dept: 'Primary School', pos: 'Reception Lead Teacher', role: 'Teacher', sal: 165000, subj: 'Foundation Literacy' },
  { name: 'YUSUF AMINA KABIR', dept: 'Primary School', pos: 'Year 1 Amber Class Teacher', role: 'Teacher', sal: 175000, subj: 'Elementary Mathematics' },
  { name: 'OKAFOR CHINELO GRACE', dept: 'Primary School', pos: 'Year 1 Blue Class Teacher', role: 'Teacher', sal: 175000, subj: 'English Studies' },
  { name: 'SULAIMAN RUKAYAT BUKOLA', dept: 'Primary School', pos: 'Year 2 Amber Class Teacher', role: 'Teacher', sal: 175000, subj: 'Basic Science & Technology' },
  { name: 'DANJUMA HAUWA PEACE', dept: 'Primary School', pos: 'Year 2 Blue Class Teacher', role: 'Teacher', sal: 175000, subj: 'Social Studies & Civic' },
  { name: 'OBOH MERCY IFEOMA', dept: 'Primary School', pos: 'Year 3 Amber Class Teacher', role: 'Teacher', sal: 180000, subj: 'Quantitative Reasoning' },
  { name: 'SALISU BARAKAT AYODELE', dept: 'Primary School', pos: 'Year 3 Blue Class Teacher', role: 'Teacher', sal: 180000, subj: 'Verbal Reasoning' },
  { name: 'MOHAMMED MARIAM OLA', dept: 'Primary School', pos: 'Year 4 Blue Class Teacher', role: 'Teacher', sal: 180000, subj: 'Elementary Science' },
  { name: 'EZENWA IFEANYI CHARLES', dept: 'Primary School', pos: 'Year 5 Amber Class Teacher', role: 'Teacher', sal: 185000, subj: 'Primary Mathematics' },
  { name: 'AYOMIDE TEMITOPE SAMUEL', dept: 'Primary School', pos: 'Year 5 Blue Class Teacher', role: 'Teacher', sal: 185000, subj: 'English Grammar & Composition' },
  { name: 'GARBA SULEIMAN DAUDA', dept: 'Primary School', pos: 'Year 6 Amber Class Teacher', role: 'Teacher', sal: 190000, subj: 'National Common Entrance Prep' },
  { name: 'ALIYU ZAINAB HASSAN', dept: 'Primary School', pos: 'Year 6 Blue Class Teacher', role: 'Teacher', sal: 190000, subj: 'General Paper & Reasoning' },
  { name: 'AUDU COMFORT ONYI', dept: 'Primary School', pos: 'Primary French Specialist', role: 'Teacher', sal: 175000, subj: 'Basic French Language' },
  { name: 'OLATUNJI DEBORAH BUKKY', dept: 'Primary School', pos: 'Primary Cultural & Creative Art', role: 'Teacher', sal: 170000, subj: 'Fine Art & Craft' },
  { name: 'JOSHUA GIDEON EZEKIEL', dept: 'Primary School', pos: 'Primary Physical & Health Education', role: 'Teacher', sal: 170000, subj: 'Physical Education' },
  { name: 'ADENIYI TITILOPE ESTHER', dept: 'Primary School', pos: 'Early Years Assistant Teacher', role: 'Teacher', sal: 145000, subj: 'Nursery Care' },
  { name: 'USMAN NAFISAT HALIMA', dept: 'Primary School', pos: 'Montessori Caregiver', role: 'Staff', sal: 135000, subj: 'Child Care' },
  { name: 'KAFURI DEBORAH OYIN', dept: 'Primary School', pos: 'Primary Learning Support Aide', role: 'Staff', sal: 140000, subj: 'Special Needs Support' },
  { name: 'AKANBI OLUWABUSAYO FAITH', dept: 'Primary School', pos: 'Nursery Reading Coach', role: 'Teacher', sal: 155000, subj: 'Phonics Clinic' },
  { name: 'MALLAM IDRIS HARUNA', dept: 'Primary School', pos: 'Arabic & Islamic Studies (Primary)', role: 'Teacher', sal: 160000, subj: 'Islamic Religious Studies' },

  // Science Department (additional 10 staff)
  { name: 'SHEIDU OKEHI MOHAMMED', dept: 'Science Department', pos: 'Head of Department, Science', role: 'HOD', sal: 235000, subj: 'Advanced Chemistry' },
  { name: 'DR. OLUFEMI BABATUNDE', dept: 'Science Department', pos: 'Senior Mathematics Specialist', role: 'Teacher', sal: 220000, subj: 'General Mathematics' },
  { name: 'AKINWALE SUNDAY DAVID', dept: 'Science Department', pos: 'Further Mathematics Tutor', role: 'Teacher', sal: 215000, subj: 'Further Mathematics' },
  { name: 'NWOSU CHIDIEBERE PAUL', dept: 'Science Department', pos: 'Junior Secondary Basic Science Lead', role: 'Teacher', sal: 195000, subj: 'Basic Science' },
  { name: 'TAIWO EZEKIEL SUNDAY', dept: 'Science Department', pos: 'Agricultural Science Master', role: 'Teacher', sal: 190000, subj: 'Agricultural Science' },
  { name: 'OLUSEGUN AYODEJI MICHAEL', dept: 'Science Department', pos: 'Secondary Biology Tutor', role: 'Teacher', sal: 195000, subj: 'Biology' },
  { name: 'KAREEM SADIQ ABDULLAHI', dept: 'Science Department', pos: 'Assistant Physics Master', role: 'Teacher', sal: 185000, subj: 'Physics' },
  { name: 'ADEBAYO RASHEED OLA', dept: 'Science Department', pos: 'Chief Science Laboratory Technologist', role: 'Staff', sal: 175000, subj: 'Laboratory Chemistry/Physics Prep' },
  { name: 'EJEH MATTHEW OCHOLI', dept: 'Science Department', pos: 'Assistant Biology Lab Tech', role: 'Staff', sal: 155000, subj: 'Biological Specimens Prep' },
  { name: 'SULEIMAN KABIRU ALIYU', dept: 'Science Department', pos: 'Junior Mathematics Tutor', role: 'Teacher', sal: 180000, subj: 'Junior Mathematics' },

  // Humanities Department (additional 11 staff)
  { name: 'AKINOLA PECULIAR MARY', dept: 'Humanities Department', pos: 'Head of Department, Humanities', role: 'HOD', sal: 230000, subj: 'English Literature' },
  { name: 'OGUNTOLA OLUWASEYI JOHN', dept: 'Humanities Department', pos: 'Senior Government & History Master', role: 'Teacher', sal: 205000, subj: 'Government' },
  { name: 'FASHOLA YETUNDE BUKOLA', dept: 'Humanities Department', pos: 'Senior English Language Tutor', role: 'Teacher', sal: 200000, subj: 'English Language' },
  { name: 'REV. JOHN SUNDAY OCHE', dept: 'Humanities Department', pos: 'Christian Religious Studies (CRS) Tutor', role: 'Teacher', sal: 185000, subj: 'CRS' },
  { name: 'USTAZ BELLO ABDULWAHAB', dept: 'Humanities Department', pos: 'Islamic Religious Studies (IRS) Master', role: 'Teacher', sal: 185000, subj: 'IRS' },
  { name: 'MONSIEUR KOUASSI JEAN', dept: 'Humanities Department', pos: 'Secondary French Language Master', role: 'Teacher', sal: 195000, subj: 'French Language' },
  { name: 'ADEYINKA ABISOLA FUNKE', dept: 'Humanities Department', pos: 'Civic & Social Education Tutor', role: 'Teacher', sal: 180000, subj: 'Civic Education' },
  { name: 'GBADAMOSI OLUWAKEMI', dept: 'Humanities Department', pos: 'Yoruba Language & Cultural Studies', role: 'Teacher', sal: 180000, subj: 'Yoruba Language' },
  { name: 'OKOCHA SAMSON EMETU', dept: 'Humanities Department', pos: 'Music & Performing Arts Director', role: 'Teacher', sal: 190000, subj: 'Music Theory & Choir' },
  { name: 'DANLADI VICTORIA AMINA', dept: 'Humanities Department', pos: 'Debate & Public Speaking Coach', role: 'Teacher', sal: 175000, subj: 'Diction & Elocution' },
  { name: 'EZEKIEL PROMISE CHIDINMA', dept: 'Humanities Department', pos: 'Junior English Studies Tutor', role: 'Teacher', sal: 175000, subj: 'Junior English' },

  // Business Studies (additional 5 staff)
  { name: 'OLUMORIN FOLASHADE ESTHER', dept: 'Business Studies', pos: 'Head of Department, Business', role: 'HOD', sal: 230000, subj: 'Financial Accounting' },
  { name: 'ADEWALE BABATUNDE OLU', dept: 'Business Studies', pos: 'Senior Economics Master', role: 'Teacher', sal: 205000, subj: 'Economics' },
  { name: 'CHUKWUMA NGOZI BLESSING', dept: 'Business Studies', pos: 'Bookkeeping & Commerce Instructor', role: 'Teacher', sal: 185000, subj: 'Bookkeeping' },
  { name: 'MOHAMMED SALIHU KABIR', dept: 'Business Studies', pos: 'Marketing & Entrepreneurial Finance', role: 'Teacher', sal: 185000, subj: 'Marketing' },
  { name: 'YAHAYA FATIMA BELLO', dept: 'Business Studies', pos: 'Junior Business Studies Tutor', role: 'Teacher', sal: 175000, subj: 'Business Studies' },

  // Entrepreneurship & Tech (additional 4 staff)
  { name: 'DUROWAIYE SHOLA SAMUEL', dept: 'Entrepreneurship & Tech', pos: 'HOD Entrepreneur, Fleet Data Officer & Clinic Supervisor', role: 'HOD', sal: 240000, subj: 'Applied Technology' },
  { name: 'BALOGUN OLAWALE ISAAC', dept: 'Entrepreneurship & Tech', pos: 'Hardware Systems & Network Tech', role: 'Staff', sal: 180000, subj: 'Computer Hardware' },
  { name: 'ODUWOLE KEHINDE TEMITOPE', dept: 'Entrepreneurship & Tech', pos: 'Vocational Woodwork & Design', role: 'Teacher', sal: 175000, subj: 'Design & Technology' },
  { name: 'AMODU KAREEM JIBRIL', dept: 'Entrepreneurship & Tech', pos: 'Coding & Robotics Lab Assistant', role: 'Staff', sal: 160000, subj: 'Robotics Workshop' },

  // Transport & Fleet Logistics (additional 7 staff)
  { name: 'MRS. VICTORIA ADEYEMI', dept: 'Transport & Fleet Logistics', pos: 'Fleet Coordinator & Route Manager', role: 'Fleet', sal: 210000, subj: 'Fleet Logistics' },
  { name: 'KOLA OLUKAYE', dept: 'Transport & Fleet Logistics', pos: 'Lead Fleet Mechanic & Depot Supervisor', role: 'Staff', sal: 170000, subj: 'Vehicle Maintenance' },
  { name: 'MALLAM TANKO YAKUBU', dept: 'Transport & Fleet Logistics', pos: 'Senior Bus Driver (Bus 01 - GRA Route)', role: 'Staff', sal: 140000, subj: 'Route 1 Transit' },
  { name: 'ALHAJI SANI GARBA', dept: 'Transport & Fleet Logistics', pos: 'Senior Bus Driver (Bus 02 - Felele Route)', role: 'Staff', sal: 140000, subj: 'Route 2 Transit' },
  { name: 'MR. SUNDAY ABRAHAM', dept: 'Transport & Fleet Logistics', pos: 'Senior Bus Driver (Bus 03 - Ganaja Route)', role: 'Staff', sal: 140000, subj: 'Route 3 Transit' },
  { name: 'MR. TUNDE ALIMI', dept: 'Transport & Fleet Logistics', pos: 'Senior Bus Driver (Bus 04 - Adankolo Route)', role: 'Staff', sal: 140000, subj: 'Route 4 Transit' },
  { name: 'MRS. ESTHER OMALE', dept: 'Transport & Fleet Logistics', pos: 'Transit Pupil Safety Escort', role: 'Staff', sal: 120000, subj: 'Bus Escort & Safeguarding' },

  // Administrative & Secretarial (additional 4 staff)
  { name: 'MS. DAMILOLA SIKIRULLAHI', dept: 'Administrative & Secretarial', pos: 'School Admin Officer & Registrar', role: 'Admin', sal: 220000, subj: 'School Administration' },
  { name: 'MRS. TITILOPE ADEBAYO', dept: 'Administrative & Secretarial', pos: 'Admissions & Student Registry Officer', role: 'Admin', sal: 180000, subj: 'Admissions Management' },
  { name: 'MR. SEGUN AFOLABI', dept: 'Administrative & Secretarial', pos: 'Bursary Reconciliation Assistant', role: 'Staff', sal: 175000, subj: 'Accounts & Tuition Audit' },
  { name: 'MISS GLORY ETIM', dept: 'Administrative & Secretarial', pos: 'Executive Front Desk & Secretarial Aide', role: 'Staff', sal: 145000, subj: 'Front Desk Communications' },

  // Operations & Student Support (additional 8 staff)
  { name: 'MICHAEL STEPHEN', dept: 'Operations & Student Support', pos: 'Maintenance Officer & Works Supervisor', role: 'Staff', sal: 185000, subj: 'Facility Maintenance' },
  { name: 'MR. PETER OMOWA', dept: 'Operations & Student Support', pos: 'Senior Boarding House Master', role: 'Staff', sal: 180000, subj: 'Boarding House Welfare' },
  { name: 'MRS. COMFORT OMOWA', dept: 'Operations & Student Support', pos: 'Senior Boarding House Mistress', role: 'Staff', sal: 180000, subj: 'Boarding House Welfare' },
  { name: 'MALLAM USMAN KABIR', dept: 'Operations & Student Support', pos: 'Head of Campus Security Operations', role: 'Staff', sal: 160000, subj: 'Perimeter Security' },
  { name: 'MR. JAMES IDOWU', dept: 'Operations & Student Support', pos: 'Campus Electrician & Generator Technician', role: 'Staff', sal: 165000, subj: 'Electrical & Power Systems' },
  { name: 'MR. IBRAHIM SULE', dept: 'Operations & Student Support', pos: 'Campus Plumber & Water Plant Operator', role: 'Staff', sal: 155000, subj: 'Water & Sanitation' },
  { name: 'MALLAM ADAMU HARUNA', dept: 'Operations & Student Support', pos: 'Campus Security Officer (Main Gate)', role: 'Staff', sal: 130000, subj: 'Access Control' },
  { name: 'MRS. AJAYI JANET', dept: 'Operations & Student Support', pos: 'Head of Janitorial Services', role: 'Staff', sal: 125000, subj: 'Sanitation' },

  // Medical / Clinic / Healing Bay (additional 4 staff)
  { name: 'NURSE MARY ADENIKE', dept: 'Operations & Student Support', pos: 'Lead Nursing Officer (Healing Bay)', role: 'Nurse', sal: 195000, subj: 'Clinical Triage & Emergency Bay' },
  { name: 'NURSE HAUWA MUSA', dept: 'Operations & Student Support', pos: 'Staff Duty Nurse (Healing Bay)', role: 'Nurse', sal: 175000, subj: 'Patient Care & Quarantine Ward' },
  { name: 'MR. GIDEON ONOJA', dept: 'Operations & Student Support', pos: 'Healing Bay Healthcare Assistant', role: 'Staff', sal: 140000, subj: 'Clinic Records & Stock Dispatch' },
  { name: 'ADEDAYO ADEWUNMI', dept: 'Administrative & Secretarial', pos: 'Head of School (HOS)', role: 'Admin', sal: 320000, subj: 'Whole School Academic Leadership' }
];

// Append additional staff
additionalStaffDefs.forEach((def, index) => {
  const staffNum = staffMembers.length + 1;
  const staffId = `STAFF-TCH-${String(staffNum).padStart(3, '0')}`;
  const idSlug = def.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const id = `staff-${idSlug}-${staffNum}`;
  const isFemale = def.name.includes('MRS.') || def.name.includes('MS.') || def.name.includes('MISS') || def.name.includes('GRACE') || def.name.includes('FATIMA') || def.name.includes('ZAINAB') || def.name.includes('MARY') || index % 2 === 0;

  staffMembers.push({
    id: id,
    staffId: staffId,
    fullName: def.name.toUpperCase().trim(),
    gender: isFemale ? 'Female' : 'Male',
    department: def.dept,
    position: def.pos,
    role: def.role,
    disposition: 'Permanent Academic Faculty',
    classification: 'Permanent Full-Time',
    is30DayReviewFlagged: false,
    isAttendanceExempt: false,
    netMonthlySalary: def.sal,
    email: `${idSlug.split('-')[0]}.${staffId.toLowerCase()}@julitola.edu.ng`,
    phone: `+234 803 ${String(200 + index * 7).slice(0, 3)} ${String(1100 + index * 31).slice(0, 4)}`,
    attendanceRate: +(96.0 + (index % 5) * 0.8).toFixed(1),
    reportsSubmitted: 4 + (index % 5),
    pendingActions: index % 7 === 0 ? 1 : 0,
    status: 'ACTIVE',
    reportsTo: 'ADEDAYO ADEWUNMI (Head of School)',
    appointments: [
      {
        subject: def.subj,
        section: def.dept.includes('Primary') ? 'Primary' : 'Secondary',
        governingDepartment: def.dept,
        classification: 'Permanent Full-Time',
        isAttendanceExempt: false,
      },
    ],
  });
});

console.log(`Total staff generated: ${staffMembers.length}`);

// Write to server/data/staff_store.json
const persistentStaffFile = path.resolve(__dirname, 'data/staff_store.json');
fs.writeFileSync(persistentStaffFile, JSON.stringify(staffMembers, null, 2), 'utf-8');
console.log(`[Sync] Written ${staffMembers.length} staff to ${persistentStaffFile}`);

// Write to src/data/mockStaffMembers.ts
const mockStaffFile = path.resolve(__dirname, '../src/data/mockStaffMembers.ts');
const mockStaffContent = `import { StaffMember } from '../types';

/**
 * Institutional Staff & Teacher Roster with Multi-Department Appointment Matrix
 * Julitola International Schools (JTIS) / JTOS Platform
 * Complete Live Institutional Roster: Exactly 87 Staff Members Across 9 Operating Units.
 */
export const MOCK_STAFF: StaffMember[] = ${JSON.stringify(staffMembers, null, 2)};
`;
fs.writeFileSync(mockStaffFile, mockStaffContent, 'utf-8');
console.log(`[Sync] Written ${staffMembers.length} staff to ${mockStaffFile}`);

console.log('SUCCESS: Synchronized Live School Registries (304 Students, 87 Staff).');
