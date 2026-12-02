import * as XLSX from 'xlsx';
import {
  StudentReportCardRecord,
  SubjectScoreRecord,
  LearnerTraitsRecord,
  AssessmentMode,
  QuickAcademicAnalysisResult,
  calculateGrade,
  computeStudentTier,
  normalizeStudentName,
  generateQuickAcademicAnalysis,
} from './academicStore.js';
import { readStudentState, StudentRecord, parseSessionAndTerm } from './studentStore.js';

export interface ParseReportCardsOptions {
  assessmentMode?: 'AUTO' | AssessmentMode;
  ca1MaxScore?: number;
}

export interface ParsedReportCardsResult {
  success: boolean;
  fileName: string;
  assessmentMode: AssessmentMode;
  ca1MaxScore: number;
  totalCardsSeparated: number;
  totalSubjectRowsParsed: number;
  reportCards: StudentReportCardRecord[];
  matchedStudentsCount: number;
  unmatchedStudentsCount: number;
  matchedNamesPreview: Array<{ original: string; normalized: string; studentId?: string; className: string }>;
  quickAnalysis?: QuickAcademicAnalysisResult;
  warnings: string[];
  errors: string[];
}

/**
 * Normalizes subject names across various Nigerian curriculum variants
 */
export function normalizeSubjectName(raw: string): string {
  if (!raw) return 'GENERAL STUDIES';
  const clean = raw.trim().toUpperCase().replace(/[\s_\-]+/g, ' ');

  if (/^(MATH|MATHS|MATHEMATICS|GENERAL MATH)/.test(clean)) return 'MATHEMATICS';
  if (/^(ENG|ENGLISH|ENGLISH LANGUAGE|ENG LANG)/.test(clean)) return 'ENGLISH LANGUAGE';
  if (/^(BUS|BUSINESS STUDIES|BUS STUD|BUSINESS)/.test(clean)) return 'BUSINESS STUDIES';
  if (/^(CCA|CULTURAL & CREATIVE|CULTURAL AND CREATIVE|CREATIVE ART|ART)/.test(clean)) return 'CULTURAL & CREATIVE ART';
  if (/^(BASIC SCI|BASIC SCIENCE|BST 1)/.test(clean)) return 'BASIC SCIENCE';
  if (/^(BASIC TECH|BASIC TECHNOLOGY|BST 2)/.test(clean)) return 'BASIC TECHNOLOGY';
  if (/^(CIVIC|CIVIC EDUCATION|CIVICS)/.test(clean)) return 'CIVIC EDUCATION';
  if (/^(SOC|SOCIAL STUDIES|SOCIAL)/.test(clean)) return 'SOCIAL STUDIES';
  if (/^(AGRIC|AGRICULTURAL SCIENCE|AGRIC SCI)/.test(clean)) return 'AGRICULTURAL SCIENCE';
  if (/^(COMP|COMPUTER STUDIES|ICT|DATA PROCESSING)/.test(clean)) return 'COMPUTER STUDIES';
  if (/^(PHY|PHYSICS)/.test(clean)) return 'PHYSICS';
  if (/^(CHEM|CHEMISTRY)/.test(clean)) return 'CHEMISTRY';
  if (/^(BIO|BIOLOGY)/.test(clean)) return 'BIOLOGY';
  if (/^(ECON|ECONOMICS)/.test(clean)) return 'ECONOMICS';
  if (/^(COMM|COMMERCE)/.test(clean)) return 'COMMERCE';
  if (/^(ACCT|ACCOUNTING|FINANCIAL ACCOUNTING|ACCOUNTS)/.test(clean)) return 'FINANCIAL ACCOUNTING';
  if (/^(LIT|LITERATURE|LITERATURE IN ENGLISH)/.test(clean)) return 'LITERATURE IN ENGLISH';
  if (/^(CRS|CRK|CHRISTIAN RELIGIOUS)/.test(clean)) return 'CRS';
  if (/^(IRS|IRK|ISLAMIC RELIGIOUS)/.test(clean)) return 'IRS';
  if (/^(F.MATH|FURTHER MATH|FURTHER MATHEMATICS)/.test(clean)) return 'FURTHER MATHEMATICS';
  if (/^(TECH DRAW|TECHNICAL DRAWING)/.test(clean)) return 'TECHNICAL DRAWING';
  if (/^(NUMERACY|COUNTING)/.test(clean)) return 'NUMERACY & COUNTING';
  if (/^(LITERACY|PHONICS|READING)/.test(clean)) return 'LITERACY & PHONICS';
  if (/^(QUANTITATIVE|QUANT)/.test(clean)) return 'QUANTITATIVE REASONING';
  if (/^(VERBAL)/.test(clean)) return 'VERBAL REASONING';

  return clean;
}

/**
 * Cleans numerical scores from cell contents
 */
function parseScore(val: any, max: number): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Math.max(0, Math.min(max, Math.round(val)));
  const str = String(val).replace(/[%,\s]/g, '').trim();
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  return Math.max(0, Math.min(max, Math.round(num)));
}

/**
 * Flexible header locator for column indices
 */
function findHeaderIndex(headers: string[], regex: RegExp): number {
  return headers.findIndex((h) => regex.test((h || '').trim().toUpperCase()));
}

/**
 * Helper to match student name with registered database of 304 students
 */
export function findMatchingStudentRecord(
  rawName: string,
  rawClass: string,
  allStudents: StudentRecord[]
): StudentRecord | undefined {
  const normInput = normalizeStudentName(rawName);
  if (!normInput) return undefined;

  // 1. Exact match on normalized full name
  const exact = allStudents.find((s) => normalizeStudentName(s.fullName) === normInput);
  if (exact) return exact;

  // 2. Class-aware partial match (e.g. "MOHAMMED .O. ZAYD" in YEAR 6 matches "MOHAMMED FAHAD" or similar)
  const normClass = (rawClass || '').toUpperCase().trim();
  const studentsInClass = normClass
    ? allStudents.filter((s) => s.className.toUpperCase().includes(normClass) || normClass.includes(s.className.toUpperCase()))
    : allStudents;

  // 3. Match by surname or first token
  const tokens = normInput.split(' ').filter((t) => t.length > 2);
  if (tokens.length > 0) {
    const byClassToken = studentsInClass.find((s) => {
      const sNorm = normalizeStudentName(s.fullName);
      return tokens.some((t) => sNorm.includes(t));
    });
    if (byClassToken) return byClassToken;

    // 4. Match in whole school by multiple tokens
    const wholeSchoolMatch = allStudents.find((s) => {
      const sNorm = normalizeStudentName(s.fullName);
      const matchCount = tokens.filter((t) => sNorm.includes(t)).length;
      return matchCount >= 2 || (tokens.length === 1 && sNorm.includes(tokens[0]));
    });
    if (wholeSchoolMatch) return wholeSchoolMatch;
  }

  return undefined;
}

/**
 * Core parsing engine for multi-student termly Report Card records.
 * Supports:
 * 1. Flat multi-student spreadsheet (where each row has Name, Class, Subject, 1st CA, 2nd CA, Current Exam, etc.)
 * 2. Block/Card formatted spreadsheets (where student header separates blocks of subject scores)
 * 3. Text/CSV with repeating card headers
 */
export function parseMultiStudentReportCards(
  fileBuffer: Buffer,
  fileName: string,
  academicSession: string = 'Session 2026/2027',
  term: string = 'First Term',
  options: ParseReportCardsOptions = {}
): ParsedReportCardsResult {
  const { session: activeSession, term: activeTerm } = parseSessionAndTerm(academicSession, term);
  const warnings: string[] = [];
  const errors: string[] = [];
  const requestedMode = options.assessmentMode || 'AUTO';
  const ca1MaxScore = Math.max(5, Math.min(100, Number(options.ca1MaxScore || 20)));

  const studentState = readStudentState();
  const allStudents = studentState.students;

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(fileBuffer, { type: 'buffer', raw: false });
  } catch (err: any) {
    return {
      success: false,
      fileName,
      assessmentMode: requestedMode === 'CA1_ONLY' ? 'CA1_ONLY' : 'FULL_TERM',
      ca1MaxScore,
      totalCardsSeparated: 0,
      totalSubjectRowsParsed: 0,
      reportCards: [],
      matchedStudentsCount: 0,
      unmatchedStudentsCount: 0,
      matchedNamesPreview: [],
      warnings: [],
      errors: [`Failed to parse spreadsheet file: ${err.message || 'Corrupted file format'}`],
    };
  }

  // Intermediate student cards grouped by student identifier
  interface IntermediateStudent {
    rawName: string;
    normalizedName: string;
    rawClass: string;
    admissionNo?: string;
    matchedStudent?: StudentRecord;
    subjects: SubjectScoreRecord[];
    traits: LearnerTraitsRecord;
  }

  const separatedStudents = new Map<string, IntermediateStudent>();
  let totalSubjectRowsParsed = 0;

  // Process all sheets or primary sheet
  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return;

    const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rows || rows.length === 0) return;

    // Determine layout: Block-based or Flat tabular
    // Check if row 0 or top 5 rows contain all standard flat headers
    let flatHeaderRowIdx = -1;
    let flatColMap = {
      name: -1,
      class: -1,
      subject: -1,
      ca1: -1,
      ca2: -1,
      exam: -1,
      termTotal: -1,
      term2: -1,
      finalScore: -1,
      grade: -1,
      comment: -1,
      admNo: -1,
    };

    for (let r = 0; r < Math.min(10, rows.length); r++) {
      const row = (rows[r] || []).map((c) => String(c || '').trim());
      const nameIdx = findHeaderIndex(row, /^(NAME|STUDENT NAME|LEARNER NAME|FULL NAME)/);
      const subjIdx = findHeaderIndex(row, /^(SUBJECT|SUBJECTS|COURSE|MODULE)/);

      if (nameIdx !== -1 && subjIdx !== -1) {
        flatHeaderRowIdx = r;
        flatColMap = {
          name: nameIdx,
          class: findHeaderIndex(row, /^(CLASS|GRADE LEVEL|FORM)/),
          subject: subjIdx,
          ca1: findHeaderIndex(row, /^(1ST CA|CA1|FIRST CA|CA 1|TEST 1)/),
          ca2: findHeaderIndex(row, /^(2ND CA|CA2|SECOND CA|CA 2|TEST 2)/),
          exam: findHeaderIndex(row, /^(CURRENT EXAM|EXAM|TERMINAL EXAM|EXAM SCORE)/),
          termTotal: findHeaderIndex(row, /^(CURRENT TERM TOTAL|TERM TOTAL|TOTAL|TOTAL SCORE)/),
          term2: findHeaderIndex(row, /^(2ND TERM SCORE|SECOND TERM|TERM 2|2ND TERM)/),
          finalScore: findHeaderIndex(row, /^(FINAL SCORE|OVERALL SCORE|CUMULATIVE|FINAL)/),
          grade: findHeaderIndex(row, /^(GRADE|REMARK GRADE)/),
          comment: findHeaderIndex(row, /^(COMMENT|COMMENTS|REMARKS|TEACHER COMMENT)/),
          admNo: findHeaderIndex(row, /^(ADMISSION NO|ADM NO|REG NO|ID)/),
        };
        break;
      }
    }

    // Check for Wide Broadsheet Layout (NAME + multiple subject columns in the same row, no SUBJECT column)
    let wideHeaderRowIdx = -1;
    let wideMetaCols = { name: -1, class: -1, admNo: -1 };
    let wideSubjectCols: Array<{ idx: number; subjectName: string }> = [];

    if (flatHeaderRowIdx === -1) {
      const META_HEADER_RE = /^(S\/N|SN|NO|NAME|STUDENT NAME|LEARNER NAME|FULL NAME|CLASS|GRADE|GRADE LEVEL|FORM|ARM|SECTION|GENDER|SEX|ADM|ADMISSION NO|REG NO|ID|TOTAL|AVERAGE|AVG|POSITION|REMARK|COMMENT|PERCENT|SCORE)/i;
      for (let r = 0; r < Math.min(10, rows.length); r++) {
        const row = (rows[r] || []).map((c) => String(c || '').trim());
        const nameIdx = findHeaderIndex(row, /^(NAME|STUDENT NAME|LEARNER NAME|FULL NAME)$/);
        const fuzzyNameIdx = nameIdx !== -1 ? nameIdx : findHeaderIndex(row, /^(NAME|STUDENT NAME|LEARNER NAME|FULL NAME)/);
        if (fuzzyNameIdx !== -1) {
          const subjCols: Array<{ idx: number; subjectName: string }> = [];
          row.forEach((cell, idx) => {
            if (!cell || cell.length < 2) return;
            if (META_HEADER_RE.test(cell.toUpperCase())) return;
            subjCols.push({ idx, subjectName: normalizeSubjectName(cell) });
          });
          if (subjCols.length >= 2) {
            wideHeaderRowIdx = r;
            wideMetaCols = {
              name: fuzzyNameIdx,
              class: findHeaderIndex(row, /^(CLASS|GRADE LEVEL|FORM|ARM)/),
              admNo: findHeaderIndex(row, /^(ADMISSION NO|ADM NO|REG NO|ID)/),
            };
            wideSubjectCols = subjCols;
            break;
          }
        }
      }
    }

    const computeNormalizedSubjectScores = (raw: {
      ca1: number;
      ca2: number;
      currentExam: number;
      explicitTermTotal: number;
      explicitFinal: number;
      hasTermTotalCol: boolean;
      hasFinalCol: boolean;
    }) => {
      const hasOnlyCa1 =
        requestedMode === 'CA1_ONLY' ||
        (requestedMode === 'AUTO' &&
          raw.ca1 > 0 &&
          raw.ca2 === 0 &&
          raw.currentExam === 0 &&
          !raw.hasTermTotalCol &&
          !raw.hasFinalCol);

      let currentTermTotal = raw.explicitTermTotal;
      if (currentTermTotal === 0 && (raw.ca1 > 0 || raw.ca2 > 0 || raw.currentExam > 0)) {
        currentTermTotal = raw.ca1 + raw.ca2 + raw.currentExam;
      }

      let finalScore = raw.explicitFinal;
      if (hasOnlyCa1) {
        finalScore = Math.min(100, Math.round((raw.ca1 / ca1MaxScore) * 100));
        currentTermTotal = finalScore;
      } else if (finalScore === 0) {
        finalScore = currentTermTotal;
      }
      return { currentTermTotal, finalScore, usedCa1Only: hasOnlyCa1 };
    };

    if (flatHeaderRowIdx !== -1) {
      // MODE A: FLAT TABULAR SPREADSHEET
      for (let r = flatHeaderRowIdx + 1; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;

        const rawName = String(row[flatColMap.name] || '').trim();
        const rawSubj = String(row[flatColMap.subject] || '').trim();

        if (!rawName || !rawSubj) continue;
        if (rawName.toUpperCase().startsWith('NAME') || rawName.toUpperCase().startsWith('TOTAL')) continue;

        const rawClass = flatColMap.class !== -1 ? String(row[flatColMap.class] || '').trim() : '';
        const rawAdm = flatColMap.admNo !== -1 ? String(row[flatColMap.admNo] || '').trim() : '';
        const normKey = normalizeStudentName(rawName);

        if (!separatedStudents.has(normKey)) {
          const matched = findMatchingStudentRecord(rawName, rawClass, allStudents);
          separatedStudents.set(normKey, {
            rawName,
            normalizedName: normKey,
            rawClass: rawClass || matched?.className || 'YEAR 8',
            admissionNo: rawAdm || matched?.admissionNo,
            matchedStudent: matched,
            subjects: [],
            traits: {
              participatesVerbally: false,
              strugglesWithExamExecution: false,
              creativeThinker: false,
              inattentive: false,
              homeworkConsistency: 'Moderate',
              teacherNotes: 'Imported via Bulk Official Report Card Parser',
              updatedAt: new Date().toISOString(),
              updatedBy: 'Bulk Report Card Parser',
            },
          });
        }

        const studentEntry = separatedStudents.get(normKey)!;

        // Parse numerical columns matching grid anchors
        const ca1Cap = requestedMode === 'CA1_ONLY' ? ca1MaxScore : Math.max(20, ca1MaxScore);
        const ca1 = flatColMap.ca1 !== -1 ? parseScore(row[flatColMap.ca1], ca1Cap) : 0;
        const ca2 = flatColMap.ca2 !== -1 ? parseScore(row[flatColMap.ca2], 20) : 0;
        const currentExam = flatColMap.exam !== -1 ? parseScore(row[flatColMap.exam], 60) : 0;
        const explicitTermTotal = flatColMap.termTotal !== -1 ? parseScore(row[flatColMap.termTotal], 100) : 0;
        const explicitFinal = flatColMap.finalScore !== -1 ? parseScore(row[flatColMap.finalScore], 100) : 0;

        const normScores = computeNormalizedSubjectScores({
          ca1,
          ca2,
          currentExam,
          explicitTermTotal,
          explicitFinal,
          hasTermTotalCol: flatColMap.termTotal !== -1,
          hasFinalCol: flatColMap.finalScore !== -1,
        });

        const secondTermScore = flatColMap.term2 !== -1 ? parseScore(row[flatColMap.term2], 100) : undefined;
        const finalScore = normScores.finalScore;

        const grade = flatColMap.grade !== -1 && row[flatColMap.grade]
          ? String(row[flatColMap.grade]).trim().toUpperCase()
          : calculateGrade(finalScore);

        const comment = flatColMap.comment !== -1 && row[flatColMap.comment]
          ? String(row[flatColMap.comment]).trim()
          : finalScore >= 80 ? 'Exemplary academic understanding.' : finalScore >= 50 ? 'Satisfactory progress.' : 'Needs remedial clinic intervention.';

        studentEntry.subjects.push({
          subjectName: normalizeSubjectName(rawSubj),
          ca1,
          ca2,
          currentExam,
          currentTermTotal: normScores.currentTermTotal,
          secondTermScore,
          finalScore,
          grade,
          comment,
        });

        totalSubjectRowsParsed++;
      }
    } else if (wideHeaderRowIdx !== -1) {
      // MODE C: WIDE BROADSHEET FORMAT (1 student row, multiple subject columns — common for 1st CA sheets)
      const sheetClassHint =
        /^(YEAR|JSS|SSS|BASIC|GRADE|PRIMARY|NURSERY|PRE)/i.test(sheetName.trim()) ? sheetName.trim().toUpperCase() : '';

      for (let r = wideHeaderRowIdx + 1; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;

        const rawName = String(row[wideMetaCols.name] || '').trim();
        if (!rawName || rawName.length < 2) continue;
        if (/^(NAME|TOTAL|AVERAGE|CLASS AVERAGE|HIGHEST|LOWEST|PASS)/i.test(rawName)) continue;

        const rawClass =
          (wideMetaCols.class !== -1 ? String(row[wideMetaCols.class] || '').trim() : '') || sheetClassHint;
        const rawAdm = wideMetaCols.admNo !== -1 ? String(row[wideMetaCols.admNo] || '').trim() : '';
        const normKey = normalizeStudentName(rawName);
        const matched = findMatchingStudentRecord(rawName, rawClass, allStudents);

        if (!separatedStudents.has(normKey)) {
          separatedStudents.set(normKey, {
            rawName,
            normalizedName: normKey,
            rawClass: rawClass || matched?.className || 'YEAR 8',
            admissionNo: rawAdm || matched?.admissionNo,
            matchedStudent: matched,
            subjects: [],
            traits: {
              participatesVerbally: false,
              strugglesWithExamExecution: false,
              creativeThinker: false,
              inattentive: false,
              homeworkConsistency: 'Moderate',
              teacherNotes: `Imported via 1st CA Broadsheet Parser (${fileName})`,
              updatedAt: new Date().toISOString(),
              updatedBy: '1st CA Broadsheet Parser',
            },
          });
        }

        const studentEntry = separatedStudents.get(normKey)!;
        const isCa1Broadsheet = requestedMode !== 'FULL_TERM';

        wideSubjectCols.forEach((col) => {
          const rawCell = row[col.idx];
          if (rawCell === undefined || rawCell === null || String(rawCell).trim() === '' || String(rawCell).trim() === '-') {
            return;
          }
          const maxCap = isCa1Broadsheet ? ca1MaxScore : 100;
          const rawScore = parseScore(rawCell, maxCap);
          const finalScore = isCa1Broadsheet
            ? Math.min(100, Math.round((rawScore / ca1MaxScore) * 100))
            : rawScore;

          studentEntry.subjects.push({
            subjectName: col.subjectName,
            ca1: isCa1Broadsheet ? rawScore : 0,
            ca2: 0,
            currentExam: 0,
            currentTermTotal: finalScore,
            finalScore,
            grade: calculateGrade(finalScore),
            comment:
              finalScore >= 80
                ? 'Strong 1st CA mastery.'
                : finalScore >= 50
                ? 'Satisfactory 1st CA progress.'
                : 'Below 50% benchmark in 1st CA — remedial clinic recommended.',
          });
          totalSubjectRowsParsed++;
        });
      }
    } else {
      // MODE B: BLOCK / CARD FORMAT
      // Report card anchors typically repeat: "NAME: [Student Name]", "CLASS: [Class Name]"
      // followed by a mini-header for subjects, then rows of subjects
      let currentStudent: IntermediateStudent | null = null;
      let inSubjectTable = false;
      let cardColMap = {
        subject: 0,
        ca1: 1,
        ca2: 2,
        exam: 3,
        termTotal: 4,
        term2: 5,
        finalScore: 6,
        grade: 7,
        comment: 8,
      };

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r] || [];
        const fullRowText = row.map((c) => String(c || '').trim()).join(' ');

        // Check if row declares a new student card
        const nameMatch = fullRowText.match(/(?:NAME|STUDENT|LEARNER)\s*[:=\-]\s*([A-Za-z0-9\s.\-_]+?)(?:CLASS|ADM|SESSION|TERM|$)/i);
        const classMatch = fullRowText.match(/(?:CLASS|GRADE)\s*[:=\-]\s*([A-Za-z0-9\s.\-_]+?)(?:ADM|SESSION|TERM|$)/i);
        const admMatch = fullRowText.match(/(?:ADM(?:ISSION)?(?:\s*NO)?)\s*[:=\-]\s*([A-Za-z0-9\/\-_]+)/i);

        if (nameMatch && nameMatch[1].trim().length > 2) {
          const rawName = nameMatch[1].trim();
          const rawClass = classMatch ? classMatch[1].trim() : 'YEAR 8';
          const admNo = admMatch ? admMatch[1].trim() : undefined;
          const normKey = normalizeStudentName(rawName);

          const matched = findMatchingStudentRecord(rawName, rawClass, allStudents);

          currentStudent = {
            rawName,
            normalizedName: normKey,
            rawClass: rawClass || matched?.className || 'YEAR 8',
            admissionNo: admNo || matched?.admissionNo,
            matchedStudent: matched,
            subjects: [],
            traits: {
              participatesVerbally: false,
              strugglesWithExamExecution: false,
              creativeThinker: false,
              inattentive: false,
              homeworkConsistency: 'Moderate',
              teacherNotes: 'Imported via Multi-Student Document Parser',
              updatedAt: new Date().toISOString(),
              updatedBy: 'Multi-Student Document Parser',
            },
          };

          separatedStudents.set(normKey, currentStudent);
          inSubjectTable = false;
          continue;
        }

        // Check if row is the table header for subjects
        const subjHeaderIdx = findHeaderIndex(row, /^(SUBJECT|SUBJECTS|COURSE)/);
        if (subjHeaderIdx !== -1) {
          inSubjectTable = true;
          cardColMap = {
            subject: subjHeaderIdx,
            ca1: findHeaderIndex(row, /^(1ST CA|CA1|CA 1)/),
            ca2: findHeaderIndex(row, /^(2ND CA|CA2|CA 2)/),
            exam: findHeaderIndex(row, /^(CURRENT EXAM|EXAM)/),
            termTotal: findHeaderIndex(row, /^(CURRENT TERM TOTAL|TERM TOTAL|TOTAL)/),
            term2: findHeaderIndex(row, /^(2ND TERM SCORE|SECOND TERM|TERM 2)/),
            finalScore: findHeaderIndex(row, /^(FINAL SCORE|FINAL|OVERALL)/),
            grade: findHeaderIndex(row, /^(GRADE)/),
            comment: findHeaderIndex(row, /^(COMMENT|REMARK)/),
          };
          continue;
        }

        // If inside a student's card and found a subject row
        if (currentStudent && inSubjectTable) {
          const rawSubj = String(row[cardColMap.subject] || '').trim();
          if (!rawSubj || rawSubj.toUpperCase().startsWith('TOTAL') || rawSubj.toUpperCase().startsWith('AVERAGE')) {
            continue;
          }

          const ca1Cap = requestedMode === 'CA1_ONLY' ? ca1MaxScore : Math.max(20, ca1MaxScore);
          const ca1 = cardColMap.ca1 !== -1 ? parseScore(row[cardColMap.ca1], ca1Cap) : 0;
          const ca2 = cardColMap.ca2 !== -1 ? parseScore(row[cardColMap.ca2], 20) : 0;
          const currentExam = cardColMap.exam !== -1 ? parseScore(row[cardColMap.exam], 60) : 0;
          const explicitTermTotal = cardColMap.termTotal !== -1 ? parseScore(row[cardColMap.termTotal], 100) : 0;
          const explicitFinal = cardColMap.finalScore !== -1 ? parseScore(row[cardColMap.finalScore], 100) : 0;

          const normScores = computeNormalizedSubjectScores({
            ca1,
            ca2,
            currentExam,
            explicitTermTotal,
            explicitFinal,
            hasTermTotalCol: cardColMap.termTotal !== -1,
            hasFinalCol: cardColMap.finalScore !== -1,
          });

          const secondTermScore = cardColMap.term2 !== -1 ? parseScore(row[cardColMap.term2], 100) : undefined;
          const finalScore = normScores.finalScore;

          const grade = cardColMap.grade !== -1 && row[cardColMap.grade]
            ? String(row[cardColMap.grade]).trim().toUpperCase()
            : calculateGrade(finalScore);

          const comment = cardColMap.comment !== -1 && row[cardColMap.comment]
            ? String(row[cardColMap.comment]).trim()
            : finalScore >= 80 ? 'Exemplary achievement.' : 'Regular study required.';

          currentStudent.subjects.push({
            subjectName: normalizeSubjectName(rawSubj),
            ca1,
            ca2,
            currentExam,
            currentTermTotal: normScores.currentTermTotal,
            secondTermScore,
            finalScore,
            grade,
            comment,
          });

          totalSubjectRowsParsed++;
        }
      }
    }
  });

  // Determine effective assessmentMode
  let ca1OnlySubjects = 0;
  let totalSubjChecked = 0;
  separatedStudents.forEach((st) => {
    st.subjects.forEach((s) => {
      totalSubjChecked++;
      if (s.ca1 > 0 && s.ca2 === 0 && s.currentExam === 0) ca1OnlySubjects++;
    });
  });
  const effectiveMode: AssessmentMode =
    requestedMode === 'CA1_ONLY'
      ? 'CA1_ONLY'
      : requestedMode === 'FULL_TERM'
      ? 'FULL_TERM'
      : totalSubjChecked > 0 && ca1OnlySubjects >= totalSubjChecked / 2
      ? 'CA1_ONLY'
      : 'FULL_TERM';

  // Convert intermediate students to final StudentReportCardRecord list
  const reportCards: StudentReportCardRecord[] = [];
  const matchedNamesPreview: Array<{ original: string; normalized: string; studentId?: string; className: string }> = [];
  let matchedCount = 0;
  let unmatchedCount = 0;

  separatedStudents.forEach((intermediate) => {
    // If student has subjects, construct report card
    if (intermediate.subjects.length > 0) {
      const matched = intermediate.matchedStudent;
      if (matched) {
        matchedCount++;
        matchedNamesPreview.push({
          original: intermediate.rawName,
          normalized: intermediate.normalizedName,
          studentId: matched.id,
          className: matched.className,
        });
      } else {
        unmatchedCount++;
        matchedNamesPreview.push({
          original: intermediate.rawName,
          normalized: intermediate.normalizedName,
          className: intermediate.rawClass,
        });
      }

      // Check behavioral indicators from comments to set initial traits
      const allComments = (intermediate.subjects || []).map((s) => (s?.comment || '').toLowerCase()).join(' ');
      const traits: LearnerTraitsRecord = {
        participatesVerbally:
          intermediate.traits.participatesVerbally ||
          allComments.includes('verbal') ||
          allComments.includes('oral') ||
          allComments.includes('speaks well'),
        strugglesWithExamExecution:
          intermediate.traits.strugglesWithExamExecution ||
          allComments.includes('exam anxiety') ||
          allComments.includes('struggles') ||
          allComments.includes('time pressure') ||
          intermediate.subjects.some((s) => s.ca1 + s.ca2 > 30 && s.currentExam < 25),
        creativeThinker:
          intermediate.traits.creativeThinker ||
          allComments.includes('creative') ||
          allComments.includes('imaginative') ||
          allComments.includes('artistic'),
        inattentive:
          intermediate.traits.inattentive ||
          allComments.includes('inattentive') ||
          allComments.includes('distracted') ||
          allComments.includes('restless'),
        homeworkConsistency: 'Moderate',
        teacherNotes: intermediate.traits.teacherNotes,
        updatedAt: new Date().toISOString(),
        updatedBy: 'Bulk Report Card Parser',
      };

      const tierEval = computeStudentTier(intermediate.subjects, traits);

      const cardId = matched ? `rc-${matched.id}` : `rc-parsed-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const studentId = matched ? matched.id : `std-${(intermediate.normalizedName || '').toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

      const rawClassStr = String(intermediate.rawClass || matched?.className || '');
      const isSecClass =
        rawClassStr.includes('YEAR 7') ||
        rawClassStr.includes('YEAR 8') ||
        rawClassStr.includes('YEAR 9') ||
        rawClassStr.includes('YEAR 10') ||
        rawClassStr.includes('YEAR 11') ||
        rawClassStr.includes('YEAR 12');

      reportCards.push({
        id: cardId,
        studentId,
        studentName: matched ? matched.fullName : intermediate.rawName,
        admissionNo: intermediate.admissionNo || matched?.admissionNo || `JT/2026/${Math.floor(100 + Math.random() * 900)}`,
        className: intermediate.rawClass || matched?.className || 'YEAR 8',
        department: matched?.department || (isSecClass ? 'Secondary School' : 'Primary School'),
        academicSession: activeSession,
        term: activeTerm,
        assessmentMode: effectiveMode,
        ca1MaxScore,
        isBaselineSeed: false,
        subjects: intermediate.subjects,
        averageScore: tierEval.averageScore,
        tier: tierEval.tier,
        tierBadge: tierEval.tierBadge,
        tierReason: tierEval.tierReason,
        coreSubjectsFailed: tierEval.coreSubjectsFailed,
        learnerTraits: traits,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  });

  if (reportCards.length === 0) {
    errors.push('No valid student report cards could be extracted. Please ensure the document has either a flat table (NAME, CLASS, SUBJECTS, 1ST CA...), a wide broadsheet (NAME, CLASS, Subject Columns...), or card blocks.');
  }

  const quickAnalysis = reportCards.length > 0 ? generateQuickAcademicAnalysis(undefined, undefined, reportCards) : undefined;

  return {
    success: reportCards.length > 0,
    fileName,
    assessmentMode: effectiveMode,
    ca1MaxScore,
    totalCardsSeparated: reportCards.length,
    totalSubjectRowsParsed,
    reportCards,
    matchedStudentsCount: matchedCount,
    unmatchedStudentsCount: unmatchedCount,
    matchedNamesPreview: matchedNamesPreview.slice(0, 15),
    quickAnalysis,
    warnings,
    errors,
  };
}

/**
 * Generates an official downloadable CSV Report Card template pre-populated
 * with grid anchors and sample students (including MOHAMMED .O. ZAYD and ABU-SAEED AHMAD ADVIZE)
 */
export function generateOfficialReportCardCsvTemplate(): string {
  const headers = [
    'NAME',
    'CLASS',
    'SUBJECTS',
    '1ST CA',
    '2ND CA',
    'CURRENT EXAM',
    'CURRENT TERM TOTAL',
    '2ND TERM SCORE',
    'FINAL SCORE',
    'GRADE',
    'COMMENT',
  ];

  const sampleRows = [
    // MOHAMMED .O. ZAYD (Sample 1)
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'MATHEMATICS', '14', '16', '46', '76', '72', '74', 'B2', 'Good mathematical aptitude'],
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'ENGLISH LANGUAGE', '18', '17', '52', '87', '85', '86', 'A1', 'Distinction communication skills'],
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'BUSINESS STUDIES', '17', '18', '50', '85', '83', '84', 'A1', 'Active verbal participation in entrepreneurship case studies'],
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'CULTURAL & CREATIVE ART', '16', '17', '51', '84', '82', '83', 'A1', 'Creative thinker with high design flair'],
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'BASIC SCIENCE', '15', '14', '42', '71', '69', '70', 'B2', 'Consistent practical lab reports'],
    ['MOHAMMED .O. ZAYD', 'YEAR 8', 'COMPUTER STUDIES', '18', '19', '55', '92', '90', '91', 'A1', 'Excellence in algorithm design'],

    // ABU-SAEED AHMAD ADVIZE (Sample 2: High Potential Idea Learner / Blue Tier)
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'MATHEMATICS', '9', '11', '24', '44', '40', '42', 'E8', 'Struggles with timed exam execution; oral comprehension is much higher'],
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'ENGLISH LANGUAGE', '16', '17', '45', '78', '74', '76', 'B2', 'Strong verbal eloquence and debate skills'],
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'BUSINESS STUDIES', '18', '19', '51', '88', '84', '86', 'A1', 'Exceptional entrepreneurial ideation and business modeling'],
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'CULTURAL & CREATIVE ART', '19', '18', '54', '91', '89', '90', 'A1', 'Outstanding creative portfolio and visual storytelling'],
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'BASIC SCIENCE', '10', '12', '26', '48', '46', '47', 'D7', 'Calculation modules require structured remedial tutoring'],
    ['ABU-SAEED AHMAD ADVIZE', 'YEAR 8', 'BASIC TECHNOLOGY', '17', '16', '48', '81', '79', '80', 'A1', 'Highly gifted in practical conceptual drafting'],

    // OKONKWO EMMANUEL CHUKWUDI (Sample 3: Red Tier - Baseline Failure)
    ['OKONKWO EMMANUEL CHUKWUDI', 'YEAR 11', 'MATHEMATICS', '8', '9', '21', '38', '36', '37', 'F9', 'Immediate intervention required in calculus and trigonometry'],
    ['OKONKWO EMMANUEL CHUKWUDI', 'YEAR 11', 'ENGLISH LANGUAGE', '14', '15', '42', '71', '69', '70', 'B2', 'Good grammar and essay composition'],
    ['OKONKWO EMMANUEL CHUKWUDI', 'YEAR 11', 'PHYSICS', '9', '10', '22', '41', '39', '40', 'E8', 'Formula memorization and application friction'],
    ['OKONKWO EMMANUEL CHUKWUDI', 'YEAR 11', 'CHEMISTRY', '12', '14', '35', '61', '59', '60', 'C4', 'Average laboratory technique'],
    ['OKONKWO EMMANUEL CHUKWUDI', 'YEAR 11', 'BIOLOGY', '15', '16', '45', '76', '74', '75', 'B2', 'Good retention of anatomical diagrams'],

    // ADAMU MARYAM (Sample 4: Green Tier - Excellence Track)
    ['ADAMU MARYAM', 'YEAR 10', 'MATHEMATICS', '19', '19', '56', '94', '92', '93', 'A1', 'Flawless distinction performance in algebra'],
    ['ADAMU MARYAM', 'YEAR 10', 'ENGLISH LANGUAGE', '18', '19', '54', '91', '89', '90', 'A1', 'Excellence in prose and comprehension'],
    ['ADAMU MARYAM', 'YEAR 10', 'PHYSICS', '18', '18', '52', '88', '86', '87', 'A1', 'Outstanding theoretical mechanics mastery'],
    ['ADAMU MARYAM', 'YEAR 10', 'CHEMISTRY', '19', '18', '55', '92', '90', '91', 'A1', 'Consistent top-in-class laboratory analysis'],
    ['ADAMU MARYAM', 'YEAR 10', 'BIOLOGY', '19', '19', '54', '92', '90', '91', 'A1', 'Comprehensive botanical and physiological depth'],
  ];

  return [headers.join(','), ...sampleRows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))].join('\n');
}
