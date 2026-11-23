import React, { useState, useRef, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { Student } from '../../types';
import { supabase } from '../../supabaseClient';
import {
  canViewFinancialData,
  formatNaira,
  formatCollectionPct,
} from '../../utils/authVisibility';
import { appFetch } from '../../utils/apiResolution';
import * as XLSX from 'xlsx';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Check,
  X,
  FileText,
  Sparkles,
  ArrowRight,
  Database,
  Trash2,
  ShieldCheck,
  Layers,
  CheckCheck,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  TrendingUp,
  DollarSign,
  UserPlus,
  Archive,
} from 'lucide-react';
import {
  archiveRosterFileAndLog,
  ArchiveRosterResult,
  validateComplianceFile,
  COMPLIANCE_BUCKET_NAME,
  COMPLIANCE_MAX_FILE_SIZE_BYTES,
} from '../../services/complianceStorage';

interface BulkStudentRegisterImportProps {
  onImportSuccess?: (count: number) => void;
  className?: string;
  isCompact?: boolean;
}

// 1. Mandatory Headings (Strictly required in exact spreadsheet layout)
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

// Financial Headings (Governed by Business Rule 2: Strictly hidden unless Admin, ED, Chairman, HOS, Proprietress)
export const FINANCIAL_HEADINGS = [
  'Invoice',
  'Amount Paid',
  'Balance',
  'Collection %',
] as const;

// Full Executive CSV Template (With Financial Columns for Authorized Leaders)
const EXECUTIVE_CSV_TEMPLATE = `Name,Gender,Returning/New,Class,Status,Location,Pay Status,Text Book,Note book,Invoice,Amount Paid,Balance,Collection %,Parent Phone,Remarks
ADAMU MARYAM,Female,Returning,YEAR 10,Active,Lokoja (Town),Paid,Issued,Issued,195000,195000,0,100%,+234 807 103 324,Secondary Science Class
ABU-SAEED ABDULRAUF,Male,Returning,YEAR 11,Active,Lokoja (Ganaja Road),Part Payment,Issued,Pending,195000,160000,35000,82.1%,+234 802 113 573,Boarding student
OLUWATIMILEHIN JESSE,Male,New,YEAR 8,Active,Lokoja (Adankolo),Paid,Issued,Issued,195000,195000,0,100%,+234 814 119 667,Prefect candidate
OLAWALE CHURCHILL,Female,Returning,YEAR 5,Active,Lokoja (GRA),Paid,Issued,Issued,180000,180000,0,100%,+234 807 121 052,Primary Prefect
OYEDEPO JOSHUA,Male,New,YEAR 4,Active,Lokoja (Phase 1),Owing,Pending,Issued,180000,100000,80000,55.6%,+234 806 120 775,Bus route 2
GLORY OLAWALE,Male,Returning,YEAR 9,Active,Lokoja (Lokongoma),Paid,Issued,Issued,195000,195000,0,100%,+234 809 105 817,Honors student
ADEKUNLE PREVAIL,Female,Returning,YEAR 7,Active,Lokoja (Barracks Road),Paid,Issued,Issued,195000,195000,0,100%,+234 805 102 770,Junior intake
OLORUNDARE OLUWALONIMI,Female,New,NURSERY,Active,Lokoja (Felele),Paid,Issued,Issued,150000,150000,0,100%,+234 813 103 878,Early years`;

// Academic Roster CSV Template (For Staff / Teachers - Zero Financial Columns)
const ACADEMIC_CSV_TEMPLATE = `Name,Gender,Returning/New,Class,Status,Location,Pay Status,Text Book,Note book,Parent Phone,Remarks
ADAMU MARYAM,Female,Returning,YEAR 10,Active,Lokoja (Town),Paid,Issued,Issued,+234 807 103 324,Secondary Science Class
ABU-SAEED ABDULRAUF,Male,Returning,YEAR 11,Active,Lokoja (Ganaja Road),Part Payment,Issued,Pending,+234 802 113 573,Boarding student
OLUWATIMILEHIN JESSE,Male,New,YEAR 8,Active,Lokoja (Adankolo),Paid,Issued,Issued,+234 814 119 667,Prefect candidate
OLAWALE CHURCHILL,Female,Returning,YEAR 5,Active,Lokoja (GRA),Paid,Issued,Issued,+234 807 121 052,Primary Prefect
OYEDEPO JOSHUA,Male,New,YEAR 4,Active,Lokoja (Phase 1),Owing,Pending,Issued,+234 806 120 775,Bus route 2
GLORY OLAWALE,Male,Returning,YEAR 9,Active,Lokoja (Lokongoma),Paid,Issued,Issued,+234 809 105 817,Honors student
ADEKUNLE PREVAIL,Female,Returning,YEAR 7,Active,Lokoja (Barracks Road),Paid,Issued,Issued,+234 805 102 770,Junior intake
OLORUNDARE OLUWALONIMI,Female,New,NURSERY,Active,Lokoja (Felele),Paid,Issued,Issued,+234 813 103 878,Early years`;

export interface ParsedStudentRow {
  // Exact 9 mandatory fields
  Name: string;
  Gender: string;
  'Returning/New': string;
  Class: string;
  Status: string;
  Location: string;
  'Pay Status': string;
  'Text Book': string;
  'Note book': string;
  // Financial fields (Subject to Business Rule 2 role visibility)
  Invoice?: number;
  'Amount Paid'?: number;
  Balance?: number;
  'Collection %'?: number;
  // Flexible custom fields beyond mandatory headings
  customFields?: Record<string, string>;
}

export const BulkStudentRegisterImport: React.FC<BulkStudentRegisterImportProps> = ({
  onImportSuccess,
  className = '',
  isCompact = false,
}) => {
  const { bulkImportStudents, currentUser, academicSession, academicTerm, refreshTelemetry } = useSchool();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Business Rule 2: Determine if current user role is authorized to view financial data
  const canViewFinances = useMemo(() => {
    return canViewFinancialData(currentUser.role);
  }, [currentUser.role]);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [additionalColumns, setAdditionalColumns] = useState<string[]>([]);
  const [missingHeadings, setMissingHeadings] = useState<string[]>([]);
  const [detectedFinancialCols, setDetectedFinancialCols] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [rawFileBuffer, setRawFileBuffer] = useState<ArrayBuffer | null>(null);
  const [replaceExistingRoster, setReplaceExistingRoster] = useState<boolean>(true);

  const [importStatus, setImportStatus] = useState<{
    success: boolean;
    count: number;
    addedCount: number;
    updatedCount: number;
    unchangedCount: number;
    dbSyncedCount: number;
    dbNotice?: string;
    message: string;
    complianceArchive?: ArchiveRosterResult;
  } | null>(null);

  // Trigger Download of CSV Template matching caller authorization
  const handleDownloadTemplate = () => {
    const csvContent = canViewFinances ? EXECUTIVE_CSV_TEMPLATE : ACADEMIC_CSV_TEMPLATE;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      canViewFinances
        ? 'julitola_student_register_executive_template.csv'
        : 'julitola_student_register_academic_template.csv'
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper string normalizer for robust header matching
  const normalize = (str: string): string => {
    return (str || '').toLowerCase().replace(/[\s_\/\\-]+/g, '').trim();
  };

  // Cleans currency / percentage numbers (e.g., "₦195,000", "50%", "35,000")
  const parseNum = (val: any): number | undefined => {
    if (val === undefined || val === null || val === '') return undefined;
    if (typeof val === 'number') return isNaN(val) ? undefined : val;
    const clean = String(val).replace(/[₦$€£,%\s]/g, '').trim();
    if (clean === '' || clean === '-' || clean.toLowerCase() === 'nil') return 0;
    const num = parseFloat(clean);
    return isNaN(num) ? undefined : num;
  };

  // Validate presence of all 9 mandatory headings and locate financial columns
  const validateHeaders = (headers: string[]): {
    isValid: boolean;
    missing: string[];
    headingMap: Record<MandatoryHeading, number>;
    financialMap: {
      invoice?: number;
      amountPaid?: number;
      balance?: number;
      collectionPct?: number;
    };
    additional: string[];
    financialFound: string[];
  } => {
    const headingMap: Partial<Record<MandatoryHeading, number>> = {};
    const missing: string[] = [];
    const usedIndices = new Set<number>();

    MANDATORY_HEADINGS.forEach((mandatoryHeading) => {
      const normTarget = normalize(mandatoryHeading);

      let idx = headers.findIndex((h) => h.trim() === mandatoryHeading);
      if (idx === -1) {
        idx = headers.findIndex((h) => h.trim().toLowerCase() === mandatoryHeading.toLowerCase());
      }
      if (idx === -1) {
        idx = headers.findIndex((h) => normalize(h) === normTarget);
      }
      if (idx === -1) {
        if (mandatoryHeading === 'Name') {
          idx = headers.findIndex((h) =>
            ['fullname', 'studentname', 'learnername', 'student'].includes(normalize(h))
          );
        } else if (mandatoryHeading === 'Gender') {
          idx = headers.findIndex((h) => ['sex'].includes(normalize(h)));
        } else if (mandatoryHeading === 'Returning/New') {
          idx = headers.findIndex((h) =>
            ['returningnew', 'returningornew', 'retnew', 'admissiontype'].includes(normalize(h))
          );
        } else if (mandatoryHeading === 'Pay Status') {
          idx = headers.findIndex((h) =>
            ['paymentstatus', 'feestatus', 'tuitionstatus'].includes(normalize(h))
          );
        } else if (mandatoryHeading === 'Text Book') {
          idx = headers.findIndex((h) =>
            ['textbooks', 'text_books', 'books'].includes(normalize(h))
          );
        } else if (mandatoryHeading === 'Note book') {
          idx = headers.findIndex((h) =>
            ['notebooks', 'exercisebooks', 'note_books', 'exercisebook'].includes(normalize(h))
          );
        }
      }

      if (idx !== -1) {
        headingMap[mandatoryHeading] = idx;
        usedIndices.add(idx);
      } else {
        missing.push(mandatoryHeading);
      }
    });

    // Detect Financial Columns
    const financialMap: {
      invoice?: number;
      amountPaid?: number;
      balance?: number;
      collectionPct?: number;
    } = {};
    const financialFound: string[] = [];

    headers.forEach((h, idx) => {
      const norm = normalize(h);
      if (['invoice', 'invoiceno', 'invoiceamount', 'totalbill', 'tuitionfee', 'fee'].includes(norm) || norm.includes('invoice')) {
        financialMap.invoice = idx;
        financialFound.push('Invoice');
        usedIndices.add(idx);
      } else if (
        ['amountpaid', 'paid', 'tuitionpaid', 'feepaid', 'deposit', 'partpayment'].includes(norm) ||
        (norm.includes('amount') && norm.includes('paid'))
      ) {
        financialMap.amountPaid = idx;
        financialFound.push('Amount Paid');
        usedIndices.add(idx);
      } else if (
        ['balance', 'tuitionbalance', 'outstanding', 'arrears', 'dueamount'].includes(norm) ||
        norm.includes('balance')
      ) {
        financialMap.balance = idx;
        financialFound.push('Balance');
        usedIndices.add(idx);
      } else if (
        ['collection', 'collection%', 'collectionrate', 'paid%', 'percentpaid'].includes(norm) ||
        (norm.includes('collection') && (norm.includes('%') || norm.includes('rate')))
      ) {
        financialMap.collectionPct = idx;
        financialFound.push('Collection %');
        usedIndices.add(idx);
      }
    });

    const additional = headers.filter((h, i) => !usedIndices.has(i) && h.trim().length > 0);

    return {
      isValid: missing.length === 0,
      missing,
      headingMap: headingMap as Record<MandatoryHeading, number>,
      financialMap,
      additional,
      financialFound,
    };
  };

  // Parse file buffer (supports CSV, XLSX, XLS, TSV, TXT via SheetJS)
  const processSpreadsheetBuffer = (buffer: ArrayBuffer, filename: string) => {
    try {
      const workbook = XLSX.read(buffer, { type: 'array' });
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        setParseError('The uploaded workbook contains no sheets.');
        return;
      }

      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });

      if (!rawRows || rawRows.length < 2) {
        setParseError('Uploaded file appears to be empty or missing data rows.');
        return;
      }

      // Identify header row
      let headerRowIndex = 0;
      for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
        const nonEmpty = rawRows[i].filter((cell: any) => String(cell || '').trim().length > 0);
        if (nonEmpty.length >= 3) {
          headerRowIndex = i;
          break;
        }
      }

      const rawHeaders = rawRows[headerRowIndex].map((h: any) => String(h || '').trim());
      setDetectedColumns(rawHeaders);

      // Validate 9 mandatory headings
      const validation = validateHeaders(rawHeaders);
      setMissingHeadings(validation.missing);
      setAdditionalColumns(validation.additional);
      setDetectedFinancialCols(validation.financialFound);

      if (!validation.isValid) {
        setParseError(
          `Mandatory Headings Validation Failed: Missing required column(s): [${validation.missing.join(
            ', '
          )}]. The parser strictly enforces: Name, Gender, Returning/New, Class, Status, Location, Pay Status, Text Book, Note book.`
        );
        setParsedRows([]);
        return;
      }

      // Parse data rows
      const parsedData: ParsedStudentRow[] = [];
      const headingMap = validation.headingMap;
      const financialMap = validation.financialMap;

      for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
        const row = rawRows[r];
        if (!row || row.length === 0) continue;

        const nameVal = String(row[headingMap['Name']] || '').trim();
        if (!nameVal) continue;

        const genderVal = String(row[headingMap['Gender']] || '').trim();
        const returningNewVal = String(row[headingMap['Returning/New']] || '').trim();
        const classVal = String(row[headingMap['Class']] || '').trim();
        const statusVal = String(row[headingMap['Status']] || '').trim();
        const locationVal = String(row[headingMap['Location']] || '').trim();
        const payStatusVal = String(row[headingMap['Pay Status']] || '').trim();
        const textBookVal = String(row[headingMap['Text Book']] || '').trim();
        const noteBookVal = String(row[headingMap['Note book']] || '').trim();

        // Extract financial numbers if columns present
        const inv = financialMap.invoice !== undefined ? parseNum(row[financialMap.invoice]) : undefined;
        const paid = financialMap.amountPaid !== undefined ? parseNum(row[financialMap.amountPaid]) : undefined;
        const bal = financialMap.balance !== undefined ? parseNum(row[financialMap.balance]) : undefined;
        let colPct = financialMap.collectionPct !== undefined ? parseNum(row[financialMap.collectionPct]) : undefined;

        // Reconcile missing financial values
        let finalInv = inv;
        let finalPaid = paid;
        let finalBal = bal;

        if (finalInv !== undefined && finalPaid !== undefined && finalBal === undefined) {
          finalBal = Math.max(0, finalInv - finalPaid);
        } else if (finalPaid !== undefined && finalBal !== undefined && finalInv === undefined) {
          finalInv = finalPaid + finalBal;
        } else if (finalInv !== undefined && finalBal !== undefined && finalPaid === undefined) {
          finalPaid = Math.max(0, finalInv - finalBal);
        }

        if (finalInv !== undefined && finalInv > 0 && finalPaid !== undefined && colPct === undefined) {
          colPct = Math.round((finalPaid / finalInv) * 1000) / 10;
        }

        // Capture extra custom columns
        const customFields: Record<string, string> = {};
        validation.additional.forEach((colName) => {
          const colIdx = rawHeaders.indexOf(colName);
          if (colIdx !== -1 && row[colIdx] !== undefined) {
            customFields[colName] = String(row[colIdx]).trim();
          }
        });

        parsedData.push({
          Name: nameVal,
          Gender: genderVal || 'Female',
          'Returning/New': returningNewVal || 'Returning',
          Class: classVal || 'YEAR 7',
          Status: statusVal || 'Active',
          Location: locationVal || 'Lokoja (Town)',
          'Pay Status': payStatusVal || (finalBal === 0 ? 'Paid' : 'Part Payment'),
          'Text Book': textBookVal || 'Issued',
          'Note book': noteBookVal || 'Issued',
          Invoice: finalInv,
          'Amount Paid': finalPaid,
          Balance: finalBal,
          'Collection %': colPct,
          customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
        });
      }

      if (parsedData.length === 0) {
        setParseError('No valid data rows found under the verified header layout.');
        setParsedRows([]);
        return;
      }

      setParsedRows(parsedData);
      setSelectedFileName(`${filename} (${parsedData.length} Validated Records)`);
      setParseError(null);
      setImportStatus(null);
    } catch (err: any) {
      setParseError(`Spreadsheet parsing error: ${err?.message || 'Invalid file format'}`);
      setParsedRows([]);
    }
  };

  const handleFile = (file: File) => {
    setSelectedFileName(file.name);
    setParseError(null);
    setImportStatus(null);

    // Strict compliance check for Supabase Storage Bucket 'roster-compliance-archives' (50MB, .csv, .xls, .xlsx)
    const complianceVal = validateComplianceFile(file.name, file.size);
    if (!complianceVal.valid) {
      setParseError(complianceVal.error || 'Compliance file validation failed.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const buffer = e.target?.result as ArrayBuffer;
      if (buffer) {
        setRawFileBuffer(buffer);
        processSpreadsheetBuffer(buffer, file.name);
      }
    };
    reader.onerror = () => {
      setParseError('Unable to read selected file from storage.');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  // Load sample dataset
  const handleLoadSampleData = () => {
    const content = canViewFinances ? EXECUTIVE_CSV_TEMPLATE : ACADEMIC_CSV_TEMPLATE;
    const lines = content.trim().split('\n');
    const headers = lines[0].split(',').map((h) => h.trim());
    const validation = validateHeaders(headers);

    setDetectedColumns(headers);
    setMissingHeadings(validation.missing);
    setAdditionalColumns(validation.additional);
    setDetectedFinancialCols(validation.financialFound);

    const sampleRows: ParsedStudentRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 9) continue;

      let inv = canViewFinances && cols[9] ? parseNum(cols[9]) : undefined;
      let paid = canViewFinances && cols[10] ? parseNum(cols[10]) : undefined;
      let bal = canViewFinances && cols[11] ? parseNum(cols[11]) : undefined;
      let colPct = canViewFinances && cols[12] ? parseNum(cols[12]) : undefined;

      sampleRows.push({
        Name: cols[0],
        Gender: cols[1],
        'Returning/New': cols[2],
        Class: cols[3],
        Status: cols[4],
        Location: cols[5],
        'Pay Status': cols[6],
        'Text Book': cols[7],
        'Note book': cols[8],
        Invoice: inv,
        'Amount Paid': paid,
        Balance: bal,
        'Collection %': colPct,
        customFields: {
          'Parent Phone': (canViewFinances ? cols[13] : cols[9]) || '',
          Remarks: (canViewFinances ? cols[14] : cols[10]) || '',
        },
      });
    }

    setParsedRows(sampleRows);
    setSelectedFileName('verified_official_student_register.xlsx (8 Learners)');
    setParseError(null);
    setImportStatus(null);
  };

  // Financial aggregates calculation for preview
  const previewFinancialSummary = useMemo(() => {
    if (!canViewFinances || parsedRows.length === 0) return null;
    let totalInv = 0;
    let totalPaid = 0;
    let totalBal = 0;
    let countWithFin = 0;

    parsedRows.forEach((r) => {
      if (r.Invoice !== undefined || r['Amount Paid'] !== undefined) {
        countWithFin++;
        totalInv += r.Invoice || 0;
        totalPaid += r['Amount Paid'] || 0;
        totalBal += r.Balance !== undefined ? r.Balance : Math.max(0, (r.Invoice || 0) - (r['Amount Paid'] || 0));
      }
    });

    const collectionPct = totalInv > 0 ? Math.round((totalPaid / totalInv) * 1000) / 10 : 100;
    return {
      countWithFin,
      totalInv,
      totalPaid,
      totalBal,
      collectionPct,
    };
  }, [canViewFinances, parsedRows]);

  // Execute database upsert and update school context registry
  const handleExecuteImport = async () => {
    if (parsedRows.length === 0) return;
    setIsImporting(true);
    setParseError(null);

    // Prepare Supabase records matching table schema
    const dbRecords = parsedRows.map((row) => ({
      Name: row.Name,
      Gender: row.Gender,
      'Returning/New': row['Returning/New'],
      Class: row.Class,
      Status: row.Status,
      Location: row.Location,
      'Pay Status': row['Pay Status'],
      'Text Book': row['Text Book'],
      'Note book': row['Note book'],
    }));

    let liveDbSuccessCount = 0;
    let dbErrorMessage: string | null = null;

    try {
      const chunkSize = 50;
      for (let i = 0; i < dbRecords.length; i += chunkSize) {
        const chunk = dbRecords.slice(i, i + chunkSize);
        const { error: insertErr } = await supabase.from('students').insert(chunk);
        if (insertErr) {
          dbErrorMessage = insertErr.message;
        } else {
          liveDbSuccessCount += chunk.length;
        }
      }
    } catch (dbErr: any) {
      dbErrorMessage = dbErr?.message || 'Database connection error';
    }

    // Map into Student records for upserting
    const mappedStudents: Partial<Student>[] = parsedRows.map((row, idx) => {
      const isSec =
        row.Class.toUpperCase().includes('YEAR 7') ||
        row.Class.toUpperCase().includes('YEAR 8') ||
        row.Class.toUpperCase().includes('YEAR 9') ||
        row.Class.toUpperCase().includes('YEAR 10') ||
        row.Class.toUpperCase().includes('YEAR 11') ||
        row.Class.toUpperCase().includes('YEAR 12') ||
        row.Class.toUpperCase().includes('SS') ||
        row.Class.toUpperCase().includes('JS');

      const isPaid =
        row['Pay Status'].toLowerCase().includes('paid') ||
        row['Pay Status'].toLowerCase().includes('cleared');
      const isOwing =
        row['Pay Status'].toLowerCase().includes('owing') ||
        row['Pay Status'].toLowerCase().includes('part');

      const statusClean = row.Status.toLowerCase().includes('inact')
        ? 'INACTIVE'
        : row.Status.toLowerCase().includes('left')
        ? 'LEFT'
        : 'ACTIVE';

      const finalInv = row.Invoice !== undefined ? row.Invoice : 195000;
      const finalPaid = row['Amount Paid'] !== undefined ? row['Amount Paid'] : isPaid ? 195000 : 160000;
      const finalBal = row.Balance !== undefined ? row.Balance : isPaid ? 0 : 35000;
      const colPct =
        row['Collection %'] !== undefined
          ? row['Collection %']
          : finalInv > 0
          ? Math.round((finalPaid / finalInv) * 1000) / 10
          : 100;

      return {
        admissionNo:
          row.customFields?.['Admission No'] ||
          row.customFields?.['Adm No'] ||
          `JT/2026/${String(100 + idx + Math.floor(Math.random() * 800))}`,
        fullName: row.Name.toUpperCase(),
        gender: row.Gender.toLowerCase().startsWith('m') ? 'Male' : 'Female',
        className: row.Class.toUpperCase(),
        department: isSec ? 'Secondary School' : 'Primary School',
        status: statusClean,
        learnerType: row.Location.toLowerCase().includes('trans')
          ? 'Transport'
          : row.Location.toLowerCase().includes('board')
          ? 'Boarding'
          : 'Day',
        financialClearance: finalBal <= 0 ? 'Cleared' : finalBal > 100000 ? 'Blocked' : 'Arrears',
        tuitionBalance: finalBal,
        tuitionPaid: finalPaid,
        invoiceAmount: finalInv,
        amountPaid: finalPaid,
        balance: finalBal,
        collectionPercentage: colPct,
        parentName: row.customFields?.['Parent Name'] || row.customFields?.['Parent'] || 'Parent / Guardian',
        parentPhone: row.customFields?.['Parent Phone'] || row.customFields?.['Phone'] || '+234 803 000 0000',
        location: row.Location,
        payStatus: row['Pay Status'],
        textBook: row['Text Book'],
        noteBook: row['Note book'],
        returningOrNew: row['Returning/New'],
        academicSession: academicSession || 'Session 2026/2027',
        academicTerm: academicTerm || 'First Term',
        clearanceSession: academicSession || 'Session 2026/2027',
        clearanceTerm: academicTerm || 'First Term',
        customFields: row.customFields,
      };
    });

    // Business Rule 1: Execute dataset upserting mapped to active Session 2026/2027 - FIRST TERM
    const result = bulkImportStudents(mappedStudents, {
      session: academicSession,
      term: academicTerm,
      replaceAll: replaceExistingRoster,
    });

    // Automated Compliance Archiving into Supabase Storage 'roster-compliance-archives' & 'compliance_logs' audit table
    let complianceArchiveResult: ArchiveRosterResult | undefined;
    try {
      let bufferToArchive = rawFileBuffer;
      let archiveName = selectedFileName?.split(' ')[0] || 'school_register.csv';
      if (!bufferToArchive) {
        const csvContent = canViewFinances ? EXECUTIVE_CSV_TEMPLATE : ACADEMIC_CSV_TEMPLATE;
        bufferToArchive = new TextEncoder().encode(csvContent).buffer;
        archiveName = 'school_register.csv';
      }

      complianceArchiveResult = await archiveRosterFileAndLog({
        fileData: bufferToArchive,
        originalFileName: archiveName,
        adminUserId: currentUser?.id || 'usr-admin',
        recordCount: result.importedCount,
        importType: 'student',
      });
    } catch (archiveErr: any) {
      console.warn('Compliance archive error during student import:', archiveErr);
    }

    // Sync with backend persistent store & visibility middleware
    try {
      await appFetch('/api/students/bulk-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role || 'Admin',
        },
        body: JSON.stringify({
          students: mappedStudents,
          replaceAll: replaceExistingRoster,
          fileName: selectedFileName || 'bulk_import.xlsx',
          userRole: currentUser.role,
          userName: currentUser.name,
          session: academicSession,
          term: academicTerm,
        }),
      });
    } catch (apiErr) {
      console.warn('Backend student upsert persistent sync notice:', apiErr);
    }

    // Force instant telemetry refresh from database to re-hydrate state and trigger portal calculation hooks
    try {
      await refreshTelemetry();
    } catch (telErr) {
      console.warn('Telemetry refresh notice:', telErr);
    }

    setIsImporting(false);

    setImportStatus({
      success: true,
      count: result.importedCount,
      addedCount: result.addedCount,
      updatedCount: result.updatedCount,
      unchangedCount: result.unchangedCount,
      dbSyncedCount: liveDbSuccessCount,
      dbNotice: dbErrorMessage || undefined,
      complianceArchive: complianceArchiveResult,
      message: `Processed ${result.importedCount} student records: ${result.updatedCount} existing profile(s) updated / blanks filled, ${result.addedCount} new learner(s) appended.`,
    });

    if (onImportSuccess) {
      onImportSuccess(result.importedCount);
    }
  };

  const handleClear = () => {
    setParsedRows([]);
    setSelectedFileName(null);
    setParseError(null);
    setMissingHeadings([]);
    setDetectedColumns([]);
    setAdditionalColumns([]);
    setDetectedFinancialCols([]);
    setImportStatus(null);
    setRawFileBuffer(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden text-left ${className}`}
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 via-white to-indigo-50/30">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 rounded border border-indigo-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-indigo-600" />
              9 Mandatory Headings Validator
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="px-2 py-0.5 text-[10px] font-bold text-purple-800 bg-purple-50 rounded border border-purple-200 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-purple-600" />
              Re-upload Upsert Support
            </span>
            <span className="text-xs text-slate-400">·</span>
            {canViewFinances ? (
              <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 rounded border border-emerald-200 flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-emerald-600" />
                Financial Columns Visible ({currentUser.role})
              </span>
            ) : (
              <span className="px-2 py-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 rounded border border-amber-200 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-600" />
                Academic Roster Mode (Financials Restricted)
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <span>Bulk Student Register Import & Dataset Upsert</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Strict file parser validates all 9 mandatory headings, supports dataset re-uploading with upsert logic (updating profiles to fill blanks and appending new learners), and enforces role-based financial visibility.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer hover:border-slate-400"
            title={canViewFinances ? 'Download Executive Template (Includes Invoices & Fees)' : 'Download Academic Roster Template'}
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>{canViewFinances ? 'Download Executive CSV Template' : 'Download Academic CSV Template'}</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSampleData}
            className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Load Sample Register</span>
          </button>
        </div>
      </div>

      {/* Mandatory Headings Policy Banner */}
      <div className="px-4 sm:px-6 py-3 bg-slate-50/80 border-b border-slate-200/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
              9 Mandatory Headings Required:
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MANDATORY_HEADINGS.map((heading) => {
              const isMissing = missingHeadings.includes(heading);
              const isDetected =
                detectedColumns.length > 0 && !isMissing && parsedRows.length > 0;
              return (
                <span
                  key={heading}
                  className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded border transition-colors ${
                    isMissing
                      ? 'bg-rose-50 text-rose-700 border-rose-300 font-bold'
                      : isDetected
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  &quot;{heading}&quot;
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Role-Based Financial Policy Notice Banner */}
      {!canViewFinances ? (
        <div className="px-4 sm:px-6 py-2.5 bg-amber-50/70 border-b border-amber-200/80 text-xs text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Academic Roster Security Mode:</strong> Logged in as <strong>{currentUser.name} ({currentUser.role})</strong>.
              Columns and dashboards for &apos;Invoice&apos;, &apos;Amount Paid&apos;, &apos;Balance&apos;, and &apos;Collection %&apos; are strictly hidden. Only academic roster records are visible to your role.
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded shrink-0">
            RBAC Protected
          </span>
        </div>
      ) : (
        <div className="px-4 sm:px-6 py-2.5 bg-emerald-50/60 border-b border-emerald-200/80 text-xs text-emerald-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Financial Authority Active:</strong> Logged in as <strong>{currentUser.name} ({currentUser.role})</strong>.
              Full financial oversight authorized: &apos;Invoice&apos;, &apos;Amount Paid&apos;, &apos;Balance&apos;, and &apos;Collection %&apos; columns and metric dashboards are fully accessible.
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded shrink-0">
            Full Finance Access
          </span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-4 sm:p-6 space-y-4">
        {/* Upload Success Notice with Re-upload Upsert Breakdown */}
        {importStatus && importStatus.success && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start justify-between gap-3 text-emerald-900 animate-in fade-in">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-emerald-950 flex items-center gap-2 flex-wrap">
                  <span>Bulk Register Processing & Upsert Complete!</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 font-mono">
                    {importStatus.count} Total Records
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-100 text-indigo-800 border border-indigo-300 font-mono">
                    {importStatus.updatedCount} Updated / Blanks Filled
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-purple-100 text-purple-800 border border-purple-300 font-mono">
                    {importStatus.addedCount} New Students Appended
                  </span>
                </div>
                <div className="text-xs text-emerald-800 mt-1">
                  {importStatus.message}
                </div>
                <div className="text-[11px] text-emerald-700 mt-1.5 flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    Dataset Re-upload Rule Enforced: Existing profiles matched by name/ID were enriched by filling empty fields without overwriting verified data.
                  </span>
                </div>
                {importStatus.dbSyncedCount > 0 && (
                  <div className="text-[11px] font-semibold text-emerald-700 mt-1 flex items-center gap-1">
                    <Database className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Supabase Push: {importStatus.dbSyncedCount} records synchronized into &quot;students&quot; table.
                    </span>
                  </div>
                )}
                {importStatus.complianceArchive && (
                  <div className="mt-2.5 p-2.5 bg-white/95 border border-emerald-300 rounded-lg text-xs space-y-1 shadow-2xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-950 flex-wrap">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Supabase Storage Archive: &quot;{importStatus.complianceArchive.bucketName}&quot;</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                        Private · Max 50MB · .csv/.xls/.xlsx
                      </span>
                    </div>
                    <div className="text-slate-700 font-mono text-[11px] flex items-center gap-2 flex-wrap">
                      <span>Archived File: <strong className="text-indigo-900">{importStatus.complianceArchive.filePath}</strong></span>
                      <span>·</span>
                      <span>Admin User ID: <strong>{importStatus.complianceArchive.adminUserId}</strong></span>
                      <span>·</span>
                      <span>Upload Date: {new Date(importStatus.complianceArchive.uploadDate).toLocaleString()}</span>
                    </div>
                    <div className="text-emerald-800 font-medium text-[11px] flex items-center gap-1.5 pt-0.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Reference record saved to <strong>compliance_logs</strong> audit table with timestamp suffix.</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={handleClear}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
            >
              Upload Another
            </button>
          </div>
        )}

        {/* Validation / Parsing Error Banner */}
        {parseError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-rose-950">File Format Validation Error</div>
                <p className="text-rose-800 leading-relaxed">{parseError}</p>
              </div>
            </div>

            {missingHeadings.length > 0 && (
              <div className="ml-7 pt-2 border-t border-rose-200/80">
                <div className="text-[11px] font-bold text-rose-900 mb-1">
                  Missing Mandatory Column Headings ({missingHeadings.length}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {missingHeadings.map((heading) => (
                    <span
                      key={heading}
                      className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-mono text-[11px] font-bold border border-rose-300 flex items-center gap-1"
                    >
                      <X className="w-3 h-3 text-rose-600" />
                      &quot;{heading}&quot;
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-rose-700 mt-2">
                  Please update your Excel/CSV header row to include these required headings. You may download the official template above.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Drop Zone Box */}
        {parsedRows.length === 0 ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]'
                : 'border-slate-300 hover:border-indigo-400 bg-slate-50/60 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.tsv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-800">
              Drag & Drop Student Register Spreadsheet Here
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto leading-relaxed">
              Supports <strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong> files. The parser strictly checks for the presence of all 9 mandatory headings:
              <br />
              <span className="font-semibold text-slate-700">
                Name, Gender, Returning/New, Class, Status, Location, Pay Status, Text Book, Note book
              </span>
            </p>
            <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              <span>Or click to browse file system</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        ) : (
          /* Parsed Data Preview & Validation Status */
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium text-slate-800 flex-wrap">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  <span>
                    Selected: <strong>{selectedFileName}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-200 flex items-center gap-1">
                    <CheckCheck className="w-3 h-3 text-emerald-600" />
                    9/9 Mandatory Headings Validated
                  </span>
                  {detectedFinancialCols.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold text-[10px] border border-purple-200 flex items-center gap-1">
                      <DollarSign className="w-3 h-3 text-purple-600" />
                      {detectedFinancialCols.length} Financial Column(s) Detected
                    </span>
                  )}
                </div>

                {additionalColumns.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <Layers className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-semibold text-indigo-700">
                      Flexibility Active:
                    </span>
                    <span>
                      {additionalColumns.length} additional custom column(s) detected:
                    </span>
                    <span className="font-mono text-slate-700 font-medium">
                      [{additionalColumns.join(', ')}]
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 self-start sm:self-auto shrink-0">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={replaceExistingRoster}
                    onChange={(e) => setReplaceExistingRoster(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                  />
                  <span>Replace Roster (Remove previous)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="px-2.5 py-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer border border-slate-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Discard</span>
                  </button>
                  <button
                    type="button"
                    disabled={isImporting}
                    onClick={handleExecuteImport}
                    className="px-4 py-1.5 font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    {isImporting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Upserting Records...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Execute Upsert & Ingest ({parsedRows.length})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Financial Summary Dashboard for Authorized Leaders (Business Rule 2) */}
            {canViewFinances && previewFinancialSummary && previewFinancialSummary.countWithFin > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-gradient-to-r from-emerald-50/50 via-purple-50/30 to-indigo-50/50 rounded-lg border border-emerald-200">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Total Invoiced</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {formatNaira(previewFinancialSummary.totalInv)}
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                  <div className="text-[10px] text-emerald-700 uppercase font-bold">Total Amount Paid</div>
                  <div className="text-sm font-bold text-emerald-800 mt-0.5">
                    {formatNaira(previewFinancialSummary.totalPaid)}
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                  <div className="text-[10px] text-amber-700 uppercase font-bold">Outstanding Balance</div>
                  <div className="text-sm font-bold text-amber-900 mt-0.5">
                    {formatNaira(previewFinancialSummary.totalBal)}
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-2xs">
                  <div className="text-[10px] text-purple-700 uppercase font-bold">Overall Collection %</div>
                  <div className="text-sm font-bold text-purple-900 mt-0.5 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                    <span>{formatCollectionPct(previewFinancialSummary.collectionPct)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Preview table showing 9 mandatory columns + (Financial columns if authorized) + extra custom columns */}
            <div className="border border-slate-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] sticky top-0 border-b border-slate-200 z-10 font-bold tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">#</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Name</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Gender</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Returning/New</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Class</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Status</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Location</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Pay Status</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Text Book</th>
                    <th className="py-2.5 px-3 border-r border-slate-200 bg-slate-100">Note book</th>

                    {/* Financial Columns - Strictly hidden unless authorized role */}
                    {canViewFinances && (
                      <>
                        <th className="py-2.5 px-3 bg-purple-50 text-purple-900 border-r border-purple-200">
                          Invoice (₦)
                        </th>
                        <th className="py-2.5 px-3 bg-emerald-50 text-emerald-900 border-r border-emerald-200">
                          Amount Paid (₦)
                        </th>
                        <th className="py-2.5 px-3 bg-amber-50 text-amber-900 border-r border-amber-200">
                          Balance (₦)
                        </th>
                        <th className="py-2.5 px-3 bg-indigo-50 text-indigo-900 border-r border-indigo-200">
                          Collection %
                        </th>
                      </>
                    )}

                    {additionalColumns.map((col) => (
                      <th
                        key={col}
                        className="py-2.5 px-3 bg-slate-50 text-slate-800 border-r border-slate-200 text-[10px]"
                      >
                        {col} (Custom)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedRows.map((row, idx) => {
                    const isReturning = row['Returning/New'].toLowerCase().includes('ret');
                    const isPaid =
                      row['Pay Status'].toLowerCase().includes('paid') ||
                      row['Pay Status'].toLowerCase().includes('clear');
                    const isOwing =
                      row['Pay Status'].toLowerCase().includes('owing') ||
                      row['Pay Status'].toLowerCase().includes('part');
                    const isTextBookIssued =
                      row['Text Book'].toLowerCase().includes('issue') ||
                      row['Text Book'].toLowerCase().includes('yes');
                    const isNoteBookIssued =
                      row['Note book'].toLowerCase().includes('issue') ||
                      row['Note book'].toLowerCase().includes('yes');

                    return (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3 text-slate-400 font-mono text-[11px] border-r border-slate-100">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap">
                          {row.Name}
                        </td>
                        <td className="py-2 px-3 text-slate-700 border-r border-slate-100">
                          {row.Gender}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              isReturning
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-sky-50 text-sky-700 border border-sky-200'
                            }`}
                          >
                            {row['Returning/New']}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800 border-r border-slate-100 whitespace-nowrap">
                          {row.Class}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {row.Status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 border-r border-slate-100 whitespace-nowrap">
                          {row.Location}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : isOwing
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {row['Pay Status']}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              isTextBookIssued
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {row['Text Book']}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              isNoteBookIssued
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {row['Note book']}
                          </span>
                        </td>

                        {/* Financial Cells (Only rendered if authorized role) */}
                        {canViewFinances && (
                          <>
                            <td className="py-2 px-3 font-mono font-bold text-purple-900 border-r border-slate-100 bg-purple-50/20 whitespace-nowrap">
                              {row.Invoice !== undefined ? formatNaira(row.Invoice) : '—'}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-emerald-800 border-r border-slate-100 bg-emerald-50/20 whitespace-nowrap">
                              {row['Amount Paid'] !== undefined ? formatNaira(row['Amount Paid']) : '—'}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-amber-800 border-r border-slate-100 bg-amber-50/20 whitespace-nowrap">
                              {row.Balance !== undefined ? formatNaira(row.Balance) : '—'}
                            </td>
                            <td className="py-2 px-3 font-semibold text-indigo-900 border-r border-slate-100 bg-indigo-50/20 whitespace-nowrap">
                              {row['Collection %'] !== undefined ? formatCollectionPct(row['Collection %']) : '—'}
                            </td>
                          </>
                        )}

                        {additionalColumns.map((col) => (
                          <td
                            key={col}
                            className="py-2 px-3 text-slate-700 border-r border-slate-100 text-[11px] whitespace-nowrap"
                          >
                            {row.customFields?.[col] || '—'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Policy & Upsert Status Footer */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-purple-600 shrink-0" />
                <span>
                  <strong>Dataset Re-upload Supported:</strong> Profiles are upserted by Name or Admission No / ID to fill blanks. New students are seamlessly appended.
                </span>
              </div>
              <div className="text-[10px] text-slate-500 italic shrink-0">
                {canViewFinances
                  ? 'Financial visibility enabled for Admin & Executive roles.'
                  : 'Financial figures hidden; academic roster active.'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
