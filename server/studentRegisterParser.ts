import * as XLSX from 'xlsx';
import { StudentRecord, parseSessionAndTerm } from './studentStore.js';

export const MANDATORY_HEADINGS = [
  'Name',
  'Gender',
  'Returning/New',
  'Class',
  'Status',
  'Location',
  'Pay Status',
  'Text Book',
  'Note book',
] as const;

export type MandatoryHeading = (typeof MANDATORY_HEADINGS)[number];

export const FINANCIAL_HEADINGS = [
  'Invoice',
  'Amount Paid',
  'Balance',
  'Collection %',
] as const;

export interface ParsedStudentRegisterResult {
  isValid: boolean;
  fileName: string;
  totalRows: number;
  missingHeadings: string[];
  detectedColumns: string[];
  additionalColumns: string[];
  hasFinancialColumns: boolean;
  financialColumnsFound: string[];
  parsedRows: Partial<StudentRecord>[];
  financialSummary?: {
    totalInvoice: number;
    totalPaid: number;
    totalBalance: number;
    overallCollectionPercentage: number;
  };
  error?: string;
}

/**
 * Normalizes string for flexible matching
 */
function normalizeHeader(str: string): string {
  return (str || '').toLowerCase().replace(/[\s_\/\\-]+/g, '').trim();
}

/**
 * Cleans numerical currency / percentage strings (e.g., "₦195,000.00", "50%", "35,000")
 */
function cleanNumber(val: any): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'number') return isNaN(val) ? undefined : val;
  const str = String(val).replace(/[₦$€£,%\s]/g, '').trim();
  if (str === '' || str === '-' || str.toLowerCase() === 'nil' || str.toLowerCase() === 'free') {
    return 0;
  }
  const num = parseFloat(str);
  return isNaN(num) ? undefined : num;
}

/**
 * Maps and identifies standard column indices in header row
 */
export function validateAndMapHeaders(headers: string[]): {
  isValid: boolean;
  missing: string[];
  mandatoryMap: Record<MandatoryHeading, number>;
  financialMap: {
    invoice?: number;
    amountPaid?: number;
    balance?: number;
    collectionPct?: number;
  };
  additionalIndices: number[];
  admissionNoIndex?: number;
  parentPhoneIndex?: number;
  parentNameIndex?: number;
} {
  const mandatoryMap: Partial<Record<MandatoryHeading, number>> = {};
  const missing: string[] = [];
  const financialMap: {
    invoice?: number;
    amountPaid?: number;
    balance?: number;
    collectionPct?: number;
  } = {};

  const usedIndices = new Set<number>();

  MANDATORY_HEADINGS.forEach((target) => {
    const normTarget = normalizeHeader(target);

    let idx = headers.findIndex((h) => h.trim() === target);
    if (idx === -1) {
      idx = headers.findIndex((h) => h.trim().toLowerCase() === target.toLowerCase());
    }
    if (idx === -1) {
      idx = headers.findIndex((h) => normalizeHeader(h) === normTarget);
    }
    if (idx === -1) {
      if (target === 'Name') {
        idx = headers.findIndex((h) =>
          ['fullname', 'studentname', 'learnername', 'student'].includes(normalizeHeader(h))
        );
      } else if (target === 'Gender') {
        idx = headers.findIndex((h) => ['sex'].includes(normalizeHeader(h)));
      } else if (target === 'Returning/New') {
        idx = headers.findIndex((h) =>
          ['returningnew', 'returningornew', 'retnew', 'admissiontype'].includes(normalizeHeader(h))
        );
      } else if (target === 'Pay Status') {
        idx = headers.findIndex((h) =>
          ['paymentstatus', 'feestatus', 'tuitionstatus'].includes(normalizeHeader(h))
        );
      } else if (target === 'Text Book') {
        idx = headers.findIndex((h) =>
          ['textbooks', 'text_books', 'books'].includes(normalizeHeader(h))
        );
      } else if (target === 'Note book') {
        idx = headers.findIndex((h) =>
          ['notebooks', 'exercisebooks', 'note_books', 'exercisebook'].includes(normalizeHeader(h))
        );
      }
    }

    if (idx !== -1) {
      mandatoryMap[target] = idx;
      usedIndices.add(idx);
    } else {
      missing.push(target);
    }
  });

  // Detect Financial Columns: Invoice, Amount Paid, Balance, Collection %
  headers.forEach((h, idx) => {
    const norm = normalizeHeader(h);
    if (['invoice', 'invoiceno', 'invoiceamount', 'totalbill', 'tuitionfee', 'fee'].includes(norm) || norm.includes('invoice')) {
      financialMap.invoice = idx;
      usedIndices.add(idx);
    } else if (
      ['amountpaid', 'paid', 'tuitionpaid', 'feepaid', 'deposit', 'partpayment'].includes(norm) ||
      (norm.includes('amount') && norm.includes('paid'))
    ) {
      financialMap.amountPaid = idx;
      usedIndices.add(idx);
    } else if (
      ['balance', 'tuitionbalance', 'outstanding', 'arrears', 'dueamount'].includes(norm) ||
      norm.includes('balance')
    ) {
      financialMap.balance = idx;
      usedIndices.add(idx);
    } else if (
      ['collection', 'collection%', 'collectionrate', 'paid%', 'percentpaid', 'paymentrate'].includes(norm) ||
      (norm.includes('collection') && (norm.includes('%') || norm.includes('rate') || norm.includes('percent')))
    ) {
      financialMap.collectionPct = idx;
      usedIndices.add(idx);
    }
  });

  // Additional known columns
  let admissionNoIndex: number | undefined;
  let parentPhoneIndex: number | undefined;
  let parentNameIndex: number | undefined;

  headers.forEach((h, idx) => {
    const norm = normalizeHeader(h);
    if (['admissionno', 'admno', 'studentid', 'regno', 'id', 'studentnumber'].includes(norm)) {
      admissionNoIndex = idx;
      usedIndices.add(idx);
    } else if (['parentphone', 'phone', 'phonenumber', 'contactphone', 'gsm'].includes(norm)) {
      parentPhoneIndex = idx;
      usedIndices.add(idx);
    } else if (['parentname', 'parent', 'guardian', 'fathername', 'mothername'].includes(norm)) {
      parentNameIndex = idx;
      usedIndices.add(idx);
    }
  });

  const additionalIndices = headers
    .map((_, i) => i)
    .filter((i) => !usedIndices.has(i) && headers[i] && headers[i].trim().length > 0);

  return {
    isValid: missing.length === 0,
    missing,
    mandatoryMap: mandatoryMap as Record<MandatoryHeading, number>,
    financialMap,
    additionalIndices,
    admissionNoIndex,
    parentPhoneIndex,
    parentNameIndex,
  };
}

/**
 * Main parser: converts Excel (.xlsx/.xls) or CSV buffer into structured StudentRecords
 */
export function parseStudentRegisterSpreadsheet(
  buffer: Buffer | ArrayBuffer | string,
  fileName: string = 'student_register.xlsx',
  options?: { session?: string; term?: string }
): ParsedStudentRegisterResult {
  try {
    const { session: activeSession, term: activeTerm } = parseSessionAndTerm(
      options?.session || 'Session 2026/2027',
      options?.term || 'First Term'
    );

    let workbook: XLSX.WorkBook;

    if (typeof buffer === 'string') {
      workbook = XLSX.read(buffer, { type: 'string' });
    } else if (Buffer.isBuffer(buffer)) {
      workbook = XLSX.read(buffer, { type: 'buffer' });
    } else {
      workbook = XLSX.read(buffer, { type: 'array' });
    }

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        isValid: false,
        fileName,
        totalRows: 0,
        missingHeadings: [...MANDATORY_HEADINGS],
        detectedColumns: [],
        additionalColumns: [],
        hasFinancialColumns: false,
        financialColumnsFound: [],
        parsedRows: [],
        error: 'The uploaded workbook contains no sheets.',
      };
    }

    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows: any[][] = XLSX.utils.sheet_to_json(firstSheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (!rawRows || rawRows.length < 2) {
      return {
        isValid: false,
        fileName,
        totalRows: 0,
        missingHeadings: [...MANDATORY_HEADINGS],
        detectedColumns: [],
        additionalColumns: [],
        hasFinancialColumns: false,
        financialColumnsFound: [],
        parsedRows: [],
        error: 'Uploaded spreadsheet is empty or has no data rows.',
      };
    }

    // Locate header row (first row with at least 3 non-empty cells)
    let headerRowIndex = 0;
    for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
      const nonEmpty = rawRows[i].filter((cell) => String(cell || '').trim().length > 0);
      if (nonEmpty.length >= 3) {
        headerRowIndex = i;
        break;
      }
    }

    const rawHeaders = rawRows[headerRowIndex].map((h) => String(h || '').trim());
    const mapping = validateAndMapHeaders(rawHeaders);

    const financialColumnsFound: string[] = [];
    if (mapping.financialMap.invoice !== undefined) financialColumnsFound.push('Invoice');
    if (mapping.financialMap.amountPaid !== undefined) financialColumnsFound.push('Amount Paid');
    if (mapping.financialMap.balance !== undefined) financialColumnsFound.push('Balance');
    if (mapping.financialMap.collectionPct !== undefined) financialColumnsFound.push('Collection %');

    const additionalColumns = mapping.additionalIndices.map((i) => rawHeaders[i]);

    if (!mapping.isValid) {
      return {
        isValid: false,
        fileName,
        totalRows: 0,
        missingHeadings: mapping.missing,
        detectedColumns: rawHeaders,
        additionalColumns,
        hasFinancialColumns: financialColumnsFound.length > 0,
        financialColumnsFound,
        parsedRows: [],
        error: `Mandatory Headings Validation Failed: Missing required column(s): [${mapping.missing.join(
          ', '
        )}]. The parser strictly validates: Name, Gender, Returning/New, Class, Status, Location, Pay Status, Text Book, Note book.`,
      };
    }

    const parsedData: Partial<StudentRecord>[] = [];
    let sumInvoice = 0;
    let sumPaid = 0;
    let sumBalance = 0;

    for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.length === 0) continue;

      const nameVal = String(row[mapping.mandatoryMap['Name']] || '').trim();
      if (!nameVal) continue;

      const genderVal = String(row[mapping.mandatoryMap['Gender']] || '').trim();
      const returningNewVal = String(row[mapping.mandatoryMap['Returning/New']] || '').trim();
      const classVal = String(row[mapping.mandatoryMap['Class']] || '').trim().toUpperCase();
      const statusVal = String(row[mapping.mandatoryMap['Status']] || '').trim();
      const locationVal = String(row[mapping.mandatoryMap['Location']] || '').trim();
      const payStatusVal = String(row[mapping.mandatoryMap['Pay Status']] || '').trim();
      const textBookVal = String(row[mapping.mandatoryMap['Text Book']] || '').trim();
      const noteBookVal = String(row[mapping.mandatoryMap['Note book']] || '').trim();

      // Extract Financial Fields
      const invoiceVal =
        mapping.financialMap.invoice !== undefined ? cleanNumber(row[mapping.financialMap.invoice]) : undefined;
      const amountPaidVal =
        mapping.financialMap.amountPaid !== undefined
          ? cleanNumber(row[mapping.financialMap.amountPaid])
          : undefined;
      const balanceVal =
        mapping.financialMap.balance !== undefined ? cleanNumber(row[mapping.financialMap.balance]) : undefined;
      let collectionPctVal =
        mapping.financialMap.collectionPct !== undefined
          ? cleanNumber(row[mapping.financialMap.collectionPct])
          : undefined;

      // Reconcile and calculate missing financial fields
      let finalInvoice = invoiceVal;
      let finalPaid = amountPaidVal;
      let finalBalance = balanceVal;

      if (finalInvoice !== undefined && finalPaid !== undefined && finalBalance === undefined) {
        finalBalance = Math.max(0, finalInvoice - finalPaid);
      } else if (finalPaid !== undefined && finalBalance !== undefined && finalInvoice === undefined) {
        finalInvoice = finalPaid + finalBalance;
      } else if (finalInvoice !== undefined && finalBalance !== undefined && finalPaid === undefined) {
        finalPaid = Math.max(0, finalInvoice - finalBalance);
      }

      if (finalInvoice !== undefined && finalInvoice > 0 && finalPaid !== undefined && collectionPctVal === undefined) {
        collectionPctVal = Math.round((finalPaid / finalInvoice) * 1000) / 10;
      }

      if (finalInvoice) sumInvoice += finalInvoice;
      if (finalPaid) sumPaid += finalPaid;
      if (finalBalance) sumBalance += finalBalance;

      // Extract custom extra fields
      const customFields: Record<string, any> = {};
      mapping.additionalIndices.forEach((colIdx) => {
        const colName = rawHeaders[colIdx];
        if (colName && row[colIdx] !== undefined) {
          customFields[colName] = String(row[colIdx]).trim();
        }
      });

      const admNoVal =
        mapping.admissionNoIndex !== undefined && row[mapping.admissionNoIndex]
          ? String(row[mapping.admissionNoIndex]).trim()
          : customFields['Admission No'] || customFields['Adm No'] || undefined;

      const parentPhoneVal =
        mapping.parentPhoneIndex !== undefined && row[mapping.parentPhoneIndex]
          ? String(row[mapping.parentPhoneIndex]).trim()
          : customFields['Parent Phone'] || customFields['Phone'] || undefined;

      const parentNameVal =
        mapping.parentNameIndex !== undefined && row[mapping.parentNameIndex]
          ? String(row[mapping.parentNameIndex]).trim()
          : customFields['Parent Name'] || customFields['Parent'] || undefined;

      const isSecondary =
        classVal.includes('YEAR 7') ||
        classVal.includes('YEAR 8') ||
        classVal.includes('YEAR 9') ||
        classVal.includes('YEAR 10') ||
        classVal.includes('YEAR 11') ||
        classVal.includes('YEAR 12') ||
        classVal.includes('SS') ||
        classVal.includes('JS');

      const department = isSecondary ? 'Secondary School' : 'Primary School';

      parsedData.push({
        fullName: nameVal.toUpperCase(),
        admissionNo: admNoVal,
        gender: genderVal.toLowerCase().startsWith('m') ? 'Male' : 'Female',
        className: classVal,
        department,
        status: statusVal.toLowerCase().includes('inact')
          ? 'INACTIVE'
          : statusVal.toLowerCase().includes('left')
          ? 'LEFT'
          : 'ACTIVE',
        location: locationVal,
        payStatus: payStatusVal,
        textBook: textBookVal,
        noteBook: noteBookVal,
        returningOrNew: returningNewVal,
        invoiceAmount: finalInvoice,
        amountPaid: finalPaid,
        balance: finalBalance,
        collectionPercentage: collectionPctVal,
        tuitionPaid: finalPaid,
        tuitionBalance: finalBalance,
        financialClearance:
          finalBalance !== undefined
            ? finalBalance <= 0
              ? 'Cleared'
              : finalBalance > 100000
              ? 'Blocked'
              : 'Arrears'
            : undefined,
        parentName: parentNameVal,
        parentPhone: parentPhoneVal,
        academicSession: activeSession,
        academicTerm: activeTerm,
        customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
      });
    }

    const overallCollectionPct =
      sumInvoice > 0 ? Math.round((sumPaid / sumInvoice) * 1000) / 10 : 100;

    return {
      isValid: true,
      fileName,
      totalRows: parsedData.length,
      missingHeadings: [],
      detectedColumns: rawHeaders,
      additionalColumns,
      hasFinancialColumns: financialColumnsFound.length > 0,
      financialColumnsFound,
      parsedRows: parsedData,
      financialSummary: {
        totalInvoice: sumInvoice,
        totalPaid: sumPaid,
        totalBalance: sumBalance,
        overallCollectionPercentage: overallCollectionPct,
      },
    };
  } catch (err: any) {
    return {
      isValid: false,
      fileName,
      totalRows: 0,
      missingHeadings: [...MANDATORY_HEADINGS],
      detectedColumns: [],
      additionalColumns: [],
      hasFinancialColumns: false,
      financialColumnsFound: [],
      parsedRows: [],
      error: `Spreadsheet parser error: ${err?.message || 'Invalid spreadsheet file'}`,
    };
  }
}
