import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, './data');
const HEALING_BAY_FILE = path.join(DATA_DIR, 'healing_bay_store.json');

export interface HealingBayVisitRecord {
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

export interface StudentHealthFlagRecord {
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

export interface IncidentReportRecord {
  id: string;
  studentName: string;
  studentId?: string;
  className: string;
  date: string;
  time: string;
  locationOfIncident: string; // Playground, Lab, Hallway, Pitch, etc.
  severity: 'Minor' | 'Moderate' | 'Severe' | 'Critical';
  equipmentInvolved: string;  // e.g. Swing, Goalpost, Glassware, Concrete curb
  incidentDescription: string;
  firstAidAdministered: string;
  reportedByNurse: string;
  supervisorNotified: boolean;
  parentNotified: boolean;
  preventativeRecommendations: string;
  status: 'Logged' | 'Under Investigation' | 'Safety Resolved';
  createdAt: string;
}

export interface MedicationRequisitionRecord {
  id: string;
  code: string;
  itemRequested: string;
  category: 'Oral Medication' | 'First Aid Supplies' | 'Diagnostic Consumables' | 'Topical & Antiseptic' | 'Emergency Equipment';
  quantity: string;
  currentStockLevel: string;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  requestedBy: string; // Nurse name
  requestedDate: string;
  reason: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string; // Mr. Shola Durowaiye or Executive
  approvedAt?: string;
  supervisorNotes?: string;
  createdAt: string;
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

export interface ClinicVitalRecord {
  id: string;
  patientId: string;
  fullName: string;
  section: 'Primary' | 'Secondary' | 'Boarding Hostel';
  bodyTemperature: number; // e.g. 38.5 (°C)
  symptoms: ('Fever' | 'Malaria' | 'Injury' | 'Cough' | 'Gastro' | 'Other')[];
  treatmentAction: string;
  medicationAdministered?: string;
  status: 'Resting in Bay' | 'Discharged to Class' | 'Emergency Referral Required';
  loggedByNurse?: string;
  watTimestamp: string;
  createdAt: string;
  isCrisisAlert?: boolean;
}

export interface MedicalReportRecord {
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

export interface HealingBayState {
  visits: HealingBayVisitRecord[];
  clinicVitals?: ClinicVitalRecord[];
  healthFlags: StudentHealthFlagRecord[];
  incidents: IncidentReportRecord[];
  requisitions: MedicationRequisitionRecord[];
  inventory: ClinicInventoryItem[];
  handoverNotes: NurseHandoverNote[];
  healthAppraisals: HealthAppraisalRecord[];
  immunizations: StudentImmunizationRecord[];
  medicalReports?: MedicalReportRecord[];
  lastUpdated: string;
}

export const INITIAL_CLINIC_VITALS: ClinicVitalRecord[] = [
  {
    id: 'cv-101',
    patientId: 'std-2026-002',
    fullName: 'OLAWALE CHURCHILL',
    section: 'Primary',
    bodyTemperature: 37.4,
    symptoms: ['Cough'],
    treatmentAction: 'Salbutamol inhalation protocol administered via spacer; 30-minute Fowler resting period.',
    medicationAdministered: 'Salbutamol Inhaler (100mcg)',
    status: 'Discharged to Class',
    loggedByNurse: 'James Esther Ifeoluwa',
    watTimestamp: '12-Oct-2026 08:45:00 WAT',
    createdAt: '2026-10-12T07:45:00.000Z',
  },
  {
    id: 'cv-102',
    patientId: 'std-2026-005',
    fullName: 'OLUWATIMILEHIN JESSE',
    section: 'Secondary',
    bodyTemperature: 38.6,
    symptoms: ['Fever', 'Malaria'],
    treatmentAction: 'Tepid sponging administered; oral antipyretic dispensed; vitals monitored in observation cubicle.',
    medicationAdministered: 'Paracetamol Tablets (500mg)',
    status: 'Resting in Bay',
    loggedByNurse: 'Suleiman Queen Esther',
    watTimestamp: '12-Oct-2026 09:50:00 WAT',
    createdAt: '2026-10-12T08:50:00.000Z',
  },
];

export const INITIAL_HEALTH_FLAGS: StudentHealthFlagRecord[] = [
  {
    id: 'flag-001',
    studentId: 'std-2026-001',
    studentName: 'ADAMU MARYAM',
    admissionNo: 'JT/2026/875',
    className: 'Year 10',
    conditionType: 'Allergy',
    conditionName: 'Severe Peanut & Nut Allergy (Anaphylactic Risk)',
    severity: 'CRITICAL',
    emergencyProtocol: 'Administer EpiPen 0.3mg IM immediately into anterolateral thigh. Call parent + supervisor Mr. Shola Durowaiye. Do NOT leave student unattended.',
    parentContact: '+234 807 103 324',
    active: true,
    flaggedDate: '2026-09-15',
    flaggedBy: 'James Esther Ifeoluwa',
  },
  {
    id: 'flag-002',
    studentId: 'std-2026-002',
    studentName: 'OLAWALE CHURCHILL',
    admissionNo: 'JT/2026/365',
    className: 'Year 5',
    conditionType: 'Chronic Condition',
    conditionName: 'Exercise-Induced Bronchial Asthma',
    severity: 'HIGH',
    emergencyProtocol: 'Administer Salbutamol Inhaler (2 puffs via spacer) kept in Sick Bay Locker #4. Ensure upright sitting posture and slow diaphragmatic breathing.',
    parentContact: '+234 807 121 052',
    active: true,
    flaggedDate: '2026-09-18',
    flaggedBy: 'Suleiman Queen Esther',
  },
  {
    id: 'flag-003',
    studentId: 'std-2026-005',
    studentName: 'OLUWATIMILEHIN JESSE',
    admissionNo: 'JT/2026/549',
    className: 'Year 8',
    conditionType: 'Allergy',
    conditionName: 'Penicillin & Amoxicillin Hypersensitivity',
    severity: 'CRITICAL',
    emergencyProtocol: 'DO NOT administer any penicillin derivative antibiotics. Note on all clinical referral forms.',
    parentContact: '+234 814 119 667',
    active: true,
    flaggedDate: '2026-09-22',
    flaggedBy: 'Yusuf Blessing Adomu',
  },
  {
    id: 'flag-004',
    studentId: 'std-2026-006',
    studentName: 'ABU-SAEED ABDULRAUF',
    admissionNo: 'JT/2026/383',
    className: 'Year 11',
    conditionType: 'Chronic Condition',
    conditionName: 'Sickle Cell Disease (HbSS - Hydration Watch)',
    severity: 'HIGH',
    emergencyProtocol: 'Provide warm oral fluids (ORS / warm water), resting in Sick Bay. Monitor SpO2 and body temperature for vaso-occlusive crisis. Avoid cold baths.',
    parentContact: '+234 802 113 573',
    active: true,
    flaggedDate: '2026-09-25',
    flaggedBy: 'James Esther Ifeoluwa',
  },
  {
    id: 'flag-005',
    studentId: 'std-2026-007',
    studentName: 'ABDULLAHI AWWAL',
    admissionNo: 'JT/2026/364',
    className: 'Year 3',
    conditionType: 'Allergy',
    conditionName: 'Severe Bee/Wasp Venom Sting Allergy',
    severity: 'CRITICAL',
    emergencyProtocol: 'Scrape stinger off, apply ice pack. If hives or wheezing appear, administer pediatric antihistamine and prepare EpiPen Jr. Notify parents immediately.',
    parentContact: '+234 805 116 066',
    active: true,
    flaggedDate: '2026-10-02',
    flaggedBy: 'Suleiman Queen Esther',
  },
  {
    id: 'flag-006',
    studentId: 'std-2026-003',
    studentName: 'ISAH BALA HIKMAT',
    admissionNo: 'JT/2026/653',
    className: 'Pre-Nursery',
    conditionType: 'Allergy',
    conditionName: 'Severe Chalk Dust & Airborne Allergen Hypersensitivity',
    severity: 'CRITICAL',
    emergencyProtocol: 'Immediate isolation from chalk dust environments. Move to clean air bay. Administer pediatric saline rinse / prescribed antihistamine. Flash emergency allergy protocol and notify parents Dr. Bala Isah (+234 802 334 7788) immediately.',
    parentContact: '+234 802 334 7788',
    active: true,
    flaggedDate: '2026-09-28',
    flaggedBy: 'James Esther Ifeoluwa',
  },
  {
    id: 'flag-007',
    studentId: 'std-2026-013',
    studentName: 'GABRIEL-EDONOGWU JOSHUA',
    admissionNo: 'JT/2026/749',
    className: 'Year 9',
    conditionType: 'Allergy',
    conditionName: 'Severe Shellfish & Nut Allergy',
    severity: 'CRITICAL',
    emergencyProtocol: 'Administer EpiPen 0.3mg immediately into thigh. Contact nurse and parent immediately.',
    parentContact: '+234 803 712 4455',
    active: true,
    flaggedDate: '2026-09-20',
    flaggedBy: 'James Esther Ifeoluwa',
  },
  {
    id: 'flag-008',
    studentId: 'std-2026-014',
    studentName: 'ALABI JOHANNA',
    admissionNo: 'JT/2026/757',
    className: 'Year 4',
    conditionType: 'Dietary Alert',
    conditionName: 'Lactose Intolerance & Dairy Sensitivity',
    severity: 'MODERATE',
    emergencyProtocol: 'Strict dairy exclusion from student dining meals. Provide lactose-free alternatives.',
    parentContact: '+234 802 984 6622',
    active: true,
    flaggedDate: '2026-09-22',
    flaggedBy: 'Suleiman Queen Esther',
  },
  {
    id: 'flag-009',
    studentId: 'std-2026-004',
    studentName: 'ARUA KAMSY',
    admissionNo: 'JT/2026/609',
    className: 'Year 5',
    conditionType: 'Allergy',
    conditionName: 'Seasonal Grass Pollen & Dust Allergy',
    severity: 'MODERATE',
    emergencyProtocol: 'Rinse eyes with saline, allow rest in air-conditioned bay, notify class teacher.',
    parentContact: '+234 805 667 8899',
    active: true,
    flaggedDate: '2026-09-24',
    flaggedBy: 'Yusuf Blessing Adomu',
  },
];

export const INITIAL_VISITS: HealingBayVisitRecord[] = [
  {
    id: 'hb-v-101',
    studentId: 'std-2026-002',
    studentName: 'OLAWALE CHURCHILL',
    admissionNo: 'JT/2026/365',
    className: 'Year 5',
    nurseOnDuty: 'James Esther Ifeoluwa',
    nurseId: 'usr-nurse-esther',
    date: '2026-10-09',
    timeIn: '08:35 AM',
    timeOut: '09:20 AM',
    vitals: {
      temperature: '36.8 °C',
      bp: '105/68 mmHg',
      pulse: '84 bpm',
    },
    symptoms: 'Mild shortness of breath and wheezing post-PE running drill on the sports field.',
    actionTaken: 'Consulted active Asthma Health Flag. Administered 2 puffs of prescribed Salbutamol inhaler via spacer. Supervised resting in Fowler position for 40 minutes until chest cleared.',
    isolationCheck: false,
    status: 'Discharged',
    notes: 'Chest clear upon auscultation, SpO2 99%. Returned to class with PE teacher notified to limit strenuous endurance drills today.',
    parentContacted: true,
    createdAt: '2026-10-09T08:35:00.000Z',
  },
  {
    id: 'hb-v-102',
    studentId: 'std-2026-011',
    studentName: 'IBRAHIM HASSAN',
    admissionNo: 'JT/2026/011',
    className: 'Year 7',
    nurseOnDuty: 'Suleiman Queen Esther',
    nurseId: 'usr-nurse-queen',
    date: '2026-10-09',
    timeIn: '09:50 AM',
    timeOut: undefined,
    vitals: {
      temperature: '38.9 °C',
      bp: '110/72 mmHg',
      pulse: '102 bpm',
    },
    symptoms: 'High febrile spike (38.9°C), chills, productive cough, conjunctival redness, and profuse rhinorrhea.',
    actionTaken: 'Flagged for contagious symptoms. Held in Healing Bay Isolation Cubicle #1 with mask. Administered oral Paracetamol syrup 15ml and tepid sponge bath.',
    isolationCheck: true,
    isolationReason: 'High persistent fever with contagious upper respiratory infection symptoms. Kept in isolated bay pending parent pickup.',
    status: 'Isolated',
    notes: 'Parent contacted at 10:05 AM for urgent pickup and pediatric clinic referral. Student resting comfortably with nurse monitoring vitals every 20 minutes.',
    parentContacted: true,
    createdAt: '2026-10-09T09:50:00.000Z',
  },
  {
    id: 'hb-v-103',
    studentId: 'std-2026-003',
    studentName: 'ISAH BALA HIKMAT',
    admissionNo: 'JT/2026/653',
    className: 'Pre-Nursery',
    nurseOnDuty: 'Yusuf Blessing Adomu',
    nurseId: 'usr-nurse-blessing',
    date: '2026-10-08',
    timeIn: '11:15 AM',
    timeOut: '11:55 AM',
    vitals: {
      temperature: '36.7 °C',
      bp: '108/70 mmHg',
      pulse: '76 bpm',
    },
    symptoms: 'Mild fronto-temporal tension headache and slight dizziness following outdoor sports practice in hot sun.',
    actionTaken: 'Rehydrated with 500ml oral electrolyte solution (ORS). Supervised 35 minutes rest in dimly lit observation room. Cold compress placed on forehead.',
    isolationCheck: false,
    status: 'Discharged',
    notes: 'Student recovered fully without analgesics. Advised on adequate hydration during afternoon sports drills.',
    parentContacted: false,
    createdAt: '2026-10-08T11:15:00.000Z',
  },
  {
    id: 'hb-v-104',
    studentId: 'std-2026-004',
    studentName: 'ARUA KAMSY',
    admissionNo: 'JT/2026/609',
    className: 'Year 5',
    nurseOnDuty: 'James Esther Ifeoluwa',
    nurseId: 'usr-nurse-esther',
    date: '2026-10-07',
    timeIn: '10:10 AM',
    timeOut: '10:45 AM',
    vitals: {
      temperature: '36.9 °C',
      bp: '102/65 mmHg',
      pulse: '80 bpm',
    },
    symptoms: 'Nasal congestion and watery eyes during art craft session involving glitter and paper dust.',
    actionTaken: 'Facial rinse with warm water, administered prescribed cetirizine syrup 5ml. Monitored for 30 minutes in quiet room.',
    isolationCheck: false,
    status: 'Discharged',
    notes: 'Congestion cleared, student returned to class with protective mask.',
    parentContacted: true,
    createdAt: '2026-10-07T10:10:00.000Z',
  },
  {
    id: 'hb-v-105',
    studentId: 'std-2026-012',
    studentName: 'OLATUNJI SAMUEL',
    admissionNo: 'JT/2026/012',
    className: 'Year 4',
    nurseOnDuty: 'Yusuf Blessing Adomu',
    nurseId: 'usr-nurse-blessing',
    date: '2026-10-09',
    timeIn: '10:45 AM',
    timeOut: '11:15 AM',
    vitals: {
      temperature: '36.6 °C',
      bp: '100/65 mmHg',
      pulse: '76 bpm',
    },
    symptoms: 'Superficial skin abrasion on right knee and forearm from playground slip.',
    actionTaken: 'Wound irrigation with normal saline, antiseptic dressing with povidone iodine, sterile gauze applied.',
    isolationCheck: false,
    status: 'Discharged',
    notes: 'Tetanus immunization confirmed up to date. Advised to keep dressing dry during school hours.',
    parentContacted: false,
    createdAt: '2026-10-09T10:45:00.000Z',
  },
  {
    id: 'hb-v-106',
    studentId: 'std-2026-001',
    studentName: 'ADAMU MARYAM',
    admissionNo: 'JT/2026/875',
    className: 'Year 10',
    nurseOnDuty: 'James Esther Ifeoluwa',
    nurseId: 'usr-nurse-esther',
    date: '2026-10-08',
    timeIn: '01:15 PM',
    timeOut: '02:00 PM',
    vitals: {
      temperature: '36.9 °C',
      bp: '112/74 mmHg',
      pulse: '80 bpm',
    },
    symptoms: 'Mild tension headache, ocular strain after afternoon computer studies practical session.',
    actionTaken: 'Oral rehydration (500ml water), rest in quiet observation room for 30 minutes. Headache relieved without medication.',
    isolationCheck: false,
    status: 'Discharged',
    notes: 'High-visibility allergy flag noted on file (Peanut Anaphylaxis); no allergen exposure detected.',
    parentContacted: false,
    createdAt: '2026-10-08T13:15:00.000Z',
  },
];

export const INITIAL_INCIDENTS: IncidentReportRecord[] = [
  {
    id: 'inc-med-201',
    studentName: 'DANLADI VICTOR',
    studentId: 'std-2026-008',
    className: 'Year 6',
    date: '2026-10-08',
    time: '11:20 AM',
    locationOfIncident: 'Primary Playground Jungle Gym Area',
    severity: 'Moderate',
    equipmentInvolved: 'Metal Climbing Monkey Bars',
    incidentDescription: 'Pupil slipped from the top rung of monkey bars during morning break while attempting to skip two rungs. Landed on cushioned wood-chip turf on left forearm.',
    firstAidAdministered: 'Immobilized left arm with sling, applied cold compress, assessed neurovascular status (cap refill < 2s, radial pulse present). No open fracture.',
    reportedByNurse: 'Suleiman Queen Esther',
    supervisorNotified: true,
    parentNotified: true,
    preventativeRecommendations: 'Recommend school facilities install additional non-slip rubber grip coatings on monkey bar rungs and schedule PE prefect supervision during break times.',
    status: 'Safety Resolved',
    createdAt: '2026-10-08T11:25:00.000Z',
  },
  {
    id: 'inc-med-202',
    studentName: 'GARBA MARYAM',
    studentId: 'std-2026-009',
    className: 'Year 9',
    date: '2026-10-07',
    time: '02:40 PM',
    locationOfIncident: 'Secondary Football Pitch West Goal Area',
    severity: 'Minor',
    equipmentInvolved: 'Football Pitch Goalpost Ground Peg',
    incidentDescription: 'During inter-house football practice, tripped over slightly exposed metal anchor peg near side netting, sustaining a minor shin scrape.',
    firstAidAdministered: 'Cleaned with antiseptic wash, sterile dressing with tubular bandage.',
    reportedByNurse: 'James Esther Ifeoluwa',
    supervisorNotified: true,
    parentNotified: true,
    preventativeRecommendations: 'Immediate inspection logged for sports groundskeeper to hammer anchor pegs flush into the turf and wrap perimeter anchors in foam padding.',
    status: 'Safety Resolved',
    createdAt: '2026-10-07T14:45:00.000Z',
  },
  {
    id: 'inc-med-203',
    studentName: 'YAKUBU BILAL',
    studentId: 'std-2026-010',
    className: 'Year 3',
    date: '2026-10-09',
    time: '10:15 AM',
    locationOfIncident: 'Early Primary Outdoor Play Area',
    severity: 'Minor',
    equipmentInvolved: 'Fiberglass Spiral Slide Steps',
    incidentDescription: 'Pupil collided with another pupil while climbing slide stairs, sustaining a small cut on lower lip.',
    firstAidAdministered: 'Direct pressure with sterile gauze, cold compress to reduce lip edema.',
    reportedByNurse: 'Yusuf Blessing Adomu',
    supervisorNotified: true,
    parentNotified: true,
    preventativeRecommendations: 'Duty teacher to enforce one-way ascending rule on playground slide access.',
    status: 'Logged',
    createdAt: '2026-10-09T10:20:00.000Z',
  },
];

export const INITIAL_REQUISITIONS: MedicationRequisitionRecord[] = [
  {
    id: 'req-med-301',
    code: 'MED-REQ-2026-001',
    itemRequested: 'Paracetamol Pediatric Syrup 120mg/5ml (100ml bottles)',
    category: 'Oral Medication',
    quantity: '12 Bottles',
    currentStockLevel: '1 Bottle remaining',
    urgency: 'HIGH',
    requestedBy: 'James Esther Ifeoluwa',
    requestedDate: '2026-10-08',
    reason: 'Critical antipyretic consumable for treating fever spikes during term changeover. Current stock depleted to 1 bottle.',
    approvalStatus: 'Approved',
    approvedBy: 'Mr. Shola Durowaiye',
    approvedAt: '2026-10-08T15:30:00.000Z',
    supervisorNotes: 'Approved for urgent procurement. Coordinate with bursary store for immediate supply.',
    createdAt: '2026-10-08T10:15:00.000Z',
  },
  {
    id: 'req-med-302',
    code: 'MED-REQ-2026-002',
    itemRequested: 'Salbutamol Inhalers 100mcg & Volumatic Spacers',
    category: 'Emergency Equipment',
    quantity: '4 Inhalers + 3 Spacers',
    currentStockLevel: '0 spare in backup locker',
    urgency: 'CRITICAL',
    requestedBy: 'Suleiman Queen Esther',
    requestedDate: '2026-10-09',
    reason: 'Emergency asthma backup stock required for designated students with chronic bronchial asthma flags on campus.',
    approvalStatus: 'Pending',
    approvedBy: undefined,
    approvedAt: undefined,
    supervisorNotes: 'Awaiting review and sign-off by Supervisor Mr. Shola Durowaiye.',
    createdAt: '2026-10-09T08:50:00.000Z',
  },
  {
    id: 'req-med-303',
    code: 'MED-REQ-2026-003',
    itemRequested: 'Sterile Conforming Bandages (7.5cm x 4m) & Micropore Tape',
    category: 'First Aid Supplies',
    quantity: '25 Rolls Bandages, 10 Rolls Tape',
    currentStockLevel: '3 rolls remaining',
    urgency: 'MEDIUM',
    requestedBy: 'Yusuf Blessing Adomu',
    requestedDate: '2026-10-09',
    reason: 'High consumption due to playground athletic abrasions and sports day preparation.',
    approvalStatus: 'Pending',
    approvedBy: undefined,
    approvedAt: undefined,
    supervisorNotes: 'Awaiting review and sign-off by Supervisor Mr. Shola Durowaiye.',
    createdAt: '2026-10-09T09:10:00.000Z',
  },
  {
    id: 'req-med-304',
    code: 'MED-REQ-2026-004',
    itemRequested: 'Digital Non-Contact Infrared Thermometers (Medical Grade)',
    category: 'Diagnostic Consumables',
    quantity: '3 Units',
    currentStockLevel: '1 functional, 1 erratic sensor',
    urgency: 'HIGH',
    requestedBy: 'James Esther Ifeoluwa',
    requestedDate: '2026-10-09',
    reason: 'Required for fast entrance screening and accurate temperature check in isolation rooms.',
    approvalStatus: 'Pending',
    approvedBy: undefined,
    approvedAt: undefined,
    supervisorNotes: 'Awaiting review and sign-off by Supervisor Mr. Shola Durowaiye.',
    createdAt: '2026-10-09T10:00:00.000Z',
  },
];

export const INITIAL_INVENTORY: ClinicInventoryItem[] = [
  {
    id: 'inv-001',
    name: 'Paracetamol Pediatric Syrup (120mg/5ml)',
    category: 'Oral Medication',
    currentStock: 2,
    unit: 'Bottles',
    minimumThreshold: 8,
    expiryDate: '2027-03-31',
    status: 'Low Stock',
    location: 'Drug Cabinet A · Shelf 1',
  },
  {
    id: 'inv-002',
    name: 'Paracetamol Tablets (500mg BP)',
    category: 'Oral Medication',
    currentStock: 18,
    unit: 'Blister Packs (10s)',
    minimumThreshold: 10,
    expiryDate: '2027-08-30',
    status: 'Adequate',
    location: 'Drug Cabinet A · Shelf 1',
  },
  {
    id: 'inv-003',
    name: 'Povidone Iodine Antiseptic Solution (10%)',
    category: 'Antiseptics',
    currentStock: 1,
    unit: '500ml Bottles',
    minimumThreshold: 4,
    expiryDate: '2026-11-15',
    status: 'Expiring Soon',
    location: 'Wound Dressing Tray #2',
  },
  {
    id: 'inv-004',
    name: 'Chlorhexidine / Cetrimide (Savlon Antiseptic)',
    category: 'Antiseptics',
    currentStock: 3,
    unit: '500ml Bottles',
    minimumThreshold: 5,
    expiryDate: '2027-05-31',
    status: 'Low Stock',
    location: 'Wound Dressing Tray #1',
  },
  {
    id: 'inv-005',
    name: 'Salbutamol Inhaler (100mcg CFC-Free)',
    category: 'Emergency Inhalers',
    currentStock: 1,
    unit: 'Inhalers',
    minimumThreshold: 4,
    expiryDate: '2027-01-31',
    status: 'Critical Depleted',
    location: 'Emergency Resuscitation Tray',
  },
  {
    id: 'inv-006',
    name: 'Volumatic Pediatric Spacers with Mask',
    category: 'Emergency Inhalers',
    currentStock: 2,
    unit: 'Spacers',
    minimumThreshold: 4,
    expiryDate: '2029-12-31',
    status: 'Low Stock',
    location: 'Emergency Resuscitation Tray',
  },
  {
    id: 'inv-007',
    name: 'Sterile Conforming Elastic Bandages (7.5cm)',
    category: 'Bandages & Dressings',
    currentStock: 4,
    unit: 'Rolls',
    minimumThreshold: 15,
    expiryDate: '2028-06-30',
    status: 'Low Stock',
    location: 'Trauma & Fracture Kit',
  },
  {
    id: 'inv-008',
    name: 'Sterile Gauze Swabs 8-Ply (10cm x 10cm)',
    category: 'Bandages & Dressings',
    currentStock: 40,
    unit: 'Pouches',
    minimumThreshold: 20,
    expiryDate: '2028-09-30',
    status: 'Adequate',
    location: 'Central Dressings Shelf',
  },
  {
    id: 'inv-009',
    name: 'Oral Rehydration Salts (WHO Formula)',
    category: 'Oral Medication',
    currentStock: 28,
    unit: 'Sachets',
    minimumThreshold: 15,
    expiryDate: '2027-06-30',
    status: 'Adequate',
    location: 'Hydration Station Box',
  },
  {
    id: 'inv-010',
    name: 'Hydrocortisone 1% Topical Anti-itch Cream',
    category: 'Topical Creams',
    currentStock: 2,
    unit: 'Tubes',
    minimumThreshold: 5,
    expiryDate: '2026-12-20',
    status: 'Expiring Soon',
    location: 'Allergy Emergency Locker',
  },
];

export const INITIAL_HANDOVER_NOTES: NurseHandoverNote[] = [
  {
    id: 'note-001',
    date: '2026-10-09',
    shift: 'Morning (07:00 - 13:00)',
    nurseName: 'James Esther Ifeoluwa',
    dutyNurseId: 'usr-nurse-esther',
    note: 'IBRAHIM HASSAN (Year 7) is currently resting in Isolation Cubicle #1 with febrile spike (38.9°C). Parent contacted for pickup at 11:30 AM. Paracetamol administered at 09:50 AM. Recheck temperature every 20 minutes.',
    pinned: true,
    priority: 'CRITICAL',
    createdAt: '2026-10-09T10:15:00.000Z',
  },
  {
    id: 'note-002',
    date: '2026-10-09',
    shift: 'Morning (07:00 - 13:00)',
    nurseName: 'Suleiman Queen Esther',
    dutyNurseId: 'usr-nurse-queen',
    note: 'OLAWALE CHURCHILL (Year 5) had post-PE bronchospasm this morning. Salbutamol administered via spacer; cleared SpO2 99%. PE teacher instructed to excuse her from long-distance track events for the rest of today.',
    pinned: true,
    priority: 'HIGH',
    createdAt: '2026-10-09T09:30:00.000Z',
  },
  {
    id: 'note-003',
    date: '2026-10-08',
    shift: 'Afternoon (13:00 - 18:00)',
    nurseName: 'Yusuf Blessing Adomu',
    dutyNurseId: 'usr-nurse-blessing',
    note: 'First aid kit #3 restocked for secondary sports pitch. Reminder: Salbutamol backup in Locker #4 is critically low (1 inhaler left); requisition MED-REQ-2026-002 submitted to Mr. Shola Durowaiye.',
    pinned: false,
    priority: 'ROUTINE',
    createdAt: '2026-10-08T16:00:00.000Z',
  },
];

export const INITIAL_APPRAISALS: HealthAppraisalRecord[] = [
  {
    id: 'app-001',
    studentId: 'std-2026-001',
    studentName: 'ADAMU MARYAM',
    admissionNo: 'JT/2026/875',
    className: 'Year 10',
    date: '2026-09-24',
    heightCm: 162,
    weightKg: 52,
    bmi: 19.8,
    bmiCategory: 'Normal',
    visionLeft: '6/6',
    visionRight: '6/6',
    postureHearingRemarks: 'Normal spinal curvature, auditory acuity intact.',
    screenedByNurse: 'James Esther Ifeoluwa',
    notes: 'Healthy vitals baseline for Term 1.',
    createdAt: '2026-09-24T10:00:00.000Z',
  },
  {
    id: 'app-002',
    studentId: 'std-2026-002',
    studentName: 'OLAWALE CHURCHILL',
    admissionNo: 'JT/2026/365',
    className: 'Year 5',
    date: '2026-09-25',
    heightCm: 138,
    weightKg: 31,
    bmi: 16.3,
    bmiCategory: 'Normal',
    visionLeft: '6/6',
    visionRight: '6/9',
    postureHearingRemarks: 'Mild refractive squint right eye noted; recommended optometrist review.',
    screenedByNurse: 'Suleiman Queen Esther',
    notes: 'Known asthma case; inhaler protocol verified in bag.',
    createdAt: '2026-09-25T11:00:00.000Z',
  },
  {
    id: 'app-003',
    studentId: 'std-2026-003',
    studentName: 'ISAH BALA HIKMAT',
    admissionNo: 'JT/2026/653',
    className: 'Pre-Nursery',
    date: '2026-09-26',
    heightCm: 154,
    weightKg: 46,
    bmi: 19.4,
    bmiCategory: 'Normal',
    visionLeft: '6/6',
    visionRight: '6/6',
    postureHearingRemarks: 'Erect posture, clear bilateral tympanic membranes.',
    screenedByNurse: 'Yusuf Blessing Adomu',
    notes: 'Routine health appraisal completed successfully.',
    createdAt: '2026-09-26T09:30:00.000Z',
  },
  {
    id: 'app-004',
    studentId: 'std-2026-004',
    studentName: 'ARUA KAMSY',
    admissionNo: 'JT/2026/609',
    className: 'Year 5',
    date: '2026-09-25',
    heightCm: 135,
    weightKg: 29,
    bmi: 15.9,
    bmiCategory: 'Normal',
    visionLeft: '6/6',
    visionRight: '6/6',
    postureHearingRemarks: 'Good dental hygiene, hearing screen passed.',
    screenedByNurse: 'James Esther Ifeoluwa',
    notes: 'No chronic cardiovascular issues detected.',
    createdAt: '2026-09-25T11:20:00.000Z',
  },
];

export const INITIAL_IMMUNIZATIONS: StudentImmunizationRecord[] = [
  {
    id: 'imm-001',
    studentId: 'std-2026-001',
    studentName: 'ADAMU MARYAM',
    admissionNo: 'JT/2026/875',
    className: 'Year 10',
    vaccines: {
      bcg: true,
      opvPolio: true,
      pentavalent: true,
      measles: true,
      yellowFever: true,
      meningococcal: true,
      tetanusToxoid: true,
    },
    verificationStatus: 'Fully Verified',
    lastUpdatedDate: '2026-09-15',
    verifiedByNurse: 'James Esther Ifeoluwa',
    remarks: 'Official immunization card sighted and verified on file.',
  },
  {
    id: 'imm-002',
    studentId: 'std-2026-002',
    studentName: 'OLAWALE CHURCHILL',
    admissionNo: 'JT/2026/365',
    className: 'Year 5',
    vaccines: {
      bcg: true,
      opvPolio: true,
      pentavalent: true,
      measles: true,
      yellowFever: true,
      meningococcal: true,
      tetanusToxoid: true,
    },
    verificationStatus: 'Fully Verified',
    lastUpdatedDate: '2026-09-18',
    verifiedByNurse: 'Suleiman Queen Esther',
    remarks: 'Routine primary immunization certified.',
  },
  {
    id: 'imm-003',
    studentId: 'std-2026-003',
    studentName: 'ISAH BALA HIKMAT',
    admissionNo: 'JT/2026/653',
    className: 'Pre-Nursery',
    vaccines: {
      bcg: true,
      opvPolio: true,
      pentavalent: true,
      measles: true,
      yellowFever: true,
      meningococcal: true,
      tetanusToxoid: true,
    },
    verificationStatus: 'Fully Verified',
    lastUpdatedDate: '2026-09-20',
    verifiedByNurse: 'Yusuf Blessing Adomu',
    remarks: 'Yellow card and tetanus booster confirmed.',
  },
  {
    id: 'imm-004',
    studentId: 'std-2026-004',
    studentName: 'ARUA KAMSY',
    admissionNo: 'JT/2026/609',
    className: 'Year 5',
    vaccines: {
      bcg: true,
      opvPolio: true,
      pentavalent: true,
      measles: true,
      yellowFever: true,
      meningococcal: false,
      tetanusToxoid: true,
    },
    verificationStatus: 'Partially Verified',
    lastUpdatedDate: '2026-09-21',
    verifiedByNurse: 'James Esther Ifeoluwa',
    remarks: 'Meningococcal booster pending hospital verification card.',
  },
];

export function readHealingBayState(): HealingBayState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(HEALING_BAY_FILE)) {
      const initialState: HealingBayState = {
        visits: [],
        clinicVitals: [],
        healthFlags: [],
        incidents: [],
        requisitions: [],
        inventory: [],
        handoverNotes: [],
        healthAppraisals: [],
        immunizations: [],
        medicalReports: [],
        lastUpdated: new Date().toISOString(),
      };
      fs.writeFileSync(HEALING_BAY_FILE, JSON.stringify(initialState, null, 2), 'utf-8');
      return initialState;
    }
    const raw = fs.readFileSync(HEALING_BAY_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      clinicVitals: Array.isArray(parsed.clinicVitals) ? parsed.clinicVitals : [],
      healthFlags: Array.isArray(parsed.healthFlags) ? parsed.healthFlags : [],
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
      requisitions: Array.isArray(parsed.requisitions) ? parsed.requisitions : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      handoverNotes: Array.isArray(parsed.handoverNotes) ? parsed.handoverNotes : [],
      healthAppraisals: Array.isArray(parsed.healthAppraisals) ? parsed.healthAppraisals : [],
      immunizations: Array.isArray(parsed.immunizations) ? parsed.immunizations : [],
      medicalReports: Array.isArray(parsed.medicalReports) ? parsed.medicalReports : [],
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error reading healing bay state file:', err);
    return {
      visits: [],
      clinicVitals: [],
      healthFlags: [],
      incidents: [],
      requisitions: [],
      inventory: [],
      handoverNotes: [],
      healthAppraisals: [],
      immunizations: [],
      medicalReports: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}

export function writeHealingBayState(partial: Partial<HealingBayState>): HealingBayState {
  const current = readHealingBayState();
  const next: HealingBayState = {
    visits: partial.visits !== undefined ? partial.visits : current.visits,
    clinicVitals: partial.clinicVitals !== undefined ? partial.clinicVitals : (current.clinicVitals || []),
    healthFlags: partial.healthFlags !== undefined ? partial.healthFlags : current.healthFlags,
    incidents: partial.incidents !== undefined ? partial.incidents : current.incidents,
    requisitions: partial.requisitions !== undefined ? partial.requisitions : current.requisitions,
    inventory: partial.inventory !== undefined ? partial.inventory : current.inventory,
    handoverNotes: partial.handoverNotes !== undefined ? partial.handoverNotes : current.handoverNotes,
    healthAppraisals: partial.healthAppraisals !== undefined ? partial.healthAppraisals : current.healthAppraisals,
    immunizations: partial.immunizations !== undefined ? partial.immunizations : current.immunizations,
    medicalReports: partial.medicalReports !== undefined ? partial.medicalReports : (current.medicalReports || []),
    lastUpdated: new Date().toISOString(),
  };
  fs.writeFileSync(HEALING_BAY_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export function readClinicVitals(): ClinicVitalRecord[] {
  const state = readHealingBayState();
  return state.clinicVitals || [];
}

export function appendClinicVital(record: ClinicVitalRecord): ClinicVitalRecord[] {
  const current = readHealingBayState();
  const vitals = [record, ...(current.clinicVitals || [])];
  writeHealingBayState({ clinicVitals: vitals });
  return vitals;
}

export function deleteHealthFlagRecord(id: string): boolean {
  const current = readHealingBayState();
  const initialLen = current.healthFlags.length;
  const filtered = current.healthFlags.filter((f) => f.id !== id);
  if (filtered.length !== initialLen) {
    writeHealingBayState({ healthFlags: filtered });
    return true;
  }
  return false;
}

export function deleteVisitRecord(id: string): boolean {
  const current = readHealingBayState();
  const initialLen = current.visits.length;
  const filtered = current.visits.filter((v) => v.id !== id);
  if (filtered.length !== initialLen) {
    writeHealingBayState({ visits: filtered });
    return true;
  }
  return false;
}

export function deleteIncidentRecord(id: string): boolean {
  const current = readHealingBayState();
  const initialLen = current.incidents.length;
  const filtered = current.incidents.filter((inc) => inc.id !== id);
  if (filtered.length !== initialLen) {
    writeHealingBayState({ incidents: filtered });
    return true;
  }
  return false;
}

export function deleteRequisitionRecord(id: string): boolean {
  const current = readHealingBayState();
  const initialLen = current.requisitions.length;
  const filtered = current.requisitions.filter((r) => r.id !== id);
  if (filtered.length !== initialLen) {
    writeHealingBayState({ requisitions: filtered });
    return true;
  }
  return false;
}

export function deleteMedicalReportRecord(id: string): boolean {
  const current = readHealingBayState();
  const existing = current.medicalReports || [];
  const initialLen = existing.length;
  const filtered = existing.filter((doc) => doc.id !== id);
  if (filtered.length !== initialLen) {
    writeHealingBayState({ medicalReports: filtered });
    return true;
  }
  return false;
}

export function appendMedicalReportRecord(record: MedicalReportRecord): MedicalReportRecord[] {
  const current = readHealingBayState();
  const existing = current.medicalReports || [];
  const updated = [record, ...existing];
  writeHealingBayState({ medicalReports: updated });
  return updated;
}
