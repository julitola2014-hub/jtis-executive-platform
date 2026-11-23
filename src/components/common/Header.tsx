import React, { useState, useRef, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import schoolLogo from '../../assets/school-logo.png';
import {
  Search,
  Bell,
  Sparkles,
  ChevronDown,
  UserCheck,
  Check,
  Menu,
  UserPlus,
  Mail,
  Lock,
  LogOut,
  Shield,
  Phone,
  Crown,
  Key,
  CalendarSync,
  UploadCloud,
  RefreshCw,
  Plus,
  AlertTriangle,
  FileText,
  Mic,
} from 'lucide-react';
import { ChangePassword } from '../auth/ChangePassword';
import { NotificationBell } from '../navigation/NotificationBell';

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const {
    currentUser,
    logout,
    canEnrollStudents,
    canExecuteDataIngestion,
    triggerRestrictedNotice,
    unreadCount,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    setIsSearchOpen,
    setIsAssistantOpen,
    setIsEnrollModalOpen,
    setIsDirectContactOpen,
    setSelectedIssueId,
    setSelectedReportId,
    setActiveTab,
    academicSession,
    academicTerm,
    availableSessions,
    availableTerms,
    setAcademicSession,
    setAcademicTerm,
    setIsSessionTransitionModalOpen,
    setIsDocumentUploadModalOpen,
    setIsStaffOnboardModalOpen,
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

  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setIsRoleMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setIsNotifMenuOpen(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setIsActionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notif: typeof notifications[0]) => {
    markNotificationAsRead(notif.id);
    setIsNotifMenuOpen(false);
    if (notif.targetType === 'issue' && notif.targetId) {
      setSelectedIssueId(notif.targetId);
      setActiveTab('issues');
    } else if (notif.targetType === 'report' && notif.targetId) {
      setSelectedReportId(notif.targetId);
      setActiveTab('hod-reports');
    } else if (notif.targetType === 'voucher') {
      setActiveTab('budget-requisitions');
    } else if (notif.targetType === 'task' || notif.targetType === 'approval') {
      setActiveTab('unified-approvals');
    } else if (notif.targetType === 'fleet') {
      setActiveTab('fleet-ops');
    } else if (notif.targetType === 'leave') {
      setActiveTab('hr-suite');
    } else if (notif.targetType === 'attendance') {
      setActiveTab('daily-roster');
    } else if (notif.targetType === 'staff') {
      setActiveTab('staff');
    } else if (notif.targetType === 'student') {
      setActiveTab('students');
    } else if (notif.targetType === 'complaint') {
      setActiveTab('complaints');
    } else if (notif.targetType === 'medical') {
      setActiveTab('healing-bay');
    }
  };

  return (
    <header className="sticky top-0 z-30 jt-glass border-b border-slate-200/70 h-16 px-4 lg:px-6 flex items-center justify-between no-print">
      {/* Left: Mobile Toggle + Official Crest & School Name + Dynamic Session & Term Dropdowns */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation Sidebar"
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="p-1 rounded-xl bg-gradient-to-br from-leaf-50 to-amber-50 ring-1 ring-leaf-200 shadow-xs shrink-0 flex items-center justify-center">
            <img
              src="/src/assets/school-logo.png"
              onError={(e) => {
                e.currentTarget.src = schoolLogo;
              }}
              alt="Julitola International Schools (JTIS) Official Crest Logo"
              className="w-9 h-10 object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-slate-950 text-[15px] tracking-tight hidden sm:inline">
                Julitola International Schools (JTIS)
              </span>
              <span className="font-extrabold text-slate-950 text-sm tracking-tight sm:hidden">
                JTIS
              </span>
              <span className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
                ACTIVE
              </span>
            </div>

            {/* Academic Session & Term Configuration Tools (Interactive for Executive roles, Read-Only for HODs) */}
            {canExecuteDataIngestion ? (
              <div className="flex items-center gap-1.5 mt-0.5">
                {/* Dynamic Academic Session Dropdown */}
                <div className="relative inline-flex items-center">
                  <select
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                    aria-label="Select Academic Session"
                    title="Switch Active Academic Session (Executive Authority)"
                    className="appearance-none bg-slate-100 hover:bg-slate-200/90 text-slate-800 text-[11px] font-bold py-0.5 pl-2 pr-5 rounded border border-slate-300 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer transition-colors shadow-2xs"
                  >
                    {availableSessions.map((sessionOption) => (
                      <option key={sessionOption} value={sessionOption}>
                        {sessionOption}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-500 pointer-events-none absolute right-1" />
                </div>

                <span aria-hidden="true" className="text-slate-300">·</span>

                {/* Dynamic Academic Term Dropdown */}
                <div className="relative inline-flex items-center">
                  <select
                    value={academicTerm}
                    onChange={(e) => setAcademicTerm(e.target.value as any)}
                    aria-label="Select Active Academic Term"
                    title="Switch Active Academic Term (Executive Authority)"
                    className="appearance-none bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-[11px] font-bold py-0.5 pl-2 pr-5 rounded border border-indigo-200 outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer uppercase tracking-tight transition-colors shadow-2xs"
                  >
                    {availableTerms.map((termOption) => (
                      <option key={termOption} value={termOption}>
                        {termOption}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-indigo-600 pointer-events-none absolute right-1" />
                </div>

                {/* Designated Admin Trigger: Session Rollover Gateway */}
                <button
                  type="button"
                  onClick={() => setIsSessionTransitionModalOpen(true)}
                  title="Annual Session Transition & Metrics Archival Gateway (SessionManager)"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors cursor-pointer shadow-2xs"
                >
                  <CalendarSync className="w-3 h-3 text-indigo-600" />
                  <span className="hidden sm:inline">Rollover Year</span>
                </button>
              </div>
            ) : (
              /* Non-executive / HOD view: Interactive configuration dropdowns are completely hidden/removed, displaying read-only institutional session & term badges */
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className="text-[11px] font-bold text-slate-700 bg-slate-100/90 px-2 py-0.5 rounded border border-slate-200 shadow-2xs"
                  title="Current Academic Session (Read-Only)"
                >
                  {academicSession}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className="text-[11px] font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 uppercase tracking-tight shadow-2xs"
                  title="Current Academic Term (Read-Only)"
                >
                  {academicTerm}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle: Global Search Input Button (Hidden for Nurse role for strict data isolation) */}
      {currentUser.role !== 'Nurse' ? (
        <div className="hidden xl:flex flex-1 min-w-0 max-w-sm mx-4">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="w-full min-w-0 flex items-center justify-between px-3 py-1.5 text-xs text-slate-400 bg-white/70 hover:bg-white border border-slate-200 rounded-xl transition-colors group cursor-text overflow-hidden"
          >
            <div className="flex items-center gap-2 text-slate-500 min-w-0 overflow-hidden">
              <Search className="w-4 h-4 text-slate-400 group-hover:text-slate-600 shrink-0" />
              <span className="truncate whitespace-nowrap">Search students, staff, reports...</span>
            </div>
            <kbd className="hidden 2xl:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded shrink-0 ml-2">
              ⌘K
            </kbd>
          </button>
        </div>
      ) : (
        <div className="hidden xl:flex flex-1 min-w-0 max-w-sm mx-4 items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold truncate whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse shrink-0" />
            <span className="truncate">Healing Bay Clinic · Isolated Clinical Mode Active</span>
          </span>
        </div>
      )}

      {/* Right Controls: Sync Indicator, AI Assistant, Consolidated Executive Action Menu, Notifications & Session Profile */}
      <div className="flex items-center gap-2">
        {currentUser.role !== 'Nurse' && (
          <>
            <button
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open Search"
              className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* LIVE CENTRAL SYNCHRONIZATION WIDGET & TRIGGER */}
            <div className="relative">
              <button
                type="button"
                onClick={() => syncAllData()}
                disabled={isGlobalSyncing}
                title={`Central Server Connection: ${syncStatus.toUpperCase()}. Last synchronized: ${lastGlobalSyncTimestamp}. Click to force sync all subsystems now.`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-all cursor-pointer shadow-2xs group"
              >
                <span className="relative flex h-2 w-2">
                  {isGlobalSyncing ? (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  ) : syncStatus === 'synced' ? (
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  ) : (
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      isGlobalSyncing ? 'bg-amber-500' : syncStatus === 'synced' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                </span>
                <span className="hidden sm:inline text-[11px] font-medium text-slate-600 tabular-nums">
                  {isGlobalSyncing ? 'Syncing...' : lastGlobalSyncTimestamp}
                </span>
                <RefreshCw
                  className={`w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-all ${
                    isGlobalSyncing ? 'animate-spin text-indigo-600' : ''
                  }`}
                />
              </button>
            </div>

            {/* Ask AI Executive Assistant Button */}
            <button
              onClick={() => setIsAssistantOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-br from-indigo-500 to-indigo-700 hover:from-indigo-400 hover:to-indigo-600 border border-indigo-800/30 rounded-lg transition-all cursor-pointer shadow-sm"
              title="Open Ask AI Executive Assistant Modal Drawer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">Ask AI Executive</span>
              <span className="sm:hidden">AI</span>
            </button>

            {/* Live Audio Transcriber Quick Button */}
            <button
              onClick={() => setActiveTab('live-transcription')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer shadow-2xs"
              title="Open Real-time Live Audio & Meeting Transcriber"
            >
              <Mic className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="hidden sm:inline">Live Transcribe</span>
              <span className="sm:hidden">Mic</span>
            </button>

            {/* CONSOLIDATED EXECUTIVE ACTIONS DROPDOWN */}
            <div className="relative" ref={actionMenuRef}>
              <button
                type="button"
                onClick={() => setIsActionMenuOpen(!isActionMenuOpen)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-br from-leaf-500 to-leaf-700 hover:from-leaf-400 hover:to-leaf-600 ring-1 ring-leaf-900/20 rounded-lg transition-all shadow-sm cursor-pointer"
                title="Create or dispatch new institutional record"
              >
                <Plus className="w-3.5 h-3.5 text-slate-200" />
                <span>Action</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isActionMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 animate-in fade-in slide-in-from-top-1 duration-150 text-left space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Institutional Intake
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsActionMenuOpen(false);
                      setActiveTab('live-transcription');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-900 rounded-lg transition-colors cursor-pointer text-left"
                  >
                    <Mic className="w-4 h-4 text-rose-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Live Audio Transcriber</div>
                      <div className="text-[10px] text-slate-500">Real-time speech-to-text & minutes</div>
                    </div>
                  </button>

                  {isExecutiveAuthorized && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionMenuOpen(false);
                        setIsStaffOnboardModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900 rounded-lg transition-colors cursor-pointer text-left"
                    >
                      <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900">Onboard Faculty / Staff</div>
                        <div className="text-[10px] text-slate-500">Add personnel to institutional staff roster</div>
                      </div>
                    </button>
                  )}

                  {isExecutiveAuthorized && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionMenuOpen(false);
                        setActiveTab('daily-roster');
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 rounded-lg transition-colors cursor-pointer text-left"
                    >
                      <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900">Log Daily Staff Roster</div>
                        <div className="text-[10px] text-slate-500">Multi-tier attendance & shift rotation</div>
                      </div>
                    </button>
                  )}

                  {canEnrollStudents && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsActionMenuOpen(false);
                        setIsEnrollModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors cursor-pointer text-left"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900">Enroll New Student</div>
                        <div className="text-[10px] text-slate-500">Register pupil in registry</div>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsActionMenuOpen(false);
                      setIsDocumentUploadModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-900 rounded-lg transition-colors cursor-pointer text-left"
                  >
                    <UploadCloud className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Upload Report / Register</div>
                      <div className="text-[10px] text-slate-500">AI ingest operational logs or sheets</div>
                    </div>
                  </button>

                  <div className="my-1 border-t border-slate-100" />
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Accountability & Operations
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsActionMenuOpen(false);
                      setActiveTab('issues');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-900 rounded-lg transition-colors cursor-pointer text-left"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Log Operational Issue</div>
                      <div className="text-[10px] text-slate-500">Track 56 operational bottlenecks</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsActionMenuOpen(false);
                      setActiveTab('budget-requisitions');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-900 rounded-lg transition-colors cursor-pointer text-left"
                  >
                    <FileText className="w-4 h-4 text-purple-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Raise Budget Voucher</div>
                      <div className="text-[10px] text-slate-500">Departmental expenditure request</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsActionMenuOpen(false);
                      setIsDirectContactOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors cursor-pointer text-left"
                  >
                    <Mail className="w-4 h-4 text-slate-600 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-900">Direct Email Dispatch</div>
                      <div className="text-[10px] text-slate-500">Send verified notice to leadership</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Server-Synchronized Persistent Notifications Bell */}
        <NotificationBell />

        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        {/* Enforced Strict Session Profile Box (Locked into Workspace) */}
        <div className="relative" ref={roleMenuRef}>
          <button
            onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
            className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors text-left"
            title="Active Session Profile"
          >
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-2xs"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                {currentUser.name.charAt(0)}
              </div>
            )}
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                <span>{currentUser.role}</span>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
          </button>

          {isRoleMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-4 animate-in fade-in slide-in-from-top-1 duration-150 text-left space-y-3">
              <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-11 h-11 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">
                    {currentUser.name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-900 text-sm leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-xs text-indigo-700 font-semibold mt-0.5">
                    {currentUser.title || currentUser.role}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {currentUser.email}
                  </div>
                </div>
              </div>

              {/* Strict Session Lock Notice */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-slate-800 font-bold">
                  <Lock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Strict Session Enforced</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  You are securely locked into this workspace. Switching profiles without logging out is blocked to maintain institutional accountability.
                </p>
                {currentUser.phone && (
                  <div className="pt-1 flex items-center gap-1 text-[11px] text-cyan-800 font-mono">
                    <Phone className="w-3 h-3 text-cyan-600" />
                    <span>SMS Alert Route: {currentUser.phone}</span>
                  </div>
                )}
                {currentUser.dualSignOffAuthorized && (
                  <div className="flex items-center gap-1 text-[10px] text-amber-700 font-bold pt-0.5">
                    <Crown className="w-3 h-3 text-amber-500" />
                    <span>Dual Sign-Off Authorized Official</span>
                  </div>
                )}
              </div>

              {/* Staff Credential Modification Self-Service Button */}
              <button
                type="button"
                onClick={() => {
                  setIsRoleMenuOpen(false);
                  setIsChangePasswordOpen(true);
                }}
                className="w-full py-2 px-3 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <Key className="w-3.5 h-3.5 text-indigo-600" />
                <span>Change Password / Security</span>
              </button>

              {/* Explicit Log Out Button */}
              <button
                type="button"
                onClick={() => {
                  setIsRoleMenuOpen(false);
                  logout();
                }}
                className="w-full py-2 px-3 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.99] rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out & Destroy Session</span>
              </button>
            </div>
          )}
        </div>

        {/* Dedicated Direct Sign Out Button */}
        <button
          onClick={logout}
          aria-label="Sign Out"
          title="Sign out and destroy active workspace session"
          className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Staff Credential Self-Service Modal */}
      <ChangePassword
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
          <div aria-hidden="true" className="jt-crest-line absolute inset-x-0 bottom-0 h-[2px]" />
    </header>
  );
};
