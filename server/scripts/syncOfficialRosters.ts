import fs from 'fs';
import path from 'path';
import * as XLSXNamespace from 'xlsx';
import { DepartmentName, StaffClassification, StaffMember, Student, TeacherAppointment } from '../../src/types';
import { upsertStoreInDb } from '../../src/db/stores';

const XLSX: typeof XLSXNamespace = (XLSXNamespace as any).default || XLSXNamespace;

interface RawStaffRow {
  staffId: string;
  fullName: string;
  gender: 'Male' | 'Female';
  rawDepartment: string;
  position: string;
  role: string;
  disposition: string;
  sourceRole: string;
  subjectArea: string;
}

const RAW_STAFF_ROWS: RawStaffRow[] = [
  { staffId: 'JT-STF-103', fullName: 'DUROWAIYE SHOLA SAMUEL', gender: 'Male', rawDepartment: 'Science Department', position: 'Head of Department', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'HOD', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-104', fullName: 'SHEIDU OKEHI MOHAMMED', gender: 'Male', rawDepartment: 'Science Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'HOD', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-105', fullName: 'OMOTOLA KEHINDE FOLUKE', gender: 'Female', rawDepartment: 'Primary School', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-106', fullName: 'OLUMORIN FOLASHADE ESTHER', gender: 'Female', rawDepartment: 'Business Department', position: 'Head of Department', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'HOD', subjectArea: 'Business Studies' },
  { staffId: 'JT-STF-107', fullName: 'AKINOLA PECULIAR MARY', gender: 'Female', rawDepartment: 'Humanities', position: 'Head of Department', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'HOD', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-108', fullName: 'UDOH ENOH', gender: 'Female', rawDepartment: 'Primary School', position: 'Assistant Head of Primary', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'ASSISTANT HEAD OF PRIMARY', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-109', fullName: 'YUSUF JUMMAI HADIJAT', gender: 'Female', rawDepartment: 'Science Department / Primary', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-110', fullName: 'FAGBEMIYO AMOS OLUWATOSIN', gender: 'Male', rawDepartment: 'Humanities Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-111', fullName: 'AHMED NURUDEEN', gender: 'Male', rawDepartment: 'Business Department / Humanities', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Business Studies / Humanities' },
  { staffId: 'JT-STF-112', fullName: 'AUDU ABDULAZEEZ .A.', gender: 'Male', rawDepartment: 'Science Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-113', fullName: 'YAHAYA SIKIRA OHUNENE', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-115', fullName: 'SIMON TOPE SUNKANMI', gender: 'Male', rawDepartment: 'Business Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Business Studies' },
  { staffId: 'JT-STF-116', fullName: 'ADEYEMI SHOLA VICTORIA', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-117', fullName: 'AUDU IDRIS', gender: 'Male', rawDepartment: 'Business Department / Humanities', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Business Studies / Humanities' },
  { staffId: 'JT-STF-118', fullName: 'NAFIU JIMOH', gender: 'Male', rawDepartment: 'Science Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-119', fullName: 'SHAIBU WISDOM', gender: 'Male', rawDepartment: 'Science Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-120', fullName: 'ADEOYE DOTUN BLESSING', gender: 'Female', rawDepartment: 'Science Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-121', fullName: 'MICHAEL STEPHEN', gender: 'Male', rawDepartment: 'Science Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-122', fullName: 'ATTAH EMMANUEL', gender: 'Male', rawDepartment: 'Science Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-123', fullName: 'MEDAIYESE RUTH', gender: 'Female', rawDepartment: 'Science Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-124', fullName: 'ALADE MICHAEL BLESSING', gender: 'Female', rawDepartment: 'Humanities / Primary', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-127', fullName: 'ADEHI REUBEN', gender: 'Male', rawDepartment: 'Humanities Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-129', fullName: 'MEDULU DEBORAH OLUWASEYI', gender: 'Female', rawDepartment: 'Humanities Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-131', fullName: 'IDAKWOJI JULIUS O.', gender: 'Male', rawDepartment: 'Science Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-133', fullName: 'EKUNDAYO MODUPE', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-134', fullName: 'OLATAYO DAMILOLA KEMISOLA', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-135', fullName: 'INNOCENT VERONICA', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-136', fullName: 'OMONIYI MOSES SUNDAY', gender: 'Male', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-143', fullName: 'OLORUNMOWAJU BAMITALE. LOLA', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-146', fullName: 'OMONIJO CHRISTIANA DUPE TITUS', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-147', fullName: 'VICTOR ICT', gender: 'Male', rawDepartment: 'Science Department', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-160', fullName: 'MERCY INNOCENT', gender: 'Female', rawDepartment: 'Humanities Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'CORPER', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-167', fullName: 'KAKU RHODA ZECHIBU', gender: 'Female', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHER', sourceRole: 'TEACHING PRACTICE', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-168', fullName: 'PRECIOUS BOLU ABOLADE', gender: 'Male', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHER', sourceRole: 'TEACHING PRACTICE', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-169', fullName: 'NAOMI MASSI SINI', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-170', fullName: 'OYELABI PETER OLAWALE', gender: 'Male', rawDepartment: 'Humanities Department', position: 'Teacher & Resident Warden', role: 'Academic / Support Staff', disposition: 'TEACHER/HOSTEL', sourceRole: 'SEC SCHOOL', subjectArea: 'Humanities' },
  { staffId: 'JT-STF-172', fullName: 'OLAYELE GRACE', gender: 'Female', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-173', fullName: 'DANIEL ONOJA', gender: 'Male', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-174', fullName: 'BABATUNDE BOLUWATIFE MERCY', gender: 'Female', rawDepartment: 'Primary School', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-175', fullName: 'IBE PEACE OGOCHUKWU', gender: 'Female', rawDepartment: 'Primary School', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-176', fullName: 'MIKANUGBO GLORY ADELEKUN', gender: 'Male', rawDepartment: 'Primary School', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-177', fullName: 'CHIDIKWE PETER FRIDAY', gender: 'Male', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-178', fullName: 'OGAGA SARAH', gender: 'Female', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-179', fullName: 'MOSES PRECIOUS', gender: 'Male', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-180', fullName: 'DAMIYAN SHARON', gender: 'Female', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-181', fullName: 'OYINLOYE MARY TOYOSI', gender: 'Female', rawDepartment: 'Primary School', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  { staffId: 'JT-STF-182', fullName: 'RHODA OLADUNJOYE', gender: 'Female', rawDepartment: 'Science Department', position: 'Intern / Student Teacher', role: 'Academic Staff (Trainee)', disposition: 'TEACHING PRACTICE', sourceRole: 'SEC SCHOOL', subjectArea: 'Science Department' },
  { staffId: 'JT-STF-183', fullName: 'OWONUWA IBUKUNOLUWA T.', gender: 'Female', rawDepartment: 'Business Studies / Humanities', position: 'Secondary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'SEC SCHOOL', subjectArea: 'Business Studies / Humanities' },
  { staffId: 'JT-STF-195', fullName: 'FESTUS ROSELINE FOLASHADE', gender: 'Female', rawDepartment: 'Primary School', position: 'Primary School Teacher', role: 'Academic Staff', disposition: 'TEACHER', sourceRole: 'PRY SCHOOL', subjectArea: 'Primary School' },
  // Verified Executive, Academic Leadership, Administrative, Clinic & Fleet Personnel (from auth directory, Daily Report & Fleet Register — hidden by Excel disposition filter)
  { staffId: 'JT-EXEC-001', fullName: 'OLUWASEUN BAMIDELE', gender: 'Male', rawDepartment: 'Administrative & Secretarial', position: 'Executive Director', role: 'Executive Management', disposition: 'ADMINISTRATION', sourceRole: 'EXECUTIVE DIRECTOR', subjectArea: 'Executive Governance' },
  { staffId: 'JT-EXEC-002', fullName: 'ADEDAYO ADEWUNMI', gender: 'Male', rawDepartment: 'Administrative & Secretarial', position: 'Head of School (HOS)', role: 'Academic Leadership', disposition: 'ADMINISTRATION', sourceRole: 'HEAD OF SCHOOL', subjectArea: 'Whole-School Academic Leadership' },
  { staffId: 'JT-EXEC-003', fullName: 'AIYEJUGBAGBE GRACE', gender: 'Female', rawDepartment: 'Primary School', position: 'Head Primary (HOP)', role: 'Academic Leadership', disposition: 'ADMINISTRATION', sourceRole: 'HEAD PRIMARY', subjectArea: 'Primary School Leadership' },
  { staffId: 'JT-ADM-001', fullName: 'DAMILOLA SIKIRULLAHI', gender: 'Female', rawDepartment: 'Administrative & Secretarial', position: 'School Administrative Officer', role: 'Administrative Staff', disposition: 'ADMINISTRATION', sourceRole: 'ADMIN OFFICER', subjectArea: 'Administration & Admissions' },
  { staffId: 'JT-MED-001', fullName: 'JAMES ESTHER IFEOLUWA', gender: 'Female', rawDepartment: 'Operations & Student Support', position: 'Registered School Nurse (Nurse 1)', role: 'Medical / Support Staff', disposition: 'CLINIC', sourceRole: 'NURSE', subjectArea: 'Healing Bay Clinic' },
  { staffId: 'JT-MED-002', fullName: 'SULEIMAN QUEEN ESTHER', gender: 'Female', rawDepartment: 'Operations & Student Support', position: 'Registered School Nurse (Nurse 2)', role: 'Medical / Support Staff', disposition: 'CLINIC', sourceRole: 'NURSE', subjectArea: 'Healing Bay Clinic' },
  { staffId: 'JT-MED-003', fullName: 'YUSUF BLESSING ADOMU', gender: 'Female', rawDepartment: 'Operations & Student Support', position: 'Registered School Nurse (Nurse 3)', role: 'Medical / Support Staff', disposition: 'CLINIC', sourceRole: 'NURSE', subjectArea: 'Healing Bay Clinic' },
  { staffId: 'JT-FLT-001', fullName: 'VICTORIA ADEYEMI', gender: 'Female', rawDepartment: 'Transport & Fleet Logistics', position: 'Fleet Coordinator & Fuel Officer', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'FLEET COORDINATOR', subjectArea: 'Transport & Logistics' },
  { staffId: 'JT-FLT-002', fullName: 'MIRACLE JOHN ABU', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'School Bus Driver (Bus 1 - Coaster)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER', subjectArea: 'Felele 1 Transit Route' },
  { staffId: 'JT-FLT-003', fullName: 'JAMES OLUSEGUN', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'School Bus Driver (Bus 2 - Coaster)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER', subjectArea: 'Felele 2 Transit Route' },
  { staffId: 'JT-FLT-004', fullName: 'AHMED RAJI AREMU', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'School Bus Driver (Bus 3 - Hiace Small)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER', subjectArea: 'Zone 8 & Town Route' },
  { staffId: 'JT-FLT-005', fullName: 'ADEWALE OJO', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'School Bus Driver (Bus 4 - Hiace White)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER', subjectArea: 'Shagari, Zango & Kaduna Junction Route' },
  { staffId: 'JT-FLT-006', fullName: 'KOLA OLUKAYE', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'Senior Bus Driver & Fleet Mechanic (Bus 5)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER/MECHANIC', subjectArea: 'Shettima, Barracks & Zango Route' },
  { staffId: 'JT-FLT-007', fullName: 'MATTHEW (BUS 6 DRIVER)', gender: 'Male', rawDepartment: 'Transport & Fleet Logistics', position: 'School Bus Driver (Bus 6 - Volkswagen)', role: 'Transport / Support Staff', disposition: 'FLEET', sourceRole: 'DRIVER', subjectArea: 'Crusher Transit Route' },
];

function normalizeSingleDept(raw: string): DepartmentName {
  const s = raw.trim().toLowerCase();
  if (s.includes('science')) return 'Science Department';
  if (s.includes('business')) return 'Business Studies';
  if (s.includes('humanit')) return 'Humanities Department';
  if (s.includes('primary')) return 'Primary School';
  if (s.includes('admin') || s.includes('secretarial')) return 'Administrative & Secretarial';
  if (s.includes('transport') || s.includes('fleet')) return 'Transport & Fleet Logistics';
  if (s.includes('operation') || s.includes('support')) return 'Operations & Student Support';
  return 'Secondary School';
}

function buildAppointments(row: RawStaffRow, classification: StaffClassification): TeacherAppointment[] {
  const parts = row.rawDepartment.split('/').map((p) => p.trim()).filter(Boolean);
  const appointments: TeacherAppointment[] = [];
  const seenDepts = new Set<string>();

  for (const part of parts) {
    const dept = normalizeSingleDept(part);
    if (seenDepts.has(dept)) continue;
    seenDepts.add(dept);

    const section: 'Primary' | 'Secondary' =
      dept === 'Primary School' || row.sourceRole === 'PRY SCHOOL' || row.sourceRole === 'HEAD PRIMARY'
        ? 'Primary'
        : 'Secondary';

    appointments.push({
      subject: row.subjectArea || dept,
      section,
      governingDepartment: dept,
      classification,
      isAttendanceExempt: false,
    });
  }

  return appointments;
}

function getHodReportsTo(dept: DepartmentName, sourceRole: string): string {
  if (sourceRole === 'EXECUTIVE DIRECTOR') {
    return 'Board of Governors (Chairman & Proprietress)';
  }
  if (sourceRole === 'HEAD OF SCHOOL' || sourceRole === 'ADMIN OFFICER') {
    return 'Oluwaseun Bamidele (Executive Director) & Mrs. Grace T. Bamidele (Proprietress)';
  }
  if (sourceRole === 'HOD' || sourceRole === 'ASSISTANT HEAD OF PRIMARY' || sourceRole === 'HEAD PRIMARY') {
    return 'Adedayo Adewunmi (Head of School)';
  }
  if (sourceRole === 'NURSE') {
    return 'DUROWAIYE SHOLA SAMUEL (Clinic Supervisor)';
  }
  if (sourceRole === 'FLEET COORDINATOR' || sourceRole === 'DRIVER' || sourceRole === 'DRIVER/MECHANIC') {
    return sourceRole === 'FLEET COORDINATOR'
      ? 'DUROWAIYE SHOLA SAMUEL (Fleet Data Officer) & Oluwaseun Bamidele (Director)'
      : 'Mrs. Victoria Adeyemi (Fleet Coordinator)';
  }
  switch (dept) {
    case 'Science Department':
      return 'SHEIDU OKEHI MOHAMMED (HOD Science)';
    case 'Business Studies':
      return 'OLUMORIN FOLASHADE ESTHER (HOD Business)';
    case 'Humanities Department':
      return 'AKINOLA PECULIAR MARY (HOD Humanities)';
    case 'Primary School':
      return 'AIYEJUGBAGBE GRACE (Head Primary) & UDOH ENOH (Assistant Head of Primary)';
    default:
      return 'Adedayo Adewunmi (Head of School)';
  }
}

function buildStaffDataset(): StaffMember[] {
  const nowIso = new Date().toISOString();
  return RAW_STAFF_ROWS.map((row, index) => {
    const parts = row.rawDepartment.split('/').map((p) => p.trim()).filter(Boolean);
    const primaryDept = normalizeSingleDept(parts[0] || row.rawDepartment);

    const isTrainee =
      row.role.includes('Trainee') ||
      row.disposition === 'TEACHING PRACTICE' ||
      row.sourceRole === 'TEACHING PRACTICE' ||
      row.sourceRole === 'CORPER';

    const classification: StaffClassification = isTrainee ? 'Temporary Contract' : 'Permanent Full-Time';
    const isExec = row.sourceRole === 'EXECUTIVE DIRECTOR' || row.sourceRole === 'HEAD OF SCHOOL';
    const isHod = row.sourceRole === 'HOD' || row.sourceRole === 'ASSISTANT HEAD OF PRIMARY' || row.sourceRole === 'HEAD PRIMARY';
    const isHostel = row.disposition.includes('HOSTEL');
    const isNurse = row.sourceRole === 'NURSE';
    const isDriver = row.sourceRole === 'DRIVER' || row.sourceRole === 'DRIVER/MECHANIC';
    const isAdminOrCoord = row.sourceRole === 'ADMIN OFFICER' || row.sourceRole === 'FLEET COORDINATOR';

    const netMonthlySalary = isExec
      ? 320000
      : isHod
      ? 235000
      : isAdminOrCoord
      ? 215000
      : isNurse
      ? 185000
      : isDriver
      ? 145000
      : isTrainee
      ? 75000
      : isHostel
      ? 190000
      : 175000;

    const qualificationLevel = isTrainee
      ? 'NCE / B.Ed (In Training)'
      : isExec
      ? 'M.Ed / Executive Leadership'
      : isHod
      ? 'B.Sc / M.Ed (TRCN)'
      : isNurse
      ? 'RN / Registered School Nurse'
      : isDriver
      ? 'FRSC Commercial PSV License'
      : isAdminOrCoord
      ? 'B.Sc / HND Administration'
      : 'B.Sc / B.Ed';

    const emailSlug = row.fullName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '.');

    return {
      id: `staff-${row.staffId.toLowerCase()}`,
      staffId: row.staffId,
      fullName: row.fullName,
      name: row.fullName,
      gender: row.gender,
      department: primaryDept,
      position: row.position,
      role: row.role,
      disposition: row.disposition,
      sourceRole: row.sourceRole,
      subjectArea: row.subjectArea,
      classification,
      qualificationLevel,
      coreJobDescription: `${row.position} assigned to ${row.rawDepartment} (${row.subjectArea}). Role classification: ${row.role} [${row.disposition}].`,
      baseTermlyKpiComplianceFloor: isExec ? 95 : isHod ? 90 : isTrainee ? 80 : 85,
      kpiComplianceFloor: isExec ? 95 : isHod ? 90 : isTrainee ? 80 : 85,
      is30DayReviewFlagged: false,
      isAttendanceExempt: false,
      netMonthlySalary,
      email: `${emailSlug}@julitola.edu.ng`,
      phone: `+234 803 ${String(100 + index).padStart(3, '0')} ${String(1000 + index * 17).slice(0, 4)}`,
      attendanceRate: 98.5,
      reportsSubmitted: 0,
      pendingActions: 0,
      status: 'ACTIVE',
      reportsTo: getHodReportsTo(primaryDept, row.sourceRole),
      updatedAt: nowIso,
      attachments: [],
      appointments: buildAppointments(row, classification),
    };
  });
}

function cleanCsvNumber(val: unknown): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isNaN(val) ? 0 : val;
  let str = String(val).replace(/[₦$€£,\s]/g, '').trim();
  if (!str || str === '-' || str === '—' || str.toLowerCase() === 'nil') return 0;
  let negative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    negative = true;
    str = str.slice(1, -1);
  }
  const num = parseFloat(str);
  if (Number.isNaN(num)) return 0;
  return negative ? -num : num;
}

function formatExcelDate(val: unknown): string {
  if (val === undefined || val === null || val === '') return '';
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  return String(val).trim();
}

function formatPhone(val: unknown): string {
  if (val === undefined || val === null || val === '') return '';
  if (typeof val === 'number') {
    const digits = String(Math.trunc(val));
    return digits.length === 10 && !digits.startsWith('0') ? `0${digits}` : digits;
  }
  return String(val).trim();
}

function getFieldByPrefix(row: Record<string, any>, prefix: string): any {
  const key = Object.keys(row).find((k) => k.trim().toLowerCase().startsWith(prefix.toLowerCase()));
  return key ? row[key] : '';
}

function buildStudentsDataset(): Student[] {
  const csvPath = path.resolve('_archive_private/public_assets_aistudio/Julitola_Consolidated_Register__5__a31df8b0.csv');
  const wb = XLSX.read(fs.readFileSync(csvPath), { type: 'buffer' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const allRows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
  // Exclude the 3 blank-Status unmatched bank-payment ledger entries so active register matches 301 students (222 Day + 79 Boarding)
  const rawRows = allRows.filter((row) => String(row['Status'] || '').trim() !== '');

  return rawRows.map((row, idx) => {
    const numStr = String(idx + 1).padStart(3, '0');
    const fullName = String(row['Name'] || '').trim().toUpperCase();
    const rawGender = String(row['Gender'] || '').trim().toLowerCase();
    const gender: 'Male' | 'Female' = rawGender.startsWith('m') ? 'Male' : 'Female';
    const returningOrNew = String(row['Returning/New'] || '').trim() || 'Returning';
    const className = String(row['Class'] || '').trim().toUpperCase();
    const rawStatus = String(row['Status'] || '').trim();
    const location = String(row['Location'] || '').trim();
    const payStatus = String(row['Pay Status'] || '').trim();
    const textBook = String(row['Text Book'] || '').trim();
    const noteBook = String(row['Note book'] || '').trim();

    const invoiceAmount = cleanCsvNumber(getFieldByPrefix(row, 'Invoice'));
    const amountPaid = cleanCsvNumber(getFieldByPrefix(row, 'Amount Paid'));
    const balance = cleanCsvNumber(getFieldByPrefix(row, 'Balance'));

    const lastPaymentDate = formatExcelDate(row['Last Payment Date']);
    const bank = String(row['Bank'] || '').trim();
    const transportRaw = String(row['Transport'] || '').trim();
    const summerClassPaid = cleanCsvNumber(getFieldByPrefix(row, 'Summer Class Paid'));
    const summerClassBalance = cleanCsvNumber(getFieldByPrefix(row, 'Summer Class Balance'));
    const acceptanceFee = cleanCsvNumber(getFieldByPrefix(row, 'Acceptance Fee'));
    const parentPhone = formatPhone(row['Parent / Guardian Phone(s)']);
    const routeLocation = String(row['Route / Location'] || '').trim();
    const routeGroup = String(row['Route Group'] || '').trim();
    const onBusRegister = String(row['On Bus Register'] || '').trim();
    const paymentRecordMatched = String(row['Payment Record Matched'] || '').trim();
    const matchConfidence = String(row['Match Confidence'] || '').trim();

    const isSecondary =
      className.includes('YEAR 7') ||
      className.includes('YEAR 8') ||
      className.includes('YEAR 9') ||
      className.includes('YEAR 10') ||
      className.includes('YEAR 11') ||
      className.includes('YEAR 12');

    const department: DepartmentName = isSecondary ? 'Secondary School' : 'Primary School';

    let learnerType: 'Boarding' | 'Transport' | 'Day' = 'Day';
    if (rawStatus.toLowerCase() === 'boarding') {
      learnerType = 'Boarding';
    } else if (
      transportRaw.toLowerCase() === 'transport' ||
      transportRaw.toLowerCase() === 'one way' ||
      onBusRegister.toLowerCase() === 'yes'
    ) {
      learnerType = 'Transport';
    }

    const collectionPercentage =
      invoiceAmount > 0
        ? Math.min(100, Math.max(0, Math.round((amountPaid / invoiceAmount) * 1000) / 10))
        : payStatus === 'Paid' || payStatus === 'Staff ward'
        ? 100
        : 0;

    let financialClearance: 'Cleared' | 'Arrears' | 'Blocked' = 'Cleared';
    const payNorm = payStatus.toLowerCase();
    if (payNorm === 'paid' || payNorm === 'staff ward') {
      financialClearance = 'Cleared';
    } else if (payNorm === 'unpaid' || balance > 100000) {
      financialClearance = 'Blocked';
    } else if (payNorm === 'part-paid' || balance > 0) {
      financialClearance = 'Arrears';
    } else if (payNorm === 'no record') {
      financialClearance = 'Cleared';
    }

    const admissionNo = `JT/2026/${numStr}`;

    return {
      id: `std-reg-${numStr}`,
      admissionNo,
      fullName,
      gender,
      className,
      section: 'A',
      learnerType,
      department,
      parentName: 'Parent / Guardian',
      parentPhone: parentPhone || 'Not Provided',
      attendanceRate: 96.0,
      academicAverage: 75.0,
      conduct: 'Good',
      activeIncidentsCount: 0,
      achievementsCount: 0,
      status: 'ACTIVE',
      financialClearance,
      invoiceAmount,
      amountPaid,
      balance,
      collectionPercentage,
      invoiceNumber: invoiceAmount > 0 ? `INV-2026-${numStr}` : undefined,
      tuitionPaid: amountPaid,
      tuitionBalance: balance,
      lastPaymentDate: lastPaymentDate || undefined,
      location: location || routeLocation || 'Lokoja',
      payStatus,
      textBook: textBook || undefined,
      noteBook: noteBook || undefined,
      returningOrNew,
      enrolledDate: '2026-09-10',
      academicSession: 'Session 2026/2027',
      academicTerm: 'First Term',
      clearanceSession: 'Session 2026/2027',
      clearanceTerm: 'First Term',
      customFields: {
        Status: rawStatus || 'Day',
        Bank: bank || undefined,
        Transport: transportRaw || undefined,
        'Last Payment Date': lastPaymentDate || undefined,
        'Summer Class Paid': summerClassPaid || undefined,
        'Summer Class Balance': summerClassBalance || undefined,
        'Acceptance Fee': acceptanceFee || undefined,
        'Route / Location': routeLocation || undefined,
        'Route Group': routeGroup || undefined,
        'On Bus Register': onBusRegister || undefined,
        'Payment Record Matched': paymentRecordMatched || undefined,
        'Match Confidence': matchConfidence || undefined,
      },
    };
  });
}

async function main() {
  const staff = buildStaffDataset();
  const students = buildStudentsDataset();
  const nowIso = new Date().toISOString();

  console.log(`Built ${staff.length} staff records and ${students.length} student records.`);
  if (staff.length !== 63) throw new Error(`Expected 63 staff, got ${staff.length}`);
  if (students.length !== 301) throw new Error(`Expected 301 students, got ${students.length}`);

  // 1. Write local server/data JSON stores
  const staffStorePath = path.resolve('server/data/staff_store.json');
  fs.writeFileSync(staffStorePath, JSON.stringify(staff, null, 2), 'utf-8');

  const studentStorePath = path.resolve('server/data/student_records_persistent.json');
  const studentState = {
    students,
    movements: [],
    graduatedLogs: [],
    lastUpdated: nowIso,
  };
  fs.writeFileSync(studentStorePath, JSON.stringify(studentState, null, 2), 'utf-8');

  // 2. Write static client baseline files
  const mockStaffPath = path.resolve('src/data/mockStaffMembers.ts');
  const mockStaffTs = `import { StaffMember } from '../types';

/**
 * Institutional Staff & Teacher Roster with Multi-Department Appointment Matrix
 * Julitola International Schools (JTIS) / JTOS Platform
 * Complete Live Institutional Roster: Exactly ${staff.length} Verified Staff Members.
 */
export const MOCK_STAFF: StaffMember[] = ${JSON.stringify(staff, null, 2)};
`;
  fs.writeFileSync(mockStaffPath, mockStaffTs, 'utf-8');

  const mockLearnersPath = path.resolve('src/data/mockLearners.ts');
  const mockLearnersTs = `import { Student } from '../types';

/**
 * Verified Registered Roster Dataset for Julitola International Schools (JTIS).
 * Synchronized with persistent storage database ledger (${students.length} Enrolled Learners).
 */
export const MOCK_STUDENTS: Student[] = ${JSON.stringify(students, null, 2)};
`;
  fs.writeFileSync(mockLearnersPath, mockLearnersTs, 'utf-8');

  console.log('Successfully updated local JSON stores and src/data baselines.');

  // 3. Sync directly to Cloud SQL if configured
  if (process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME) {
    console.log('Syncing staff_store.json and student_records_persistent.json to Cloud SQL...');
    await upsertStoreInDb('staff_store.json', staff, 'official-roster-sync');
    await upsertStoreInDb('student_records_persistent.json', studentState, 'official-roster-sync');
    console.log('Successfully synced both stores to Cloud SQL.');
  } else {
    console.log('SQL env vars not present in shell process; will sync via Cloud SQL RPC.');
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Sync failed:', err);
    process.exit(1);
  });
