import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffOnboardingForm } from './StaffOnboardingForm';
import { MultiDepartmentAppointmentMatrixView } from './MultiDepartmentAppointmentMatrixView';
import { StaffLeaveDesk } from './StaffLeaveDesk';
import { StaffDisciplinaryDesk } from './StaffDisciplinaryDesk';
import { StaffCampusDutyRoster } from './StaffCampusDutyRoster';
import { StaffIdAndLetterStudio } from './StaffIdAndLetterStudio';
import { StaffHrSuiteWorkspace } from '../hr/StaffHrSuiteWorkspace';
import { StaffMember, StaffClassification } from '../../types';
import {
  Users,
  FileSpreadsheet,
  UserPlus,
  ShieldCheck,
  X,
  Layers,
  Briefcase,
  Clock,
  CalendarCheck,
  AlertTriangle,
  CreditCard,
} from 'lucide-react';

interface StaffHRSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?:
    | 'onboarding'
    | 'directory'
    | 'leave'
    | 'disciplinary'
    | 'duty-roster'
    | 'id-studio'
    | 'matrix'
    | 'classifications';
}

export const StaffHRSuiteModal: React.FC<StaffHRSuiteModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'directory',
}) => {
  const {
    staff,
    staffLeaves,
    staffQueries,
    staffDuties,
    currentUser,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<
    | 'onboarding'
    | 'directory'
    | 'leave'
    | 'disciplinary'
    | 'duty-roster'
    | 'id-studio'
    | 'matrix'
    | 'classifications'
  >(initialTab);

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

  // Statistics
  const permanentCount = staff.filter(
    (s) => s.classification === 'Permanent Full-Time' || (!s.classification && !s.isAttendanceExempt)
  ).length;
  const contractCount = staff.filter((s) => s.classification === 'Temporary Contract').length;
  const probationaryCount = staff.filter((s) => s.classification === 'Probationary').length;
  const bankReliefCount = staff.filter(
    (s) => s.classification === 'Bank/Relief Staff' || s.isAttendanceExempt
  ).length;

  if (!isOpen) return null;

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
    const rows = staff.map((s, idx) => [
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
    link.setAttribute('download', `JTOS_Staff_HR_Suite_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-7xl w-full max-h-[94vh] flex flex-col overflow-hidden text-left my-4 relative">
        {/* Workspace Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
              <Users className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Institutional Staff HR Suite Workspace
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 rounded uppercase font-mono">
                  Executive Governance
                </span>
                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded border border-amber-400/30">
                  JTOS
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Interconnected personnel files, calendar-aware leave &amp; substitute cover, attendance-linked payroll &amp; tax, recruitment safeguarding, appraisals, self-service &amp; compliance.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close HR Suite"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick KPI & Roster Overview Metric Strip */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/90 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 text-xs">
          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Permanent Faculty</span>
              <span className="text-sm font-extrabold text-slate-900 font-mono tabular-nums">{permanentCount}</span>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-amber-700 uppercase block">Temporary Contract</span>
              <span className="text-sm font-extrabold text-amber-800 font-mono tabular-nums">{contractCount}</span>
            </div>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>

          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-rose-700 uppercase block">Probation Watchlist</span>
              <span className="text-sm font-extrabold text-rose-800 font-mono tabular-nums">{probationaryCount}</span>
            </div>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>

          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-blue-700 uppercase block">Bank / Relief Staff</span>
              <span className="text-sm font-extrabold text-blue-800 font-mono tabular-nums">{bankReliefCount}</span>
            </div>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-200 bg-white flex items-center gap-2 overflow-x-auto shrink-0 text-xs">
          <button
            onClick={() => setActiveTab('directory')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'directory'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Complete HR Suite &amp; Directory</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              activeTab === 'directory' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
            }`}>
              {staff.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('onboarding')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'onboarding'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Onboard Staff (Entry)</span>
          </button>

          <button
            onClick={() => setActiveTab('leave')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'leave'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Leave &amp; Absence Desk</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              activeTab === 'leave' ? 'bg-blue-700 text-white' : 'bg-blue-50 text-blue-700'
            }`}>
              {staffLeaves.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('disciplinary')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'disciplinary'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Queries &amp; Memos</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              activeTab === 'disciplinary' ? 'bg-amber-700 text-white' : 'bg-amber-50 text-amber-800'
            }`}>
              {staffQueries.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('duty-roster')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'duty-roster'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Campus Duty Roster</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              activeTab === 'duty-roster' ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-700'
            }`}>
              {staffDuties.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('id-studio')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'id-studio'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>ID Card &amp; Letters Studio</span>
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'matrix'
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Multi-Department Subject Matrix</span>
          </button>

          <button
            onClick={() => setActiveTab('classifications')}
            className={`px-3.5 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'classifications'
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Classifications &amp; Probation Watchlist</span>
          </button>
        </div>

        {/* Modal Scrollable Workspace Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50/50">
          {/* TAB: LEAVE & ABSENCE DESK */}
          {activeTab === 'leave' && <StaffLeaveDesk />}

          {/* TAB: DISCIPLINARY & QUERIES */}
          {activeTab === 'disciplinary' && <StaffDisciplinaryDesk />}

          {/* TAB: CAMPUS DUTY ROSTER */}
          {activeTab === 'duty-roster' && <StaffCampusDutyRoster />}

          {/* TAB: ID CARD & LETTERS STUDIO */}
          {activeTab === 'id-studio' && <StaffIdAndLetterStudio />}

          {/* TAB 1: ONBOARDING ENTRY FORM CONTROLS */}
          {activeTab === 'onboarding' && (
            <div className="space-y-4">
              <StaffOnboardingForm
                isModal={false}
                onSuccess={() => {
                  setActiveTab('directory');
                }}
              />
            </div>
          )}

          {/* TAB 2: COMPLETE 8-MODULE INTERCONNECTED SCHOOL HR SUITE & BULK DELETE DIRECTORY */}
          {activeTab === 'directory' && (
            <StaffHrSuiteWorkspace
              initialTab="directory"
              onOpenOnboardModal={() => setActiveTab('onboarding')}
            />
          )}

          {/* TAB 3: MULTI-DEPARTMENT APPOINTMENT MATRIX */}
          {activeTab === 'matrix' && (
            <div className="space-y-4">
              <MultiDepartmentAppointmentMatrixView />
            </div>
          )}

          {/* TAB 4: CLASSIFICATIONS & PROBATION WATCHLIST */}
          {activeTab === 'classifications' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Probationary Watchlist */}
                <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-rose-950 font-bold text-sm">
                    <Clock className="w-4 h-4 text-rose-600" />
                    <span>Active 30-Day Probationary Watchlist</span>
                  </div>
                  <p className="text-rose-800 text-[11px] leading-relaxed">
                    Probationary instructors require bi-weekly double-loop observations by their governing HODs and executive clearance prior to permanent tenure confirmation.
                  </p>
                  <div className="space-y-2">
                    {staff
                      .filter((s) => s.classification === 'Probationary')
                      .map((p) => (
                        <div
                          key={p.id}
                          className="p-3 bg-white rounded-lg border border-rose-200 flex items-center justify-between"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">{p.fullName}</span>
                            <span className="text-[11px] text-slate-500">
                              {p.position} · {p.department}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">
                            Review Due: {p.probationReviewDueDate || 'Within 30 Days'}
                          </span>
                        </div>
                      ))}
                    {staff.filter((s) => s.classification === 'Probationary').length === 0 && (
                      <div className="p-4 text-center text-rose-700 bg-white/60 rounded-lg">
                        No faculty members currently on active probationary watchlist.
                      </div>
                    )}
                  </div>
                </div>

                {/* Bank / Relief Staff Exemption Roster */}
                <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-blue-950 font-bold text-sm">
                    <Briefcase className="w-4 h-4 text-blue-600" />
                    <span>Bank & Relief Staff Exemption Register</span>
                  </div>
                  <p className="text-blue-800 text-[11px] leading-relaxed">
                    Relief educators deployed for short-notice cover are exempt from mandatory daily biometric arrival penalties and termly KPI floor deductions.
                  </p>
                  <div className="space-y-2">
                    {staff
                      .filter((s) => s.classification === 'Bank/Relief Staff' || s.isAttendanceExempt)
                      .map((b) => (
                        <div
                          key={b.id}
                          className="p-3 bg-white rounded-lg border border-blue-200 flex items-center justify-between"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">{b.fullName}</span>
                            <span className="text-[11px] text-slate-500">
                              {b.reliefDeploymentNote || `${b.position} · ${b.department}`}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">
                            Attendance Exempt
                          </span>
                        </div>
                      ))}
                    {staff.filter((s) => s.classification === 'Bank/Relief Staff' || s.isAttendanceExempt).length === 0 && (
                      <div className="p-4 text-center text-blue-700 bg-white/60 rounded-lg">
                        No staff members assigned to Bank/Relief status.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            Julitola Institutional HR Governance & Appraisal Suite · Session 2026/2027
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close HR Suite
          </button>
        </div>
      </div>
    </div>
  );
};
