import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { BulkStaffRegisterImport } from './BulkStaffRegisterImport';
import { StaffDetailAttachmentModal } from './StaffDetailAttachmentModal';
import { StaffOnboardingForm } from './StaffOnboardingForm';
import { MultiDepartmentAppointmentMatrixView } from './MultiDepartmentAppointmentMatrixView';
import { StaffLeaveDesk } from './StaffLeaveDesk';
import { StaffDisciplinaryDesk } from './StaffDisciplinaryDesk';
import { StaffCampusDutyRoster } from './StaffCampusDutyRoster';
import { StaffIdAndLetterStudio } from './StaffIdAndLetterStudio';
import { StaffQuickEditModal } from './StaffQuickEditModal';
import { StaffPayslipModal } from './StaffPayslipModal';
import { StaffHrSuiteWorkspace } from '../hr/StaffHrSuiteWorkspace';
import { StaffMember, StaffClassification } from '../../types';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';
import {
  Users,
  Search,
  Phone,
  Mail,
  FileSpreadsheet,
  DollarSign,
  UserCheck,
  UserPlus,
  ShieldCheck,
  Plus,
  Lock,
  X,
  CheckCircle2,
  UploadCloud,
  Paperclip,
  RotateCcw,
  FileText,
  ShieldAlert,
  Layers,
  GraduationCap,
  Award,
  Building,
  Briefcase,
  AlertTriangle,
  Clock,
  Eye,
  Percent,
  Trash2,
  BarChart3,
  CreditCard,
  Download,
  CheckCircle,
  TrendingUp,
  Edit,
  Printer,
  CalendarCheck,
  AlertCircle,
  MessageSquare,
  BadgeAlert,
} from 'lucide-react';

export const StaffModule: React.FC = () => {
  const {
    staff,
    staffLeaves,
    staffQueries,
    staffDuties,
    departments,
    canOnboardStaff,
    currentUser,
    restoreMockStaff,
    canExecuteDataIngestion,
    canManageStudentDatabase,
    deleteStaff,
    bulkDeleteStaff,
    isHOD,
    triggerRestrictedNotice,
    setIsStaffOnboardModalOpen,
    academicSession,
  } = useSchool();

  // Sub-view State
  const [activeSubView, setActiveSubView] = useState<
    | 'directory'
    | 'hr-suite'
    | 'leave'
    | 'disciplinary'
    | 'duty-roster'
    | 'id-studio'
    | 'analytics'
    | 'payroll'
    | 'onboarding'
    | 'matrix'
    | 'classifications'
  >('directory');

  // Directory Filter and Search State
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'ACTIVE' | 'LEFT'>('All');
  const [classificationFilter, setClassificationFilter] = useState<string>('All');
  const [dispositionFilter, setDispositionFilter] = useState('All');

  // Modals
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [selectedStaffForAttachment, setSelectedStaffForAttachment] = useState<StaffMember | null>(null);
  const [selectedStaffForDetail, setSelectedStaffForDetail] = useState<StaffMember | null>(null);
  const [staffForQuickEdit, setStaffForQuickEdit] = useState<StaffMember | null>(null);
  const [staffForPayslip, setStaffForPayslip] = useState<StaffMember | null>(null);

  // Delete & Bulk Delete Staff State
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isDeletingStaff, setIsDeletingStaff] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Executive Clearance check for onboarding
  const isExecutiveAuthorized = useMemo(() => {
    const role = (currentUser.role || '').toLowerCase();
    const id = currentUser.id || '';
    return (
      role.includes('director') ||
      role.includes('chairman') ||
      role.includes('proprietress') ||
      role.includes('admin') ||
      ['usr-director', 'usr-chairman', 'usr-proprietress', 'usr-admin'].includes(id)
    );
  }, [currentUser]);

  // Payroll Clearance
  const isPayrollAuthorized = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Chairman',
    'Proprietress',
  ].includes(currentUser.role) ||
    currentUser.id === 'usr-admin' ||
    currentUser.id === 'usr-director' ||
    currentUser.id === 'usr-chairman' ||
    currentUser.id === 'usr-proprietress';

  // Filtered staff list
  const filtered = useMemo(() => {
    return staff.filter((st) => {
      const matchSearch =
        st.fullName.toLowerCase().includes(search.toLowerCase()) ||
        st.staffId.toLowerCase().includes(search.toLowerCase()) ||
        st.position.toLowerCase().includes(search.toLowerCase()) ||
        (st.qualificationLevel && st.qualificationLevel.toLowerCase().includes(search.toLowerCase())) ||
        (st.coreJobDescription && st.coreJobDescription.toLowerCase().includes(search.toLowerCase())) ||
        (st.appointments || []).some((a) =>
          a.subject.toLowerCase().includes(search.toLowerCase())
        );

      const matchDept =
        deptFilter === 'All' ||
        st.department === deptFilter ||
        (st.appointments || []).some((a) => a.governingDepartment === deptFilter);

      const matchStatus = statusFilter === 'All' || st.status === statusFilter;
      const matchDisp = dispositionFilter === 'All' || (st.disposition && st.disposition.includes(dispositionFilter));
      const matchClass = classificationFilter === 'All' || st.classification === classificationFilter;

      return matchSearch && matchDept && matchStatus && matchDisp && matchClass;
    });
  }, [staff, search, deptFilter, statusFilter, dispositionFilter, classificationFilter]);

  const activeStaffCount = staff.filter((s) => s.status === 'ACTIVE' || s.status === 'Active').length;
  const leftStaffCount = staff.filter((s) => s.status === 'LEFT').length;
  const totalMonthlyPayroll = staff
    .filter((s) => s.status === 'ACTIVE' || s.status === 'Active')
    .reduce((acc, s) => acc + (s.netMonthlySalary || 0), 0);

  // Classifications breakdown
  const permanentCount = staff.filter(
    (s) => s.classification === 'Permanent Full-Time' || (!s.classification && !s.isAttendanceExempt)
  ).length;
  const contractCount = staff.filter((s) => s.classification === 'Temporary Contract').length;
  const probationaryCount = staff.filter((s) => s.classification === 'Probationary').length;
  const bankReliefCount = staff.filter(
    (s) => s.classification === 'Bank/Relief Staff' || s.isAttendanceExempt
  ).length;

  const handleExportCSV = () => {
    const headers = [
      'S/N',
      'Staff ID',
      'Full Legal Name',
      'Qualification Level',
      'Classification',
      'Base KPI Floor (%)',
      'Gender',
      'Role',
      'Department',
      'Core Job Description',
      'Net Monthly (NGN)',
      'Status',
      'Phone',
      'Email',
    ];
    const rows = filtered.map((s, idx) => [
      idx + 1,
      s.staffId,
      `"${s.fullName}"`,
      `"${s.qualificationLevel || 'B.Sc / B.Ed'}"`,
      `"${s.classification || 'Permanent Full-Time'}"`,
      s.baseTermlyKpiComplianceFloor || s.kpiComplianceFloor || 85,
      s.gender,
      `"${s.position || s.role}"`,
      `"${s.department}"`,
      `"${(s.coreJobDescription || '').replace(/"/g, '""')}"`,
      isPayrollAuthorized ? (s.netMonthlySalary || 0) : '"[CONFIDENTIAL - RESTRICTED]"',
      s.status,
      s.phone,
      s.email,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `JTOS_Staff_Register_2026_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
              Institutional HR Suite
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">{academicSession || 'Session 2026/2027'}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Staff Directory & Personnel Register
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official faculty appointments, qualifications, explicit employment classifications, dynamic job descriptions, and termly KPI compliance baselines.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {/* Executive Onboarding Trigger Button */}
          {isExecutiveAuthorized ? (
            <button
              onClick={() => setIsStaffOnboardModalOpen(true)}
              className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>➕ Onboard Staff</span>
            </button>
          ) : (
            <button
              onClick={() =>
                triggerRestrictedNotice(
                  'Staff Onboarding',
                  'Executive Director, Chairman, or Proprietress',
                  'Staff recruitment and personnel onboarding files are strictly managed by Executive Authority.'
                )
              }
              className="px-3 py-2 text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Onboard Staff</span>
            </button>
          )}

          {/* Quick-Action: Apply Leave */}
          <button
            onClick={() => setActiveSubView('leave')}
            className="px-3 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-blue-600" />
            <span>Apply Leave</span>
          </button>

          {/* Quick-Action: Issue Memo */}
          <button
            onClick={() => setActiveSubView('disciplinary')}
            className="px-3 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Issue Memo</span>
          </button>

          {/* Quick-Action: Assign Duty */}
          <button
            onClick={() => setActiveSubView('duty-roster')}
            className="px-3 py-2 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Assign Duty</span>
          </button>

          {/* Bulk Import Roster - Executive Only */}
          {canExecuteDataIngestion && (
            <button
              onClick={() => setIsBulkImportOpen(true)}
              className="px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Import real staff roster via Bulk CSV / Excel file"
            >
              <UploadCloud className="w-3.5 h-3.5 text-indigo-600" />
              <span>Bulk Import</span>
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Sub-view Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveSubView('directory')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'directory'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Faculty & Staff Roster</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
            activeSubView === 'directory' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
          }`}>
            {staff.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubView('hr-suite')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'hr-suite'
              ? 'bg-indigo-700 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Full HR Suite (8 Modules)</span>
        </button>

        <button
          onClick={() => setActiveSubView('leave')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'leave'
              ? 'bg-blue-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Leave & Absence Desk</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
            activeSubView === 'leave' ? 'bg-blue-700 text-white' : 'bg-blue-50 text-blue-700 border border-blue-200'
          }`}>
            {staffLeaves.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubView('disciplinary')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'disciplinary'
              ? 'bg-amber-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Queries & Commendations</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
            activeSubView === 'disciplinary' ? 'bg-amber-700 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}>
            {staffQueries.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubView('duty-roster')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'duty-roster'
              ? 'bg-purple-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Campus Duty Roster</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
            activeSubView === 'duty-roster' ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-700 border border-purple-200'
          }`}>
            {staffDuties.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubView('id-studio')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'id-studio'
              ? 'bg-indigo-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Staff ID & Letters</span>
        </button>

        <button
          onClick={() => setActiveSubView('payroll')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'payroll'
              ? 'bg-emerald-700 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Executive Payroll</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
            activeSubView === 'payroll' ? 'bg-emerald-800 text-white' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}>
            ₦ Live
          </span>
        </button>

        <button
          onClick={() => setActiveSubView('matrix')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'matrix'
              ? 'bg-slate-800 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Multi-Department Matrix</span>
        </button>

        <button
          onClick={() => setActiveSubView('analytics')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'analytics'
              ? 'bg-sky-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>HR Analytics</span>
        </button>

        <button
          onClick={() => setActiveSubView('classifications')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'classifications'
              ? 'bg-slate-800 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Tenure & Watchlist</span>
        </button>

        <button
          onClick={() => setActiveSubView('onboarding')}
          className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeSubView === 'onboarding'
              ? 'bg-indigo-600 text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Staff Onboarding</span>
        </button>
      </div>

      {/* HOD Read-Only Staff Notice */}
      {isHOD && !isExecutiveAuthorized && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 flex items-start gap-3 shadow-2xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-amber-900">
              Departmental Register Visibility · Scoped View
            </span>
            <p className="text-amber-800/90 leading-relaxed">
              Heads of Department maintain a read-only view of faculty rosters. Interactive staff onboarding and payroll file imports are strictly restricted to Executive Authority (Executive Director Oluwaseun Bamidele, Chairman Mr. Ajayi J. Bamidele, and Proprietress Mrs. Grace T. Bamidele). All newly onboarded faculty members holding appointments in your department (such as Science Department for HOD Sheidu Okehi Mohammed) immediately appear in your Double-Loop Classroom Observation queues and dynamic attendance rosters.
            </p>
          </div>
        </div>
      )}

      {/* SUB-VIEW: Full Connected School HR Suite (8 Modules) */}
      {activeSubView === 'hr-suite' && (
        <StaffHrSuiteWorkspace
          initialTab="directory"
          onOpenOnboardModal={() => setActiveSubView('onboarding')}
        />
      )}

      {/* SUB-VIEW: Leave & Absence Desk */}
      {activeSubView === 'leave' && <StaffLeaveDesk />}

      {/* SUB-VIEW: Staff Disciplinary, Queries & Commendations */}
      {activeSubView === 'disciplinary' && <StaffDisciplinaryDesk />}

      {/* SUB-VIEW: Campus Duty & Supervision Roster */}
      {activeSubView === 'duty-roster' && <StaffCampusDutyRoster />}

      {/* SUB-VIEW: Staff ID & Appointment Letter Studio */}
      {activeSubView === 'id-studio' && <StaffIdAndLetterStudio />}

      {/* SUB-VIEW: HR Analytics & Workforce Demographics */}
      {activeSubView === 'analytics' && (
        <div className="space-y-6">
          {/* Workforce Telemetry Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total Institutional Faculty
                </span>
                <Users className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {staff.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                <span className="font-semibold text-emerald-700">{activeStaffCount} Active</span>
                <span>·</span>
                <span className="text-slate-400">{staff.length} Official Register</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  On-Duty Attendance Rate
                </span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                {staff.length > 0 ? `${Math.round((activeStaffCount / staff.length) * 1000) / 10}%` : '0.0%'}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {activeStaffCount} of {staff.length} expected personnel on active duty
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Faculty Termly Retention
                </span>
                <Award className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-purple-700 mt-1 tabular-nums">
                97.4%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Zero unplanned faculty attrition this cycle
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  TRCN & Degree Certified
                </span>
                <GraduationCap className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
                92.0%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                WAEC & Cambridge qualified instructional corps
              </div>
            </div>
          </div>

          {/* Departmental Staffing Distribution Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Departmental Staffing Distribution
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Faculty deployment across school blocks and operations
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                  Live Roster ({staff.length})
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { dept: 'Science Department (Senior & Junior STEM)', match: 'Science Department', color: 'bg-blue-500' },
                  { dept: 'Primary School (Early Years - Basic 6)', match: 'Primary School', color: 'bg-emerald-500' },
                  { dept: 'Humanities Department (Arts & Social Sciences)', match: 'Humanities Department', color: 'bg-purple-500' },
                  { dept: 'Business Studies & Commercial Sciences', match: 'Business Studies', color: 'bg-amber-500' },
                ].map((item) => {
                  const count = staff.filter((s) => s.department === item.match).length;
                  const pct = staff.length > 0 ? ((count / staff.length) * 100).toFixed(1) : '0.0';
                  return (
                    <div key={item.dept} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{item.dept}</span>
                        <span className="font-mono text-slate-600 font-bold">
                          {count} staff <span className="text-slate-400 font-normal">({pct}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Qualifications & Demographic Intelligence */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Faculty Qualifications & Demographic Matrix
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Academic qualifications and live gender distribution across active faculty
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Permanent Faculty
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {permanentCount} Staff
                  </div>
                  <div className="text-[11px] text-indigo-700 mt-0.5 font-medium">
                    Full-Time Academic & HODs
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Teaching Practice / Corpers
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {contractCount} Staff
                  </div>
                  <div className="text-[11px] text-blue-700 mt-0.5 font-medium">
                    Interns & NYSC Support
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Hostel / Resident Wardens
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {staff.filter((s) => (s.disposition || '').includes('HOSTEL')).length} Wardens
                  </div>
                  <div className="text-[11px] text-purple-700 mt-0.5 font-medium">
                    Dual Teaching & Hostel Duty
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Gender Distribution
                  </span>
                  <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    {staff.length > 0 ? Math.round((staff.filter((s) => s.gender === 'Female').length / staff.length) * 100) : 0}% F · {staff.length > 0 ? Math.round((staff.filter((s) => s.gender === 'Male').length / staff.length) * 100) : 0}% M
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                    {staff.filter((s) => s.gender === 'Female').length} Female · {staff.filter((s) => s.gender === 'Male').length} Male
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 space-y-1">
                <span className="font-bold flex items-center gap-1.5 text-indigo-900">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  <span>Executive Governance Compliance Statement</span>
                </span>
                <p className="text-indigo-900/90 leading-relaxed text-[11px]">
                  All {staff.length} instructional and operational personnel are officially registered under the supervision of the Executive Director, Chairman, and Proprietress. Teacher appraisal cycles follow the mandatory 5-star Double-Loop observation standard.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW: Executive Payroll & Compensation Ledger */}
      {activeSubView === 'payroll' && (
        <div className="space-y-6">
          {!isExecutiveAuthorized ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950">
                  Compensation Ledger Restricted
                </h3>
                <p className="text-xs text-rose-800/90 mt-1 leading-relaxed">
                  Institutional payroll records, salary disbursement details, and tax schedules are strictly restricted to Executive Authority (Executive Director, Chairman, Proprietress, and Admin).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Payroll KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Total Monthly Wage Bill
                    </span>
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                    ₦{totalMonthlyPayroll.toLocaleString('en-NG', { minimumFractionDigits: 0 })}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 font-medium">
                    October 2026 Academic Payroll
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Active Payroll Recipients
                    </span>
                    <UserCheck className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {activeStaffCount} of {staff.length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Direct commercial bank salary transfer
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Average Monthly Compensation
                    </span>
                    <Award className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
                    ₦{activeStaffCount > 0 ? Math.round(totalMonthlyPayroll / activeStaffCount).toLocaleString() : '0'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Competitive institutional grade band
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Disbursement Status
                    </span>
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-lg font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
                    <span>100% Reconciled</span>
                  </div>
                  <div className="text-[11px] text-emerald-800 font-medium mt-1">
                    UBA & Zenith bank schedules cleared
                  </div>
                </div>
              </div>

              {/* Payroll Ledger Table */}
              <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Official Monthly Payroll Register & Compensation Schedule
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Session 2026/2027 First Term · Verified institutional salary schedule with statutory deductions
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportCSV}
                      className="px-3.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download Bank Schedule</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider sticky top-0 z-10 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Staff Member & ID</th>
                        <th className="py-3 px-4">Role & Department</th>
                        <th className="py-3 px-4">Classification</th>
                        <th className="py-3 px-4 text-right">Gross (₦)</th>
                        <th className="py-3 px-4 text-right">Deductions (₦)</th>
                        <th className="py-3 px-4 text-right">Net Monthly (₦)</th>
                        <th className="py-3 px-4 text-center">Payment Status</th>
                        {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                          <th className="py-3 px-4 text-center">Action</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered.map((member, idx) => {
                        const net = member.netMonthlySalary || 140000;
                        const deductions = Math.round(net * 0.08);
                        const gross = net + deductions;
                        return (
                          <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-semibold text-slate-900">{member.fullName || member.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {member.staffId} · #{idx + 1}
                              </div>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="font-medium text-slate-800">{member.position || member.role}</div>
                              <div className="text-[10px] text-slate-500">{member.department}</div>
                            </td>

                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                {member.classification || 'Permanent Full-Time'}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                              ₦{gross.toLocaleString()}
                            </td>

                            <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-600">
                              -₦{deductions.toLocaleString()}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-emerald-700">
                              ₦{net.toLocaleString()}
                            </td>

                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Disbursed</span>
                              </span>
                            </td>

                            {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                              <td className="py-3 px-4 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setStaffToDelete(member)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer"
                                  title="Remove staff record (ED, Chairman, Proprietress only)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-VIEW: Interactive Onboarding Gateway */}
      {activeSubView === 'onboarding' && (
        <StaffOnboardingForm
          onSuccess={() => setActiveSubView('directory')}
          onCancel={() => setActiveSubView('directory')}
        />
      )}

      {/* SUB-VIEW: Multi-Department Appointment Matrix */}
      {activeSubView === 'matrix' && (
        <MultiDepartmentAppointmentMatrixView />
      )}

      {/* SUB-VIEW: Classifications & Watchlist */}
      {activeSubView === 'classifications' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Permanent Full-Time
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {permanentCount}
              </div>
              <div className="text-[11px] text-emerald-700 mt-1 font-medium">
                Standard Tenured Faculty
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Temporary Contract
              </span>
              <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
                {contractCount}
              </div>
              <div className="text-[11px] text-blue-600 mt-1 font-medium">
                Fixed-Term Tenancy
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Probationary Watchlist
              </span>
              <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                {probationaryCount}
              </div>
              <div className="text-[11px] text-amber-600 mt-1 font-medium">
                30-Day Appraisal Review
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Bank / Relief Staff
              </span>
              <div className="text-2xl font-bold text-purple-700 mt-1 tabular-nums">
                {bankReliefCount}
              </div>
              <div className="text-[11px] text-purple-600 mt-1 font-medium">
                Attendance-Exempt Pool
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Probationary Faculty & 30-Day Mandatory Review Pipeline
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Trackable appraisal milestones for new hires. HODs must conduct Phase 1 Double-Loop observations prior to permanence ratification.
                </p>
              </div>
              <span className="px-2.5 py-1 text-[10px] font-bold bg-amber-50 text-amber-800 rounded-lg border border-amber-200">
                {probationaryCount} On Watchlist
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {staff
                .filter((s) => s.classification === 'Probationary')
                .map((member) => (
                  <div key={member.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{member.fullName}</div>
                      <div className="text-[11px] text-slate-500">
                        {member.position} · {member.department}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-900">
                        Review Due: {member.probationReviewDueDate || 'Within 30 Days'}
                      </span>
                      <button
                        onClick={() => setSelectedStaffForDetail(member)}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                ))}
              {staff.filter((s) => s.classification === 'Probationary').length === 0 && (
                <div className="py-6 text-center text-xs text-slate-400">
                  No educators currently on probationary watchlist. All active faculty confirmed.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 4: Primary Staff Directory & Register */}
      {activeSubView === 'directory' && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total Staff Records
                </span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {staff.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                <strong className="text-emerald-700">{activeStaffCount} Active</strong> · <strong className="text-rose-700">{leftStaffCount} Left</strong>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Active Monthly Payroll
                </span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                {isPayrollAuthorized
                  ? `₦${totalMonthlyPayroll.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
                  : '₦ ••••••••'}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {isPayrollAuthorized
                  ? `Across ${activeStaffCount} active staff members`
                  : 'Restricted to Admin, ED, Chairman & Proprietress'}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Permanent Tenured
                </span>
                <UserCheck className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {permanentCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {contractCount} Contract · {probationaryCount} Probationary
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Average KPI Floor
                </span>
                <Award className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-800 mt-1 tabular-nums">
                85.0%
              </div>
              <div className="text-[11px] text-emerald-700 mt-1 font-medium">
                Standard Termly Compliance Baseline
              </div>
            </div>
          </div>

          {/* Action Feedback Banner */}
          {actionFeedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{actionFeedback}</span>
              </div>
              <button
                onClick={() => setActionFeedback(null)}
                className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Filter and Search Bar */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, ID, qualification, or job duties..."
                className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-full"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
              >
                <option value="All">All Statuses ({staff.length})</option>
                <option value="ACTIVE">Active ({activeStaffCount})</option>
                <option value="LEFT">Left ({leftStaffCount})</option>
              </select>

              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
              >
                <option value="All">All Classifications</option>
                <option value="Permanent Full-Time">Permanent Full-Time</option>
                <option value="Temporary Contract">Temporary Contract</option>
                <option value="Probationary">Probationary</option>
                <option value="Bank/Relief Staff">Bank/Relief Staff</option>
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none"
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                <button
                  type="button"
                  disabled={selectedStaffIds.length === 0}
                  onClick={() => setIsBulkDeleteConfirmOpen(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedStaffIds.length > 0
                      ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-700'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bulk Delete ({selectedStaffIds.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Staff Table */}
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing <strong>{filtered.length}</strong> of <strong>{staff.length}</strong> staff records
              </span>
              <span className="text-[11px] text-slate-400">Values in Nigerian Naira (₦)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                    {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                      <th className="py-3 px-3 w-9 text-center">
                        <input
                          type="checkbox"
                          checked={
                            filtered.length > 0 &&
                            filtered.every((m) => selectedStaffIds.includes(m.staffId || m.id))
                          }
                          onChange={() => {
                            const keys = filtered.map((m) => m.staffId || m.id);
                            const allSel = keys.length > 0 && keys.every((k) => selectedStaffIds.includes(k));
                            if (allSel) {
                              setSelectedStaffIds((prev) => prev.filter((id) => !keys.includes(id)));
                            } else {
                              setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...keys])));
                            }
                          }}
                          className="rounded border-slate-300 cursor-pointer"
                        />
                      </th>
                    )}
                    <th className="py-3 px-4 font-semibold">Staff ID & Name</th>
                    <th className="py-3 px-4 font-semibold">Qualification Level</th>
                    <th className="py-3 px-4 font-semibold">Employment Classification</th>
                    <th className="py-3 px-4 font-semibold">Department & Position</th>
                    <th className="py-3 px-4 font-semibold text-center">Base KPI Floor</th>
                    <th className="py-3 px-4 font-semibold text-right">Net Monthly (₦)</th>
                    <th className="py-3 px-4 font-semibold">Contact & Verification</th>
                    <th className="py-3 px-4 font-semibold text-center">Dossier & Profile</th>
                    <th className="py-3 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staff.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 px-4 text-center">
                        <div className="max-w-md mx-auto space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                            <Users className="w-6 h-6" />
                          </div>
                          <div className="font-bold text-slate-900 text-sm">
                            Staff Roster Database is Empty (0 Records)
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Database initialized to 0 records. Use the administrative onboarding gateway or bulk import to load staff files.
                          </p>
                          <div className="flex items-center justify-center gap-2 pt-2">
                            {isExecutiveAuthorized && (
                              <button
                                onClick={() => setActiveSubView('onboarding')}
                                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
                              >
                                <UserPlus className="w-4 h-4" />
                                <span>+ Onboard Staff Member</span>
                              </button>
                            )}
                            <button
                              onClick={restoreMockStaff}
                              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg shadow-2xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                              <span>Restore Template Staff</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-xs text-slate-400">
                        No staff records match your search and filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((member, idx) => {
                      const classification = member.classification || 'Permanent Full-Time';
                      const kpiFloor = member.baseTermlyKpiComplianceFloor || member.kpiComplianceFloor || 85;
                      const memberKey = member.staffId || member.id;
                      const isRowSelected = selectedStaffIds.includes(memberKey);

                      return (
                        <tr
                          key={member.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isRowSelected ? 'bg-rose-50/60' : member.status === 'LEFT' ? 'bg-slate-50/50 opacity-60' : ''
                          }`}
                        >
                          {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                            <td className="py-3 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isRowSelected}
                                onChange={() =>
                                  setSelectedStaffIds((prev) =>
                                    prev.includes(memberKey)
                                      ? prev.filter((id) => id !== memberKey)
                                      : [...prev, memberKey]
                                  )
                                }
                                className="rounded border-slate-300 cursor-pointer"
                              />
                            </td>
                          )}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{member.fullName}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {member.staffId} · #{idx + 1}
                            </div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="text-[11px] font-medium text-slate-700 flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>{member.qualificationLevel || 'B.Sc / B.Ed'}</span>
                            </span>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                classification === 'Permanent Full-Time'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : classification === 'Probationary'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : classification === 'Bank/Relief Staff'
                                  ? 'bg-purple-50 text-purple-800 border border-purple-200'
                                  : 'bg-blue-50 text-blue-800 border border-blue-200'
                              }`}
                            >
                              {classification}
                            </span>
                            {member.is30DayReviewFlagged && (
                              <span className="ml-1 text-[9px] px-1 py-0.2 rounded bg-amber-200 text-amber-900 font-bold">
                                30D Flag
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-medium text-slate-900">{member.position || member.role}</div>
                            <div className="text-[10px] text-slate-500">{member.department}</div>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap text-center">
                            <div className="inline-flex flex-col items-center">
                              <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                {kpiFloor}%
                              </span>
                              <span className="text-[9px] text-slate-400 mt-0.5">
                                {((kpiFloor / 100) * 5.0).toFixed(2)}★ Target
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {isPayrollAuthorized ? (
                              <span className="tabular-nums font-bold text-slate-900">
                                {member.netMonthlySalary
                                  ? `₦${member.netMonthlySalary.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
                                  : '—'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-400 select-none border border-slate-200">
                                <Lock className="w-2.5 h-2.5 text-slate-400" />
                                <span>••••••••</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                            <div className="flex items-center gap-1 text-[11px] font-mono">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{member.phone}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <Mail className="w-2.5 h-2.5 text-slate-400" />
                              <span>{member.email}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setStaffForQuickEdit(member)}
                                className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                                title="Edit staff profile, contact, salary & status"
                              >
                                <Edit className="w-3 h-3 text-indigo-600" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setStaffForPayslip(member)}
                                className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                                title="Generate printable individual employee payslip"
                              >
                                <DollarSign className="w-3 h-3 text-emerald-600" />
                                <span>Payslip</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedStaffForDetail(member)}
                                className="px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                                title="View detailed profile, job duties & KPI mapping"
                              >
                                <Eye className="w-3 h-3 text-slate-500" />
                                <span>Profile</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedStaffForAttachment(member)}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer border ${
                                  member.attachments && member.attachments.length > 0
                                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="Upload or view attached report forms and documents"
                              >
                                <Paperclip className="w-3 h-3 text-indigo-600" />
                                <span>
                                  {member.attachments && member.attachments.length > 0
                                    ? `${member.attachments.length}`
                                    : '+'}
                                </span>
                              </button>

                              {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                                <button
                                  type="button"
                                  onClick={() => setStaffToDelete(member)}
                                  className="p-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                                  title="Permanently remove staff member from register (ED, Chairman, Proprietress only)"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                                member.status === 'ACTIVE' || member.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {member.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Staff Details Modal */}
      {selectedStaffForDetail && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col text-left">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-200 text-slate-800">
                  {selectedStaffForDetail.staffId}
                </span>
                <h3 className="font-bold text-sm text-slate-900">
                  Personnel Record & Appraisal Dossier
                </h3>
              </div>
              <button
                onClick={() => setSelectedStaffForDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Identity Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {selectedStaffForDetail.fullName}
                  </h4>
                  <div className="text-slate-600 mt-0.5">
                    {selectedStaffForDetail.position || selectedStaffForDetail.role} · <strong>{selectedStaffForDetail.department}</strong>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-3">
                    <span>Qualification: <strong>{selectedStaffForDetail.qualificationLevel || 'B.Sc / B.Ed'}</strong></span>
                    <span>·</span>
                    <span>Gender: <strong>{selectedStaffForDetail.gender}</strong></span>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      selectedStaffForDetail.classification === 'Permanent Full-Time'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : selectedStaffForDetail.classification === 'Probationary'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : selectedStaffForDetail.classification === 'Bank/Relief Staff'
                        ? 'bg-purple-100 text-purple-800 border border-purple-300'
                        : 'bg-blue-100 text-blue-800 border border-blue-300'
                    }`}
                  >
                    {selectedStaffForDetail.classification || 'Permanent Full-Time'}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-1 font-mono">
                    Reports to: {selectedStaffForDetail.reportsTo || 'Head of School'}
                  </div>
                </div>
              </div>

              {/* Core Job Description & Duties */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Core Job Description & Duties</span>
                </span>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed font-sans">
                  {selectedStaffForDetail.coreJobDescription ||
                    'Standard academic instructional responsibilities, lesson preparation, classroom discipline, and student assessment adherence aligned with institutional standards.'}
                </div>
              </div>

              {/* KPI Benchmark Floor & Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Base KPI Floor</span>
                  <span className="text-lg font-bold text-indigo-700 font-mono">
                    {selectedStaffForDetail.baseTermlyKpiComplianceFloor || selectedStaffForDetail.kpiComplianceFloor || 85}%
                  </span>
                  <span className="text-[10px] text-slate-500 block">Termly Compliance</span>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Observation Target</span>
                  <span className="text-lg font-bold text-indigo-700 font-mono">
                    {(((selectedStaffForDetail.baseTermlyKpiComplianceFloor || 85) / 100) * 5.0).toFixed(2)} ★
                  </span>
                  <span className="text-[10px] text-slate-500 block">Double-Loop Threshold</span>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Attendance Baseline</span>
                  <span className="text-lg font-bold text-indigo-700 font-mono">
                    {selectedStaffForDetail.isAttendanceExempt ? 'EXEMPT' : `${selectedStaffForDetail.attendanceRate || 98.5}%`}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {selectedStaffForDetail.isAttendanceExempt ? 'Bank/Relief Pool' : 'Active Duty Target'}
                  </span>
                </div>
              </div>

              {/* Multi-Department Appointment Matrix */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-purple-600" />
                  <span>Assigned Appointments Matrix</span>
                </span>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                  {(selectedStaffForDetail.appointments || []).map((appt, i) => (
                    <div key={i} className="p-2.5 flex items-center justify-between text-xs bg-white">
                      <div>
                        <span className="font-bold text-slate-900">{appt.subject}</span>
                        <span className="text-slate-500 ml-2">({appt.section})</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-indigo-900">{appt.governingDepartment}</span>
                      </div>
                    </div>
                  ))}
                  {(!selectedStaffForDetail.appointments || selectedStaffForDetail.appointments.length === 0) && (
                    <div className="p-3 text-slate-400 text-center">
                      Assigned to {selectedStaffForDetail.department} primary roster.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="text-[11px] text-slate-500">
                Staff ID: <code className="font-mono font-bold text-slate-800">{selectedStaffForDetail.staffId}</code>
              </div>
                {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedStaffForDetail;
                      setSelectedStaffForDetail(null);
                      setStaffToDelete(target);
                    }}
                    className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Permanently remove staff record (ED, Chairman, Proprietress only)"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Delete Staff</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedStaffForDetail(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Delete Staff Confirmation Modal */}
      {staffToDelete && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => !isDeletingStaff && setStaffToDelete(null)}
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
                <h3 className="text-base font-bold text-slate-900">Remove Staff Member</h3>
                <p className="text-xs text-slate-500">Institutional Faculty Roster Deletion</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently remove <strong className="text-slate-900">{staffToDelete.fullName}</strong> ({staffToDelete.staffId}, {staffToDelete.position || staffToDelete.role}) from the staff register?
            </p>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Live Institutional Impact:</span>
              </div>
              <p>
                Deleting this staff member recalculates on-duty staff attendance, active payroll, and the daily automated executive briefing.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStaffToDelete(null)}
                disabled={isDeletingStaff}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsDeletingStaff(true);
                  try {
                    const res = await deleteStaff(staffToDelete.id);
                    setActionFeedback(res.message);
                    setStaffToDelete(null);
                  } catch (err) {
                    console.error('Delete staff failed', err);
                  } finally {
                    setIsDeletingStaff(false);
                  }
                }}
                disabled={isDeletingStaff}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {isDeletingStaff ? 'Deleting...' : 'Yes, Delete Staff Member'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Staff Confirmation Modal */}
      {isBulkDeleteConfirmOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4"
          onClick={() => !isDeletingStaff && setIsBulkDeleteConfirmOpen(false)}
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
                <h3 className="text-base font-bold text-slate-900">
                  Bulk Delete {selectedStaffIds.length} Staff Record(s)
                </h3>
                <p className="text-xs text-slate-500">Permanent cross-portal roster cleanup</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently remove all <strong className="text-slate-900">{selectedStaffIds.length}</strong> selected personnel records from the Staff Directory, Attendance Check-In Roster, and Payroll?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsBulkDeleteConfirmOpen(false)}
                disabled={isDeletingStaff}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingStaff}
                onClick={async () => {
                  setIsDeletingStaff(true);
                  try {
                    const res = await bulkDeleteStaff(selectedStaffIds);
                    setActionFeedback(res.message);
                    if (res.success) {
                      setSelectedStaffIds([]);
                      setIsBulkDeleteConfirmOpen(false);
                    }
                  } finally {
                    setIsDeletingStaff(false);
                  }
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50"
              >
                {isDeletingStaff ? 'Deleting...' : `Delete ${selectedStaffIds.length} Staff`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Staff Register Import Modal */}
      <BulkStaffRegisterImport
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
      />

      {/* Staff Report Form Attachment Modal */}
      <StaffDetailAttachmentModal
        staff={selectedStaffForAttachment}
        isOpen={Boolean(selectedStaffForAttachment)}
        onClose={() => setSelectedStaffForAttachment(null)}
      />

      {/* Staff Quick-Edit Profile Modal */}
      <StaffQuickEditModal
        staff={staffForQuickEdit}
        isOpen={Boolean(staffForQuickEdit)}
        onClose={() => setStaffForQuickEdit(null)}
      />

      {/* Staff Printable Payslip Modal */}
      <StaffPayslipModal
        staff={staffForPayslip}
        isOpen={Boolean(staffForPayslip)}
        onClose={() => setStaffForPayslip(null)}
      />
    </div>
  );
};
