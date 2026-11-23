// Physical Attendance Register and Student Material Distribution Records
// Captured directly from the verified Julitola International Schools official documents (September - October 2026)

export interface PhysicalStaffSignIn {
  sn: number;
  name: string;
  timeIn: string;
  signInStatus: 'Signed' | 'Unsigned' | 'Absent';
  timeOut?: string;
  signOutStatus?: 'Signed' | 'Unsigned';
  remarks?: string;
}

export interface DailyPhysicalRegister {
  date: string;
  title: string;
  totalSigned: number;
  busDutyCount: number;
  lateCount: number;
  entries: PhysicalStaffSignIn[];
}

export interface StudentDistributionEntry {
  sn: number;
  name: string;
  className: string;
  socks?: number;
  shirt?: number;
  trouser?: number;
  skirt?: number;
  gown?: number;
  sportWear?: number;
  interHouseSport?: number;
  ankara?: number;
  cardigan?: number;
  antiBully?: number;
  prepTrouser?: number;
  prepShirt?: number;
  prepGown?: number;
  exerciseBooks?: {
    leaves40?: number;
    leaves60?: number;
    leaves80?: number;
    eNote?: number;
  };
  textbooks?: {
    maths?: boolean;
    english?: boolean;
    history?: boolean;
    french?: boolean;
    biology?: boolean;
    physChem?: boolean;
    engGov?: boolean;
  };
  date?: string;
  signed: boolean;
}

export const PHYSICAL_STAFF_REGISTERS: DailyPhysicalRegister[] = [
  {
    date: '2026-10-02',
    title: 'Attendance Register - 2nd October 2026',
    totalSigned: 33,
    busDutyCount: 2,
    lateCount: 3,
    entries: [
      { sn: 1, name: 'Adeclayo Aderonke', timeIn: '6:35 am', signInStatus: 'Signed', timeOut: '6:48 pm', signOutStatus: 'Signed', remarks: 'Late' },
      { sn: 2, name: 'Okelu Mohammed', timeIn: '6:00 am', signInStatus: 'Signed' },
      { sn: 3, name: 'Onyenobi M. I.', timeIn: '6:50 am', signInStatus: 'Signed' },
      { sn: 4, name: 'Yusuf Jummai', timeIn: '5:00 am', signInStatus: 'Signed' },
      { sn: 5, name: 'Omolaja Dominion', timeIn: '6:50 am', signInStatus: 'Signed' },
      { sn: 6, name: 'Adeoye Blessing', timeIn: '6:50 am', signInStatus: 'Signed' },
      { sn: 7, name: 'Audu Abdulazeez A.', timeIn: '6:52 am', signInStatus: 'Signed' },
      { sn: 8, name: 'Omotola Kehinde', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 9, name: 'Audu Idris', timeIn: '6:57 am', signInStatus: 'Signed' },
      { sn: 10, name: 'Omoniyi Mary', timeIn: '6:57 am', signInStatus: 'Signed' },
      { sn: 11, name: 'Olumorin Folashade', timeIn: '6:57 am', signInStatus: 'Signed' },
      { sn: 12, name: 'Yahaya Ohunene', timeIn: '6:57 am', signInStatus: 'Signed' },
      { sn: 13, name: 'Durowaiye Shola', timeIn: '7:01 am', signInStatus: 'Signed' },
      { sn: 14, name: 'Adeyemi Victoria', timeIn: '7:02 am', signInStatus: 'Signed', timeOut: '5:38 pm', signOutStatus: 'Signed' },
      { sn: 15, name: 'Eniolorunda Peculiar', timeIn: '7:02 am', signInStatus: 'Signed' },
      { sn: 16, name: 'Oyelabi Peter', timeIn: '7:02 am', signInStatus: 'Signed' },
      { sn: 17, name: 'Medulu Deborah', timeIn: '7:03 am', signInStatus: 'Signed' },
      { sn: 18, name: 'Nafiu O. Jimoh', timeIn: '7:08 am', signInStatus: 'Signed' },
      { sn: 19, name: 'Innocent Mercy', timeIn: '7:08 am', signInStatus: 'Signed', remarks: 'Absent / Late' },
      { sn: 20, name: 'Precious B. Abolade', timeIn: '7:10 am', signInStatus: 'Signed', timeOut: '5:00 pm', signOutStatus: 'Signed' },
      { sn: 21, name: 'Shaibu Wisdom', timeIn: '7:12 am', signInStatus: 'Signed', timeOut: '4:13 pm', signOutStatus: 'Signed', remarks: 'Edu / Bus' },
      { sn: 22, name: 'Naomi Sini', timeIn: '7:15 am', signInStatus: 'Signed', timeOut: '4:15 pm', signOutStatus: 'Signed', remarks: 'Satisfactory' },
      { sn: 23, name: 'Olatayo Damilola', timeIn: '7:17 am', signInStatus: 'Signed' },
      { sn: 24, name: 'Mohammed Okehi Sheidu', timeIn: '7:18 am', signInStatus: 'Signed', remarks: 'Satisfactory' },
      { sn: 25, name: 'Ekundayo Oluwaseun', timeIn: '7:20 am', signInStatus: 'Signed', timeOut: '4:00 pm', signOutStatus: 'Signed' },
      { sn: 26, name: 'Festus R. Folashade', timeIn: '7:30 am', signInStatus: 'Signed', timeOut: '4:10 pm', signOutStatus: 'Signed' },
      { sn: 27, name: 'Alade-Michael Blessing', timeIn: '7:30 am', signInStatus: 'Signed' },
      { sn: 28, name: 'Ruth Medayese', timeIn: '7:30 am', signInStatus: 'Signed', timeOut: '4:17 pm', signOutStatus: 'Signed', remarks: 'Satisfactory' },
      { sn: 29, name: 'Femmy Grace', timeIn: '7:30 am', signInStatus: 'Signed', remarks: 'Delayed by the bus' },
      { sn: 30, name: 'Michael Stephen', timeIn: '7:50 am', signInStatus: 'Signed' },
      { sn: 31, name: 'Ahmed Nurudeen', timeIn: '7:30 am', signInStatus: 'Signed' },
      { sn: 32, name: 'Abubakar I. Toluwani', timeIn: '8:30 am', signInStatus: 'Signed', timeOut: '4:08 pm', signOutStatus: 'Signed' },
      { sn: 33, name: 'Adeli O. A.', timeIn: '8:31 am', signInStatus: 'Signed' },
    ],
  },
  {
    date: '2026-09-30',
    title: 'Attendance Register - 30th September 2026',
    totalSigned: 28,
    busDutyCount: 1,
    lateCount: 2,
    entries: [
      { sn: 1, name: 'Yusuf Jummai', timeIn: '5:00 am', signInStatus: 'Signed' },
      { sn: 2, name: 'Adeoye Blessing', timeIn: '6:21 am', signInStatus: 'Signed' },
      { sn: 3, name: 'Audu Abdulazeez A.', timeIn: '6:45 am', signInStatus: 'Signed' },
      { sn: 4, name: 'Omotola Kehinde', timeIn: '6:58 am', signInStatus: 'Signed' },
      { sn: 5, name: 'Audu Idris', timeIn: '6:58 am', signInStatus: 'Signed' },
      { sn: 6, name: 'Yahaya Ohunene', timeIn: '6:58 am', signInStatus: 'Signed' },
      { sn: 7, name: 'Omoniyi Omoniyi', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 8, name: 'Olumorin Folashade', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 9, name: 'Innocent Mercy', timeIn: '7:02 am', signInStatus: 'Signed' },
      { sn: 10, name: 'Festus R. Folashade', timeIn: '7:05 am', signInStatus: 'Signed' },
      { sn: 11, name: 'Onyenobi M. E.', timeIn: '-', signInStatus: 'Unsigned' },
      { sn: 12, name: 'Shaibu Wisdom', timeIn: '7:05 am', signInStatus: 'Signed' },
      { sn: 13, name: 'Ekundayo Oluwaseun', timeIn: '7:10 am', signInStatus: 'Signed', timeOut: '4:00 pm', signOutStatus: 'Signed' },
      { sn: 14, name: 'Adeyemi Victoria', timeIn: '7:11 am', signInStatus: 'Signed' },
      { sn: 15, name: 'Mohammed Okehi Sheidu', timeIn: '7:11 am', signInStatus: 'Signed' },
      { sn: 16, name: 'Nafiu O. Jimoh', timeIn: '7:12 am', signInStatus: 'Signed' },
      { sn: 17, name: 'Medulu Deborah', timeIn: '7:13 am', signInStatus: 'Signed' },
      { sn: 18, name: 'Durowaiye Shola', timeIn: '7:16 am', signInStatus: 'Signed' },
      { sn: 19, name: 'Precious B. Abolade', timeIn: '7:16 am', signInStatus: 'Signed' },
      { sn: 20, name: 'Eniolorunda Peculiar', timeIn: '7:17 am', signInStatus: 'Signed' },
      { sn: 21, name: 'Alade-Michael Blessing', timeIn: '7:17 am', signInStatus: 'Signed' },
      { sn: 22, name: 'Naomi Sini', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 23, name: 'Emmanuel Attah', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 24, name: 'Olatayo Damilola', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 25, name: 'Ahmed Nurudeen', timeIn: '7:22 am', signInStatus: 'Signed' },
      { sn: 26, name: 'Michael Stephen', timeIn: '7:32 am', signInStatus: 'Signed' },
      { sn: 27, name: 'Ruth Medayese', timeIn: '7:33 am', signInStatus: 'Signed' },
      { sn: 28, name: 'Oyelabi Peter', timeIn: '8:21 am', signInStatus: 'Signed', remarks: 'Late' },
    ],
  },
  {
    date: '2026-09-29',
    title: 'Attendance Register - Tuesday 29th September 2026',
    totalSigned: 32,
    busDutyCount: 1,
    lateCount: 3,
    entries: [
      { sn: 1, name: 'Yusuf Jummai', timeIn: '5:00 am', signInStatus: 'Signed' },
      { sn: 2, name: 'Adeoye Blessing', timeIn: '6:30 am', signInStatus: 'Signed' },
      { sn: 3, name: 'Audu Abdulazeez A.', timeIn: '6:40 am', signInStatus: 'Signed' },
      { sn: 4, name: 'Medulu Deborah', timeIn: '6:40 am', signInStatus: 'Signed' },
      { sn: 5, name: 'Audu Idris', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 6, name: 'Omotola Kehinde', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 7, name: 'Yahaya Ohunene', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 8, name: 'Omoniyi Mary', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 9, name: 'Olumorin Folashade', timeIn: '6:55 am', signInStatus: 'Signed' },
      { sn: 10, name: 'Adeyemi Victoria', timeIn: '6:58 am', signInStatus: 'Signed', timeOut: '4:13 pm', signOutStatus: 'Signed' },
      { sn: 11, name: 'Durowaiye Shola', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 12, name: 'Mohammed Okehi Sheidu', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 13, name: 'Precious B. Abolade', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 14, name: 'Festus R. Folashade', timeIn: '7:11 am', signInStatus: 'Signed' },
      { sn: 15, name: 'Onyenobi M. E.', timeIn: '7:16 am', signInStatus: 'Signed' },
      { sn: 16, name: 'Eniolorunda Peculiar', timeIn: '7:16 am', signInStatus: 'Signed' },
      { sn: 17, name: 'Olatayo Damilola', timeIn: '7:16 am', signInStatus: 'Signed' },
      { sn: 18, name: 'Ekundayo Oluwaseun', timeIn: '7:16 am', signInStatus: 'Signed', timeOut: '4:00 pm', signOutStatus: 'Signed' },
      { sn: 19, name: 'Alade-Michael Blessing', timeIn: '7:18 am', signInStatus: 'Signed' },
      { sn: 20, name: 'Shaibu Wisdom', timeIn: '7:18 am', signInStatus: 'Signed' },
      { sn: 21, name: 'Emmanuel Attah', timeIn: '7:19 am', signInStatus: 'Signed' },
      { sn: 22, name: 'Ruth Medayese', timeIn: '7:21 am', signInStatus: 'Signed' },
      { sn: 23, name: 'Naomi Sini', timeIn: '7:24 am', signInStatus: 'Signed', timeOut: '4:00 pm', signOutStatus: 'Signed' },
      { sn: 24, name: 'Ahmed Nurudeen', timeIn: '7:21 am', signInStatus: 'Signed' },
      { sn: 25, name: 'Femmy Grace', timeIn: '7:29 am', signInStatus: 'Signed' },
      { sn: 26, name: 'Nafiu O. Jimoh', timeIn: '7:29 am', signInStatus: 'Signed' },
      { sn: 27, name: 'Michael Stephen', timeIn: '7:50 am', signInStatus: 'Signed' },
      { sn: 28, name: 'Adeli O. A.', timeIn: '7:50 am', signInStatus: 'Signed' },
      { sn: 29, name: 'Fagbemiyo Amos O.', timeIn: '8:31 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 30, name: 'Emmanuel Attah', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 31, name: 'Emmanuel Veronica', timeIn: '8:40 am', signInStatus: 'Signed', remarks: 'Bus Duty' },
      { sn: 32, name: 'Alesagba Helen', timeIn: '9:10 am', signInStatus: 'Signed', remarks: 'Late' },
    ],
  },
  {
    date: '2026-09-25',
    title: 'Attendance Register - 25th September 2026',
    totalSigned: 23,
    busDutyCount: 2,
    lateCount: 4,
    entries: [
      { sn: 1, name: 'Adeyemi Victoria', timeIn: '7:07 am', signInStatus: 'Signed', timeOut: '4:48 pm', signOutStatus: 'Signed' },
      { sn: 2, name: 'Festus R. Folashade', timeIn: '7:08 am', signInStatus: 'Signed' },
      { sn: 3, name: 'Nafiu O. Jimoh', timeIn: '7:10 am', signInStatus: 'Signed' },
      { sn: 4, name: 'Olatayo Damilola', timeIn: '7:11 am', signInStatus: 'Signed' },
      { sn: 5, name: 'Mohammed Okehi Sheidu', timeIn: '7:12 am', signInStatus: 'Signed' },
      { sn: 6, name: 'Audu Idris', timeIn: '7:17 am', signInStatus: 'Signed' },
      { sn: 7, name: 'Precious B. Abolade', timeIn: '7:18 am', signInStatus: 'Signed', timeOut: '5:30 pm', signOutStatus: 'Signed' },
      { sn: 8, name: 'Ekundayo Oluwaseun', timeIn: '7:18 am', signInStatus: 'Signed', timeOut: '4:19 pm', signOutStatus: 'Signed' },
      { sn: 9, name: 'Shaibu Wisdom', timeIn: '7:18 am', signInStatus: 'Signed' },
      { sn: 10, name: 'Femmy Grace', timeIn: '7:18 am', signInStatus: 'Signed' },
      { sn: 11, name: 'Eniolorunda Peculiar', timeIn: '7:18 am', signInStatus: 'Signed' },
      { sn: 12, name: 'Adeli O. A.', timeIn: '7:18 am', signInStatus: 'Signed', remarks: 'Satisfactory' },
      { sn: 13, name: 'Alade-Michael Blessing', timeIn: '7:25 am', signInStatus: 'Signed', timeOut: '4:10 pm', signOutStatus: 'Signed' },
      { sn: 14, name: 'Emmanuel Attah', timeIn: '7:33 am', signInStatus: 'Signed', remarks: 'Faulty Bike' },
      { sn: 15, name: 'Ahmed Nurudeen', timeIn: '7:33 am', signInStatus: 'Signed', remarks: 'Bus Duty' },
      { sn: 16, name: 'Ruth Medayese', timeIn: '7:37 am', signInStatus: 'Signed' },
      { sn: 17, name: 'Michael Stephen', timeIn: '7:42 am', signInStatus: 'Signed' },
      { sn: 18, name: 'Naomi Sini', timeIn: '7:54 am', signInStatus: 'Signed' },
      { sn: 19, name: 'Alesagba Helen', timeIn: '8:11 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 20, name: 'Abubakar I. Toluwani', timeIn: '8:06 am', signInStatus: 'Signed', remarks: 'Bus Duty' },
      { sn: 21, name: 'O. T. Victor', timeIn: '8:30 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 22, name: 'Emmanuel Veronica', timeIn: '8:45 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 23, name: 'Fagbemiyo Amos O.', timeIn: '8:50 am', signInStatus: 'Signed', remarks: 'Late' },
    ],
  },
  {
    date: '2026-09-24',
    title: 'Attendance Register - 24th September 2026',
    totalSigned: 34,
    busDutyCount: 2,
    lateCount: 3,
    entries: [
      { sn: 1, name: 'Festus R. Folashade', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 2, name: 'Yusuf Jummai', timeIn: '5:00 am', signInStatus: 'Signed' },
      { sn: 3, name: 'Omolaja Dominion', timeIn: '5:47 am', signInStatus: 'Signed' },
      { sn: 4, name: 'Adeoye Blessing', timeIn: '5:47 am', signInStatus: 'Signed' },
      { sn: 5, name: 'Audu Abdulazeez A.', timeIn: '6:40 am', signInStatus: 'Signed' },
      { sn: 6, name: 'Medulu Deborah', timeIn: '6:42 am', signInStatus: 'Signed' },
      { sn: 7, name: 'Yahaya Ohunene', timeIn: '6:52 am', signInStatus: 'Signed' },
      { sn: 8, name: 'Mohammed Okehi Sheidu', timeIn: '7:11 am', signInStatus: 'Signed' },
      { sn: 9, name: 'Olumorin Folashade', timeIn: '6:53 am', signInStatus: 'Signed' },
      { sn: 10, name: 'Audu Idris', timeIn: '6:58 am', signInStatus: 'Signed', timeOut: '5:00 pm', signOutStatus: 'Signed' },
      { sn: 11, name: 'Precious B. Abolade', timeIn: '7:00 am', signInStatus: 'Signed' },
      { sn: 12, name: 'Durowaiye Shola', timeIn: '7:00 am', signInStatus: 'Signed' },
      { sn: 13, name: 'Innocent Mercy', timeIn: '7:02 am', signInStatus: 'Signed' },
      { sn: 14, name: 'Adeyemi Victoria', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 15, name: 'Onyenobi M. Enoch', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 16, name: 'Nafiu O. Jimoh', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 17, name: 'Shaibu Wisdom', timeIn: '7:09 am', signInStatus: 'Signed' },
      { sn: 18, name: 'Olatayo Damilola', timeIn: '7:10 am', signInStatus: 'Signed' },
      { sn: 19, name: 'Omotola Kehinde', timeIn: '7:00 am', signInStatus: 'Signed' },
      { sn: 20, name: 'Eniolorunda Peculiar', timeIn: '7:12 am', signInStatus: 'Signed' },
      { sn: 21, name: 'Adeli O. A.', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 22, name: 'Ekundayo Oluwaseun', timeIn: '7:20 am', signInStatus: 'Signed' },
      { sn: 23, name: 'Femmy Grace', timeIn: '7:27 am', signInStatus: 'Signed' },
      { sn: 24, name: 'Ahmed Nurudeen', timeIn: '7:27 am', signInStatus: 'Signed' },
      { sn: 25, name: 'Alade-Michael Blessing', timeIn: '7:27 am', signInStatus: 'Signed' },
      { sn: 26, name: 'Naomi Sini', timeIn: '7:27 am', signInStatus: 'Signed' },
      { sn: 27, name: 'Ruth Medayese', timeIn: '7:27 am', signInStatus: 'Signed' },
      { sn: 28, name: 'Oyelabi Peter', timeIn: '7:39 am', signInStatus: 'Signed' },
      { sn: 29, name: 'Michael Stephen', timeIn: '7:59 am', signInStatus: 'Signed' },
      { sn: 30, name: 'Fagbemiyo Amos O.', timeIn: '8:00 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 31, name: 'Abubakar I. Toluwani', timeIn: '8:01 am', signInStatus: 'Signed', remarks: 'Bus Duty' },
      { sn: 32, name: 'Emmanuel Veronica', timeIn: '8:25 am', signInStatus: 'Signed', remarks: 'Bus Duty' },
      { sn: 33, name: 'Alesagba Helen', timeIn: '9:04 am', signInStatus: 'Signed', remarks: 'Late' },
      { sn: 34, name: 'Emmanuel Attah', timeIn: '9:20 am', signInStatus: 'Signed', remarks: 'Late' },
    ],
  },
];

// Student Distribution Records Summary by Cohort (Structural Layout: Preschool through Year 12)
export const STUDENT_DISTRIBUTION_SUMMARY = [
  { className: 'Preschool', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Nursery 1', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Nursery 2', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Reception', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 1', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 2', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 3', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 4', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 5', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 6', studentCount: 0, socksIssued: 0, uniformsIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 7', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 8', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 9', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 10', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 11', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
  { className: 'Year 12', studentCount: 0, socksIssued: 0, uniformsIssued: 0, cardigansIssued: 0, exerciseBooksIssued: 0 },
];
