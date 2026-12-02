import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readStudentState, StudentRecord } from './studentStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, './data');
const ACADEMIC_STORE_FILE = path.join(DATA_DIR, 'academic_reports_store.json');

const ACADEMIC_PURGED_MARKER = path.join(DATA_DIR, '.academic_mockup_purged');
const PURE_PRODUCTION_MARKER = path.join(DATA_DIR, '.pure_production_mode');

export type AcademicTier = 'RED' | 'GREEN' | 'BLUE' | 'PROGRESSING';
export type AssessmentMode = 'FULL_TERM' | 'CA1_ONLY';

export function isAcademicMockupPurged(): boolean {
  return fs.existsSync(ACADEMIC_PURGED_MARKER) || fs.existsSync(PURE_PRODUCTION_MARKER);
}

export interface SubjectScoreRecord {
  subjectName: string;
  ca1: number; // raw 1st CA score (e.g. out of 20, 30, or 40)
  ca2: number; // 0 - 20 (2nd CA)
  currentExam: number; // 0 - 60 (Current Exam)
  currentTermTotal: number; // ca1 + ca2 + currentExam (0 - 100)
  secondTermScore?: number; // 2nd Term Score (0 - 100)
  finalScore: number; // Normalized 0 - 100 percentage score
  grade: string; // A1, B2, B3, C4, C5, C6, D7, E8, F9
  comment: string; // Subject teacher remarks
}

export interface LearnerTraitsRecord {
  participatesVerbally: boolean;
  strugglesWithExamExecution: boolean;
  creativeThinker: boolean;
  inattentive: boolean;
  homeworkConsistency?: 'High' | 'Moderate' | 'Low';
  teacherNotes?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface StudentReportCardRecord {
  id: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  department: string;
  academicSession: string; // e.g. "2026/2027"
  term: string; // e.g. "First Term" or "Third Term"
  assessmentMode?: AssessmentMode;
  ca1MaxScore?: number;
  isBaselineSeed?: boolean;
  subjects: SubjectScoreRecord[];
  averageScore: number;
  tier: AcademicTier;
  tierBadge: string;
  tierReason: string;
  coreSubjectsFailed: string[];
  learnerTraits: LearnerTraitsRecord;
  aiInsight?: {
    summary: string;
    strengths: string[];
    interventions: string[];
    hodRecommendation: string;
    generatedAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AcademicStoreData {
  reportCards: StudentReportCardRecord[];
  lastUpdated: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Calculates WAEC/NERDC standard grading scale
 */
export function calculateGrade(score: number): string {
  if (score >= 80) return 'A1';
  if (score >= 70) return 'B2';
  if (score >= 65) return 'B3';
  if (score >= 60) return 'C4';
  if (score >= 55) return 'C5';
  if (score >= 50) return 'C6';
  if (score >= 45) return 'D7';
  if (score >= 40) return 'E8';
  return 'F9';
}

/**
 * Subject categories for intelligent tiering
 */
const CALCULATION_SUBJECTS = [
  'MATHEMATICS',
  'FURTHER MATHEMATICS',
  'BASIC SCIENCE',
  'PHYSICS',
  'CHEMISTRY',
  'QUANTITATIVE REASONING',
  'FINANCIAL ACCOUNTING',
];

const CREATIVE_VERBAL_SUBJECTS = [
  'BUSINESS STUDIES',
  'CULTURAL & CREATIVE ART',
  'CULTURAL/CREATIVE ART',
  'CREATIVE ART',
  'LITERATURE IN ENGLISH',
  'ENGLISH LANGUAGE',
  'COMMERCE',
  'TECHNICAL DRAWING',
  'MUSIC',
  'VERBAL REASONING',
];

const CORE_BASELINE_SUBJECTS = ['MATHEMATICS', 'ENGLISH LANGUAGE'];

/**
 * Automates Learning Insight Tiers segmentation according to specification:
 * - Red Tier (Weak Learners): Any subject FINAL SCORE < 50, OR fails core tracking baseline
 *   subjects (MATHEMATICS or ENGLISH LANGUAGE), even if overall average is passing.
 * - Green Tier (Strong Learners): Maintains a Distinction baseline average of 80-100 (A1), with no failed subjects.
 * - Blue Tier (Idea / High-Potential Learners): Strong scores or comments in creative/verbal subjects
 *   (e.g., BUSINESS STUDIES, CULTURAL/CREATIVE ART) but clear execution gaps or test failures in calculation modules.
 * - Progressing: Balanced passing learners (50 - 79).
 */
export function computeStudentTier(
  subjects: SubjectScoreRecord[],
  traits: LearnerTraitsRecord
): {
  tier: AcademicTier;
  tierBadge: string;
  tierReason: string;
  coreSubjectsFailed: string[];
  averageScore: number;
} {
  if (!subjects || subjects.length === 0) {
    return {
      tier: 'PROGRESSING',
      tierBadge: 'Standard Track',
      tierReason: 'No subjects recorded yet',
      coreSubjectsFailed: [],
      averageScore: 0,
    };
  }

  const totalScore = subjects.reduce((sum, s) => sum + (s.finalScore || 0), 0);
  const averageScore = Math.round((totalScore / subjects.length) * 10) / 10;

  // 1. Check for Core Baseline Failure & Subjects below 50
  const coreSubjectsFailed: string[] = [];
  const allFailedSubjects: string[] = [];

  subjects.forEach((s) => {
    const normName = s.subjectName.toUpperCase().trim();
    if (s.finalScore < 50) {
      allFailedSubjects.push(`${s.subjectName} (${s.finalScore}%)`);
      if (CORE_BASELINE_SUBJECTS.some((c) => normName.includes(c))) {
        coreSubjectsFailed.push(s.subjectName);
      }
    }
  });

  // Check calculation vs creative performance for Blue Tier detection
  let creativeScoresSum = 0;
  let creativeCount = 0;
  let calculationScoresSum = 0;
  let calculationCount = 0;
  let calculationHasFailure = false;

  subjects.forEach((s) => {
    const norm = s.subjectName.toUpperCase().trim();
    if (CREATIVE_VERBAL_SUBJECTS.some((cv) => norm.includes(cv))) {
      creativeScoresSum += s.finalScore;
      creativeCount++;
    }
    if (CALCULATION_SUBJECTS.some((cs) => norm.includes(cs))) {
      calculationScoresSum += s.finalScore;
      calculationCount++;
      if (s.finalScore < 50) {
        calculationHasFailure = true;
      }
    }
  });

  const creativeAvg = creativeCount > 0 ? creativeScoresSum / creativeCount : 0;
  const calculationAvg = calculationCount > 0 ? calculationScoresSum / calculationCount : 0;

  // Check Blue Tier criteria:
  // Strong scores/comments in creative/verbal subjects (>= 72 or creativeThinker/participatesVerbally),
  // but clear execution gaps or test failures in calculation modules (gap >= 18 points or calculation failure
  // or strugglesWithExamExecution).
  const hasCreativeStrength = creativeAvg >= 70 || traits.creativeThinker || traits.participatesVerbally;
  const hasCalculationExecutionGap =
    (creativeAvg - calculationAvg >= 18) ||
    calculationHasFailure ||
    (traits.strugglesWithExamExecution && (traits.creativeThinker || traits.participatesVerbally));

  const isBlueTierCandidate = hasCreativeStrength && hasCalculationExecutionGap;

  // Rule 1: Red Tier (Immediate Intervention Required)
  // Flags if ANY subject final score drops below 50 OR fails core baseline (MATHEMATICS / ENGLISH LANGUAGE)
  // Note: If student is specifically a creative thinker with calculation gap, we qualify them as Blue if creative is high,
  // BUT if both core subjects fail or English Language fails, Red Tier takes precedence for safety.
  if (coreSubjectsFailed.includes('ENGLISH LANGUAGE') || (coreSubjectsFailed.length >= 2 && !traits.creativeThinker)) {
    return {
      tier: 'RED',
      tierBadge: 'Immediate Intervention Required',
      tierReason: `Critical baseline failure in ${coreSubjectsFailed.join(' & ')}. Immediate academic counseling required.`,
      coreSubjectsFailed,
      averageScore,
    };
  }

  // If a student matches Blue Tier (High-Potential Idea Learner)
  if (isBlueTierCandidate) {
    const blueReason = calculationHasFailure
      ? `High creative/verbal aptitude (${Math.round(creativeAvg)}% avg), but exhibiting calculation execution bottleneck in ${subjects.filter(s => CALCULATION_SUBJECTS.some(cs => s.subjectName.toUpperCase().includes(cs)) && s.finalScore < 55).map(s => s.subjectName).join(', ') || 'quantitative modules'}.`
      : `High-concept thinker (${traits.participatesVerbally ? 'Participates Verbally' : 'Creative Thinker'}) with examination execution friction. Target exam strategy intervention.`;

    return {
      tier: 'BLUE',
      tierBadge: 'High-Potential Track',
      tierReason: blueReason,
      coreSubjectsFailed,
      averageScore,
    };
  }

  // If ANY subject drops below 50 or core subject failed (and not Blue Tier)
  if (allFailedSubjects.length > 0 || coreSubjectsFailed.length > 0) {
    const reason = coreSubjectsFailed.length > 0
      ? `Failed core tracking baseline in ${coreSubjectsFailed.join(', ')} (${allFailedSubjects.length} subject(s) below 50%). Overall average: ${averageScore}%.`
      : `Sub-50 score in: ${allFailedSubjects.join(', ')}. Overall average: ${averageScore}%.`;

    return {
      tier: 'RED',
      tierBadge: 'Immediate Intervention Required',
      tierReason: reason,
      coreSubjectsFailed,
      averageScore,
    };
  }

  // Rule 2: Green Tier (Strong Learners / Excellence Track)
  // Maintains a Distinction baseline average of 80-100 (A1)
  if (averageScore >= 80) {
    return {
      tier: 'GREEN',
      tierBadge: 'Excellence Track',
      tierReason: `Distinction academic baseline maintained at ${averageScore}% (A1 Tier). Recommended for scholarship & honors track.`,
      coreSubjectsFailed: [],
      averageScore,
    };
  }

  // Default: Progressing Track (50 - 79%)
  return {
    tier: 'PROGRESSING',
    tierBadge: 'Standard Progress Track',
    tierReason: `Solid consistent academic performance across all modules (${averageScore}% average).`,
    coreSubjectsFailed: [],
    averageScore,
  };
}

/**
 * Standard curriculum subjects based on student class
 */
export function getStandardSubjectsForClass(className: string): string[] {
  const norm = (className || '').toUpperCase().trim();

  if (norm.includes('PRE-NURSERY') || norm.includes('NURSERY') || norm.includes('PRE-SCHOOL')) {
    return [
      'LITERACY & PHONICS',
      'NUMERACY & COUNTING',
      'BASIC SCIENCE & NATURE',
      'SOCIAL & EMOTIONAL HABITS',
      'CREATIVE RHYMES & COLORING',
      'HANDWRITING & MOTOR SKILLS',
    ];
  }

  if (
    norm.includes('YEAR 1') ||
    norm.includes('YEAR 2') ||
    norm.includes('YEAR 3') ||
    norm.includes('YEAR 4') ||
    norm.includes('YEAR 5') ||
    norm.includes('YEAR 6') ||
    norm.includes('PRIMARY')
  ) {
    return [
      'MATHEMATICS',
      'ENGLISH LANGUAGE',
      'BASIC SCIENCE & TECHNOLOGY',
      'QUANTITATIVE REASONING',
      'VERBAL REASONING',
      'SOCIAL STUDIES',
      'CIVIC EDUCATION',
      'CULTURAL & CREATIVE ART',
      'AGRICULTURAL SCIENCE',
      'COMPUTER STUDIES',
    ];
  }

  if (norm.includes('YEAR 7') || norm.includes('YEAR 8') || norm.includes('YEAR 9') || norm.includes('JSS')) {
    return [
      'MATHEMATICS',
      'ENGLISH LANGUAGE',
      'BASIC SCIENCE',
      'BASIC TECHNOLOGY',
      'BUSINESS STUDIES',
      'CULTURAL & CREATIVE ART',
      'CIVIC EDUCATION',
      'AGRICULTURAL SCIENCE',
      'COMPUTER STUDIES',
      'SOCIAL STUDIES',
    ];
  }

  // Senior Secondary (Years 10, 11, 12 / SSS)
  return [
    'MATHEMATICS',
    'ENGLISH LANGUAGE',
    'PHYSICS',
    'CHEMISTRY',
    'BIOLOGY',
    'CIVIC EDUCATION',
    'ECONOMICS',
    'FINANCIAL ACCOUNTING',
    'COMMERCE',
    'CULTURAL & CREATIVE ART',
  ];
}

/**
 * Deterministic pseudo-random helper for consistent seed scores per student
 */
function seedScoreHash(studentId: string, subjectIndex: number): number {
  let hash = 0;
  const str = `${studentId}-${subjectIndex}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Generates initial report card dataset mapped to the 304 students
 */
export function generateSeedReportCards(students: StudentRecord[]): StudentReportCardRecord[] {
  const cards: StudentReportCardRecord[] = [];

  students.forEach((std, idx) => {
    const subjectsList = getStandardSubjectsForClass(std.className);

    // Profile distribution across the 304 students:
    // Every 6th student -> Red Tier (Intervention Required)
    // Every 4th student -> Green Tier (Excellence Track 80-100%)
    // Every 5th student -> Blue Tier (High-Potential Creative vs Calculation gap)
    // Others -> Solid Progressing (60-78%)
    const isRedSeed = idx % 6 === 0;
    const isGreenSeed = idx % 4 === 1;
    const isBlueSeed = !isRedSeed && !isGreenSeed && (idx % 5 === 2 || idx % 7 === 3);

    // Special test students
    const isZayd = std.fullName.includes('ZAYD') || std.fullName.includes('MOHAMMED');
    const isAdvize = std.fullName.includes('ADVIZE') || std.fullName.includes('ABU-SAEED');

    const traits: LearnerTraitsRecord = {
      participatesVerbally: isBlueSeed || isGreenSeed || isZayd || idx % 3 === 0,
      strugglesWithExamExecution: isRedSeed || isBlueSeed || idx % 7 === 0,
      creativeThinker: isBlueSeed || isGreenSeed || isAdvize || idx % 4 === 2,
      inattentive: isRedSeed && idx % 2 === 0,
      homeworkConsistency: isGreenSeed ? 'High' : isRedSeed ? 'Low' : 'Moderate',
      teacherNotes: isBlueSeed
        ? 'Demonstrates exceptional conceptual and verbal contributions in Business and Arts; shows anxiety during timed calculation exams.'
        : isRedSeed
        ? 'Requires structured remedial intervention in core calculations and assignment follow-through.'
        : isGreenSeed
        ? 'Outstanding consistency and academic mastery across all continuous assessment and terminal examination papers.'
        : 'Steady academic progress across termly curriculum benchmarks.',
      updatedAt: '2026-10-10T14:30:00.000Z',
      updatedBy: 'HOD Academic Registry',
    };

    const subjectRecords: SubjectScoreRecord[] = subjectsList.map((subj, sIdx) => {
      const hash = seedScoreHash(std.id, sIdx);
      const isCalc = CALCULATION_SUBJECTS.some((c) => subj.toUpperCase().includes(c));
      const isCreative = CREATIVE_VERBAL_SUBJECTS.some((c) => subj.toUpperCase().includes(c));

      let finalScore = 65;

      if (isGreenSeed) {
        // 80 - 96
        finalScore = 80 + (hash % 17);
      } else if (isRedSeed) {
        // Red Tier: Drops below 50 in some subjects or Maths/English
        if (sIdx === 0 || sIdx === 1 || hash % 3 === 0) {
          finalScore = 34 + (hash % 15); // 34 - 48
        } else {
          finalScore = 52 + (hash % 20);
        }
      } else if (isBlueSeed) {
        // Blue Tier: High creative / verbal (75-92), low calculation (38-52)
        if (isCreative) {
          finalScore = 76 + (hash % 17);
        } else if (isCalc) {
          finalScore = 42 + (hash % 12);
        } else {
          finalScore = 62 + (hash % 15);
        }
      } else {
        // Progressing: 58 - 77
        finalScore = 58 + (hash % 20);
      }

      // Breakdown into CA1 (out of 20), CA2 (out of 20), Exam (out of 60)
      const caRatio = finalScore / 100;
      const ca1 = Math.min(20, Math.max(0, Math.round(caRatio * 20 + ((hash % 5) - 2))));
      const ca2 = Math.min(20, Math.max(0, Math.round(caRatio * 20 + ((hash % 3) - 1))));
      const currentExam = Math.min(60, Math.max(0, finalScore - ca1 - ca2));
      const currentTermTotal = ca1 + ca2 + currentExam;
      const secondTermScore = Math.min(100, Math.max(30, finalScore + ((hash % 7) - 3)));

      let comment = 'Good comprehension of syllabus themes.';
      if (finalScore >= 80) comment = 'Distinction performance; exceptional mastery of coursework.';
      else if (finalScore >= 70) comment = 'Very good understanding and active class participation.';
      else if (finalScore >= 60) comment = 'Satisfactory progress; can achieve greater depth with study.';
      else if (finalScore >= 50) comment = 'Average result; encouraged to practice problem sets more regularly.';
      else comment = 'Below required threshold; compulsory after-school remedial clinics needed.';

      return {
        subjectName: subj,
        ca1,
        ca2,
        currentExam,
        currentTermTotal,
        secondTermScore,
        finalScore,
        grade: calculateGrade(finalScore),
        comment,
      };
    });

    const tierEvaluation = computeStudentTier(subjectRecords, traits);

    cards.push({
      id: `rc-${std.id}`,
      studentId: std.id,
      studentName: std.fullName,
      admissionNo: std.admissionNo || `JT/2026/${100 + idx}`,
      className: std.className,
      department: std.department || (std.className.includes('YEAR 7') || std.className.includes('YEAR 8') || std.className.includes('YEAR 9') || std.className.includes('YEAR 10') || std.className.includes('YEAR 11') || std.className.includes('YEAR 12') ? 'Secondary School' : 'Primary School'),
      academicSession: '2026/2027',
      term: 'First Term',
      subjects: subjectRecords,
      averageScore: tierEvaluation.averageScore,
      tier: tierEvaluation.tier,
      tierBadge: tierEvaluation.tierBadge,
      tierReason: tierEvaluation.tierReason,
      coreSubjectsFailed: tierEvaluation.coreSubjectsFailed,
      learnerTraits: traits,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  return cards;
}

/**
 * Reads academic store from disk
 */
export function clearAcademicStore(): { purgedCount: number } {
  ensureDataDir();
  let previousCount = 0;
  if (fs.existsSync(ACADEMIC_STORE_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(ACADEMIC_STORE_FILE, 'utf-8'));
      previousCount = Array.isArray(raw.reportCards) ? raw.reportCards.length : 0;
    } catch {}
  }
  fs.writeFileSync(
    ACADEMIC_PURGED_MARKER,
    JSON.stringify({ purgedAt: new Date().toISOString() }, null, 2),
    'utf-8'
  );
  const emptyData: AcademicStoreData = {
    reportCards: [],
    lastUpdated: new Date().toISOString(),
  };
  fs.writeFileSync(ACADEMIC_STORE_FILE, JSON.stringify(emptyData, null, 2), 'utf-8');
  return { purgedCount: previousCount };
}

export function readAcademicStore(): AcademicStoreData {
  ensureDataDir();

  if (isAcademicMockupPurged()) {
    if (!fs.existsSync(ACADEMIC_STORE_FILE)) {
      const emptyData: AcademicStoreData = {
        reportCards: [],
        lastUpdated: new Date().toISOString(),
      };
      fs.writeFileSync(ACADEMIC_STORE_FILE, JSON.stringify(emptyData, null, 2), 'utf-8');
      return emptyData;
    }
    try {
      const raw = fs.readFileSync(ACADEMIC_STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        reportCards: Array.isArray(parsed.reportCards) ? parsed.reportCards : [],
        lastUpdated: parsed.lastUpdated || new Date().toISOString(),
      };
    } catch {
      return { reportCards: [], lastUpdated: new Date().toISOString() };
    }
  }

  if (!fs.existsSync(ACADEMIC_STORE_FILE)) {
    const studentState = readStudentState();
    const seededCards = generateSeedReportCards(studentState.students);
    const initialData: AcademicStoreData = {
      reportCards: seededCards,
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(ACADEMIC_STORE_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    return initialData;
  }

  try {
    const raw = fs.readFileSync(ACADEMIC_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    let cards: StudentReportCardRecord[] = Array.isArray(parsed.reportCards) ? parsed.reportCards : [];

    // If empty or incomplete compared to 304 registered students (only when NOT purged)
    const studentState = readStudentState();
    if (cards.length === 0 && studentState.students.length > 0 && !isAcademicMockupPurged()) {
      cards = generateSeedReportCards(studentState.students);
      const synced: AcademicStoreData = {
        reportCards: cards,
        lastUpdated: new Date().toISOString(),
      };
      fs.writeFileSync(ACADEMIC_STORE_FILE, JSON.stringify(synced, null, 2), 'utf-8');
      return synced;
    }

    return {
      reportCards: cards,
      lastUpdated: parsed.lastUpdated || new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error reading academic store file:', err);
    return {
      reportCards: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}

/**
 * Writes academic store to disk
 */
export function writeAcademicStore(data: AcademicStoreData): void {
  ensureDataDir();
  fs.writeFileSync(ACADEMIC_STORE_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Upserts report cards into persistent store
 */
export function upsertReportCards(
  newCards: StudentReportCardRecord[],
  options: { replaceExisting?: boolean } = {}
): {
  insertedCount: number;
  updatedCount: number;
  totalCards: number;
} {
  if (options.replaceExisting) {
    clearAcademicStore();
  }

  const store = readAcademicStore();
  const cardMap = new Map<string, StudentReportCardRecord>();

  if (!options.replaceExisting) {
    store.reportCards.forEach((c) => {
      cardMap.set(c.id, c);
      cardMap.set(c.studentId, c);
      cardMap.set(normalizeStudentName(c.studentName), c);
    });
  } else {
    store.reportCards = [];
  }

  let insertedCount = 0;
  let updatedCount = 0;

  newCards.forEach((card) => {
    const evalResult = computeStudentTier(card.subjects, card.learnerTraits);
    card.tier = evalResult.tier;
    card.tierBadge = evalResult.tierBadge;
    card.tierReason = evalResult.tierReason;
    card.coreSubjectsFailed = evalResult.coreSubjectsFailed;
    card.averageScore = evalResult.averageScore;
    card.updatedAt = new Date().toISOString();

    const existing =
      cardMap.get(card.id) ||
      cardMap.get(card.studentId) ||
      cardMap.get(normalizeStudentName(card.studentName));

    if (existing) {
      Object.assign(existing, card);
      updatedCount++;
    } else {
      store.reportCards.push(card);
      cardMap.set(card.id, card);
      cardMap.set(card.studentId, card);
      cardMap.set(normalizeStudentName(card.studentName), card);
      insertedCount++;
    }
  });

  store.lastUpdated = new Date().toISOString();
  writeAcademicStore(store);

  return {
    insertedCount,
    updatedCount,
    totalCards: store.reportCards.length,
  };
}

/**
 * Updates learner traits for a student
 */
export function updateStudentTraits(
  studentIdOrName: string,
  traits: Partial<LearnerTraitsRecord>,
  updatedBy: string = 'HOD / Subject Teacher'
): StudentReportCardRecord | null {
  const store = readAcademicStore();
  const norm = normalizeStudentName(studentIdOrName);

  const card = store.reportCards.find(
    (c) =>
      c.studentId === studentIdOrName ||
      c.id === studentIdOrName ||
      normalizeStudentName(c.studentName) === norm
  );

  if (!card) return null;

  card.learnerTraits = {
    ...card.learnerTraits,
    ...traits,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  // Re-compute tier with updated traits
  const evalResult = computeStudentTier(card.subjects, card.learnerTraits);
  card.tier = evalResult.tier;
  card.tierBadge = evalResult.tierBadge;
  card.tierReason = evalResult.tierReason;
  card.coreSubjectsFailed = evalResult.coreSubjectsFailed;
  card.averageScore = evalResult.averageScore;
  card.updatedAt = new Date().toISOString();

  store.lastUpdated = new Date().toISOString();
  writeAcademicStore(store);

  return card;
}

/**
 * Updates single student subject score
 */
export function updateStudentScores(
  studentIdOrName: string,
  updatedSubjects: SubjectScoreRecord[]
): StudentReportCardRecord | null {
  const store = readAcademicStore();
  const norm = normalizeStudentName(studentIdOrName);

  const card = store.reportCards.find(
    (c) =>
      c.studentId === studentIdOrName ||
      c.id === studentIdOrName ||
      normalizeStudentName(c.studentName) === norm
  );

  if (!card) return null;

  card.subjects = updatedSubjects;
  const evalResult = computeStudentTier(card.subjects, card.learnerTraits);
  card.tier = evalResult.tier;
  card.tierBadge = evalResult.tierBadge;
  card.tierReason = evalResult.tierReason;
  card.coreSubjectsFailed = evalResult.coreSubjectsFailed;
  card.averageScore = evalResult.averageScore;
  card.updatedAt = new Date().toISOString();

  store.lastUpdated = new Date().toISOString();
  writeAcademicStore(store);

  return card;
}

/**
 * Normalizes student name strings to handle middle initials with dots (e.g., 'MOHAMMED .O. ZAYD'),
 * hyphens, multiple spaces, and case differences.
 */
export function normalizeStudentName(name: string): string {
  if (!name) return '';
  return name
    .toUpperCase()
    .replace(/\s*\.\s*/g, ' ') // turns ".O." or ". O ." into " O "
    .replace(/[,\-_.]/g, ' ')  // replace hyphens, commas, underscores, periods with spaces
    .replace(/\s+/g, ' ')      // collapse multiple whitespace
    .trim();
}

/**
 * Aggregates high-visibility tier summary for HODs and Board of Governors
 */
export function getTierSummary(department?: string, className?: string) {
  const store = readAcademicStore();
  let cards = store.reportCards;

  if (department && department !== 'All') {
    cards = cards.filter(
      (c) => (c.department || '').toLowerCase() === department.toLowerCase()
    );
  }

  if (className && className !== 'All') {
    cards = cards.filter(
      (c) => c.className.toUpperCase() === className.toUpperCase()
    );
  }

  const total = cards.length;
  const redTier = cards.filter((c) => c.tier === 'RED');
  const greenTier = cards.filter((c) => c.tier === 'GREEN');
  const blueTier = cards.filter((c) => c.tier === 'BLUE');
  const progressing = cards.filter((c) => c.tier === 'PROGRESSING');

  const mathFailures = cards.filter((c) =>
    c.coreSubjectsFailed.some((s) => s.toUpperCase().includes('MATHEMATICS'))
  );
  const englishFailures = cards.filter((c) =>
    c.coreSubjectsFailed.some((s) => s.toUpperCase().includes('ENGLISH'))
  );

  const averageSchoolScore =
    total > 0
      ? Math.round((cards.reduce((sum, c) => sum + c.averageScore, 0) / total) * 10) / 10
      : 0;

  return {
    totalEvaluated: total,
    redCount: redTier.length,
    redPercentage: total > 0 ? Math.round((redTier.length / total) * 1000) / 10 : 0,
    greenCount: greenTier.length,
    greenPercentage: total > 0 ? Math.round((greenTier.length / total) * 1000) / 10 : 0,
    blueCount: blueTier.length,
    bluePercentage: total > 0 ? Math.round((blueTier.length / total) * 1000) / 10 : 0,
    progressingCount: progressing.length,
    progressingPercentage: total > 0 ? Math.round((progressing.length / total) * 1000) / 10 : 0,
    mathFailuresCount: mathFailures.length,
    englishFailuresCount: englishFailures.length,
    averageSchoolScore,
  };
}

/**
 * Subject Mapping by Institutional Department Domain
 */
export const DEPARTMENT_SUBJECT_MAPPING: Record<string, string[]> = {
  'Science Department': [
    'MATHEMATICS',
    'FURTHER MATHEMATICS',
    'PHYSICS',
    'CHEMISTRY',
    'BIOLOGY',
    'BASIC SCIENCE',
    'AGRICULTURAL SCIENCE',
    'COMPUTER STUDIES',
    'TECHNICAL DRAWING',
    'QUANTITATIVE REASONING',
  ],
  'Business Studies': [
    'BUSINESS STUDIES',
    'FINANCIAL ACCOUNTING',
    'COMMERCE',
    'ECONOMICS',
    'MARKETING',
    'OFFICE PRACTICE',
  ],
  'Humanities Department': [
    'ENGLISH LANGUAGE',
    'LITERATURE IN ENGLISH',
    'GOVERNMENT',
    'CIVIC EDUCATION',
    'ISLAMIC RELIGIOUS STUDIES',
    'IRS',
    'CHRISTIAN RELIGIOUS STUDIES',
    'CRS',
    'HISTORY',
    'VERBAL REASONING',
    'FRENCH',
  ],
  'Primary School': [
    'BASIC ENGLISH & PHONICS',
    'MATHEMATICS',
    'BASIC SCIENCE',
    'SOCIAL STUDIES',
    'CIVIC EDUCATION',
    'QUANTITATIVE REASONING',
    'VERBAL REASONING',
    'CULTURAL & CREATIVE ART',
    'FRENCH',
    'INFORMATION TECHNOLOGY',
    'AGRICULTURAL SCIENCE',
  ],
  'Entrepreneurship & Tech': [
    'TECHNICAL DRAWING',
    'COMPUTER STUDIES',
    'ICT',
    'BASIC TECHNOLOGY',
    'DATA PROCESSING',
    'TRADE & ENTREPRENEURSHIP',
  ],
};

export function isSubjectInDepartment(subjectName: string, departmentName: string): boolean {
  if (!departmentName || departmentName === 'All') return true;
  const normDept = departmentName.toLowerCase().trim();
  const normSub = subjectName.toUpperCase().trim();

  for (const [dept, subjects] of Object.entries(DEPARTMENT_SUBJECT_MAPPING)) {
    const normKey = dept.toLowerCase().trim();
    if (
      normDept === normKey ||
      (normDept.includes('science') && normKey.includes('science')) ||
      (normDept.includes('business') && normKey.includes('business')) ||
      (normDept.includes('humanities') && normKey.includes('humanities')) ||
      ((normDept.includes('primary') || normDept.includes('block')) && (normKey.includes('primary') || normKey.includes('block'))) ||
      (normDept.includes('tech') && normKey.includes('tech'))
    ) {
      if (subjects.some((s) => normSub.includes(s) || s.includes(normSub))) {
        return true;
      }
    }
  }

  // Fallback check
  return normSub.includes(normDept.replace(/department|studies|school/gi, '').trim().toUpperCase());
}

export function inferSubjectDepartment(subjectName: string, studentDepartment?: string): string {
  const normSub = subjectName.toUpperCase().trim();
  for (const [dept, subjects] of Object.entries(DEPARTMENT_SUBJECT_MAPPING)) {
    if (subjects.some((s) => normSub.includes(s) || s.includes(normSub))) {
      return dept;
    }
  }
  return studentDepartment || 'Academic Quality & Records';
}

export interface SubjectStudentTierRecord {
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
  tier: 'HIGH_FLYERS' | 'AVERAGE_LEARNERS' | 'LOW_FLYERS';
}

export interface SubjectChallengeHeatmapRecord {
  subjectName: string;
  department: string;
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
  students: SubjectStudentTierRecord[];
}

/**
 * Calculates Subject Challenge Heatmap categorizing subjects into:
 * - High Flyers (>= 80%)
 * - Average Learners (50 - 79%)
 * - Low Flyers (< 50%)
 * Highlights subjects with high concentrations of low flyers.
 * Restricts to HOD's department domain when department filter is provided.
 */
export function getSubjectChallengeHeatmap(
  department?: string,
  className?: string
): SubjectChallengeHeatmapRecord[] {
  const store = readAcademicStore();
  let cards = store.reportCards;

  if (className && className !== 'All') {
    cards = cards.filter((c) => c.className.toUpperCase() === className.toUpperCase());
  }

  // Group subject scores across all cards
  const subjectMap = new Map<
    string,
    {
      scores: number[];
      students: SubjectStudentTierRecord[];
      sampleDepartment: string;
      sampleSection: 'Primary' | 'Secondary';
    }
  >();

  cards.forEach((card) => {
    const isPrimary =
      (card.department || '').toLowerCase().includes('primary') ||
      card.className.toUpperCase().includes('PRIMARY') ||
      card.className.toUpperCase().includes('YEAR 1') ||
      card.className.toUpperCase().includes('YEAR 2') ||
      card.className.toUpperCase().includes('YEAR 3') ||
      card.className.toUpperCase().includes('YEAR 4') ||
      card.className.toUpperCase().includes('YEAR 5') ||
      card.className.toUpperCase().includes('YEAR 6');

    const section: 'Primary' | 'Secondary' = isPrimary ? 'Primary' : 'Secondary';

    (card.subjects || []).forEach((s) => {
      const subjectName = s.subjectName.trim();
      const finalScore = s.finalScore;

      let tier: 'HIGH_FLYERS' | 'AVERAGE_LEARNERS' | 'LOW_FLYERS';
      if (finalScore >= 80) {
        tier = 'HIGH_FLYERS';
      } else if (finalScore >= 50) {
        tier = 'AVERAGE_LEARNERS';
      } else {
        tier = 'LOW_FLYERS';
      }

      if (!subjectMap.has(subjectName)) {
        subjectMap.set(subjectName, {
          scores: [],
          students: [],
          sampleDepartment: inferSubjectDepartment(subjectName, card.department),
          sampleSection: section,
        });
      }

      const entry = subjectMap.get(subjectName)!;
      entry.scores.push(finalScore);
      entry.students.push({
        studentId: card.studentId,
        studentName: card.studentName,
        admissionNo: card.admissionNo,
        className: card.className,
        ca1: s.ca1,
        ca2: s.ca2,
        currentExam: s.currentExam,
        finalScore: s.finalScore,
        grade: s.grade,
        comment: s.comment,
        tier,
      });
    });
  });

  const heatmap: SubjectChallengeHeatmapRecord[] = [];

  for (const [subjectName, data] of subjectMap.entries()) {
    // Contextual department filter check
    if (department && department !== 'All') {
      if (!isSubjectInDepartment(subjectName, department)) {
        continue;
      }
    }

    const totalLearners = data.scores.length;
    if (totalLearners === 0) continue;

    const sum = data.scores.reduce((a, b) => a + b, 0);
    const averageScore = Math.round((sum / totalLearners) * 10) / 10;

    const highFlyers = data.students.filter((s) => s.tier === 'HIGH_FLYERS');
    const averageLearners = data.students.filter((s) => s.tier === 'AVERAGE_LEARNERS');
    const lowFlyers = data.students.filter((s) => s.tier === 'LOW_FLYERS');

    const highFlyersCount = highFlyers.length;
    const highFlyersPercentage = Math.round((highFlyersCount / totalLearners) * 100);

    const averageLearnersCount = averageLearners.length;
    const averageLearnersPercentage = Math.round((averageLearnersCount / totalLearners) * 100);

    const lowFlyersCount = lowFlyers.length;
    const lowFlyersPercentage = Math.round((lowFlyersCount / totalLearners) * 100);

    // High challenge benchmark: >= 20% low flyers or >= 3 learners struggling
    const isHighChallenge = lowFlyersPercentage >= 20 || lowFlyersCount >= 3;

    heatmap.push({
      subjectName,
      department: data.sampleDepartment,
      section: data.sampleSection,
      totalLearners,
      averageScore,
      highFlyersCount,
      highFlyersPercentage,
      averageLearnersCount,
      averageLearnersPercentage,
      lowFlyersCount,
      lowFlyersPercentage,
      isHighChallenge,
      students: data.students.sort((a, b) => a.finalScore - b.finalScore),
    });
  }

  // Sort subjects by highest concentration of low flyers first to highlight bottlenecks
  return heatmap.sort((a, b) => b.lowFlyersPercentage - a.lowFlyersPercentage || a.averageScore - b.averageScore);
}

export interface QuickAcademicAnalysisResult {
  generatedAt: string;
  totalEvaluated: number;
  assessmentMode: AssessmentMode;
  ca1MaxScore: number;
  isBaselineSeedOnly: boolean;
  schoolAverage: number;
  passRate: number;
  excellenceCount: number;
  excellenceRate: number;
  atRiskCount: number;
  atRiskRate: number;
  blueCount: number;
  progressingCount: number;
  mathFailuresCount: number;
  englishFailuresCount: number;
  classBreakdown: Array<{
    className: string;
    department: string;
    totalStudents: number;
    averageScore: number;
    passRate: number;
    atRiskCount: number;
    excellenceCount: number;
  }>;
  bottleneckSubjects: Array<{
    subjectName: string;
    department: string;
    totalLearners: number;
    averageScore: number;
    lowFlyersCount: number;
    lowFlyersPercentage: number;
  }>;
  topSubjects: Array<{
    subjectName: string;
    department: string;
    totalLearners: number;
    averageScore: number;
    highFlyersPercentage: number;
  }>;
  priorityInterventions: Array<{
    studentId: string;
    studentName: string;
    admissionNo: string;
    className: string;
    averageScore: number;
    tier: AcademicTier;
    failedSubjects: string[];
    tierReason: string;
  }>;
  recommendations: string[];
}

export function generateQuickAcademicAnalysis(
  department?: string,
  className?: string,
  explicitCards?: StudentReportCardRecord[]
): QuickAcademicAnalysisResult {
  const store = explicitCards ? { reportCards: explicitCards } : readAcademicStore();
  let cards = store.reportCards;

  if (department && department !== 'All') {
    cards = cards.filter((c) => (c.department || '').toLowerCase() === department.toLowerCase());
  }
  if (className && className !== 'All') {
    cards = cards.filter((c) => c.className.toUpperCase() === className.toUpperCase());
  }

  const total = cards.length;
  const isBaselineSeedOnly =
    total > 0 &&
    cards.every(
      (c) =>
        c.isBaselineSeed ||
        (c.learnerTraits?.updatedBy === 'HOD Academic Registry' &&
          c.learnerTraits?.updatedAt === '2026-10-10T14:30:00.000Z')
    );

  const ca1OnlyCount = cards.filter((c) => c.assessmentMode === 'CA1_ONLY').length;
  const assessmentMode: AssessmentMode = total > 0 && ca1OnlyCount >= total / 2 ? 'CA1_ONLY' : 'FULL_TERM';
  const ca1MaxScore = cards.find((c) => c.ca1MaxScore)?.ca1MaxScore || 20;

  if (total === 0) {
    return {
      generatedAt: new Date().toISOString(),
      totalEvaluated: 0,
      assessmentMode: 'CA1_ONLY',
      ca1MaxScore: 20,
      isBaselineSeedOnly: false,
      schoolAverage: 0,
      passRate: 0,
      excellenceCount: 0,
      excellenceRate: 0,
      atRiskCount: 0,
      atRiskRate: 0,
      blueCount: 0,
      progressingCount: 0,
      mathFailuresCount: 0,
      englishFailuresCount: 0,
      classBreakdown: [],
      bottleneckSubjects: [],
      topSubjects: [],
      priorityInterventions: [],
      recommendations: [
        'No student 1st CA or report card scores are currently loaded. Use Bulk Spreadsheet Importer to upload your 1st CA scores (.xlsx or .csv) for instant class, subject, and at-risk learner diagnostics.',
      ],
    };
  }

  const redCards = cards.filter((c) => c.tier === 'RED');
  const greenCards = cards.filter((c) => c.tier === 'GREEN');
  const blueCards = cards.filter((c) => c.tier === 'BLUE');
  const progressingCards = cards.filter((c) => c.tier === 'PROGRESSING');
  const passingCards = cards.filter((c) => c.averageScore >= 50 && c.tier !== 'RED');

  const schoolAverage =
    Math.round((cards.reduce((sum, c) => sum + (c.averageScore || 0), 0) / total) * 10) / 10;
  const passRate = Math.round((passingCards.length / total) * 1000) / 10;
  const excellenceRate = Math.round((greenCards.length / total) * 1000) / 10;
  const atRiskRate = Math.round((redCards.length / total) * 1000) / 10;

  const mathFailuresCount = cards.filter((c) =>
    (c.coreSubjectsFailed || []).some((s) => s.toUpperCase().includes('MATHEMATICS'))
  ).length;
  const englishFailuresCount = cards.filter((c) =>
    (c.coreSubjectsFailed || []).some((s) => s.toUpperCase().includes('ENGLISH'))
  ).length;

  // Class breakdown
  const classGroups = new Map<string, { department: string; cards: StudentReportCardRecord[] }>();
  cards.forEach((c) => {
    const key = c.className || 'UNASSIGNED';
    if (!classGroups.has(key)) {
      classGroups.set(key, { department: c.department || 'General', cards: [] });
    }
    classGroups.get(key)!.cards.push(c);
  });

  const classBreakdown = Array.from(classGroups.entries())
    .map(([cls, info]) => {
      const cnt = info.cards.length;
      const avg = Math.round((info.cards.reduce((s, x) => s + x.averageScore, 0) / cnt) * 10) / 10;
      const riskCnt = info.cards.filter((x) => x.tier === 'RED' || x.averageScore < 50).length;
      const excCnt = info.cards.filter((x) => x.tier === 'GREEN' || x.averageScore >= 80).length;
      const pRate = Math.round(((cnt - riskCnt) / cnt) * 1000) / 10;
      return {
        className: cls,
        department: info.department,
        totalStudents: cnt,
        averageScore: avg,
        passRate: pRate,
        atRiskCount: riskCnt,
        excellenceCount: excCnt,
      };
    })
    .sort((a, b) => a.averageScore - b.averageScore);

  // Subject analysis from cards
  const heatmap = (() => {
    if (explicitCards) {
      const subjMap = new Map<string, { dept: string; scores: number[] }>();
      cards.forEach((c) => {
        (c.subjects || []).forEach((s) => {
          const k = s.subjectName.trim();
          if (!subjMap.has(k)) {
            subjMap.set(k, { dept: inferSubjectDepartment(k, c.department), scores: [] });
          }
          subjMap.get(k)!.scores.push(s.finalScore);
        });
      });
      return Array.from(subjMap.entries()).map(([subjectName, v]) => {
        const tl = v.scores.length;
        const low = v.scores.filter((sc) => sc < 50).length;
        const high = v.scores.filter((sc) => sc >= 80).length;
        const avg = Math.round((v.scores.reduce((a, b) => a + b, 0) / tl) * 10) / 10;
        return {
          subjectName,
          department: v.dept,
          totalLearners: tl,
          averageScore: avg,
          lowFlyersCount: low,
          lowFlyersPercentage: Math.round((low / tl) * 100),
          highFlyersPercentage: Math.round((high / tl) * 100),
        };
      });
    }
    return getSubjectChallengeHeatmap(department, className).map((h) => ({
      subjectName: h.subjectName,
      department: h.department,
      totalLearners: h.totalLearners,
      averageScore: h.averageScore,
      lowFlyersCount: h.lowFlyersCount,
      lowFlyersPercentage: h.lowFlyersPercentage,
      highFlyersPercentage: h.highFlyersPercentage,
    }));
  })();

  const bottleneckSubjects = [...heatmap]
    .sort((a, b) => b.lowFlyersPercentage - a.lowFlyersPercentage || a.averageScore - b.averageScore)
    .slice(0, 6);

  const topSubjects = [...heatmap]
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, 5)
    .map((s) => ({
      subjectName: s.subjectName,
      department: s.department,
      totalLearners: s.totalLearners,
      averageScore: s.averageScore,
      highFlyersPercentage: s.highFlyersPercentage,
    }));

  const priorityInterventions = [...redCards]
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 15)
    .map((c) => ({
      studentId: c.studentId,
      studentName: c.studentName,
      admissionNo: c.admissionNo,
      className: c.className,
      averageScore: c.averageScore,
      tier: c.tier,
      failedSubjects: (c.subjects || [])
        .filter((s) => s.finalScore < 50)
        .map((s) => `${s.subjectName} (${s.finalScore}%)`),
      tierReason: c.tierReason,
    }));

  // Build actionable executive recommendations
  const recommendations: string[] = [];
  if (isBaselineSeedOnly) {
    recommendations.push(
      'Baseline template scores are currently active. Upload your actual 1st CA spreadsheet with "Replace baseline/sample report cards" checked to compute real student & subject diagnostics.'
    );
  }
  const modeLabel = assessmentMode === 'CA1_ONLY' ? `1st CA (normalized from /${ca1MaxScore})` : 'Term Assessment';
  recommendations.push(
    `${modeLabel} Snapshot: ${total} learner(s) evaluated with a ${schoolAverage}% school average, ${passRate}% pass rate, and ${greenCards.length} Excellence-track learner(s) (>=80%).`
  );
  if (redCards.length > 0) {
    recommendations.push(
      `Immediate Academic Clinic: ${redCards.length} learner(s) (${atRiskRate}%) fall in the Red Intervention Tier (<50% or core failure). Schedule mandatory afternoon/Saturday remedial coaching before 2nd CA.`
    );
  }
  if (mathFailuresCount > 0 || englishFailuresCount > 0) {
    recommendations.push(
      `Core Baseline Alert: ${mathFailuresCount} Mathematics and ${englishFailuresCount} English Language sub-50% cases detected. Require HOD Science and HOD Humanities weekly diagnostic quizzes.`
    );
  }
  if (bottleneckSubjects.length > 0 && bottleneckSubjects[0].lowFlyersPercentage >= 15) {
    const worst = bottleneckSubjects.slice(0, 2).map((s) => `${s.subjectName} (${s.lowFlyersPercentage}% < 50%)`);
    recommendations.push(
      `Subject Teaching Review: Highest struggle concentrations in ${worst.join(' and ')}. Direct subject teachers to submit topic-level error breakdowns and re-teach weak modules.`
    );
  }
  if (classBreakdown.length > 0 && classBreakdown[0].averageScore < 60) {
    recommendations.push(
      `Class Focus Priority: ${classBreakdown[0].className} recorded the lowest cohort average (${classBreakdown[0].averageScore}%, ${classBreakdown[0].atRiskCount} at-risk). Hold form-teacher & parent accountability check-in.`
    );
  }
  if (blueCards.length > 0) {
    recommendations.push(
      `High-Potential Exam Strategy (${blueCards.length} Blue Tier learners): Strong creative/verbal aptitude paired with calculation friction. Deploy timed calculation drills rather than basic syllabus repetition.`
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    totalEvaluated: total,
    assessmentMode,
    ca1MaxScore,
    isBaselineSeedOnly,
    schoolAverage,
    passRate,
    excellenceCount: greenCards.length,
    excellenceRate,
    atRiskCount: redCards.length,
    atRiskRate,
    blueCount: blueCards.length,
    progressingCount: progressingCards.length,
    mathFailuresCount,
    englishFailuresCount,
    classBreakdown,
    bottleneckSubjects,
    topSubjects,
    priorityInterventions,
    recommendations,
  };
}
