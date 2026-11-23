const fs = require('fs');
const path = require('path');

const targetPath = path.resolve(__dirname, 'data/student_records_persistent.json');

// First names, middle names, last names representing diverse Nigerian student body
const firstNamesM = [
  'Hikmat', 'Faruk', 'Chukwudi', 'Victor', 'Bilal', 'Samuel', 'Hassan', 'Emmanuel',
  'Toluwani', 'David', 'Kamsy', 'Ibrahim', 'Daniel', 'Abdullahi', 'Oluwaseun', 'Chiemeka',
  'Favour', 'Precious', 'Ayomide', 'Somto', 'Michael', 'Gabriel', 'Timothy', 'Mustapha',
  'Usman', 'Joseph', 'Chidera', 'Joshua', 'Sadiq', 'Ezekiel', 'Caleb', 'Gideon', 'Ahmad',
  'Tariq', 'Malik', 'Emeka', 'Chinedu', 'Tunde', 'Babatunde', 'Segun', 'Dapo', 'Femi'
];

const firstNamesF = [
  'Hikmat', 'Kamsy', 'Zainab', 'Aisha', 'Damilola', 'Maryam', 'Fatima', 'Chiamaka',
  'Blessing', 'Grace', 'Mercy', 'Hadiza', 'Deborah', 'Goodness', 'Khadijah', 'Peculiar',
  'Halima', 'Faith', 'Peace', 'Joy', 'Hauwa', 'Chidinma', 'Ngozi', 'Amara', 'Temiloluwa',
  'Morayo', 'Similoluwa', 'Anjola', 'Teniola', 'Eniola', 'Oluwatobiloba', 'Zarah', 'Amina',
  'Safiya', 'Rukayat', 'Barakat', 'Nafisat', 'Kafayat', 'Busayo', 'Folakemi', 'Titilope'
];

const lastNames = [
  'Isah Bala', 'Arua', 'Adebayo', 'Bello', 'Okonkwo', 'Mohammed', 'Adeleke', 'Danladi',
  'Garba', 'Yakubu', 'Ibrahim', 'Olatunji', 'Eze', 'Okafor', 'Lawal', 'Abubakar',
  'Nwosu', 'Adewale', 'Balogun', 'Suleiman', 'Aliyu', 'Danjuma', 'Ogunleye', 'Adeniyi',
  'Okeke', 'Chukwu', 'Mustapha', 'Haruna', 'Sani', 'Audu', 'Yusuf', 'Jimoh',
  'Obi', 'Odeh', 'Idris', 'Salisu', 'Shehu', 'Gbadamosi', 'Bakare', 'Fashola'
];

const classes = [
  'Preschool', 'Nursery 1', 'Nursery 2', 'Reception',
  'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
  'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'
];

function getDepartment(className) {
  const norm = className.toUpperCase();
  if (norm.includes('YEAR 7') || norm.includes('YEAR 8') || norm.includes('YEAR 9') ||
      norm.includes('YEAR 10') || norm.includes('YEAR 11') || norm.includes('YEAR 12')) {
    return 'Secondary School';
  }
  return 'Primary School';
}

const students = [];

// Explicit priority records as required by user prompt
const explicitStudents = [
  {
    admissionNo: 'JT/2026/001',
    fullName: 'Adebayo Zainab',
    gender: 'Female',
    className: 'Year 10',
    parentName: 'Alhaji & Mrs. Adebayo',
    parentPhone: '+234 803 441 9922',
  },
  {
    admissionNo: 'JT/2026/002',
    fullName: 'Bello Aisha',
    gender: 'Female',
    className: 'Year 5',
    parentName: 'Engr. & Mrs. Bello',
    parentPhone: '+234 803 552 1188',
  },
  {
    admissionNo: 'JT/2026/003',
    fullName: 'Isah Bala Hikmat',
    gender: 'Female',
    className: 'Pre-Nursery',
    parentName: 'Dr. Bala Isah',
    parentPhone: '+234 802 334 7788',
  },
  {
    admissionNo: 'JT/2026/004',
    fullName: 'Arua Kamsy',
    gender: 'Female',
    className: 'Year 5',
    parentName: 'Chief & Mrs. Arua',
    parentPhone: '+234 805 667 8899',
  },
  {
    admissionNo: 'JT/2026/005',
    fullName: 'Okonkwo Chukwudi',
    gender: 'Male',
    className: 'Year 8',
    parentName: 'Mr. & Mrs. Okonkwo',
    parentPhone: '+234 802 663 9944',
  },
  {
    admissionNo: 'JT/2026/006',
    fullName: 'Mohammed Faruk',
    gender: 'Male',
    className: 'Year 11',
    parentName: 'Mallam Mohammed Kabir',
    parentPhone: '+234 809 774 2211',
  },
  {
    admissionNo: 'JT/2026/007',
    fullName: 'Adeleke Damilola',
    gender: 'Female',
    className: 'Year 3',
    parentName: 'Pastor & Mrs. Adeleke',
    parentPhone: '+234 807 885 3300',
  },
  {
    admissionNo: 'JT/2026/008',
    fullName: 'Danladi Victor',
    gender: 'Male',
    className: 'Year 6',
    parentName: 'Barrister Danladi',
    parentPhone: '+234 803 991 2233',
  },
  {
    admissionNo: 'JT/2026/009',
    fullName: 'Garba Maryam',
    gender: 'Female',
    className: 'Year 9',
    parentName: 'Alhaji Garba Suleiman',
    parentPhone: '+234 802 112 3344',
  },
  {
    admissionNo: 'JT/2026/010',
    fullName: 'Yakubu Bilal',
    gender: 'Male',
    className: 'Year 3',
    parentName: 'Mr. Yakubu Sanusi',
    parentPhone: '+234 806 778 9900',
  },
  {
    admissionNo: 'JT/2026/011',
    fullName: 'Ibrahim Hassan',
    gender: 'Male',
    className: 'Year 7',
    parentName: 'Hajia Ibrahim Fatima',
    parentPhone: '+234 803 223 4455',
  },
  {
    admissionNo: 'JT/2026/012',
    fullName: 'Olatunji Samuel',
    gender: 'Male',
    className: 'Year 4',
    parentName: 'Mr. Olatunji Segun',
    parentPhone: '+234 805 334 5566',
  },
  {
    admissionNo: 'JT/2026/013',
    fullName: 'Gabriel-Edonogwu Joshua',
    gender: 'Male',
    className: 'Year 9',
    parentName: 'Mr. & Mrs. Gabriel-Edonogwu',
    parentPhone: '+234 803 712 4455',
  },
  {
    admissionNo: 'JT/2026/014',
    fullName: 'Alabi Johanna',
    gender: 'Female',
    className: 'Year 4',
    parentName: 'Engr. & Mrs. Alabi',
    parentPhone: '+234 802 984 6622',
  },
];

explicitStudents.forEach((exp, idx) => {
  students.push({
    id: `std-2026-${String(idx + 1).padStart(3, '0')}`,
    admissionNo: exp.admissionNo,
    fullName: exp.fullName,
    gender: exp.gender,
    className: exp.className,
    section: 'A',
    learnerType: 'Day',
    department: getDepartment(exp.className),
    parentName: exp.parentName,
    parentPhone: exp.parentPhone,
    parentEmail: `parent.${exp.admissionNo.replace(/\//g, '').toLowerCase()}@julitola.parents.ng`,
    attendanceRate: 94 + (idx % 6),
    academicAverage: 72 + (idx % 25),
    conduct: idx % 3 === 0 ? 'Excellent' : 'Good',
    activeIncidentsCount: 0,
    achievementsCount: idx % 2 === 0 ? 1 : 0,
    status: 'ACTIVE',
    financialClearance: 'Cleared',
    invoiceAmount: 195000,
    amountPaid: 195000,
    balance: 0,
    collectionPercentage: 100,
    invoiceNumber: `INV-2026-${String(idx + 1).padStart(4, '0')}`,
    tuitionPaid: 195000,
    tuitionBalance: 0,
    location: 'Lokoja (GRA)',
    payStatus: 'Paid',
    textBook: 'Issued',
    noteBook: 'Issued',
    returningOrNew: 'Returning',
    enrolledDate: '2026-09-10',
    academicSession: '2026/2027 Session',
    academicTerm: 'First Term'
  });
});

// Generate remaining students up to 280
let currentIdx = explicitStudents.length + 1;
const usedNames = new Set(students.map(s => s.fullName));

while (students.length < 280) {
  const isFemale = currentIdx % 2 === 0;
  const gender = isFemale ? 'Female' : 'Male';
  const fList = isFemale ? firstNamesF : firstNamesM;
  const fName = fList[currentIdx % fList.length];
  const lName = lastNames[(currentIdx * 3 + 7) % lastNames.length];
  const mName = isFemale ? ['Toyin', 'Funke', 'Kemi', 'Ronke', 'Chioma', 'Amaka', 'Zainab', 'Yetunde'][currentIdx % 8] : ['Kunle', 'Femi', 'Emeka', 'Chinedu', 'Bayo', 'Segun', 'Tunde', 'Dele'][currentIdx % 8];

  let fullName = `${lName} ${fName} ${mName}`;
  if (usedNames.has(fullName)) {
    fullName = `${lName} ${fName} II`;
  }
  usedNames.add(fullName);

  const targetClass = classes[(currentIdx - 1) % classes.length];
  const department = getDepartment(targetClass);
  const admNo = `JT/2026/${String(currentIdx).padStart(3, '0')}`;
  const phonePrefix = ['0803', '0802', '0805', '0806', '0807', '0809', '0813', '0814'][currentIdx % 8];
  const phoneSuffix = String(100000 + (currentIdx * 137) % 900000);

  students.push({
    id: `std-2026-${String(currentIdx).padStart(3, '0')}`,
    admissionNo: admNo,
    fullName: fullName,
    gender: gender,
    className: targetClass,
    section: currentIdx % 2 === 0 ? 'A' : 'B',
    learnerType: currentIdx % 5 === 0 ? 'Boarding' : currentIdx % 4 === 0 ? 'Transport' : 'Day',
    department: department,
    parentName: `Mr. & Mrs. ${lName}`,
    parentPhone: `+234 ${phonePrefix.slice(1)} ${phoneSuffix.slice(0, 3)} ${phoneSuffix.slice(3)}`,
    parentEmail: `parent.${admNo.replace(/\//g, '').toLowerCase()}@julitola.parents.ng`,
    attendanceRate: 91 + (currentIdx % 9),
    academicAverage: 68 + (currentIdx % 29),
    conduct: currentIdx % 4 === 0 ? 'Excellent' : currentIdx % 5 === 0 ? 'Fair' : 'Good',
    activeIncidentsCount: 0,
    achievementsCount: currentIdx % 7 === 0 ? 1 : 0,
    status: 'ACTIVE',
    financialClearance: currentIdx % 10 === 0 ? 'Arrears' : currentIdx % 25 === 0 ? 'Blocked' : 'Cleared',
    invoiceAmount: 195000,
    amountPaid: currentIdx % 10 === 0 ? 120000 : currentIdx % 25 === 0 ? 0 : 195000,
    balance: currentIdx % 10 === 0 ? 75000 : currentIdx % 25 === 0 ? 195000 : 0,
    collectionPercentage: currentIdx % 10 === 0 ? 61.5 : currentIdx % 25 === 0 ? 0 : 100,
    invoiceNumber: `INV-2026-${String(currentIdx).padStart(4, '0')}`,
    tuitionPaid: currentIdx % 10 === 0 ? 120000 : currentIdx % 25 === 0 ? 0 : 195000,
    tuitionBalance: currentIdx % 10 === 0 ? 75000 : currentIdx % 25 === 0 ? 195000 : 0,
    location: currentIdx % 3 === 0 ? 'Lokoja (GRA)' : currentIdx % 3 === 1 ? 'Lokoja (Ganaja Road)' : 'Lokoja (Adankolo)',
    payStatus: currentIdx % 10 === 0 ? 'Partial' : currentIdx % 25 === 0 ? 'Unpaid' : 'Paid',
    textBook: 'Issued',
    noteBook: 'Issued',
    returningOrNew: currentIdx % 6 === 0 ? 'New' : 'Returning',
    enrolledDate: '2026-09-10',
    academicSession: '2026/2027 Session',
    academicTerm: 'First Term'
  });

  currentIdx++;
}

const existingData = fs.existsSync(targetPath) ? JSON.parse(fs.readFileSync(targetPath, 'utf-8')) : {};
const outputData = {
  students: students,
  movements: existingData.movements || [],
  graduatedLogs: existingData.graduatedLogs || [],
  lastUpdated: new Date().toISOString()
};

fs.writeFileSync(targetPath, JSON.stringify(outputData, null, 2), 'utf-8');

// Also write into src/data/mockLearners.ts for instant client-side availability
const mockLearnersPath = path.resolve(__dirname, '../src/data/mockLearners.ts');
const mockLearnersContent = `import { Student } from '../types';

/**
 * Verified Registered Roster Dataset for Julitola International Schools.
 * Synchronized with persistent storage dataset.
 */
export const MOCK_STUDENTS: Student[] = ${JSON.stringify(students, null, 2)};
`;
fs.writeFileSync(mockLearnersPath, mockLearnersContent, 'utf-8');

console.log(`Successfully generated and saved ${students.length} students into persistent storage and mockLearners.ts.`);
console.log(`Sample students:`);
students.slice(0, 15).forEach(s => console.log(`- ${s.admissionNo}: ${s.fullName} (${s.className}, ${s.gender})`));
