import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { Student, StudentStatus, DepartmentName } from '../../types';
import {
  GraduationCap,
  Search,
  Phone,
  Mail,
  Award,
  AlertCircle,
  AlertTriangle,
  X,
  Bus,
  Home,
  Users,
  FileSpreadsheet,
  CheckCircle,
  Sparkles,
  TrendingUp,
  UserPlus,
  ArrowUpCircle,
  RotateCcw,
  Edit2,
  UserX,
  Database,
  CheckCircle2,
  Lock,
  Calendar,
  FileText,
  Sliders,
  UploadCloud,
  DollarSign,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react';
import { BulkStudentRegisterImport } from './BulkStudentRegisterImport';
import { formatNaira, formatCollectionPct, isExecutiveDeleteAuthorized } from '../../utils/authVisibility';

export const StudentsModule: React.FC = () => {
  const {
    students,
    setActiveTab,
    setIsEnrollModalOpen,
    setIsPromotionModalOpen,
    hasPromotedCurrentSession,
    canManageStudentDatabase,
    updateStudent,
    deleteStudent,
    setStudentStatus,
    restoreMockStudents,
    currentUser,
    toggleStudentClearance,
    canViewFinancialColumns,
    canEnrollStudents,
    canExecuteDataIngestion,
    isHOD,
    academicSession,
    triggerRestrictedNotice,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  // Default to ACTIVE so inactive students are hidden from active registers by default
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'All'>('ACTIVE');
  const [learnerTypeFilter, setLearnerTypeFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);

  // Delete Student Confirmation State
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeletingStudent, setIsDeletingStudent] = useState(false);

  // Edit Student Profile Modal State
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editAdmissionNo, setEditAdmissionNo] = useState('');
  const [editClassName, setEditClassName] = useState('');
  const [editSection, setEditSection] = useState('A');
  const [editDepartment, setEditDepartment] = useState<DepartmentName>('Primary School');
  const [editGender, setEditGender] = useState<'Male' | 'Female'>('Female');
  const [editLearnerType, setEditLearnerType] = useState<'Transport' | 'Boarding' | 'Day' | 'None'>('Transport');
  const [editStatus, setEditStatus] = useState<StudentStatus>('ACTIVE');
  const [editDepartureReason, setEditDepartureReason] = useState('');
  const [editLocation, setEditLocation] = useState('Lokoja (Town)');
  const [editParentName, setEditParentName] = useState('');
  const [editParentPhone, setEditParentPhone] = useState('');
  const [editParentEmail, setEditParentEmail] = useState('');
  const [editAcademicAverage, setEditAcademicAverage] = useState(75);
  const [editAttendanceRate, setEditAttendanceRate] = useState(95);
  const [editConduct, setEditConduct] = useState<'Excellent' | 'Good' | 'Fair' | 'Needs Attention'>('Excellent');
  const [editNotes, setEditNotes] = useState('');
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);

  // Status departure reason prompt modal
  const [statusPromptStudent, setStatusPromptStudent] = useState<Student | null>(null);
  const [statusPromptReason, setStatusPromptReason] = useState('');

  // Counts derived from student state
  const activeStudentsCount = useMemo(
    () =>
      students.filter(
        (s) => s.status !== 'GRADUATED' && s.status !== 'INACTIVE' && s.status !== 'LEFT' && s.status !== 'TRANSFERRED'
      ).length,
    [students]
  );

  const inactiveStudentsCount = useMemo(
    () =>
      students.filter(
        (s) => s.status === 'INACTIVE' || s.status === 'LEFT' || s.status === 'TRANSFERRED'
      ).length,
    [students]
  );

  const graduatedStudentsCount = useMemo(
    () => students.filter((s) => s.status === 'GRADUATED').length,
    [students]
  );

  // Financial metrics for authorized roles (Admin, ED, Chairman, HOS, Proprietress)
  const financialMetrics = useMemo(() => {
    if (!canViewFinancialColumns) return null;
    let totalBilled = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;

    students.forEach((s) => {
      if (s.status !== 'GRADUATED' && s.status !== 'INACTIVE' && s.status !== 'LEFT' && s.status !== 'TRANSFERRED') {
        const inv = s.invoiceAmount !== undefined ? s.invoiceAmount : (s.tuitionPaid || 0) + (s.tuitionBalance || 0);
        const paid = s.amountPaid !== undefined ? s.amountPaid : s.tuitionPaid || 0;
        const bal = s.balance !== undefined ? s.balance : s.tuitionBalance || 0;
        totalBilled += inv;
        totalCollected += paid;
        totalOutstanding += bal;
      }
    });

    const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 1000) / 10 : 100;
    return {
      totalBilled,
      totalCollected,
      totalOutstanding,
      collectionPct,
    };
  }, [students, canViewFinancialColumns]);

  const hodDepartment = useMemo(() => {
    if (!isHOD) return null;
    return currentUser.department === 'Primary School' ? 'Primary School' : 'Secondary School';
  }, [isHOD, currentUser.department]);

  const classesList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className && (!hodDepartment || s.department === hodDepartment)) {
        set.add(s.className);
      }
    });
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '') || '0', 10);
      const numB = parseInt(b.replace(/\D/g, '') || '0', 10);
      return numA - numB;
    });
  }, [students, hodDepartment]);

  // Filtered student list: Inactive students are hidden from active registers unless explicitly viewing Inactive or All
  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (hodDepartment && s.department !== hodDepartment) {
        return false;
      }

      const matchSearch =
        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.admissionNo.toLowerCase().includes(search.toLowerCase()) ||
        s.className.toLowerCase().includes(search.toLowerCase());

      const matchClass = classFilter === 'All' || s.className === classFilter;
      const matchType = learnerTypeFilter === 'All' || s.learnerType === learnerTypeFilter;
      const matchGender = genderFilter === 'All' || s.gender.toLowerCase() === genderFilter.toLowerCase();

      let matchStatus = true;
      if (statusFilter === 'ACTIVE') {
        // Only active learners currently attending classes
        matchStatus =
          s.status !== 'GRADUATED' &&
          s.status !== 'INACTIVE' &&
          s.status !== 'LEFT' &&
          s.status !== 'TRANSFERRED';
      } else if (statusFilter === 'INACTIVE') {
        // Only students who have left the school or are inactive (historical logs)
        matchStatus = s.status === 'INACTIVE' || s.status === 'LEFT' || s.status === 'TRANSFERRED';
      } else if (statusFilter === 'GRADUATED') {
        // Only graduated alumni
        matchStatus = s.status === 'GRADUATED';
      } else {
        // 'All' shows all records
        matchStatus = true;
      }

      return matchSearch && matchClass && matchType && matchGender && matchStatus;
    });
  }, [students, search, classFilter, learnerTypeFilter, genderFilter, statusFilter]);

  const transportCount = students.filter(
    (s) =>
      s.status !== 'GRADUATED' &&
      s.status !== 'INACTIVE' &&
      s.status !== 'LEFT' &&
      s.learnerType === 'Transport'
  ).length;

  const boardingCount = students.filter(
    (s) =>
      s.status !== 'GRADUATED' &&
      s.status !== 'INACTIVE' &&
      s.status !== 'LEFT' &&
      s.learnerType === 'Boarding'
  ).length;

  // Open Edit Profile Modal
  const handleOpenEditStudent = (student: Student) => {
    setEditingStudent(student);
    setEditFullName(student.fullName);
    setEditAdmissionNo(student.admissionNo);
    setEditClassName(student.className);
    setEditSection(student.section || 'A');
    setEditDepartment(student.department || 'Primary School');
    setEditGender(student.gender || 'Female');
    setEditLearnerType(student.learnerType || 'Transport');
    setEditStatus(student.status || 'ACTIVE');
    setEditDepartureReason(student.departureReason || '');
    setEditLocation(student.location || 'Lokoja (Town)');
    setEditParentName(student.parentName || '');
    setEditParentPhone(student.parentPhone || '');
    setEditParentEmail(student.parentEmail || '');
    setEditAcademicAverage(student.academicAverage || 75);
    setEditAttendanceRate(student.attendanceRate || 95);
    setEditConduct(student.conduct || 'Excellent');
    setEditNotes(student.notes || '');
  };

  // Save Student Profile
  const handleSaveEditProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const updates: Partial<Student> = {
      fullName: editFullName.trim(),
      admissionNo: editAdmissionNo.trim(),
      className: editClassName.trim(),
      section: editSection.trim(),
      department: editDepartment,
      gender: editGender,
      learnerType: editLearnerType,
      location: editLocation.trim() || 'Lokoja (Town)',
      status: editStatus,
      departureReason:
        editStatus === 'INACTIVE' || editStatus === 'LEFT' || editStatus === 'TRANSFERRED'
          ? editDepartureReason.trim() || 'Parent withdrew / student relocated'
          : undefined,
      parentName: editParentName.trim(),
      parentPhone: editParentPhone.trim(),
      parentEmail: editParentEmail.trim(),
      academicAverage: Number(editAcademicAverage),
      attendanceRate: Number(editAttendanceRate),
      conduct: editConduct,
      notes: editNotes.trim(),
    };

    updateStudent(editingStudent.id, updates);

    // Sync selected student drawer if currently open
    if (selectedStudent?.id === editingStudent.id) {
      setSelectedStudent({ ...selectedStudent, ...updates });
    }

    setEditingStudent(null);
    setEditSuccessMsg(`Successfully updated profile for ${updates.fullName}.`);
    setTimeout(() => setEditSuccessMsg(null), 5000);
  };

  // Quick Status Toggle Handler
  const handleStatusChange = (student: Student, newStatus: StudentStatus) => {
    if (!canManageStudentDatabase) return;

    if (newStatus === 'INACTIVE' || newStatus === 'LEFT') {
      // Prompt for departure reason
      setStatusPromptStudent(student);
      setStatusPromptReason(student.departureReason || 'Family relocated / withdrawn by parent');
      return;
    }

    setStudentStatus(student.id, newStatus);
    if (selectedStudent?.id === student.id) {
      setSelectedStudent((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  const handleConfirmInactive = () => {
    if (!statusPromptStudent) return;
    setStudentStatus(
      statusPromptStudent.id,
      'INACTIVE',
      statusPromptReason.trim() || 'Left school / withdrawn'
    );
    if (selectedStudent?.id === statusPromptStudent.id) {
      setSelectedStudent((prev) =>
        prev
          ? {
              ...prev,
              status: 'INACTIVE',
              departureReason: statusPromptReason.trim() || 'Left school / withdrawn',
              departureDate: new Date().toISOString().split('T')[0],
            }
          : null
      );
    }
    setStatusPromptStudent(null);
    setStatusPromptReason('');
  };

  const handleExportCSV = () => {
    const headers = [
      'S/N',
      'Admission No',
      'Student Name',
      'Class Cohort',
      'Section',
      'Gender',
      'Status',
      ...(canViewFinancialColumns
        ? ['Invoice (NGN)', 'Amount Paid (NGN)', 'Balance (NGN)', 'Collection %']
        : []),
      'Departure Reason',
      'Graduation Year',
      'Learner Type',
      'Academic Department',
      'Attendance Rate',
      'Academic Average',
    ];
    const rows = filtered.map((s, idx) => {
      const inv = s.invoiceAmount !== undefined ? s.invoiceAmount : (s.tuitionPaid || 0) + (s.tuitionBalance || 0);
      const paid = s.amountPaid !== undefined ? s.amountPaid : s.tuitionPaid || 0;
      const bal = s.balance !== undefined ? s.balance : s.tuitionBalance || 0;
      const colPct = s.collectionPercentage !== undefined ? s.collectionPercentage : inv > 0 ? Math.round((paid / inv) * 1000) / 10 : 100;

      return [
        idx + 1,
        s.admissionNo,
        `"${s.fullName}"`,
        s.className,
        s.section || 'A',
        s.gender,
        s.status || 'ACTIVE',
        ...(canViewFinancialColumns ? [inv, paid, bal, `${colPct}%`] : []),
        `"${s.departureReason || 'N/A'}"`,
        s.status === 'GRADUATED' ? s.graduationYear || 'Class of 2026' : 'N/A',
        s.learnerType || 'Transport',
        `"${s.department}"`,
        `${s.attendanceRate}%`,
        `${s.academicAverage}%`,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `JuliTola_Learners_Register_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 rounded border border-purple-200">
              Official Learner & Historical Register
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">{academicSession || 'Session 2026/2027'}</span>
            {isHOD && (
              <>
                <span className="text-xs text-slate-400">·</span>
                <span className="px-2 py-0.5 text-[10px] font-bold text-purple-700 bg-purple-50 rounded border border-purple-200 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>HOD Scope: {hodDepartment}</span>
                </span>
              </>
            )}
            {canManageStudentDatabase && (
              <>
                <span className="text-xs text-slate-400">·</span>
                <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
                  Database Tools Active
                </span>
              </>
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Student & Learner Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official classroom registers, pupil profiles, active attendance tracking, and historical alumni/inactive student archives.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Enroll Student Button - Restricted to Admin & Executive */}
          {canEnrollStudents && (
            <button
              onClick={() => setIsEnrollModalOpen(true)}
              className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer ring-1 ring-indigo-500/30"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Enroll Student / Pupil</span>
            </button>
          )}

          {/* Bulk Import Register Button - Executive Ingestion Authority Only */}
          {canExecuteDataIngestion && (
            <button
              onClick={() => setShowBulkImport(!showBulkImport)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                showBulkImport
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
              }`}
              title="Open Bulk Student Register Import Drop Zone"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{showBulkImport ? 'Hide Bulk Import' : 'Bulk Import Register (.CSV / .XLSX)'}</span>
            </button>
          )}

          {/* Promote Cohorts Button (Cohort Progression Workflow Controls) - Executive Ingestion Authority Only */}
          {canExecuteDataIngestion && (
            <button
              onClick={() => setIsPromotionModalOpen(true)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                hasPromotedCurrentSession
                  ? 'bg-purple-100 text-purple-900 border border-purple-300'
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>
                {hasPromotedCurrentSession
                  ? 'Cohorts Promoted (2026/2027)'
                  : 'Promote Cohorts'}
              </span>
              {hasPromotedCurrentSession && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              )}
            </button>
          )}

          {/* Advanced Settings Link for Authorized Leaders */}
          {canManageStudentDatabase && (
            <button
              onClick={() => setActiveTab('settings')}
              className="px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Manage database reset and global wipe in Advanced System Settings"
            >
              <Database className="w-3.5 h-3.5 text-rose-600" />
              <span>Database Settings</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab('retention-analytics')}
            className="px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
            <span>Retention Rate: 97.3%</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-purple-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Success Notification Alert */}
      {editSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{editSuccessMsg}</span>
          </div>
          <button
            onClick={() => setEditSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Database Management Notice for Authorized Roles */}
      {canManageStudentDatabase && (
        <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-3.5 text-xs text-indigo-950 flex items-start justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <Sliders className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-indigo-900">
                Authorized Lead Controls: Ms. Damilola Sikirullahi, Oluwaseun Bamidele, Chairman, & Proprietress
              </span>
              <p className="text-indigo-900/80 mt-0.5">
                You can <strong>edit student profiles</strong> directly using the "Edit Profile" button beside each student name, or <strong>toggle student status</strong> (Active, Inactive / Left School, Graduated, Transferred). Inactive learners are automatically removed from active classroom registers while safely preserved in historical records.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('settings')}
            className="px-2.5 py-1 text-[11px] font-bold bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-100 rounded-lg shrink-0 transition-colors cursor-pointer"
          >
            Global Wipe Settings &rarr;
          </button>
        </div>
      )}

      {/* HOD Read-Only Department Notice */}
      {isHOD && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 flex items-start gap-3 shadow-2xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-amber-900">
              Department Read-Only Student Roster · {currentUser.department}
            </span>
            <p className="text-amber-800/90 leading-relaxed">
              HOD accounts maintain a read-only view of their department's student rosters. Bulk spreadsheet uploads (.xlsx / .csv), cohort advancement routines, and master database alterations are strictly restricted to Executive Authority (Admin, Executive Director, Chairman, and Proprietress). All file synchronization requests must be routed through the <strong>Admin (Ms. Damilola Sikirullahi)</strong> or <strong>Executive Director (Oluwaseun Bamidele)</strong> accounts.
            </p>
          </div>
        </div>
      )}

      {/* BULK STUDENT REGISTER IMPORT ZONE - Executive Ingestion Authority Only */}
      {showBulkImport && canExecuteDataIngestion && (
        <div className="bg-white rounded-xl border-2 border-emerald-500 shadow-md p-5 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <UploadCloud className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Bulk Import Student Register
                </h3>
                <p className="text-xs text-slate-500">
                  Simulated CSV / Excel (.xlsx) file uploads for institutional intake and student directory population
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowBulkImport(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <BulkStudentRegisterImport onImportSuccess={() => setShowBulkImport(false)} />
        </div>
      )}

      {/* Empty State Banner & Direct Bulk Import Dropzone when Database is Empty */}
      {students.length === 0 && (
        canExecuteDataIngestion ? (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border-2 border-dashed border-emerald-300 p-8 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-bold text-slate-900">
                  Student Register is Clean & Ready for Authentic Datasets
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Database initialized to 0 records. Use the file-picker upload zone below to import your real school register (.xlsx / .csv).
                </p>
              </div>
              {canEnrollStudents && (
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    onClick={() => setIsEnrollModalOpen(true)}
                    className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Enroll Individual Student</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border-2 border-emerald-500 shadow-md p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Bulk Import Student Register
                    </h3>
                    <p className="text-xs text-slate-500">
                      Excel (.xlsx) and CSV spreadsheet intake with automated column normalization
                    </p>
                  </div>
                </div>
              </div>
              <BulkStudentRegisterImport />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Student Register Initialized (0 Records)
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Bulk spreadsheet uploads and register intake are strictly restricted to Executive Authority. Please route all student register file synchronization requests through School Administration (Admin) or the Executive Director (ED).
            </p>
          </div>
        )
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Active Enrolled Students
            </span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {activeStudentsCount}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1 font-medium">
            Active in classroom registers
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/20 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
              Inactive / Left School
            </span>
            <UserX className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-900 mt-1 tabular-nums">
            {inactiveStudentsCount}
          </div>
          <div className="text-[11px] text-rose-700 mt-1 font-semibold">
            Preserved in historical logs
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-purple-200 bg-purple-50/30 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
              Graduated Alumni (Year 12)
            </span>
            <GraduationCap className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-900 mt-1 tabular-nums">
            {graduatedStudentsCount}
          </div>
          <div className="text-[11px] text-purple-700 mt-1 font-semibold">
            Class of 2026 · Alumni Archive
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Bus Commuters / Boarding
            </span>
            <Bus className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {transportCount} <span className="text-xs text-slate-400 font-normal">/ {boardingCount} boarding</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Active transit & boarding services
          </div>
        </div>
      </div>

      {/* Executive Financial Dashboard (Strictly restricted to Admin, ED, Chairman, HOS, Proprietress) */}
      {canViewFinancialColumns && financialMetrics && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-xl p-4 sm:p-5 shadow-sm border border-indigo-900/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-indigo-800/60 mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                  <span>Executive Financial Overview (Fees & Collection Ledger)</span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                    {currentUser.role}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-300">
                  Institutional billing, tuition receipts, outstanding balances, and collection rates across active learners.
                </p>
              </div>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Financial Data Access Guard Active</span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white/5 backdrop-blur-xs rounded-lg p-3 border border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Invoiced
              </span>
              <div className="text-xl sm:text-2xl font-mono font-bold text-white mt-1">
                ₦{financialMetrics.totalBilled.toLocaleString()}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Gross fee invoicing across cohort
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-lg p-3 border border-emerald-500/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                Amount Paid
              </span>
              <div className="text-xl sm:text-2xl font-mono font-bold text-emerald-400 mt-1">
                ₦{financialMetrics.totalCollected.toLocaleString()}
              </div>
              <div className="text-[10px] text-emerald-300/80 mt-0.5">
                Total tuition & fee payments
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-lg p-3 border border-amber-500/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                Outstanding Balance
              </span>
              <div className="text-xl sm:text-2xl font-mono font-bold text-amber-400 mt-1">
                ₦{financialMetrics.totalOutstanding.toLocaleString()}
              </div>
              <div className="text-[10px] text-amber-300/80 mt-0.5">
                Pending receivables / arrears
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-lg p-3 border border-indigo-400/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block">
                Collection %
              </span>
              <div className="text-xl sm:text-2xl font-mono font-bold text-indigo-300 mt-1 flex items-baseline gap-2">
                <span>{financialMetrics.collectionPct}%</span>
                <span className="text-xs font-normal text-slate-400">efficiency</span>
              </div>
              <div className="w-full bg-slate-700/60 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-indigo-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, financialMetrics.collectionPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cohort Status Quick Switch Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs w-fit flex-wrap">
        <button
          onClick={() => setStatusFilter('ACTIVE')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
            statusFilter === 'ACTIVE'
              ? 'bg-white text-emerald-800 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Active Classroom Registers ({activeStudentsCount})</span>
        </button>

        <button
          onClick={() => setStatusFilter('INACTIVE')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
            statusFilter === 'INACTIVE'
              ? 'bg-rose-100 text-rose-900 font-bold shadow-2xs'
              : 'text-rose-700 hover:text-rose-900'
          }`}
        >
          <UserX className="w-3.5 h-3.5" />
          <span>Historical Logs & Inactive ({inactiveStudentsCount})</span>
        </button>

        <button
          onClick={() => setStatusFilter('GRADUATED')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
            statusFilter === 'GRADUATED'
              ? 'bg-purple-900 text-white font-bold shadow-2xs'
              : 'text-purple-700 hover:text-purple-900'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Year 12 Graduated Alumni ({graduatedStudentsCount})</span>
        </button>

        <button
          onClick={() => setStatusFilter('All')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
            statusFilter === 'All'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Records ({students.length})
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, ID (e.g. STU0012), or class..."
            className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-full"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium text-slate-700"
          >
            <option value="ACTIVE">Active Classroom Registers</option>
            <option value="INACTIVE">Historical Logs & Inactive</option>
            <option value="GRADUATED">Year 12 Graduated Alumni</option>
            <option value="All">All Registered Records</option>
          </select>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
          >
            <option value="All">All Classes</option>
            {classesList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={learnerTypeFilter}
            onChange={(e) => setLearnerTypeFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
          >
            <option value="All">All Learner Types</option>
            <option value="Transport">Transport (Bus Commuters)</option>
            <option value="Boarding">Boarding (Campus Residents)</option>
            <option value="None">None (Day Drop-off)</option>
          </select>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
          >
            <option value="All">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
      </div>

      {/* Learners Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{filtered.length}</strong> of <strong>{students.length}</strong> records
          </span>
          <span className="text-[11px] text-slate-400">
            {statusFilter === 'ACTIVE'
              ? 'Active Classroom Registers (Inactive learners hidden)'
              : statusFilter === 'INACTIVE'
              ? 'Historical Logs: Learners who left or transferred'
              : statusFilter === 'GRADUATED'
              ? 'Year 12 Graduated Alumni'
              : 'Complete Institutional Directory'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Student ID</th>
                <th className="py-3 px-4 font-semibold">Student Name & Quick Edit</th>
                <th className="py-3 px-4 font-semibold">Class Cohort</th>
                <th className="py-3 px-4 font-semibold">Status / Toggle</th>
                <th className="py-3 px-4 font-semibold text-center">Exam Clearance Flag</th>
                {canViewFinancialColumns && (
                  <>
                    <th className="py-3 px-4 font-semibold text-right">Invoice</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount Paid</th>
                    <th className="py-3 px-4 font-semibold text-right">Balance</th>
                    <th className="py-3 px-4 font-semibold text-center">Collection %</th>
                  </>
                )}
                <th className="py-3 px-4 font-semibold">Gender</th>
                <th className="py-3 px-4 font-semibold">Learner Type</th>
                <th className="py-3 px-4 font-semibold">Academic Tier</th>
                <th className="py-3 px-4 font-semibold">Academic Avg</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((student) => {
                const isInactive =
                  student.status === 'INACTIVE' ||
                  student.status === 'LEFT' ||
                  student.status === 'TRANSFERRED';

                return (
                  <tr
                    key={student.id}
                    onClick={() => setSelectedStudent(student)}
                    className={`transition-colors cursor-pointer group ${
                      isInactive ? 'bg-rose-50/20 hover:bg-rose-50/40 text-slate-600' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {student.admissionNo}
                    </td>

                    {/* Student Name with Edit Profile button next to each student's name */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 group-hover:text-purple-700">
                          {student.fullName}
                        </span>

                        {/* Edit Profile Action Button next to Student Name */}
                        {canManageStudentDatabase && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditStudent(student);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded transition-colors shadow-2xs cursor-pointer"
                            title="Edit student profile, class, or details"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit Profile</span>
                          </button>
                        )}
                      </div>
                      {student.departureReason && isInactive && (
                        <div className="text-[10px] text-rose-600 italic mt-0.5">
                          Note: {student.departureReason}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            student.status === 'GRADUATED'
                              ? 'bg-purple-100 text-purple-900'
                              : isInactive
                              ? 'bg-rose-100 text-rose-900'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {student.className}
                        </span>
                        {student.previousClass && (
                          <span
                            className="text-[9px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded"
                            title={`Promoted from ${student.previousClass}`}
                          >
                            &uarr; {student.previousClass}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status Toggle Dropdown in Table */}
                    <td
                      className="py-3 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canManageStudentDatabase ? (
                        <select
                          value={student.status || 'ACTIVE'}
                          onChange={(e) =>
                            handleStatusChange(student, e.target.value as StudentStatus)
                          }
                          className={`text-[10px] font-bold px-2 py-1 rounded-full border cursor-pointer outline-none transition-colors ${
                            isInactive
                              ? 'bg-rose-50 text-rose-800 border-rose-300'
                              : student.status === 'GRADUATED'
                              ? 'bg-purple-50 text-purple-800 border-purple-300'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          }`}
                          title="Change student status"
                        >
                          <option value="ACTIVE">&bull; Active Enrolled</option>
                          <option value="INACTIVE">&bull; Inactive / Left School</option>
                          <option value="GRADUATED">&bull; Graduated Alumni</option>
                          <option value="TRANSFERRED">&bull; Transferred</option>
                        </select>
                      ) : (
                        isInactive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-300">
                            <UserX className="w-3 h-3 text-rose-600" />
                            <span>Inactive / Left School</span>
                          </span>
                        ) : student.status === 'GRADUATED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-300">
                            <GraduationCap className="w-3 h-3 text-purple-700" />
                            <span>Graduated (2026)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            <span>Active Enrolled</span>
                          </span>
                        )
                      )}
                    </td>

                    {/* Financial Clearance Flag Column */}
                    <td
                      className="py-3 px-4 whitespace-nowrap text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {student.financialClearance === 'Cleared' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Cleared</span>
                        </span>
                      )}
                      {student.financialClearance === 'Arrears' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>Arrears{canViewFinancialColumns ? ` (₦${(student.tuitionBalance || 0).toLocaleString()})` : ''}</span>
                        </span>
                      )}
                      {student.financialClearance === 'Blocked' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-300">
                          <UserX className="w-3 h-3 text-rose-600" />
                          <span>Blocked</span>
                        </span>
                      )}
                      {!student.financialClearance && (
                        <span className="text-[10px] text-slate-400 font-medium">Pending</span>
                      )}
                    </td>

                    {/* Financial Columns - Strictly hidden unless Admin, ED, Chairman, HOS, Proprietress */}
                    {canViewFinancialColumns && (
                      <>
                        <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 whitespace-nowrap">
                          ₦{(student.invoiceAmount !== undefined ? student.invoiceAmount : (student.tuitionPaid || 0) + (student.tuitionBalance || 0)).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">
                          ₦{(student.amountPaid !== undefined ? student.amountPaid : student.tuitionPaid || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap">
                          {(student.balance !== undefined ? student.balance : student.tuitionBalance || 0) > 0 ? (
                            <span className="text-amber-700">
                              ₦{(student.balance !== undefined ? student.balance : student.tuitionBalance || 0).toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-emerald-700">₦0</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {(() => {
                            const inv = student.invoiceAmount !== undefined ? student.invoiceAmount : (student.tuitionPaid || 0) + (student.tuitionBalance || 0);
                            const paid = student.amountPaid !== undefined ? student.amountPaid : student.tuitionPaid || 0;
                            const pct = student.collectionPercentage !== undefined ? student.collectionPercentage : inv > 0 ? Math.round((paid / inv) * 1000) / 10 : 100;
                            return (
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                  pct >= 100
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : pct >= 70
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {pct}%
                              </span>
                            );
                          })()}
                        </td>
                      </>
                    )}

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          student.gender === 'Female' ? 'bg-pink-50 text-pink-700' : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {student.gender}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          student.learnerType === 'Boarding'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : student.learnerType === 'Transport'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {student.learnerType === 'Boarding' ? (
                          <Home className="w-3 h-3" />
                        ) : student.learnerType === 'Transport' ? (
                          <Bus className="w-3 h-3" />
                        ) : null}
                        <span>{student.learnerType || 'None'}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {student.department}
                    </td>

                    <td className="py-3 px-4 tabular-nums font-semibold text-purple-700 whitespace-nowrap">
                      {student.academicAverage}%
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {canManageStudentDatabase && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditStudent(student);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStudent(student);
                          }}
                          className="text-xs font-semibold text-purple-600 hover:text-purple-800 px-2 py-1 hover:bg-purple-50 rounded cursor-pointer"
                        >
                          View Profile
                        </button>

                        {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setStudentToDelete(student);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-rose-200 transition-colors cursor-pointer shadow-2xs"
                            title="Remove student from register (ED, Chairman, Proprietress only)"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Detail Drawer */}
      {selectedStudent && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {selectedStudent.admissionNo}
                  </span>
                  {selectedStudent.status === 'INACTIVE' || selectedStudent.status === 'LEFT' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300">
                      <UserX className="w-3 h-3 text-rose-700" />
                      <span>Inactive / Left School</span>
                    </span>
                  ) : selectedStudent.status === 'GRADUATED' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 border border-purple-300">
                      <GraduationCap className="w-3 h-3 text-purple-700" />
                      <span>Graduated Alumni · {selectedStudent.graduationYear || 'Class of 2026'}</span>
                    </span>
                  ) : (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        selectedStudent.learnerType === 'Boarding'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedStudent.learnerType === 'Transport'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selectedStudent.learnerType || 'Day Learner'}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                  <span>{selectedStudent.fullName}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedStudent.className} (Section {selectedStudent.section || 'A'}) · {selectedStudent.department}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Student Status Toggle Dropdown inside Profile Drawer */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Student Status Toggle (Active / Inactive)</span>
                </span>
                {canManageStudentDatabase ? (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                    Admin Authorized
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>View Only</span>
                  </span>
                )}
              </div>

              {canManageStudentDatabase ? (
                <div className="space-y-2">
                  <select
                    value={selectedStudent.status || 'ACTIVE'}
                    onChange={(e) =>
                      handleStatusChange(selectedStudent, e.target.value as StudentStatus)
                    }
                    className={`w-full text-xs font-bold px-3 py-2 rounded-lg border outline-none cursor-pointer ${
                      selectedStudent.status === 'INACTIVE' || selectedStudent.status === 'LEFT'
                        ? 'bg-rose-50 text-rose-900 border-rose-300'
                        : selectedStudent.status === 'GRADUATED'
                        ? 'bg-purple-50 text-purple-900 border-purple-300'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    <option value="ACTIVE">&bull; Active Enrolled (Attending school)</option>
                    <option value="INACTIVE">&bull; Inactive / Left School (Hidden from active registers)</option>
                    <option value="GRADUATED">&bull; Graduated Alumni (Completed Year 12)</option>
                    <option value="TRANSFERRED">&bull; Transferred to Another Institution</option>
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Switching to <strong>Inactive / Left School</strong> hides this pupil from active classroom attendance registers while keeping their full historical logs preserved for school records.
                  </p>
                </div>
              ) : (
                <div className="text-xs text-slate-700 font-medium">
                  Current Status: <strong className="capitalize">{selectedStudent.status || 'Active'}</strong>
                </div>
              )}
            </div>

            {/* Inactive Student Banner */}
            {(selectedStudent.status === 'INACTIVE' || selectedStudent.status === 'LEFT') && (
              <div className="bg-rose-50 rounded-xl p-3.5 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
                <UserX className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="block font-bold">Historical Record (Left School)</strong>
                  <span>
                    This student is no longer active in daily classroom registers.
                    {selectedStudent.departureDate && ` Recorded departure: ${selectedStudent.departureDate}.`}
                    {selectedStudent.departureReason && ` Reason: "${selectedStudent.departureReason}".`}
                    Transcripts, past attendance rates, and fee logs remain archived.
                  </span>
                </div>
              </div>
            )}

            {/* Graduation Banner in Drawer */}
            {selectedStudent.status === 'GRADUATED' && (
              <div className="bg-purple-50 rounded-xl p-3.5 border border-purple-200 text-xs text-purple-900 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Official Alumni Record</strong>
                  <span>
                    This student successfully completed Year 12 Senior Secondary education and graduated ({selectedStudent.graduationYear || 'Class of 2026'}). Academic transcripts and conduct records are preserved.
                  </span>
                </div>
              </div>
            )}

            {/* Spreadsheet Register Fields (Location, Pay Status, Text Book, Note book, Returning/New) */}
            {(selectedStudent.location ||
              (canViewFinancialColumns && selectedStudent.payStatus) ||
              selectedStudent.textBook ||
              selectedStudent.noteBook ||
              selectedStudent.returningOrNew) && (
              <div className="p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-indigo-950 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                    <span>Spreadsheet Register Ledger</span>
                  </h4>
                  {selectedStudent.returningOrNew && (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {selectedStudent.returningOrNew}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-indigo-100/70">
                  {selectedStudent.location && (
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Location / Route</span>
                      <span className="font-medium text-slate-800">{selectedStudent.location}</span>
                    </div>
                  )}
                  {canViewFinancialColumns && selectedStudent.payStatus && (
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Pay Status</span>
                      <span className="font-bold text-emerald-800">{selectedStudent.payStatus}</span>
                    </div>
                  )}
                  {selectedStudent.textBook && (
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Text Book Status</span>
                      <span className="font-medium text-slate-800">{selectedStudent.textBook}</span>
                    </div>
                  )}
                  {selectedStudent.noteBook && (
                    <div className="bg-white p-2 rounded-lg border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Note Book Status</span>
                      <span className="font-medium text-slate-800">{selectedStudent.noteBook}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Financial Ledger Breakdown in Drawer - Strictly restricted to authorized roles */}
            {canViewFinancialColumns ? (
              <div className="p-3.5 bg-slate-900 text-white rounded-xl border border-indigo-900/60 space-y-2.5 text-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                  <div className="flex items-center gap-1.5 font-bold text-slate-100">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    <span>Tuition Billing & Financial Clearance Ledger</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {selectedStudent.financialClearance || 'Cleared'}
                  </span>
                </div>

                {(() => {
                  const inv = selectedStudent.invoiceAmount !== undefined ? selectedStudent.invoiceAmount : (selectedStudent.tuitionPaid || 0) + (selectedStudent.tuitionBalance || 0);
                  const paid = selectedStudent.amountPaid !== undefined ? selectedStudent.amountPaid : selectedStudent.tuitionPaid || 0;
                  const bal = selectedStudent.balance !== undefined ? selectedStudent.balance : selectedStudent.tuitionBalance || 0;
                  const pct = selectedStudent.collectionPercentage !== undefined ? selectedStudent.collectionPercentage : inv > 0 ? Math.round((paid / inv) * 1000) / 10 : 100;

                  return (
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/80">
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">Invoice Amount</span>
                        <span className="text-sm font-mono font-bold text-white">₦{inv.toLocaleString()}</span>
                      </div>
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/80">
                        <span className="text-emerald-400 block text-[10px] uppercase font-semibold">Amount Paid</span>
                        <span className="text-sm font-mono font-bold text-emerald-400">₦{paid.toLocaleString()}</span>
                      </div>
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/80">
                        <span className="text-amber-400 block text-[10px] uppercase font-semibold">Outstanding Balance</span>
                        <span className="text-sm font-mono font-bold text-amber-400">₦{bal.toLocaleString()}</span>
                      </div>
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/80">
                        <span className="text-indigo-300 block text-[10px] uppercase font-semibold">Collection %</span>
                        <span className="text-sm font-mono font-bold text-indigo-300">{pct}%</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Financial & fee ledger columns hidden for staff roster view.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Attendance Record</span>
                <div className="text-lg font-bold text-emerald-700 mt-0.5">{selectedStudent.attendanceRate}%</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Historical average</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Cumulative Academic Score</span>
                <div className="text-lg font-bold text-purple-700 mt-0.5">{selectedStudent.academicAverage}%</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Benchmark: 70%+</div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-slate-900">Guardian Contact Information</h4>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-slate-700">
                <div><strong>Parent/Guardian:</strong> {selectedStudent.parentName || 'Verified Primary Contact'}</div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono">{selectedStudent.parentPhone || '+234 803 229 0175'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedStudent.parentEmail || `${selectedStudent.admissionNo.toLowerCase()}@julitola.edu.ng`}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              {canManageStudentDatabase && (
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEditStudent(selectedStudent);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Full Profile</span>
                </button>
              )}

              {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedStudent;
                    setSelectedStudent(null);
                    setStudentToDelete(target);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  title="Remove learner record from institutional register (ED, Chairman, Proprietress only)"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Delete Learner Record</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer ml-auto"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {studentToDelete && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => !isDeletingStudent && setStudentToDelete(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-3 rounded-full bg-rose-100 text-rose-700">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Remove Learner from Register</h3>
                <p className="text-xs text-slate-500">Official Register Deletion Gate</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to remove <strong className="text-slate-900">{studentToDelete.fullName}</strong> ({studentToDelete.admissionNo}) from the student register?
            </p>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Live Institutional Impact:</span>
              </div>
              <p>
                Deleting this record permanently decrements the active learner count and automatically re-synthesizes the daily automated executive briefing and attendance records.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                disabled={isDeletingStudent}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsDeletingStudent(true);
                  try {
                    const res = await deleteStudent(studentToDelete.id);
                    setEditSuccessMsg(res.message);
                    setStudentToDelete(null);
                  } catch (err) {
                    console.error('Delete student failed', err);
                  } finally {
                    setIsDeletingStudent(false);
                  }
                }}
                disabled={isDeletingStudent}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {isDeletingStudent ? 'Deleting...' : 'Yes, Delete Learner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Details Modal */}
      {editingStudent && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setEditingStudent(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 uppercase">
                    Database Management Tool
                  </span>
                  <span className="text-xs text-slate-400">&bull;</span>
                  <span className="font-mono text-xs text-slate-600">{editingStudent.admissionNo}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Edit Student Details & Registration Profile
                </h3>
                <p className="text-xs text-slate-500">
                  Update student names, assigned class cohorts, lifecycle status, and guardian records.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Student Name *</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Admission Number *</label>
                  <input
                    type="text"
                    required
                    value={editAdmissionNo}
                    onChange={(e) => setEditAdmissionNo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Class Cohort *</label>
                  <select
                    value={editClassName}
                    onChange={(e) => {
                      setEditClassName(e.target.value);
                      const val = e.target.value.toUpperCase();
                      if (
                        val.includes('YEAR 7') ||
                        val.includes('YEAR 8') ||
                        val.includes('YEAR 9') ||
                        val.includes('YEAR 10') ||
                        val.includes('YEAR 11') ||
                        val.includes('YEAR 12')
                      ) {
                        setEditDepartment('Secondary School');
                      } else {
                        setEditDepartment('Primary School');
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium bg-white"
                  >
                    <option value="Reception / Pre-School">Reception / Pre-School</option>
                    <option value="Nursery 1">Nursery 1</option>
                    <option value="Nursery 2">Nursery 2</option>
                    <option value="YEAR 1">YEAR 1 (Primary)</option>
                    <option value="YEAR 2">YEAR 2 (Primary)</option>
                    <option value="YEAR 3">YEAR 3 (Primary)</option>
                    <option value="YEAR 4">YEAR 4 (Primary)</option>
                    <option value="YEAR 5">YEAR 5 (Primary)</option>
                    <option value="YEAR 6">YEAR 6 (Primary)</option>
                    <option value="YEAR 7">YEAR 7 (Junior Secondary 1)</option>
                    <option value="YEAR 8">YEAR 8 (Junior Secondary 2)</option>
                    <option value="YEAR 9">YEAR 9 (Junior Secondary 3)</option>
                    <option value="YEAR 10">YEAR 10 (Senior Secondary 1)</option>
                    <option value="YEAR 11">YEAR 11 (Senior Secondary 2)</option>
                    <option value="YEAR 12">YEAR 12 (Senior Secondary 3 / Candidates)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Academic Department</label>
                  <select
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value as DepartmentName)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium bg-white"
                  >
                    <option value="Primary School">Primary School</option>
                    <option value="Secondary School">Secondary School</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as 'Male' | 'Female')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Learner / Transit Type</label>
                  <select
                    value={editLearnerType}
                    onChange={(e) =>
                      setEditLearnerType(e.target.value as 'Transport' | 'Boarding' | 'Day' | 'None')
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium bg-white"
                  >
                    <option value="Transport">Transport (Bus Commuter)</option>
                    <option value="Boarding">Boarding (Campus Resident)</option>
                    <option value="Day">Day Learner (Private Drop-off)</option>
                    <option value="None">None</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Residential Location (Lokoja)</label>
                  <select
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium bg-white"
                  >
                    <option value="Lokoja (Town)">Lokoja (Town)</option>
                    <option value="Lokoja (GRA)">Lokoja (GRA)</option>
                    <option value="Lokoja (Ganaja Road)">Lokoja (Ganaja Road)</option>
                    <option value="Lokoja (Phase 1)">Lokoja (Phase 1)</option>
                    <option value="Lokoja (Phase 2)">Lokoja (Phase 2)</option>
                    <option value="Lokoja (Adankolo)">Lokoja (Adankolo)</option>
                    <option value="Lokoja (Felele)">Lokoja (Felele)</option>
                    <option value="Lokoja (Lokongoma)">Lokoja (Lokongoma)</option>
                    <option value="Lokoja (Barracks Road)">Lokoja (Barracks Road)</option>
                    <option value="Lokoja (Natako)">Lokoja (Natako)</option>
                  </select>
                </div>

                {/* Status Toggle Dropdown inside Edit Form */}
                <div className="sm:col-span-2 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-900">
                      Enrollment Lifecycle Status *
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Inactive students are removed from active registers
                    </span>
                  </div>

                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as StudentStatus)}
                    className={`w-full px-3 py-2 rounded-lg border font-bold outline-none cursor-pointer ${
                      editStatus === 'INACTIVE' || editStatus === 'LEFT'
                        ? 'bg-rose-50 text-rose-900 border-rose-300'
                        : editStatus === 'GRADUATED'
                        ? 'bg-purple-50 text-purple-900 border-purple-300'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    <option value="ACTIVE">&bull; Active Enrolled (In Active Classroom Registers)</option>
                    <option value="INACTIVE">&bull; Inactive / Left School (Hidden from active registers; kept in logs)</option>
                    <option value="GRADUATED">&bull; Graduated Alumni (Completed Year 12)</option>
                    <option value="TRANSFERRED">&bull; Transferred to Another School</option>
                  </select>

                  {(editStatus === 'INACTIVE' || editStatus === 'LEFT' || editStatus === 'TRANSFERRED') && (
                    <div className="pt-1 space-y-1">
                      <label className="block text-[11px] font-bold text-rose-900">
                        Reason for Leaving / Departure Notes:
                      </label>
                      <input
                        type="text"
                        value={editDepartureReason}
                        onChange={(e) => setEditDepartureReason(e.target.value)}
                        placeholder="e.g., Parent relocated to Abuja, transferred out, withdrawn"
                        className="w-full px-3 py-1.5 text-xs border border-rose-300 rounded-lg outline-none bg-white text-slate-900"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parent / Guardian Name</label>
                  <input
                    type="text"
                    value={editParentName}
                    onChange={(e) => setEditParentName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parent Phone Number</label>
                  <input
                    type="text"
                    value={editParentPhone}
                    onChange={(e) => setEditParentPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Parent Email</label>
                  <input
                    type="email"
                    value={editParentEmail}
                    onChange={(e) => setEditParentEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cumulative Academic Average (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editAcademicAverage}
                    onChange={(e) => setEditAcademicAverage(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes / Historical Remarks</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Additional pastoral notes, medical considerations, or admission background..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Profile Updates</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal when switching student to Inactive / Left School */}
      {statusPromptStudent && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setStatusPromptStudent(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-rose-200 text-left space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-2 border-b border-rose-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">Switch to Inactive / Left School</h4>
                  <p className="text-[11px] text-slate-500">{statusPromptStudent.fullName} ({statusPromptStudent.admissionNo})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusPromptStudent(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              If this learner has left the school, setting their status to <strong>Inactive / Left School</strong> will automatically remove them from active classroom registers and daily attendance sheets, while safely preserving their academic records and transcripts in historical logs.
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 block">
                Reason for Departure / Note:
              </label>
              <input
                type="text"
                value={statusPromptReason}
                onChange={(e) => setStatusPromptReason(e.target.value)}
                placeholder="e.g. Relocated to another city, withdrawn by parent, transferred"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStatusPromptStudent(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmInactive}
                className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-1.5"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Mark as Inactive / Left School</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
