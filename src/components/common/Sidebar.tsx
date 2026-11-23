import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  LayoutDashboard,
  Crown,
  FileText,
  ClipboardList,
  AlertTriangle,
  MessageSquareWarning,
  Hourglass,
  Flame,
  CheckCircle,
  Users,
  GraduationCap,
  Building2,
  CalendarCheck,
  TrendingUp,
  Award,
  ShieldAlert,
  FileSpreadsheet,
  BarChart3,
  Settings,
  History,
  ChevronDown,
  ChevronRight,
  Sparkles,
  X,
  Bus,
  Network,
  HeartHandshake,
  ClipboardCheck,
  Activity,
  Target,
  Eye,
  Calendar,
  UserPlus,
  ArrowUpCircle,
  Wallet,
  DollarSign,
  Lock,
  Clock,
  LogOut,
  ShieldCheck,
  Heart,
  Inbox,
  RefreshCw,
  UserCheck,
  Mic,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {
    activeTab,
    setActiveTab,
    stats,
    staff,
    currentUser,
    canAccessTab,
    logout,
    canEnrollStudents,
    canExecuteDataIngestion,
    setSelectedDepartmentName,
    setSelectedIssueId,
    setSelectedReportId,
    setIsAssistantOpen,
    setIsEnrollModalOpen,
    setIsPromotionModalOpen,
    setIsStaffHRSuiteModalOpen,
    setIsStaffOnboardModalOpen,
    triggerRestrictedNotice,
    syncAllData,
    isGlobalSyncing,
    lastGlobalSyncTimestamp,
    syncStatus,
  } = useSchool();

  const isExecutiveAuthorized = React.useMemo(() => {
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

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    operations: false,
    accountability: false,
    people: false,
    monitoring: false,
    reports: false,
    admin: false,
  });

  const toggleSection = (sec: string) => {
    setCollapsedSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  const handleNavClick = (tab: string) => {
    setActiveTab(tab);
    setSelectedDepartmentName(null);
    setSelectedIssueId(null);
    setSelectedReportId(null);
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const navItemClass = (tab: string) => `
    w-full flex items-center justify-between px-3 py-2.5 text-xs rounded-xl transition-all select-none cursor-pointer group text-left
    ${
      activeTab === tab
        ? 'jt-nav-active bg-white text-emerald-950 font-black shadow-md border-l-4 border-amber-400 pl-2.5 ring-1 ring-black/5'
        : 'bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/15 hover:border-white/30 shadow-2xs hover:shadow-xs'
    }
  `;

  // Visibility checks per section
  const hasExecutiveAccess = ['dashboard', 'chairman-executive', 'organogram'].some((t) => canAccessTab(t));
  const hasOperationsAccess = [
    'fleet-ops',
    'hod-reports',
    'hos-review',
    'student-support',
    'hos-operations',
    'admin-movement',
    'budget-requisitions',
    'exam-clearance',
  ].some((t) => canAccessTab(t));
  const hasAccountabilityAccess = [
    'issues',
    'complaints',
    'pending-actions',
    'escalations',
    'resolutions',
  ].some((t) => canAccessTab(t));
  const hasPeopleAccess = ['departments', 'students', 'student-insights', 'staff', 'exam-clearance'].some((t) => canAccessTab(t));
  const hasMonitoringAccess = [
    'attendance',
    'retention-analytics',
    'improvements',
    'achievements',
    'incidents',
  ].some((t) => canAccessTab(t));
  const hasReportsAccess = [
    'chairman-report',
    'reports-center',
    'analytics',
    'strategic-goals',
    'classroom-obs',
    'meeting-agenda',
  ].some((t) => canAccessTab(t));
  const hasAdminAccess = [
    'audit-log',
    'finances',
    'budget-requisitions',
    'settings',
    'hr-suite',
  ].some((t) => canAccessTab(t));

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 lg:top-16 left-0 z-50 lg:z-20 h-screen lg:h-[calc(100vh-4rem)] w-64 jt-sidebar bg-gradient-to-b from-[#0a3522] via-[#0d422b] to-[#072418] text-white border-r border-emerald-950/40 flex flex-col overflow-hidden transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } no-print shadow-2xl`}
      >
        <img aria-hidden="true" src="/src/assets/school-logo.png" alt="" className="pointer-events-none absolute -bottom-10 -right-16 w-72 opacity-[0.035] select-none" />
        <div className="contents"
      >
        {/* Mobile Header Close */}
        <div className="lg:hidden p-4 border-b border-white/10 flex items-center justify-between">
          <span className="font-bold text-sm text-white">Julitola Navigation</span>
          <button
            onClick={onClose}
            aria-label="Close Sidebar"
            className="p-1 rounded-md text-white/70 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Role Clearance Card */}
        <div className="relative px-3.5 py-3 border-b border-white/20 bg-black/25 text-left backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Workspace Clearance
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-200/70">RBAC Active</span>
          </div>
          <div className="text-sm font-display font-bold text-white truncate mt-1">
            {currentUser.name}
          </div>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span className="text-[10px] font-bold text-amber-300 bg-black/30 border border-white/20 px-2 py-0.5 rounded-full truncate max-w-full">
              {currentUser.role}
            </span>
            <span className="text-[10px] text-white/80 truncate">
              {currentUser.department}
            </span>
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto jt-side-scroll px-3 py-4 space-y-5 text-left">
          {/* Executive Core Dashboards */}
          {hasExecutiveAccess && (
            <div>
              <div className="px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 flex items-center justify-between">
                <span>Executive Dashboards</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>
              <div className="space-y-1">
                {canAccessTab('dashboard') && (
                  <button
                    onClick={() => handleNavClick('dashboard')}
                    className={navItemClass('dashboard')}
                  >
                    <div className="flex items-center gap-2.5">
                      <LayoutDashboard className="w-4 h-4 shrink-0 text-blue-300" />
                      <span>Main Operations View</span>
                    </div>
                  </button>
                )}

                {canAccessTab('chairman-executive') && (
                  <button
                    onClick={() => handleNavClick('chairman-executive')}
                    className={navItemClass('chairman-executive')}
                  >
                    <div className="flex items-center gap-2.5">
                      <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Chairman Executive View</span>
                    </div>
                    {stats.criticalAlertsCount > 0 && (
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full tabular-nums">
                        {stats.criticalAlertsCount}
                      </span>
                    )}
                  </button>
                )}

                {(canAccessTab('daily-briefing') || canAccessTab('dashboard')) && (
                  <button
                    onClick={() => handleNavClick('daily-briefing')}
                    className={navItemClass('daily-briefing')}
                  >
                    <div className="flex items-center gap-2.5">
                      <ClipboardList className="w-4 h-4 text-indigo-300 shrink-0" />
                      <span>Daily Briefing Summary</span>
                    </div>
                    <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                      Standup
                    </span>
                  </button>
                )}

                {(canAccessTab('executive-suite') || canAccessTab('chairman-executive')) && (
                  <button
                    onClick={() => handleNavClick('executive-suite')}
                    className={navItemClass('executive-suite')}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span>Executive KPI Suite</span>
                    </div>
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      JTOS
                    </span>
                  </button>
                )}

                {canAccessTab('unified-approvals') && (
                  <button
                    onClick={() => handleNavClick('unified-approvals')}
                    className={navItemClass('unified-approvals')}
                  >
                    <div className="flex items-center gap-2.5">
                      <Inbox className="w-4 h-4 text-purple-300 shrink-0" />
                      <span>Unified Approval Desk</span>
                    </div>
                    <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200">
                      Sign-Off
                    </span>
                  </button>
                )}

                {canAccessTab('organogram') && (
                  <button
                    onClick={() => handleNavClick('organogram')}
                    className={navItemClass('organogram')}
                  >
                    <div className="flex items-center gap-2.5">
                      <Network className="w-4 h-4 text-purple-300 shrink-0" />
                      <span>School Organogram</span>
                    </div>
                    <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-1 py-0.2 rounded border border-purple-200">
                      JTOS
                    </span>
                  </button>
                )}

                {/* Staff HR Suite grouped directly under EXECUTIVE DASHBOARDS next to School Organogram */}
                <button
                  onClick={() => {
                    if (isExecutiveAuthorized) {
                      setIsStaffHRSuiteModalOpen(true);
                      if (window.innerWidth < 1024) onClose();
                    } else {
                      triggerRestrictedNotice(
                        'Staff HR Suite',
                        'Executive Director, Chairman, or Proprietress',
                        'The Staff HR Suite is strictly reserved for executive governance and human resource personnel management.'
                      );
                    }
                  }}
                  className={navItemClass('staff-hr-suite')}
                  title="Open Institutional Staff HR Suite Workspace (Executive Gateway)"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-indigo-300 shrink-0" />
                    <span>Staff HR Suite</span>
                  </div>
                  <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                    JTOS
                  </span>
                </button>

                {/* Live Audio Transcriber & Meeting Minutes */}
                <button
                  onClick={() => handleNavClick('live-transcription')}
                  className={navItemClass('live-transcription')}
                  title="Live Speech, Meeting & Audio Feed Real-time Transcriber"
                >
                  <div className="flex items-center gap-2.5">
                    <Mic className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Live Audio Transcriber</span>
                  </div>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Healing Bay Clinical Portal (Dedicated Clinical Workspace for Nurses, Supervisor & Executives) */}
          {canAccessTab('healing-bay') && (
            <div>
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center justify-between">
                <span>Clinical & Healthcare</span>
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              </div>
              <div className="space-y-1 mt-1">
                <button
                  onClick={() => handleNavClick('healing-bay')}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                    activeTab === 'healing-bay'
                      ? 'bg-rose-500 text-white font-bold shadow-md'
                      : 'text-rose-200 hover:text-white hover:bg-rose-500/20 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-rose-300 fill-rose-500 shrink-0" />
                    <span>Healing Bay Portal</span>
                  </div>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold text-rose-700 bg-rose-100/90 rounded border border-rose-300">
                    Clinic
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* School Operations & Fleet Logistics */}
          {hasOperationsAccess && (
            <div>
              <button
                onClick={() => toggleSection('operations')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>Operations & Logistics</span>
                {collapsedSections.operations ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.operations && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('fleet-ops') && (
                    <button
                      onClick={() => handleNavClick('fleet-ops')}
                      className={navItemClass('fleet-ops')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Bus className="w-4 h-4 text-blue-300 shrink-0" />
                        <span>Fleet & Bus Services</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-emerald-800 bg-emerald-50 rounded border border-emerald-200 tabular-nums">
                        5 Buses
                      </span>
                    </button>
                  )}

                  {canAccessTab('hod-reports') && (
                    <button
                      onClick={() => handleNavClick('hod-reports')}
                      className={navItemClass('hod-reports')}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>HOD Daily Reports</span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                        Departmental
                      </span>
                    </button>
                  )}

                  {canAccessTab('hos-review') && (
                    <button
                      onClick={() => handleNavClick('hos-review')}
                      className={navItemClass('hos-review')}
                    >
                      <div className="flex items-center gap-2.5">
                        <ClipboardList className="w-4 h-4 shrink-0 text-amber-300" />
                        <span>HOS Review Queue</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full tabular-nums">
                        Approvals
                      </span>
                    </button>
                  )}

                  {canAccessTab('student-support') && (
                    <button
                      onClick={() => handleNavClick('student-support')}
                      className={navItemClass('student-support')}
                    >
                      <div className="flex items-center gap-2.5">
                        <HeartHandshake className="w-4 h-4 text-rose-300 shrink-0" />
                        <span>Operations & Support</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('hos-operations') && (
                    <button
                      onClick={() => handleNavClick('hos-operations')}
                      className={navItemClass('hos-operations')}
                    >
                      <div className="flex items-center gap-2.5">
                        <ClipboardCheck className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>
                          {currentUser.role === 'Admin Officer'
                            ? 'Operational Supplies & Stock'
                            : 'HOS Inspection & Stock'}
                        </span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded">
                        SOPs
                      </span>
                    </button>
                  )}

                  {canAccessTab('admin-movement') && (
                    <button
                      onClick={() => handleNavClick('admin-movement')}
                      className={navItemClass('admin-movement')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Activity className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Movement & Clinic Log</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('budget-requisitions') && (
                    <button
                      onClick={() => handleNavClick('budget-requisitions')}
                      className={navItemClass('budget-requisitions')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Wallet className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>HOD Expense Vouchers</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded">
                        Dual Vetting
                      </span>
                    </button>
                  )}

                  {canAccessTab('my-submissions') && (
                    <button
                      onClick={() => handleNavClick('my-submissions')}
                      className={navItemClass('my-submissions')}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>My Submissions & Directives</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                        Track
                      </span>
                    </button>
                  )}

                  {canAccessTab('exam-clearance') && (
                    <button
                      onClick={() => handleNavClick('exam-clearance')}
                      className={navItemClass('exam-clearance')}
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Exam Clearance Gate</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                        Tuition
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Accountability */}
          {hasAccountabilityAccess && (
            <div>
              <button
                onClick={() => toggleSection('accountability')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>Accountability</span>
                {collapsedSections.accountability ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.accountability && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('issues') && (
                    <button
                      onClick={() => handleNavClick('issues')}
                      className={navItemClass('issues')}
                    >
                      <div className="flex items-center gap-2.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
                        <span>Issues Tracking</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-slate-700 bg-slate-100 rounded-full tabular-nums">
                        {stats.pendingIssuesCount}
                      </span>
                    </button>
                  )}

                  {canAccessTab('complaints') && (
                    <button
                      onClick={() => handleNavClick('complaints')}
                      className={navItemClass('complaints')}
                    >
                      <div className="flex items-center gap-2.5">
                        <MessageSquareWarning className="w-4 h-4 shrink-0 text-rose-300" />
                        <span>Complaints Registry</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('pending-actions') && (
                    <button
                      onClick={() => handleNavClick('pending-actions')}
                      className={navItemClass('pending-actions')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Hourglass className="w-4 h-4 shrink-0 text-amber-300" />
                        <span>Pending Actions</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full tabular-nums">
                        4
                      </span>
                    </button>
                  )}

                  {canAccessTab('escalations') && (
                    <button
                      onClick={() => handleNavClick('escalations')}
                      className={navItemClass('escalations')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Flame className="w-4 h-4 text-rose-300 shrink-0" />
                        <span>Escalations</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full tabular-nums">
                        {stats.criticalAlertsCount}
                      </span>
                    </button>
                  )}

                  {canAccessTab('resolutions') && (
                    <button
                      onClick={() => handleNavClick('resolutions')}
                      className={navItemClass('resolutions')}
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Resolutions</span>
                      </div>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {stats.resolvedIssuesCount}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* People & Structure */}
          {hasPeopleAccess && (
            <div>
              <button
                onClick={() => toggleSection('people')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>People & Structure</span>
                {collapsedSections.people ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.people && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('departments') && (
                    <button
                      onClick={() => handleNavClick('departments')}
                      className={navItemClass('departments')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>
                          {currentUser.role === 'HOD' ? 'My Department' : 'Departments & Units'}
                        </span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('students') && (
                    <>
                      <button
                        onClick={() => handleNavClick('students')}
                        className={navItemClass('students')}
                      >
                        <div className="flex items-center gap-2.5">
                          <GraduationCap className="w-4 h-4 shrink-0 text-blue-300" />
                          <span>Students</span>
                        </div>
                        <span className="text-[10px] text-slate-400 tabular-nums font-semibold">
                          {stats.totalStudents}
                        </span>
                      </button>

                      {/* Quick sub-actions for Enrollment (Admin & Executive only) */}
                      {canEnrollStudents && (
                        <div className="pl-6 pr-2 py-1 space-y-1">
                          <button
                            onClick={() => {
                              setIsEnrollModalOpen(true);
                              onClose?.();
                            }}
                            className="w-full flex items-center gap-2 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 rounded-md transition-colors cursor-pointer text-left"
                            title="Enroll New Student or Pupil (Admin/Executive)"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                            <span>+ Enroll Student / Pupil</span>
                          </button>

                          {canExecuteDataIngestion && (
                            <button
                              onClick={() => {
                                setIsPromotionModalOpen(true);
                                onClose?.();
                              }}
                              className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-medium text-purple-700 bg-purple-50/50 hover:bg-purple-100/70 rounded-md transition-colors cursor-pointer text-left"
                              title="View Academic Session Cohort Progression"
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <ArrowUpCircle className="w-3 h-3 text-purple-300 shrink-0" />
                                <span className="truncate">Cohort Promotion</span>
                              </div>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {canAccessTab('student-insights') && (
                    <button
                      onClick={() => handleNavClick('student-insights')}
                      className={navItemClass('student-insights')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
                        <span>Results & Insights</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                        AI Tiers
                      </span>
                    </button>
                  )}

                  {canAccessTab('staff') && (
                    <button
                      onClick={() => handleNavClick('staff')}
                      className={navItemClass('staff')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>Staff & Officers</span>
                      </div>
                      <span className="text-[10px] text-slate-400 tabular-nums font-semibold">
                        {staff.length}
                      </span>
                    </button>
                  )}

                  {canAccessTab('exam-clearance') && (
                    <button
                      onClick={() => handleNavClick('exam-clearance')}
                      className={navItemClass('exam-clearance')}
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Exam Clearance Gate</span>
                      </div>
                      <span className="text-[10px] text-slate-400 tabular-nums font-semibold">
                        Ledger
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Monitoring & Growth */}
          {hasMonitoringAccess && (
            <div>
              <button
                onClick={() => toggleSection('monitoring')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>Monitoring & Growth</span>
                {collapsedSections.monitoring ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.monitoring && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('attendance') && (
                    <button
                      onClick={() => handleNavClick('attendance')}
                      className={navItemClass('attendance')}
                    >
                      <div className="flex items-center gap-2.5">
                        <CalendarCheck className="w-4 h-4 shrink-0 text-emerald-300" />
                        <span>Attendance Monitor</span>
                      </div>
                      <span className="text-[10px] text-emerald-600 font-semibold tabular-nums">
                        95.5%
                      </span>
                    </button>
                  )}

                  {isExecutiveAuthorized && (
                    <button
                      onClick={() => handleNavClick('daily-roster')}
                      className={navItemClass('daily-roster')}
                    >
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="w-4 h-4 shrink-0 text-indigo-300" />
                        <span>Daily Staff Roster</span>
                      </div>
                      <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1 py-0.2 rounded">
                        INGEST
                      </span>
                    </button>
                  )}

                  {canAccessTab('retention-analytics') && (
                    <button
                      onClick={() => handleNavClick('retention-analytics')}
                      className={navItemClass('retention-analytics')}
                    >
                      <div className="flex items-center gap-2.5">
                        <TrendingUp className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>Student Retention Rate</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[10px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-full tabular-nums">
                        97.3%
                      </span>
                    </button>
                  )}

                  {canAccessTab('improvements') && (
                    <button
                      onClick={() => handleNavClick('improvements')}
                      className={navItemClass('improvements')}
                    >
                      <div className="flex items-center gap-2.5">
                        <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>Daily Improvements</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('achievements') && (
                    <button
                      onClick={() => handleNavClick('achievements')}
                      className={navItemClass('achievements')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Award className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>Achievements</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('incidents') && (
                    <button
                      onClick={() => handleNavClick('incidents')}
                      className={navItemClass('incidents')}
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldAlert className="w-4 h-4 shrink-0 text-rose-300" />
                        <span>Incident Registry</span>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Executive Reporting */}
          {hasReportsAccess && (
            <div>
              <button
                onClick={() => toggleSection('reports')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>Executive Reporting</span>
                {collapsedSections.reports ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.reports && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('chairman-report') && (
                    <button
                      onClick={() => handleNavClick('chairman-report')}
                      className={navItemClass('chairman-report')}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileSpreadsheet className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>Chairman Official Report</span>
                      </div>
                      <span className="text-[9px] font-bold uppercase text-indigo-700 bg-indigo-50 border border-indigo-200 px-1 py-0.2 rounded">
                        PDF
                      </span>
                    </button>
                  )}

                  {canAccessTab('reports-center') && (
                    <button
                      onClick={() => handleNavClick('reports-center')}
                      className={navItemClass('reports-center')}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>Reports Center</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('analytics') && (
                    <button
                      onClick={() => handleNavClick('analytics')}
                      className={navItemClass('analytics')}
                    >
                      <div className="flex items-center gap-2.5">
                        <BarChart3 className="w-4 h-4 shrink-0 text-indigo-300" />
                        <span>Analytics & Trends</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('strategic-goals') && (
                    <button
                      onClick={() => handleNavClick('strategic-goals')}
                      className={navItemClass('strategic-goals')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Target className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>Strategic Goals & SOPs</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded">
                        Board
                      </span>
                    </button>
                  )}

                  {canAccessTab('classroom-obs') && (
                    <button
                      onClick={() => handleNavClick('classroom-obs')}
                      className={navItemClass('classroom-obs')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Eye className="w-4 h-4 text-purple-300 shrink-0" />
                        <span>Classroom Observations</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('meeting-agenda') && (
                    <button
                      onClick={() => handleNavClick('meeting-agenda')}
                      className={navItemClass('meeting-agenda')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>Management Meeting Docket</span>
                      </div>
                      <span className="text-[10px] text-slate-400 tabular-nums font-semibold">
                        17-pt
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Governance & Admin */}
          {hasAdminAccess && (
            <div>
              <button
                onClick={() => toggleSection('admin')}
                className="w-full flex items-center justify-between px-3 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200/90 hover:text-white transition-colors"
              >
                <span>Governance & Admin</span>
                {collapsedSections.admin ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!collapsedSections.admin && (
                <div className="space-y-1 mt-1">
                  {canAccessTab('audit-log') && (
                    <button
                      onClick={() => handleNavClick('audit-log')}
                      className={navItemClass('audit-log')}
                    >
                      <div className="flex items-center gap-2.5">
                        <History className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>Audit Log Ledger</span>
                      </div>
                    </button>
                  )}

                  {/* Role-tailored Financial View */}
                  {canAccessTab('finances') && (
                    <button
                      onClick={() => handleNavClick('finances')}
                      className={navItemClass('finances')}
                    >
                      <div className="flex items-center gap-2.5">
                        <DollarSign className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span>
                          {currentUser.role === 'Admin Officer'
                            ? 'Fee Billings & Tuition'
                            : currentUser.role === 'Head of School'
                            ? 'Student Fees & Clearance'
                            : 'Finances & P&L Ledger'}
                        </span>
                      </div>
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded">
                        ₦
                      </span>
                    </button>
                  )}

                  {/* Departmental Budget Requisitions */}
                  {canAccessTab('budget-requisitions') && (
                    <button
                      onClick={() => handleNavClick('budget-requisitions')}
                      className={navItemClass('budget-requisitions')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Wallet className="w-4 h-4 text-indigo-300 shrink-0" />
                        <span>Department Budget Requests</span>
                      </div>
                    </button>
                  )}

                  {canAccessTab('settings') && (
                    <button
                      onClick={() => handleNavClick('settings')}
                      className={navItemClass('settings')}
                    >
                      <div className="flex items-center gap-2.5">
                        <Settings className="w-4 h-4 shrink-0 text-slate-600" />
                        <span>Settings & RBAC</span>
                      </div>
                    </button>
                  )}

                  {isExecutiveAuthorized && (
                    <>
                      <button
                        onClick={() => handleNavClick('master-purge')}
                        className={navItemClass('master-purge')}
                      >
                        <div className="flex items-center gap-2.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" />
                          <span>Master Data Purge</span>
                        </div>
                        <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1 py-0.2 rounded">
                          OVERSEER
                        </span>
                      </button>

                      <button
                        onClick={() => handleNavClick('hod-reports-manager')}
                        className={navItemClass('hod-reports-manager')}
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 shrink-0 text-amber-300" />
                          <span>HOD Reports Manager</span>
                        </div>
                        <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.2 rounded">
                          AUDIT
                        </span>
                      </button>

                      <button
                        onClick={() => handleNavClick('weekly-briefing')}
                        className={navItemClass('weekly-briefing')}
                      >
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 shrink-0 text-indigo-300" />
                          <span>Weekly Briefing Center</span>
                        </div>
                        <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1 py-0.2 rounded">
                          DOSSIER
                        </span>
                      </button>

                      <button
                        onClick={() => handleNavClick('staff-roster')}
                        className={navItemClass('staff-roster')}
                      >
                        <div className="flex items-center gap-2.5">
                          <UserCheck className="w-4 h-4 shrink-0 text-emerald-300" />
                          <span>Staff Check-In</span>
                        </div>
                        <span className="text-[9px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          ROSTER
                        </span>
                      </button>

                      <button
                        onClick={() => handleNavClick('lateness-metrics')}
                        className={navItemClass('lateness-metrics')}
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 shrink-0 text-rose-300" />
                          <span>Late-Coming Tracker</span>
                        </div>
                        <span className="text-[9px] font-bold text-rose-800 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                          AUDIT
                        </span>
                      </button>

                      <button
                        onClick={() => handleNavClick('hr-suite')}
                        className={navItemClass('hr-suite')}
                      >
                        <div className="flex items-center gap-2.5">
                          <Users className="w-4 h-4 shrink-0 text-amber-300" />
                          <span>HR & Ingestion Suite</span>
                        </div>
                        <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                          LEAVES & BATCH
                        </span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer launcher, Live Sync Status and Sign Out */}
        <div className="relative p-3 border-t border-white/15 bg-black/15 space-y-2">
          {/* Institutional Database Live Sync Widget */}
          <div className="p-2.5 rounded-xl bg-white/8 border border-white/10 space-y-1.5 text-left">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isGlobalSyncing
                      ? 'bg-amber-500 animate-ping'
                      : syncStatus === 'synced'
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                  }`}
                />
                <span>Central Sync</span>
              </span>
              <button
                type="button"
                onClick={() => syncAllData()}
                disabled={isGlobalSyncing}
                className="text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Force Central Re-Sync across all registries"
              >
                <RefreshCw className={`w-3 h-3 text-amber-300 ${isGlobalSyncing ? 'animate-spin' : ''}`} />
                <span>{isGlobalSyncing ? 'Syncing...' : 'Sync'}</span>
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-white/50 font-mono">
              <span>WAT Active</span>
              <span className="truncate max-w-[120px]">{lastGlobalSyncTimestamp}</span>
            </div>
          </div>

          {currentUser.role !== 'Nurse' && (
            <button
              onClick={() => setIsAssistantOpen(true)}
              className="w-full p-2.5 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 hover:from-indigo-400 hover:to-indigo-600 text-white transition-all text-left flex items-center gap-2.5 shadow-md cursor-pointer"
              title="Open Ask AI Executive Assistant Drawer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold leading-tight truncate">Ask AI Executive Assistant</div>
                <div className="text-[10px] text-indigo-100 font-medium truncate">Analytics, fees & roster metrics</div>
              </div>
            </button>
          )}

          <button
            onClick={logout}
            className="w-full py-1.5 px-2.5 rounded-lg text-xs font-semibold text-rose-200 hover:bg-rose-500/15 border border-white/15 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            title="Sign out of current workspace"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-300" />
            <span>Sign Out Workspace</span>
          </button>
        </div>
        </div>
      </aside>
    </>
  );
};
