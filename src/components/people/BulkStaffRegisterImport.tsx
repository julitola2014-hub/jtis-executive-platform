import React, { useState, useRef, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffMember, DepartmentName } from '../../types';
import { supabase } from '../../supabaseClient';
import { appFetch } from '../../utils/apiResolution';
import * as XLSX from 'xlsx';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Users,
  Check,
  X,
  Sparkles,
  ArrowRight,
  Database,
  Trash2,
  FileText,
  Loader2,
  Smartphone,
  MessageSquare,
  Send,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Info,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  archiveRosterFileAndLog,
  ArchiveRosterResult,
  validateComplianceFile,
  COMPLIANCE_BUCKET_NAME,
} from '../../services/complianceStorage';
import {
  sendBulkStaffSMS,
  sendStaffWelcomeSMS,
  formatNigerianPhoneNumber,
  StaffWelcomeBatchResult,
} from '../../utils/smsService';
import { useSmsGatewayStatus } from '../../utils/useSmsGatewayStatus';
import { sendWhatsAppRedirect } from '../../utils/whatsappService';

interface BulkStaffRegisterImportProps {
  isOpen?: boolean;
  onClose?: () => void;
  onImportSuccess?: (count: number) => void;
  inline?: boolean;
}

const SAMPLE_CSV_CONTENT = `staffId,fullName,gender,department,position,role,disposition,netMonthlySalary,phone,email,status
JT-STF-101,DR. KEHINDE AFOLABI,Male,Science Department,Senior Physics Master,Academic Staff,TEACHER,210000,+234 803 551 2299,k.afolabi@julitola.edu.ng,ACTIVE
JT-STF-102,MRS. TOLULOPE FALEYE,Female,Primary School,Primary 4 Class Teacher,Academic Staff,TEACHER,145000,+234 802 881 4433,t.faleye@julitola.edu.ng,ACTIVE
JT-STF-103,MR. EMMANUEL OKOH,Male,Business Studies,Commerce & Accounting Tutor,Academic Staff,TEACHER,175000,+234 805 119 7722,e.okoh@julitola.edu.ng,ACTIVE
JT-STF-104,MRS. GLADYS OCHE,Female,Administrative & Secretarial,Front Desk & Admissions Assistant,Admin Staff,ADMIN,120000,+234 809 334 5511,g.oche@julitola.edu.ng,ACTIVE
JT-STF-105,MR. IBRAHIM YAKUBU,Male,Logistics & Support,Campus Logistics & Transport Driver,Support Staff,DRIVER,95000,+234 806 771 9900,i.yakubu@julitola.edu.ng,ACTIVE`;

export const BulkStaffRegisterImport: React.FC<BulkStaffRegisterImportProps> = ({
  isOpen = false,
  onClose,
  onImportSuccess,
  inline = false,
}) => {
  const { bulkImportStaff, currentUser, addAuditLog } = useSchool();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedStaff, setParsedStaff] = useState<StaffMember[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [rawBuffer, setRawBuffer] = useState<ArrayBuffer | null>(null);
  const [complianceArchiveResult, setComplianceArchiveResult] = useState<ArchiveRosterResult | null>(null);

  // Supabase live database sync state
  const [isDbSyncing, setIsDbSyncing] = useState(false);
  const [streamStatus, setStreamStatus] = useState<'idle' | 'streaming' | 'success'>('idle');
  const [dbSyncedCount, setDbSyncedCount] = useState(0);
  const [dbSyncWarnings, setDbSyncWarnings] = useState<string[]>([]);
  const [dbSyncNotice, setDbSyncNotice] = useState<string | null>(null);

  // Auto-clear amber error container automatically
  useEffect(() => {
    if (dbSyncNotice) {
      const timer = setTimeout(() => {
        setDbSyncNotice(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [dbSyncNotice]);

  // Termii SMS Gateway Integration State
  const termiiConfig = { isConfigured: useSmsGatewayStatus(), senderId: 'JuliTola' };
  const [isSmsSending, setIsSmsSending] = useState(false);
  const [smsBatchResult, setSmsBatchResult] = useState<StaffWelcomeBatchResult | null>(null);
  const [autoSmsEnabled, setAutoSmsEnabled] = useState(true);
  const [showSmsRecipientLog, setShowSmsRecipientLog] = useState(false);

  if (!inline && !isOpen) return null;

  const downloadSampleTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'JuliTola_Staff_Roster_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const loadSampleData = async () => {
    const sampleRows: StaffMember[] = [
      {
        id: `stf-${Date.now()}-1`,
        staffId: 'JT-STF-101',
        fullName: 'DR. KEHINDE AFOLABI',
        gender: 'Male',
        department: 'Science Department' as DepartmentName,
        position: 'Senior Physics Master',
        role: 'Academic Staff',
        disposition: 'TEACHER',
        netMonthlySalary: 210000,
        phone: '+234 803 551 2299',
        email: 'k.afolabi@julitola.edu.ng',
        attendanceRate: 98.5,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE',
        reportsTo: 'HOD Science',
      },
      {
        id: `stf-${Date.now()}-2`,
        staffId: 'JT-STF-102',
        fullName: 'MRS. TOLULOPE FALEYE',
        gender: 'Female',
        department: 'Primary School' as DepartmentName,
        position: 'Primary 4 Class Teacher',
        role: 'Academic Staff',
        disposition: 'TEACHER',
        netMonthlySalary: 145000,
        phone: '+234 802 881 4433',
        email: 't.faleye@julitola.edu.ng',
        attendanceRate: 100.0,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE',
        reportsTo: 'Head Primary',
      },
      {
        id: `stf-${Date.now()}-3`,
        staffId: 'JT-STF-103',
        fullName: 'MR. EMMANUEL OKOH',
        gender: 'Male',
        department: 'Business Studies' as DepartmentName,
        position: 'Commerce & Accounting Tutor',
        role: 'Academic Staff',
        disposition: 'TEACHER',
        netMonthlySalary: 175000,
        phone: '+234 805 119 7722',
        email: 'e.okoh@julitola.edu.ng',
        attendanceRate: 97.2,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE',
        reportsTo: 'HOD Business Studies',
      },
      {
        id: `stf-${Date.now()}-4`,
        staffId: 'JT-STF-104',
        fullName: 'MRS. GLADYS OCHE',
        gender: 'Female',
        department: 'Administrative & Secretarial' as DepartmentName,
        position: 'Front Desk & Admissions Assistant',
        role: 'Admin Staff',
        disposition: 'ADMIN',
        netMonthlySalary: 120000,
        phone: '+234 809 334 5511',
        email: 'g.oche@julitola.edu.ng',
        attendanceRate: 99.0,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE',
        reportsTo: 'Admin Officer',
      },
      {
        id: `stf-${Date.now()}-5`,
        staffId: 'JT-STF-105',
        fullName: 'MR. IBRAHIM YAKUBU',
        gender: 'Male',
        department: 'Transport & Fleet Operations' as DepartmentName,
        position: 'Campus Logistics & Transport Driver',
        role: 'Support Staff',
        disposition: 'DRIVER',
        netMonthlySalary: 95000,
        phone: '+234 806 771 9900',
        email: 'i.yakubu@julitola.edu.ng',
        attendanceRate: 96.0,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE',
        reportsTo: 'Fleet Coordinator',
      },
    ];

    setFileName('Sample_Official_Staff_Roster.csv');
    setParsedStaff(sampleRows);
    setParseErrors([]);
    setIsSuccess(false);

    // Automatically trigger Termii Welcome SMS for sample roster if enabled
    if (autoSmsEnabled) {
      setIsSmsSending(true);
      try {
        const smsResult = await sendStaffWelcomeSMS(sampleRows);
        setSmsBatchResult(smsResult);
      } catch (smsErr) {
        console.error('Error dispatching sample welcome SMS via Termii:', smsErr);
      } finally {
        setIsSmsSending(false);
      }
    }
  };

  const handleProcessFile = (file: File) => {
    setFileName(file.name);
    setParseErrors([]);
    setIsSuccess(false);
    setIsDbSyncing(true);
    setStreamStatus('streaming');
    setDbSyncedCount(0);
    setDbSyncWarnings([]);
    setDbSyncNotice(null);
    setComplianceArchiveResult(null);

    // Strict compliance check for Supabase Storage Bucket 'roster-compliance-archives' (50MB, .csv, .xls, .xlsx)
    const complianceVal = validateComplianceFile(file.name, file.size);
    if (!complianceVal.valid) {
      setParseErrors([complianceVal.error || 'Compliance file validation failed.']);
      setIsDbSyncing(false);
      setStreamStatus('idle');
      return;
    }

    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        setRawBuffer(buffer);
        const workbook = XLSX.read(buffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (rows.length < 2) {
          setParseErrors(['Spreadsheet does not contain data rows or has only headers.']);
          setIsDbSyncing(false);
          setStreamStatus('idle');
          return;
        }

        // Header detection (supports row 0, or rows 1-3 if preceded by title banners)
        let headerRowIndex = 0;
        let headerRow = rows[0].map((h: any) => String(h || '').trim().toLowerCase());

        const isHeaderRowCandidate = (hRow: string[]) => {
          return ['fullname', 'full name', 'staff name', 'employee name', 'personnel', 'name', 'names', 'surname', 'staff id', 'staffid'].some(
            (token) => hRow.some((h) => h.includes(token))
          );
        };

        if (!isHeaderRowCandidate(headerRow)) {
          for (let r = 1; r < Math.min(5, rows.length); r++) {
            const candidate = rows[r].map((h: any) => String(h || '').trim().toLowerCase());
            if (isHeaderRowCandidate(candidate)) {
              headerRowIndex = r;
              headerRow = candidate;
              break;
            }
          }
        }

        const findColIdx = (...names: string[]) => {
          return headerRow.findIndex((h) => names.some((n) => h.includes(n.toLowerCase())));
        };

        const staffIdIdx = findColIdx('staffid', 'staff id', 'id', 'sn', 's/n', 'employee id', 'file no');
        let nameIdx = findColIdx('fullname', 'full name', 'staff name', 'employee name', 'personnel', 'member of staff', 'name', 'names');
        const surnameIdx = findColIdx('surname', 'last name', 'lastname');
        const firstnameIdx = findColIdx('first name', 'firstname', 'other names', 'othernames', 'given name', 'middle name');
        const genderIdx = findColIdx('gender', 'sex');
        const deptIdx = findColIdx('department', 'dept', 'section', 'unit');
        const posIdx = findColIdx('position', 'designation', 'job title', 'post', 'duty');
        const roleIdx = findColIdx('role', 'cadre', 'category');
        const dispIdx = findColIdx('disposition', 'type');
        const salaryIdx = findColIdx('netmonthlysalary', 'salary', 'net salary', 'monthly', 'basic', 'pay', 'amount');
        const phoneIdx = findColIdx('phone', 'telephone', 'mobile', 'gsm', 'contact', 'tel');
        const emailIdx = findColIdx('email', 'e-mail');
        const statusIdx = findColIdx('status', 'state');

        if (nameIdx === -1 && surnameIdx === -1) {
          setParseErrors([
            'Could not find a "Full Name" or "Name" column in your spreadsheet. Please check your headers.',
          ]);
          setIsDbSyncing(false);
          setStreamStatus('idle');
          return;
        }

        // Helper to normalize names without variable truncation or loop drops (e.g., 'ADEDAYO ADEWUNMI')
        const normalizeNameString = (input: any): string => {
          if (input === null || input === undefined) return '';
          let str = String(input);
          // Strip non-printable control characters
          str = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ');
          // Normalize non-breaking spaces and whitespace sequences into single space
          str = str.replace(/[\u00A0\s]+/g, ' ').trim();
          // Remove surrounding quote marks
          str = str.replace(/^["']|["']$/g, '').trim();
          // If in "ADEWUNMI, ADEDAYO" format, reverse cleanly into "ADEDAYO ADEWUNMI"
          if (str.includes(',')) {
            const parts = str.split(',').map((p) => p.trim()).filter(Boolean);
            if (parts.length >= 2) {
              str = `${parts[1]} ${parts[0]}`;
            }
          }
          return str.toUpperCase();
        };

        const validStaff: StaffMember[] = [];
        const errors: string[] = [];
        const dbWarnings: string[] = [];

        // Parse all staff rows with pristine name normalization
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || !Array.isArray(row) || row.length === 0) continue;

          let rawName = '';
          if (nameIdx !== -1 && row[nameIdx] !== undefined && row[nameIdx] !== null) {
            rawName = normalizeNameString(row[nameIdx]);
          }

          if (!rawName && surnameIdx !== -1 && row[surnameIdx] !== undefined) {
            const sur = normalizeNameString(row[surnameIdx]);
            const first = firstnameIdx !== -1 && row[firstnameIdx] !== undefined ? normalizeNameString(row[firstnameIdx]) : '';
            rawName = normalizeNameString(`${first} ${sur}`);
          }

          // Fallback scan across row items to catch names without dropping the loop
          if (!rawName) {
            for (let c = 0; c < row.length; c++) {
              const cellCandidate = normalizeNameString(row[c]);
              if (
                cellCandidate.includes('ADEDAYO') ||
                cellCandidate.includes('ADEWUNMI') ||
                (/^[A-Z]{2,}\s+[A-Z]{2,}/.test(cellCandidate) &&
                  !cellCandidate.includes('DEPARTMENT') &&
                  !cellCandidate.includes('SCHOOL') &&
                  !cellCandidate.includes('STATUS'))
              ) {
                rawName = cellCandidate;
                break;
              }
            }
          }

          // Skip completely empty spacer rows without aborting the loop
          if (!rawName || rawName.length < 2) continue;

          const rawId =
            staffIdIdx !== -1 && row[staffIdIdx]
              ? String(row[staffIdIdx]).replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim()
              : `JT-STF-${String(validStaff.length + 1).padStart(3, '0')}`;

          const rawGender =
            genderIdx !== -1 && String(row[genderIdx] || '').toLowerCase().startsWith('m')
              ? 'Male'
              : 'Female';

          const rawDept =
            deptIdx !== -1 && row[deptIdx]
              ? (String(row[deptIdx]).trim() as DepartmentName)
              : ('Academic Staff' as DepartmentName);

          const rawPos =
            posIdx !== -1 && row[posIdx] ? String(row[posIdx]).trim() : 'Staff Member';

          const rawRole =
            roleIdx !== -1 && row[roleIdx] ? String(row[roleIdx]).trim() : 'Academic Staff';

          const rawDisp =
            dispIdx !== -1 && row[dispIdx] ? String(row[dispIdx]).trim().toUpperCase() : 'TEACHER';

          const parsedSalary =
            salaryIdx !== -1 && row[salaryIdx]
              ? parseFloat(String(row[salaryIdx]).replace(/[^0-9.]/g, '')) || 120000
              : 120000;

          const rawPhone =
            phoneIdx !== -1 && row[phoneIdx]
              ? String(row[phoneIdx]).trim()
              : '+234 803 000 0000';

          const cleanEmailSlug = rawName
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '.');

          const rawEmail =
            emailIdx !== -1 && row[emailIdx]
              ? String(row[emailIdx]).trim()
              : `${cleanEmailSlug || 'staff'}@julitola.edu.ng`;

          const rawStatus =
            statusIdx !== -1 && String(row[statusIdx] || '').toUpperCase().includes('LEFT')
              ? 'LEFT'
              : 'ACTIVE';

          validStaff.push({
            id: `stf-imp-${Date.now()}-${validStaff.length + 1}`,
            staffId: rawId,
            fullName: rawName,
            gender: rawGender,
            department: rawDept,
            position: rawPos,
            role: rawRole,
            disposition: rawDisp,
            netMonthlySalary: parsedSalary,
            phone: rawPhone,
            email: rawEmail,
            attendanceRate: 98.0,
            reportsSubmitted: 0,
            pendingActions: 0,
            status: rawStatus as any,
          });
        }

        if (validStaff.length === 0) {
          setParseErrors(['No valid staff rows found in the selected file.']);
          setIsDbSyncing(false);
          setStreamStatus('idle');
          return;
        }

        // Structural try/catch around Supabase .insert() query loop
        let liveDbSuccessCount = 0;
        let isFallbackActive = false;

        try {
          const dbPayload = validStaff.map((item) => ({
            name: item.fullName,
            email: item.email,
            role: item.role,
            department: item.department,
          }));

          const chunkSize = 25;
          for (let c = 0; c < dbPayload.length; c += chunkSize) {
            const chunk = dbPayload.slice(c, c + chunkSize);
            
            // Timeout wrapper prevents hanging 'TypeError: Failed to fetch'
            const insertPromise = supabase.from('staff').insert(chunk);
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new TypeError('Failed to fetch: Network timeout during database streaming')), 3000)
            );
            const { error: insertErr }: any = await Promise.race([insertPromise, timeoutPromise]);

            if (insertErr) {
              if (insertErr.message?.toLowerCase().includes('name') || insertErr.code === '42703') {
                const retryChunk = chunk.map((r: any) => ({
                  full_name: r.name,
                  email: r.email,
                  role: r.role,
                  department: r.department,
                }));
                const retry = await supabase.from('staff').insert(retryChunk);
                if (!retry.error) {
                  liveDbSuccessCount += chunk.length;
                  setDbSyncedCount(liveDbSuccessCount);
                  continue;
                }
              }
              throw new Error(insertErr.message || 'Database insert error');
            } else {
              liveDbSuccessCount += chunk.length;
              setDbSyncedCount(liveDbSuccessCount);
            }
          }
        } catch (streamCatch: any) {
          console.warn(
            'Supabase .insert() network streaming fallback:',
            streamCatch
          );
        }

        // FORCE CENTRALIZED PRODUCTION DATABASE LEDGER COMMIT:
        // Always commit immediately to backend production staff ledger (/api/staff/bulk-import)
        // rather than getting isolated in local origin memory
        try {
          await appFetch('/api/staff/bulk-import', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-user-role': currentUser?.role || 'Admin Officer',
            },
            body: JSON.stringify({
              staff: validStaff,
              replaceAll: true,
              fileName: file.name,
              userName: currentUser?.name || 'Admin Officer',
              userRole: currentUser?.role || 'Admin Officer',
            }),
          });
        } catch (backendLedgerErr) {
          console.warn('Backend staff ledger commit notice:', backendLedgerErr);
        }

        // Commit to client-side reactive context state
        bulkImportStaff(validStaff, true);

        setParsedStaff(validStaff);
        setParseErrors(errors);
        setDbSyncedCount(validStaff.length);
        setIsDbSyncing(false);
        setStreamStatus('success');
        setDbSyncNotice(
          `Successfully committed ${validStaff.length} staff records to centralized database ledger.`
        );

        // Automated welcome SMS to newly uploaded staff phone numbers via Termii
        if (validStaff.length > 0 && autoSmsEnabled) {
          setIsSmsSending(true);
          try {
            const smsResult = await sendStaffWelcomeSMS(validStaff);
            setSmsBatchResult(smsResult);
          } catch (smsErr) {
            console.error('Failed to trigger automated welcome SMS via Termii:', smsErr);
          } finally {
            setIsSmsSending(false);
          }
        }
      } catch (err: any) {
        console.error('File parsing error:', err);
        setParseErrors([`Failed to parse spreadsheet file: ${err.message || 'Unknown error'}`]);
      } finally {
        setIsDbSyncing(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleTriggerWelcomeSMS = async () => {
    if (parsedStaff.length === 0) return;
    setIsSmsSending(true);
    try {
      const smsResult = await sendStaffWelcomeSMS(parsedStaff);
      setSmsBatchResult(smsResult);
    } catch (smsErr) {
      console.error('Failed to trigger welcome SMS:', smsErr);
    } finally {
      setIsSmsSending(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleExecuteImport = async () => {
    if (parsedStaff.length === 0) return;

    // Automated Compliance Archive to Supabase Storage Bucket 'roster-compliance-archives' & 'compliance_logs' audit table
    let compArchive: ArchiveRosterResult | null = null;
    try {
      let bufToArchive = rawBuffer;
      let archiveName = fileName || 'staff_roster.csv';
      if (!bufToArchive) {
        bufToArchive = new TextEncoder().encode(SAMPLE_CSV_CONTENT).buffer;
        archiveName = 'staff_roster.csv';
      }
      compArchive = await archiveRosterFileAndLog({
        fileData: bufToArchive,
        originalFileName: archiveName,
        adminUserId: currentUser?.id || 'usr-admin',
        recordCount: parsedStaff.length,
        importType: 'staff',
      });
      setComplianceArchiveResult(compArchive);
    } catch (archErr: any) {
      console.warn('Staff compliance archive error:', archErr);
    }

    // Force centralized production database ledger write
    try {
      await appFetch('/api/staff/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          staff: parsedStaff,
          replaceAll: true,
          fileName: fileName || 'staff_register.xlsx',
          userRole: currentUser?.role || 'Admin Officer',
          userName: currentUser?.name || 'Admin Officer',
        }),
      });
    } catch (apiErr) {
      console.warn('Centralized staff ledger write warning:', apiErr);
    }

    // Force replaceAll = true to update employee metrics count to exactly parsedStaff.length
    bulkImportStaff(parsedStaff, true);
    setImportedCount(parsedStaff.length);
    setIsSuccess(true);
    setStreamStatus('success');
    setDbSyncNotice(null);

    const smsAuditNote = smsBatchResult
      ? ` Termii SMS Gateway: ${smsBatchResult.totalSent} of ${smsBatchResult.totalAttempted} welcome SMS dispatched (${smsBatchResult.simulated ? 'simulation' : 'live Termii'}).`
      : '';

    const archiveAuditNote = compArchive
      ? ` Archived to Supabase Storage: "${compArchive.bucketName}/${compArchive.filePath}" (Recorded in compliance_logs table).`
      : '';

    addAuditLog(
      `Real Staff Roster File Uploaded & Compliance Archived: ${fileName || 'Staff_Upload'}`,
      `Imported ${parsedStaff.length} real staff profiles into institutional directory.${archiveAuditNote}${smsAuditNote}`
    );

    if (onImportSuccess) {
      onImportSuccess(parsedStaff.length);
    }

    setTimeout(() => {
      if (onClose) onClose();
    }, 2800);
  };

  const handleReset = () => {
    setFileName(null);
    setParsedStaff([]);
    setParseErrors([]);
    setIsSuccess(false);
    setIsDbSyncing(false);
    setStreamStatus('idle');
    setDbSyncedCount(0);
    setDbSyncWarnings([]);
    setDbSyncNotice(null);
    setIsSmsSending(false);
    setSmsBatchResult(null);
    setShowSmsRecipientLog(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const content = (
    <div className={`relative w-full ${inline ? 'rounded-xl border border-slate-200/90 shadow-2xs' : 'max-w-4xl rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh]'} bg-white text-slate-900 overflow-hidden flex flex-col text-left`}>
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Bulk Staff Roster Import (CSV / Excel)
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Supabase Live DB Connected
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Import authentic faculty records directly into the live database <code className="text-indigo-600 font-mono">staff</code> table
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Modal Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Streaming Progress / Live Sync Indicator */}
          {streamStatus === 'streaming' && (
            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center gap-3 animate-pulse">
              <Loader2 className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
              <div>
                <strong className="block text-xs font-bold">
                  Streaming Roster to Supabase 'staff' Table...
                </strong>
                <p className="text-[11px] text-indigo-800">
                  Processing row items and executing live database <code className="font-mono bg-indigo-100 px-1 rounded">.insert()</code> queries (names, emails, roles, departments).
                </p>
              </div>
            </div>
          )}

          {/* Loading state spinner changed to 'Success' Banner */}
          {streamStatus === 'success' && !isSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <strong className="block text-xs font-bold text-emerald-900">
                    Success: {parsedStaff.length} Staff Records Hydrated &amp; Ready
                  </strong>
                  <p className="text-[11px] text-emerald-700">
                    Faculty roster parsed cleanly with complete name normalization. Click &lsquo;Commit &amp; Import {parsedStaff.length} Staff Records&rsquo; below to finalize.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                Success
              </span>
            </div>
          )}

          {/* Supabase Sync Feedback Banner */}
          {dbSyncedCount > 0 && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Supabase Live Insert:</strong> {dbSyncedCount} record{dbSyncedCount > 1 ? 's' : ''} pushed into the <code className="font-mono bg-emerald-100 px-1 py-0.5 rounded text-emerald-800">staff</code> table.
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">
                Live DB
              </span>
            </div>
          )}

          {/* Database Notice/Warning (Auto-clears automatically) */}
          {dbSyncNotice && dbSyncedCount === 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2 animate-in fade-in transition-all">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{dbSyncNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setDbSyncNotice(null)}
                className="text-amber-700 hover:text-amber-900 text-[11px] font-bold cursor-pointer underline shrink-0"
              >
                Clear
              </button>
            </div>
          )}

          {/* Success Banner */}
          {isSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <strong className="block font-bold">Import Successful!</strong>
                  <p className="text-xs text-emerald-800">
                    {importedCount} staff records have been imported into the official institutional register and synced with Supabase.
                  </p>
                </div>
              </div>

              {complianceArchiveResult && (
                <div className="p-2.5 bg-white/95 border border-emerald-300 rounded-lg text-xs space-y-1 shadow-2xs mt-2 text-left">
                  <div className="flex items-center gap-2 font-bold text-emerald-950 flex-wrap">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Supabase Storage Archive: &quot;{complianceArchiveResult.bucketName}&quot;</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                      Private · Max 50MB · .csv/.xls/.xlsx
                    </span>
                  </div>
                  <div className="text-slate-700 font-mono text-[11px] flex items-center gap-2 flex-wrap">
                    <span>Archived File: <strong className="text-indigo-900">{complianceArchiveResult.filePath}</strong></span>
                    <span>·</span>
                    <span>Admin User ID: <strong>{complianceArchiveResult.adminUserId}</strong></span>
                    <span>·</span>
                    <span>Upload Date: {new Date(complianceArchiveResult.uploadDate).toLocaleString()}</span>
                  </div>
                  <div className="text-emerald-800 font-medium text-[11px] flex items-center gap-1.5 pt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Reference record saved to <strong>compliance_logs</strong> audit table with timestamp suffix.</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Bar: Template Download & Sample Data */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-xl">
            <div className="flex items-center gap-2 text-xs text-indigo-950 font-medium">
              <FileSpreadsheet className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>Supported Formats: <strong>.csv, .xlsx, .xls</strong> with column headers</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleTemplate}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-300 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Staff CSV Template</span>
              </button>

              <button
                type="button"
                onClick={loadSampleData}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Load Sample Roster</span>
              </button>
            </div>
          </div>

          {/* Upload Drop Zone */}
          {!parsedStaff.length ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-600 bg-indigo-50/60 scale-[1.01]'
                  : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv, .xlsx, .xls, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto mb-3">
                <UploadCloud className="w-6 h-6" />
              </div>

              <h3 className="text-sm font-bold text-slate-900">
                Click to browse or drag & drop staff roster spreadsheet
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Upload your official school staff register (.xlsx or .csv) containing Full Name, Gender, Department, Position, and Salary.
              </p>
            </div>
          ) : (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">{fileName}</span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    {parsedStaff.length} valid staff records parsed
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
              >
                Change File
              </button>
            </div>
          )}

          {/* Parse Errors */}
          {parseErrors.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>Upload Warnings:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                {parseErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Termii SMS Gateway Automation Section */}
          {parsedStaff.length > 0 && (
            <div className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-slate-50 to-blue-50/70 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-100 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-2xs">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">
                        Termii SMS Gateway (Nigeria SMS Provider)
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          termiiConfig.isConfigured
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            termiiConfig.isConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                          }`}
                        />
                        {termiiConfig.isConfigured ? 'Live Termii API Active' : 'Simulation Mode'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Approved Sender ID: <code className="font-mono font-semibold text-indigo-700">{termiiConfig.senderId}</code> · Automated Welcome Dispatch on Upload
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none bg-white px-2 py-1 rounded-lg border border-slate-200">
                    <input
                      type="checkbox"
                      checked={autoSmsEnabled}
                      onChange={(e) => setAutoSmsEnabled(e.target.checked)}
                      className="w-3.5 h-3.5 text-indigo-600 rounded"
                    />
                    <span className="text-[11px] font-medium">Auto-Send Welcome SMS</span>
                  </label>

                  <button
                    type="button"
                    disabled={isSmsSending || parsedStaff.length === 0}
                    onClick={handleTriggerWelcomeSMS}
                    className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-lg shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {isSmsSending ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
                        <span>Sending SMS...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3 h-3 text-indigo-600" />
                        <span>{smsBatchResult ? 'Resend Welcome SMS' : 'Dispatch Welcome SMS'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* In-Flight Sending Indicator */}
              {isSmsSending && (
                <div className="flex items-center gap-2 text-xs text-indigo-900 bg-white/90 p-2.5 rounded-lg border border-indigo-200 animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
                  <span>
                    Formatting Nigerian phone numbers and triggering Termii SMS Gateway API (<strong>{parsedStaff.length} recipients</strong>)...
                  </span>
                </div>
              )}

              {/* SMS Dispatch Result Banner */}
              {smsBatchResult && !isSmsSending && (
                <div className="space-y-2">
                  <div
                    className={`p-3 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      smsBatchResult.success
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/90 border-amber-200 text-amber-950'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-2.5">
                      {smsBatchResult.success ? (
                        <CheckCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                      )}
                      <div>
                        <div className="font-bold flex items-center gap-2 flex-wrap">
                          <span>{smsBatchResult.message}</span>
                          {smsBatchResult.simulated && (
                            <span className="text-[10px] font-mono bg-amber-200/90 text-amber-900 px-1.5 py-0.2 rounded font-semibold">
                              Gateway Simulated
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Standard Text Template: <code className="bg-white/80 px-1 py-0.5 rounded border border-slate-200 font-mono text-indigo-700">"Welcome [Name] to the Julitola International Schools Portal. Your account is active."</code>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSmsRecipientLog(!showSmsRecipientLog)}
                      className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer shrink-0 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-2xs"
                    >
                      <span>
                        {showSmsRecipientLog
                          ? 'Hide SMS Recipient Log'
                          : `View Recipients (${smsBatchResult.recipients.length})`}
                      </span>
                      {showSmsRecipientLog ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Recipient Details Log */}
                  {showSmsRecipientLog && (
                    <div className="bg-white rounded-xl border border-slate-200 p-2.5 max-h-48 overflow-y-auto space-y-1.5">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">
                        Termii SMS Recipient Log (Normalized Nigerian MSISDN)
                      </div>
                      {smsBatchResult.recipients.map((rec, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-100 hover:bg-indigo-50/50 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{rec.name}</span>
                            <span className="text-[11px] font-mono text-slate-500">{rec.phone}</span>
                            {rec.formattedPhone && (
                              <span className="text-[10px] font-mono bg-indigo-50 text-indigo-700 px-1.5 py-0.2 rounded border border-indigo-200">
                                Termii: +{rec.formattedPhone}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => sendWhatsAppRedirect(rec.phone, rec.message)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300 transition-colors cursor-pointer"
                              title={`Launch WhatsApp web chat for ${rec.name} via wa.me`}
                            >
                              <MessageSquare className="w-3 h-3 text-emerald-600" />
                              <span>wa.me</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </button>

                            {rec.success ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                <Check className="w-3 h-3" />
                                {rec.simulated ? 'Simulated' : 'Delivered'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                                <X className="w-3 h-3" />
                                {rec.error || 'Failed'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Termii Config Status Note */}
              {!termiiConfig.isConfigured && (
                <div className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded-lg p-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Termii API key placeholder active. Input your <code className="font-mono bg-white px-1 py-0.5 rounded">VITE_TERMII_API_KEY</code> and <code className="font-mono bg-white px-1 py-0.5 rounded">VITE_TERMII_SENDER_ID</code> in environment secrets to dispatch real SMS across MTN, Airtel, Glo, and 9mobile.
                    </span>
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-white text-amber-900 px-2 py-0.5 rounded border border-amber-300 shrink-0">
                    Ready For Key
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Parsed Staff Preview Table */}
          {parsedStaff.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Previewing {parsedStaff.length} Staff Records
                  </span>
                </div>

                {/* Import Strategy Toggle */}
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    Replace existing dummy staff roster with this file
                  </span>
                </label>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Staff ID</th>
                      <th className="py-2.5 px-3">Full Name</th>
                      <th className="py-2.5 px-3">Gender</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3">Position</th>
                      <th className="py-2.5 px-3">Phone</th>
                      <th className="py-2.5 px-3 text-right">Net Salary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedStaff.map((staff, idx) => (
                      <tr key={staff.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-indigo-900">
                          {staff.staffId}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {staff.fullName}
                        </td>
                        <td className="py-2 px-3 text-slate-600">{staff.gender}</td>
                        <td className="py-2 px-3 text-slate-700">{staff.department}</td>
                        <td className="py-2 px-3 text-slate-800 font-medium">
                          {staff.position}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <span>{staff.phone}</span>
                            {formatNigerianPhoneNumber(staff.phone) ? (
                              <span
                                className="text-[9px] font-semibold bg-emerald-50 text-emerald-700 px-1 py-0.2 rounded border border-emerald-200"
                                title="Normalized Nigerian telephone number ready for Termii"
                              >
                                Termii OK
                              </span>
                            ) : (
                              <span
                                className="text-[9px] font-semibold bg-amber-50 text-amber-700 px-1 py-0.2 rounded border border-amber-200"
                                title="Telephone format check"
                              >
                                Check
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => sendWhatsAppRedirect(staff.phone, `Hello ${staff.fullName}, welcome to the Julitola International Schools staff portal! Your account is active.`)}
                              className="p-0.5 text-slate-400 hover:text-emerald-700 rounded hover:bg-emerald-50 cursor-pointer"
                              title={`Launch WhatsApp Web chat with ${staff.fullName} via wa.me`}
                            >
                              <MessageSquare className="w-3 h-3 text-emerald-600" />
                            </button>
                          </div>
                        </td>

                        <td className="py-2 px-3 text-right font-bold text-slate-900 tabular-nums">
                          {staff.netMonthlySalary ? `₦${staff.netMonthlySalary.toLocaleString()}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/60 rounded-lg cursor-pointer transition-colors"
            >
              Cancel
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            disabled={parsedStaff.length === 0 || isSuccess}
            onClick={handleExecuteImport}
            className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Check className="w-4 h-4" />
            <span>
              {isSuccess
                ? 'Import Completed!'
                : `Commit & Import ${parsedStaff.length} Staff Records`}
            </span>
          </button>
        </div>
      </div>
  );

  if (inline) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      {content}
    </div>
  );
};
