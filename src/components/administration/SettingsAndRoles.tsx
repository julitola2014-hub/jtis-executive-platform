import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import {
  Settings,
  Shield,
  UserCheck,
  Calendar,
  Check,
  Lock,
  Phone,
  MessageSquare,
  Bell,
  Crown,
  Edit2,
  Users,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Trash2,
  Database,
  AlertTriangle,
  RotateCcw,
  UserPlus,
  X,
  Smartphone,
  Send,
  Loader2,
  ExternalLink,
  Search,
  Filter,
  SlidersHorizontal,
  Info,
  Key,
  CalendarSync,
  ShieldCheck,
  History,
  Download,
  FileArchive,
  Code,
  Terminal,
} from 'lucide-react';
import { ChangePassword } from '../auth/ChangePassword';
import {
  sendSingleStaffSMS,
  formatNigerianPhoneNumber,
} from '../../utils/smsService';
import { useSmsGatewayStatus } from '../../utils/useSmsGatewayStatus';
import { WhatsAppSandbox } from './WhatsAppSandbox';
import {
  sendWhatsAppRedirect,
  validateAndSanitizeWhatsAppNumber,
  formatWhatsAppDisplay,
  type WhatsAppRedirectResult,
} from '../../utils/whatsappService';

export const SettingsAndRoles: React.FC = () => {
  const {
    currentUser,
    directoryCredentials,
    toggleUserSmsAlerts,
    toggleUserEmailNotifications,
    updateUserPhone,
    students,
    stats,
    canManageStudentDatabase,
    wipeStudentRecords,
    restoreMockStudents,
    setIsEnrollModalOpen,
    setActiveTab,
    wipeDummyProfiles,
    restoreDummyProfiles,
    isDummyProfilesWiped,
    staff,
    wipeStaffRecords,
    restoreMockStaff,
    academicSession,
    academicTerm,
    sessionManager,
    archivedSessions,
    setIsSessionTransitionModalOpen,
    canConfigureAcademicSession,
  } = useSchool();

  const [editingPhoneId, setEditingPhoneId] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState('');
  const [isWipeModalOpen, setIsWipeModalOpen] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState('');
  const [isWipeProfilesModalOpen, setIsWipeProfilesModalOpen] = useState(false);
  const [wipeProfilesConfirmText, setWipeProfilesConfirmText] = useState('');
  const [isWipeStaffModalOpen, setIsWipeStaffModalOpen] = useState(false);
  const [wipeStaffConfirmText, setWipeStaffConfirmText] = useState('');
  const [wipeSuccessMsg, setWipeSuccessMsg] = useState<string | null>(null);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // 11-Person Directory Search & Filtering States
  const [directorySearch, setDirectorySearch] = useState('');
  const [directoryRoleFilter, setDirectoryRoleFilter] = useState('All');
  const [directoryDeptFilter, setDirectoryDeptFilter] = useState('All');
  const [directoryCategoryPill, setDirectoryCategoryPill] = useState<'all' | 'apex' | 'hods' | 'ops'>('all');

  // WhatsApp & System Feedback Alerts
  const [actionNotice, setActionNotice] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
  } | null>(null);

  // Termii SMS Gateway Configuration State
  const termiiConfig = { isConfigured: useSmsGatewayStatus(), senderId: 'JuliTola' };
  const [isSendingTestSms, setIsSendingTestSms] = useState(false);
  const [testSmsStatus, setTestSmsStatus] = useState<string | null>(null);

  // WhatsApp Connection Sandbox State
  const [sandboxPhone, setSandboxPhone] = useState<string>(currentUser.phone || '+234 803 551 2299');
  const [sandboxMessage, setSandboxMessage] = useState<string>(
    `Hello ${currentUser.name}, this is an administrative notification from Julitola International Schools.`
  );

  const handleSendTestSms = async () => {
    const targetPhone = currentUser.phone || '+234 803 551 2299';
    setIsSendingTestSms(true);
    setTestSmsStatus(null);
    try {
      const res = await sendSingleStaffSMS(
        targetPhone,
        `[JULITOLA SMS TEST] Hello ${currentUser.name}. Your Termii SMS Gateway routing is active. Sender: ${termiiConfig.senderId}.`
      );
      if (res.success) {
        setTestSmsStatus(
          res.simulated
            ? `Simulation: Test SMS delivered to ${targetPhone} (set VITE_TERMII_API_KEY in .env for live carrier SMS).`
            : `Delivered: Real Termii SMS broadcast to ${targetPhone} (ID: ${res.messageId || 'OK'}).`
        );
      } else {
        setTestSmsStatus(`Termii Error: ${res.message}`);
      }
    } catch (err: any) {
      setTestSmsStatus(`Failed to send test SMS: ${err.message}`);
    } finally {
      setIsSendingTestSms(false);
    }
  };

  const handleLaunchStaffWhatsApp = (phone: string, staffName: string) => {
    const result = sendWhatsAppRedirect(
      phone,
      `Hello ${staffName}, this is an administrative notification from Julitola International Schools.`
    );
    if (!result.success) {
      setActionNotice({
        type: 'error',
        title: `WhatsApp Routing Error (${staffName})`,
        message:
          result.error ||
          `Invalid phone number format for ${staffName} (${phone}). Please provide a valid 11-digit Nigerian telephone number in 234 format.`,
      });
    } else {
      setActionNotice({
        type: 'success',
        title: `WhatsApp Web Launched for ${staffName}`,
        message: `Successfully generated wa.me connection for +${result.sanitizedPhone}. WhatsApp conversation opened in a new tab.`,
      });
    }
  };

  const handleStartEditPhone = (id: string, currentPhone: string) => {
    setEditingPhoneId(id);
    setPhoneInput(currentPhone);
  };

  const handleSavePhone = (id: string, staffName: string) => {
    if (!phoneInput.trim()) {
      setActionNotice({
        type: 'error',
        title: 'Empty Phone Number',
        message: 'Telephone number cannot be blank. Please enter a valid Nigerian telephone number.',
      });
      return;
    }

    const validation = validateAndSanitizeWhatsAppNumber(phoneInput);
    if (!validation.isValid) {
      setActionNotice({
        type: 'error',
        title: 'Invalid Telephone Format',
        message:
          validation.error ||
          'Invalid format. Please enter an 11-digit Nigerian telephone number (e.g. 0803 551 2299 or +234 803 551 2299).',
      });
      return;
    }

    updateUserPhone(id, validation.formatted);
    setEditingPhoneId(null);
    setActionNotice({
      type: 'success',
      title: 'Phone Number Updated',
      message: `${staffName}'s Global SMS & WhatsApp routing number updated to ${validation.formatted} (Sanitized 234: +${validation.sanitized}).`,
    });
  };

  // Real-time filtered directory profiles
  const filteredDirectory = useMemo(() => {
    return directoryCredentials.filter((cred) => {
      // 1. Category Quick Pill
      if (directoryCategoryPill === 'apex') {
        const apexIds = ['usr-chairman', 'usr-proprietress', 'usr-director'];
        if (!apexIds.includes(cred.id)) return false;
      } else if (directoryCategoryPill === 'hods') {
        const hodIds = ['usr-hos', 'usr-hod-sciences', 'usr-hod-arts', 'usr-hod-nursery'];
        if (!hodIds.includes(cred.id)) return false;
      } else if (directoryCategoryPill === 'ops') {
        const opsIds = ['usr-admin', 'usr-fleet-lead', 'usr-fleet-transport'];
        if (!opsIds.includes(cred.id)) return false;
      }

      // 2. Role Filter
      if (directoryRoleFilter !== 'All') {
        if (cred.role !== directoryRoleFilter && cred.title !== directoryRoleFilter) {
          return false;
        }
      }

      // 3. Department Filter
      if (directoryDeptFilter !== 'All') {
        if (cred.department !== directoryDeptFilter) {
          return false;
        }
      }

      // 4. Real-time Search Input (matches Name, Role, Title, Department, Email, or Phone)
      if (directorySearch.trim()) {
        const query = directorySearch.toLowerCase().trim();
        const matchName = cred.name.toLowerCase().includes(query);
        const matchRole = cred.role.toLowerCase().includes(query);
        const matchTitle = cred.title.toLowerCase().includes(query);
        const matchDept = cred.department.toLowerCase().includes(query);
        const matchEmail = cred.email.toLowerCase().includes(query);
        const matchPhone = cred.phone.toLowerCase().includes(query);

        if (!matchName && !matchRole && !matchTitle && !matchDept && !matchEmail && !matchPhone) {
          return false;
        }
      }

      return true;
    });
  }, [
    directoryCredentials,
    directoryCategoryPill,
    directoryRoleFilter,
    directoryDeptFilter,
    directorySearch,
  ]);

  const availableRoles = useMemo(() => {
    return Array.from(new Set(directoryCredentials.map((c) => c.role))).sort();
  }, [directoryCredentials]);

  const availableDepartments = useMemo(() => {
    return Array.from(new Set(directoryCredentials.map((c) => c.department))).sort();
  }, [directoryCredentials]);

  const handleConfirmWipe = () => {
    wipeStudentRecords();
    setIsWipeModalOpen(false);
    setWipeConfirmText('');
    setWipeSuccessMsg('All mock student records have been flushed successfully. Database is now clean and empty (0 records).');
    setTimeout(() => setWipeSuccessMsg(null), 6000);
  };

  const handleConfirmWipeProfiles = () => {
    wipeDummyProfiles();
    setIsWipeProfilesModalOpen(false);
    setWipeProfilesConfirmText('');
    setWipeSuccessMsg('All 11 test leadership profiles have been deleted from the directory. The dummy dataset is now wiped.');
    setTimeout(() => setWipeSuccessMsg(null), 6000);
  };

  const handleConfirmWipeStaff = () => {
    wipeStaffRecords();
    setIsWipeStaffModalOpen(false);
    setWipeStaffConfirmText('');
    setWipeSuccessMsg('All staff personnel records have been cleared. Database is ready for your real staff roster import.');
    setTimeout(() => setWipeSuccessMsg(null), 6000);
  };

  const permissionsMatrix = [
    {
      module: 'Apex Board Governance & Dual Sign-Off',
      chairman: true,
      proprietress: true,
      director: true,
      hos: false,
      hod: false,
      fleetData: false,
      admin: false,
      fleetCoord: false,
    },
    {
      module: 'High-Value Capital & Bank Ledgers',
      chairman: true,
      proprietress: true,
      director: true,
      hos: false,
      hod: false,
      fleetData: false,
      admin: false,
      fleetCoord: false,
    },
    {
      module: 'Review & Sign-Off HOD Reports (Queue)',
      chairman: true,
      proprietress: true,
      director: true,
      hos: true,
      hod: false,
      fleetData: false,
      admin: false,
      fleetCoord: false,
    },
    {
      module: 'Submit Departmental Daily HOD Reports',
      chairman: true,
      proprietress: true,
      director: true,
      hos: true,
      hod: true,
      fleetData: true,
      admin: false,
      fleetCoord: false,
    },
    {
      module: 'Classroom Observations & Appraisals',
      chairman: true,
      proprietress: true,
      director: true,
      hos: true,
      hod: false,
      fleetData: false,
      admin: false,
      fleetCoord: false,
    },
    {
      module: 'Student Admissions & Official Enrollment',
      chairman: true,
      proprietress: true,
      director: true,
      hos: false,
      hod: false,
      fleetData: false,
      admin: true,
      fleetCoord: false,
    },
    {
      module: 'Digital Campus Movement Book & Store',
      chairman: true,
      proprietress: true,
      director: true,
      hos: true,
      hod: false,
      fleetData: false,
      admin: true,
      fleetCoord: false,
    },
    {
      module: 'Fleet Logistics & GPS Vehicle Telemetry',
      chairman: true,
      proprietress: true,
      director: true,
      hos: false,
      hod: false,
      fleetData: true,
      admin: false,
      fleetCoord: true,
    },
    {
      module: 'Departmental Budget Requisitions',
      chairman: true,
      proprietress: true,
      director: true,
      hos: true,
      hod: true,
      fleetData: true,
      admin: true,
      fleetCoord: false,
    },
    {
      module: 'Institutional Audit Log & System Settings',
      chairman: true,
      proprietress: true,
      director: true,
      hos: false,
      hod: false,
      fleetData: false,
      admin: true,
      fleetCoord: false,
    },
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Modernized Page Header & Section Navigation */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl border border-slate-800 p-6 text-white shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 text-indigo-400">
                <Settings className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Institutional Governance, Roles & 11-Person Directory
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Live RBAC
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Real-time 11-person administrative routing directory, automated Nigerian 234 WhatsApp universal link dispatcher, Termii carrier SMS gateway, and strict JTOS institutional segregation of duties.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto shrink-0 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 text-xs text-slate-200 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                Active Session: <strong className="text-white">{currentUser.name}</strong> ({currentUser.role})
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5 shadow-sm text-xs cursor-pointer transition-colors"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Modify Password</span>
            </button>
          </div>
        </div>

        {/* Quick Jump Section Pills */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/10 overflow-x-auto text-xs pb-1">
          <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 mr-1 shrink-0">
            Quick Jump:
          </span>
          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-500/30 transition-colors shrink-0 flex items-center gap-1.5 font-medium cursor-pointer"
          >
            <Key className="w-3.5 h-3.5 text-indigo-400" />
            <span>Password Self-Service</span>
          </button>
          <a
            href="#directory-section"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>11-Person Directory ({directoryCredentials.length})</span>
          </a>
          <a
            href="#whatsapp-sandbox-section"
            className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
            <span>WhatsApp Sandbox</span>
          </a>
          <a
            href="#messaging-gateways-section"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
            <span>Termii SMS Gateway</span>
          </a>
          <a
            href="#rbac-matrix-section"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            <span>RBAC Matrix</span>
          </a>
          <a
            href="#database-management-section"
            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <Database className="w-3.5 h-3.5 text-rose-400" />
            <span>Database Reset</span>
          </a>
          <a
            href="#code-export-section"
            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/30 transition-colors shrink-0 flex items-center gap-1.5 font-medium"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Codebase</span>
          </a>
        </div>
      </div>

      {/* Global Interactive Action Alert / Feedback Banner */}
      {actionNotice && (
        <div
          className={`p-4 rounded-xl border text-xs shadow-xs animate-in fade-in duration-150 flex items-start justify-between gap-3 ${
            actionNotice.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-950'
              : actionNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : actionNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-indigo-50 border-indigo-300 text-indigo-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {actionNotice.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            ) : actionNotice.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <strong className="block font-bold text-sm tracking-tight">{actionNotice.title}</strong>
              <p className="leading-relaxed">{actionNotice.message}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Academic Session Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Active Academic Session & Institutional Benchmarks</h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200">
            Julitola International Schools Academic Registry
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200/90 transition-all shadow-2xs">
            <span className="text-slate-400 font-bold uppercase text-[10px] block">Current Session</span>
            <span className="text-base font-extrabold text-slate-900 mt-0.5 block">{academicSession}</span>
            <span className="text-[10px] text-slate-400">Live Active Academic Session</span>
          </div>

          <div className="p-3.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200/90 transition-all shadow-2xs">
            <span className="text-slate-400 font-bold uppercase text-[10px] block">Current Term</span>
            <span className="text-base font-extrabold text-indigo-900 mt-0.5 block">{academicTerm}</span>
            <span className="text-[10px] text-indigo-500">Continuous Assessment Phase</span>
          </div>

          <div className="p-3.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200/90 transition-all shadow-2xs">
            <span className="text-slate-400 font-bold uppercase text-[10px] block">Active Student Benchmark</span>
            <span className="text-base font-extrabold text-slate-900 mt-0.5 block">{stats.activeStudentsCount} Enrolled Learners</span>
            <span className="text-[10px] text-emerald-600">Capacity Benchmark (350 Max)</span>
          </div>

          <div className="p-3.5 bg-slate-50 hover:bg-white rounded-xl border border-slate-200/90 transition-all shadow-2xs">
            <span className="text-slate-400 font-bold uppercase text-[10px] block">Institutional Currency</span>
            <span className="text-base font-extrabold text-emerald-700 mt-0.5 block">Nigerian Naira (₦)</span>
            <span className="text-[10px] text-slate-400">CBN Standard Rate</span>
          </div>
        </div>

        {/* Designated Admin Trigger: SessionManager Rollover & Metrics Archival */}
        <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-indigo-50/80 via-slate-50 to-indigo-50/50 border border-indigo-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarSync className="w-4 h-4 text-indigo-600" />
                <span>Annual Session Rollover & Archival Gateway (SessionManager)</span>
              </span>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">
                Active: {academicSession}
              </span>
              {archivedSessions.length > 0 && (
                <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                  {archivedSessions.length} Archived in Audit Log
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 max-w-2xl leading-relaxed">
              Designated administrative trigger to officially transition platform from <strong>{academicSession}</strong> to the new academic year. Automatically captures a statutory metrics snapshot (active learners, fee recovery rate, attendance, and exam clearances), commits it permanently into the audit log, and advances learner cohorts.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsSessionTransitionModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm cursor-pointer active:scale-95"
            >
              <CalendarSync className="w-4 h-4 text-indigo-200" />
              <span>Transition to New Academic Year</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Channel Messaging Infrastructure & WhatsApp Connection Sandbox */}
      <div id="messaging-gateways-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Carrier Gateway Status & Bulk Upload Queue Access */}
        <div className="lg:col-span-5 space-y-4">
          {/* Termii SMS Provider Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900">Termii SMS Gateway</h3>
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
                    {termiiConfig.isConfigured ? 'Live Gateway Connected' : 'Simulation Mode'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated GSM carrier delivery for Nigerian networks (MTN, Airtel, Glo, 9mobile) via <a href="https://termii.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-medium">Termii API</a>.
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500 font-medium">Approved Sender ID:</span>
                <span className="font-mono font-bold text-indigo-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  {termiiConfig.senderId}
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500 font-medium">Carrier Protocol:</span>
                <span className="font-semibold text-slate-700">Nigerian GSM MSISDN (234...)</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500 font-medium">Active Test Target:</span>
                <span className="font-mono text-slate-700">{currentUser.phone || '+234 803 551 2299'}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={isSendingTestSms}
              onClick={handleSendTestSms}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 shadow-2xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isSendingTestSms ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                  <span>Sending Test SMS via Termii...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Test Termii SMS ({currentUser.phone})</span>
                </>
              )}
            </button>

            {testSmsStatus && (
              <div className="p-2.5 bg-indigo-50/90 border border-indigo-200 rounded-xl text-xs text-indigo-950 flex items-start justify-between gap-2">
                <span>{testSmsStatus}</span>
                <button
                  type="button"
                  onClick={() => setTestSmsStatus(null)}
                  className="text-indigo-600 hover:text-indigo-900 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bulk Upload Queue Link Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Bulk Communication Queue
                </h4>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                {staff.length} Staff in Roster
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Batch welcomes and automated carrier SMS/WhatsApp dispatch queues run during roster file imports. Use the WhatsApp Connection Sandbox on the right for individual manual messaging outside the bulk queue.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <span>Open Staff Roster & Bulk Upload Queue</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Right Column (7 cols): Dedicated WhatsApp Connection Sandbox */}
        <div className="lg:col-span-7" id="whatsapp-sandbox-section">
          <WhatsAppSandbox
            defaultPhone={sandboxPhone}
            defaultMessage={sandboxMessage}
          />
        </div>
      </div>

      {/* 11-Person Directory & Global SMS Alert Routing Section */}
      <div id="directory-section" className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Section Header */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700">
                <Users className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                11-Person Institutional Directory & Global SMS Routing
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Real-time searchable personnel directory, independent SMS & Email notification toggles, and wa.me 234 WhatsApp routing
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{filteredDirectory.length} of {directoryCredentials.length} Profiles Visible</span>
            </span>
          </div>
        </div>

        {/* Sleek, Responsive Search & Filter Bar */}
        <div className="p-4 bg-slate-50/80 border-b border-slate-200/90 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            {/* 1. Real-time Search Input */}
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder="Search staff by name, role, department, phone, email..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-white text-slate-900 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl outline-none shadow-2xs transition-all"
              />
              {directorySearch && (
                <button
                  type="button"
                  onClick={() => setDirectorySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Role Filter Dropdown */}
            <div className="md:col-span-3">
              <div className="relative">
                <select
                  value={directoryRoleFilter}
                  onChange={(e) => setDirectoryRoleFilter(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white text-slate-800 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl outline-none shadow-2xs transition-all cursor-pointer font-medium"
                >
                  <option value="All">All Roles / Designations</option>
                  {availableRoles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. Department Filter Dropdown */}
            <div className="md:col-span-3">
              <div className="relative">
                <select
                  value={directoryDeptFilter}
                  onChange={(e) => setDirectoryDeptFilter(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white text-slate-800 border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl outline-none shadow-2xs transition-all cursor-pointer font-medium"
                >
                  <option value="All">All Departments</option>
                  {availableDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills & Reset Control */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 shrink-0">
                Category:
              </span>
              <button
                type="button"
                onClick={() => setDirectoryCategoryPill('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  directoryCategoryPill === 'all'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                All 11 Profiles
              </button>
              <button
                type="button"
                onClick={() => setDirectoryCategoryPill('apex')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  directoryCategoryPill === 'apex'
                    ? 'bg-amber-500 text-slate-950 shadow-2xs'
                    : 'bg-white hover:bg-amber-50 text-slate-700 border border-slate-200'
                }`}
              >
                Apex Governance (3)
              </button>
              <button
                type="button"
                onClick={() => setDirectoryCategoryPill('hods')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  directoryCategoryPill === 'hods'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white hover:bg-emerald-50 text-slate-700 border border-slate-200'
                }`}
              >
                Academic Leads (4)
              </button>
              <button
                type="button"
                onClick={() => setDirectoryCategoryPill('ops')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  directoryCategoryPill === 'ops'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white hover:bg-indigo-50 text-slate-700 border border-slate-200'
                }`}
              >
                Operations & Fleet (3)
              </button>
            </div>

            {(directorySearch || directoryRoleFilter !== 'All' || directoryDeptFilter !== 'All' || directoryCategoryPill !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setDirectorySearch('');
                  setDirectoryRoleFilter('All');
                  setDirectoryDeptFilter('All');
                  setDirectoryCategoryPill('all');
                }}
                className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 self-start sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Directory Personnel Table */}
        <div className="overflow-x-auto">
          {filteredDirectory.length === 0 ? (
            <div className="p-12 text-center space-y-3 bg-white">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Search className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-800">No staff profiles match your filter</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No records match "{directorySearch}" in {directoryDeptFilter === 'All' ? 'any department' : directoryDeptFilter}. Clear filters to show all personnel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDirectorySearch('');
                  setDirectoryRoleFilter('All');
                  setDirectoryDeptFilter('All');
                  setDirectoryCategoryPill('all');
                }}
                className="px-4 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">#</th>
                  <th className="py-3 px-4 font-semibold">Official & Title</th>
                  <th className="py-3 px-4 font-semibold">Credentials & Department</th>
                  <th className="py-3 px-4 font-semibold">Global SMS Routing Phone</th>
                  <th className="py-3 px-4 font-semibold text-center">SMS Text Alerts</th>
                  <th className="py-3 px-4 font-semibold text-center">Email Notifications</th>
                  <th className="py-3 px-4 font-semibold text-right">Switch Active Persona</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDirectory.map((cred, index) => {
                  const isCurrent = currentUser.id === cred.id;
                  const isEditingPhone = editingPhoneId === cred.id;

                  return (
                    <tr
                      key={cred.id}
                      className={`transition-colors ${
                        isCurrent ? 'bg-indigo-50/50 font-medium' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-400 text-[11px]">
                        {index + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{cred.name}</span>
                          {cred.dualSignOffAuthorized && (
                            <span title="Apex Dual Sign-off Authority">
                              <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            </span>
                          )}
                        </div>
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold uppercase mt-0.5 ${cred.badgeColor}`}>
                          {cred.title}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        <div>{cred.email}</div>
                        <div className="text-[10px] text-slate-400 font-sans mt-0.5">{cred.department}</div>
                      </td>
                      <td className="py-3 px-4">
                        {isEditingPhone ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={phoneInput}
                              onChange={(e) => setPhoneInput(e.target.value)}
                              placeholder="e.g. 0803 551 2299"
                              className="text-xs px-2.5 py-1 border border-indigo-400 rounded-lg outline-none font-mono bg-white text-slate-900 shadow-2xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleSavePhone(cred.id, cred.name)}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPhoneId(null)}
                              className="px-2 py-1 text-slate-500 hover:text-slate-800 rounded-lg text-[10px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center gap-1.5 font-mono text-slate-900 font-medium">
                              <Phone className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                              <span>{formatWhatsAppDisplay(cred.phone) || cred.phone}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStartEditPhone(cred.id, cred.phone)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                              title="Edit Global SMS phone number"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSandboxPhone(cred.phone);
                                setSandboxMessage(`Hello ${cred.name}, this is an administrative update from Julitola International Schools.`);
                                const el = document.getElementById('whatsapp-sandbox-section');
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 cursor-pointer transition-colors"
                              title={`Load ${cred.name}'s phone into WhatsApp Connection Sandbox`}
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLaunchStaffWhatsApp(cred.phone, cred.name)}
                              className="p-1.5 text-slate-500 hover:text-[#25D366] hover:bg-emerald-50 rounded-lg cursor-pointer transition-colors group"
                              title={`Launch WhatsApp chat with ${cred.name} in a new tab via wa.me (sanitized to 234)`}
                            >
                              <ExternalLink className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleUserSmsAlerts(cred.id)}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors border ${
                            cred.smsAlertsEnabled
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {cred.smsAlertsEnabled ? 'ENABLED' : 'DISABLED'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleUserEmailNotifications(cred.id)}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors border ${
                            cred.emailNotificationsEnabled
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-300 hover:bg-indigo-100'
                              : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {cred.emailNotificationsEnabled ? 'ENABLED' : 'DISABLED'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full border border-emerald-300">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Active Session</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200"
                            title="Locked Session: Explicit Log Out is required to switch accounts"
                          >
                            <Lock className="w-2.5 h-2.5 text-slate-400" />
                            <span>Locked</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Role-Based Permissions Matrix */}
      <div id="rbac-matrix-section" className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Role-Based Access Control (RBAC) Segregation Matrix</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Strict separation of duties ensuring top-tier dual sign-off confidentiality, departmental boundaries, and dedicated fleet isolation.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Institutional Operation</th>
                <th className="py-3 px-2 font-semibold text-center">Chairman</th>
                <th className="py-3 px-2 font-semibold text-center">Proprietress</th>
                <th className="py-3 px-2 font-semibold text-center">Executive Dir</th>
                <th className="py-3 px-2 font-semibold text-center">HOS</th>
                <th className="py-3 px-2 font-semibold text-center">HODs</th>
                <th className="py-3 px-2 font-semibold text-center">Fleet Data (Dual)</th>
                <th className="py-3 px-2 font-semibold text-center">Admin Officer</th>
                <th className="py-3 px-2 font-semibold text-center">Fleet Coord</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {permissionsMatrix.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{item.module}</td>
                  <td className="py-3 px-2 text-center">
                    {item.chairman ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.proprietress ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.director ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.hos ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.hod ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.fleetData ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.admin ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="py-3 px-2 text-center">
                    {item.fleetCoord ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <Lock className="w-3.5 h-3.5 text-slate-300 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Project & Source Code Export */}
      <div id="code-export-section" className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                Full Project Source Code Export & Backup
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Export the complete, production-ready codebase including all React components, Express backend APIs, schemas, and assets.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1.5 font-mono">
              <Code className="w-3.5 h-3.5" />
              <span>Full-Stack Applet</span>
            </span>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* ZIP Download Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition-all flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileArchive className="w-5 h-5 text-indigo-600" />
                    <span className="text-sm font-bold text-slate-900">Source Code (ZIP Archive)</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">.ZIP · ~5.4 MB</span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Complete project archive containing all frontend React components, Tailwind styling, server-side routes, and data stores (excluding node_modules).
                </p>
              </div>

              <button type="button" disabled aria-disabled="true" title="Disabled for security: the export bundled environment files and institutional records. Use git." className="w-full py-2.5 px-4 rounded-lg bg-indigo-600  text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 opacity-50 cursor-not-allowed">
                <span>Disabled for security: use git</span>
              </button>
            </div>

            {/* TAR.GZ Download Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition-all flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-slate-700" />
                    <span className="text-sm font-bold text-slate-900">Unix Tarball (TAR.GZ)</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">.TAR.GZ · ~5.3 MB</span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Standard compressed tarball format for Linux / macOS terminal environments, server deployments, and container staging.
                </p>
              </div>

              <button type="button" disabled aria-disabled="true" title="Disabled for security: the export bundled environment files and institutional records. Use git." className="w-full py-2.5 px-4 rounded-lg bg-slate-900  text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 opacity-50 cursor-not-allowed">
                <span>Disabled for security: use git</span>
              </button>
            </div>
          </div>

          {/* Quick Setup Instructions */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
            <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-indigo-600" />
              <span>How to Run Locally After Downloading</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-600">
              <li>Extract the archive into your preferred workspace directory.</li>
              <li>Open your terminal and run <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-slate-900 font-bold">npm install</code> (or <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-slate-900 font-bold">bun install</code>).</li>
              <li>Start the application with <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-slate-900 font-bold">npm run dev</code>. The application will start at <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300 font-mono text-slate-900 font-bold">http://localhost:3000</code>.</li>
            </ol>
            <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
              💡 Tip: In Google AI Studio Build, you can also use the native <strong>Export to GitHub</strong> option in the top toolbar to sync this repository directly to your personal GitHub account.
            </p>
          </div>
        </div>
      </div>

      {/* Advanced System & Student Database Management */}
      <div id="database-management-section" className="bg-white rounded-2xl border border-rose-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-rose-100 bg-rose-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">
                Advanced System Settings: Student Database Management
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Restricted to Admin (Ms. Damilola Sikirullahi), Executive Director (Oluwaseun Bamidele), Chairman (Mr. Ajayi J. Bamidele), and Proprietress (Mrs. Grace T. Bamidele).
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canManageStudentDatabase ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Authorized Lead</span>
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Restricted Access</span>
              </span>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4">
          {wipeSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>Operation Completed:</strong> {wipeSuccessMsg}
              </div>
            </div>
          )}

          {!canManageStudentDatabase ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-start gap-3">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-800 block mb-0.5">Authorization Required</strong>
                <span>
                  Global database reset and mock student register clearing are restricted exclusively to Ms. Damilola Sikirullahi (Admin Officer), Oluwaseun Bamidele (Executive Director), Mr. Ajayi J. Bamidele (Chairman), and Mrs. Grace T. Bamidele (Proprietress). Switch to an authorized account above to access database reset tools.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Database Status Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Records</span>
                  <span className="text-xl font-bold text-slate-900 mt-0.5 block tabular-nums">
                    {students.length}
                  </span>
                  <span className="text-[10px] text-slate-500">In student registry</span>
                </div>

                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 block">Active Enrolled</span>
                  <span className="text-xl font-bold text-emerald-900 mt-0.5 block tabular-nums">
                    {stats.activeStudentsCount}
                  </span>
                  <span className="text-[10px] text-emerald-600">Years 1–12 attending</span>
                </div>

                <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200">
                  <span className="text-[10px] uppercase font-bold text-rose-700 block">Inactive / Left School</span>
                  <span className="text-xl font-bold text-rose-900 mt-0.5 block tabular-nums">
                    {stats.inactiveStudentsCount || 0}
                  </span>
                  <span className="text-[10px] text-rose-600">Preserved in logs</span>
                </div>

                <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-200">
                  <span className="text-[10px] uppercase font-bold text-purple-700 block">Graduated Alumni</span>
                  <span className="text-xl font-bold text-purple-900 mt-0.5 block tabular-nums">
                    {stats.graduatedStudentsCount}
                  </span>
                  <span className="text-[10px] text-purple-600">Year 12 Class of 2026</span>
                </div>
              </div>

              {/* Apex Executive Master Data Purge Console Link */}
              <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-rose-950 text-white rounded-xl border border-rose-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      Apex Executive: Master Data Purge Console & Double-Confirmation Matrix
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-black rounded uppercase tracking-wider bg-rose-600 text-white">
                      Strict 2-Click Purge
                    </span>
                  </div>
                  <p className="text-xs text-rose-100/90 max-w-2xl leading-relaxed">
                    Access the universal target router to purge fake healing bay records, clear legacy mock HOD reports, reset admin audit logs, or execute a global institutional database reset.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('master-purge')}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 active:scale-95 transition-all shadow-md flex items-center gap-2 cursor-pointer shrink-0 border border-rose-400/40"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Open Master Purge Console</span>
                </button>
              </div>

              {/* Action Box 1: Wipe Dummy Leadership Profiles */}
              <div className="p-4 bg-rose-50/40 rounded-xl border border-rose-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      Reset Database / Delete Dummy Leadership Profiles
                    </span>
                    {directoryCredentials.length === 0 ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Pristine Directory Ready (0 Dummy Profiles)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-900 border border-amber-300">
                        {directoryCredentials.length} Test Leadership Profiles Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                    Wipe the 11 test/dummy leadership profiles from the system directory. When deleted, all demo leadership accounts are flushed from login menus so you can provision your authentic administrative team. You can restore the 11 template profiles at any time.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {directoryCredentials.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setIsWipeProfilesModalOpen(true)}
                      className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-sm flex items-center gap-2 cursor-pointer ring-1 ring-rose-500/40"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Reset Database / Delete Dummy Data</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={restoreDummyProfiles}
                      className="px-3.5 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                      <span>Restore 11 Test Profiles</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Action Box 2: Staff Roster Management & Real Bulk CSV/Excel Import */}
              <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      Staff Register & Payroll Roster Management
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-100 text-indigo-900 border border-indigo-300">
                      {staff.length} Staff Records
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                    Import your authentic school personnel and teachers via Bulk CSV/Excel file parser, attach report forms (appraisals, lesson evaluations) to staff profiles, or clear dummy staff records.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setActiveTab('staff')}
                    className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Database className="w-4 h-4" />
                    <span>Open Staff Directory & Bulk Import</span>
                  </button>

                  {staff.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setIsWipeStaffModalOpen(true)}
                      className="px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Wipe Staff Data</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={restoreMockStaff}
                      className="px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                      <span>Restore Template Staff</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Action Box 3: Student Register Reset */}
              <div className="p-4 bg-rose-50/30 rounded-xl border border-rose-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      Global Database Reset: Wipe Mock Student Register
                    </span>
                    {students.length === 0 ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Pristine Database Ready (0 Records)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-900 border border-amber-300">
                        {students.length} Test Records Loaded
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                    Completely flush out all test and demo student records from the database. This leaves a clean, empty database ready for the real official school admissions and class registers to be entered by the administrative officer or executive director.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {students.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setIsWipeModalOpen(true)}
                      className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-sm flex items-center gap-2 cursor-pointer ring-1 ring-rose-500/40"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Wipe Mock Student Records</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEnrollModalOpen(true);
                          setActiveTab('students');
                        }}
                        className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>+ Enroll First Official Student</span>
                      </button>

                      <button
                        type="button"
                        onClick={restoreMockStudents}
                        className="px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Restore sample test student records"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                        <span>Restore Test Data</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Wiping Mock Student Records */}
      {isWipeModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setIsWipeModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-rose-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Wipe Mock Student Records?
                  </h3>
                  <p className="text-xs text-rose-700 font-medium">
                    Irreversible Global Database Reset
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsWipeModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                <strong className="block mb-1 font-bold">Action Warning:</strong>
                This action will completely flush out all <strong>{students.length} test student records</strong> from the system register.
                The student roster will become completely clean and empty (0 records), leaving the system ready for real school enrollment by Ms. Damilola Sikirullahi (Admin Officer) or the Executive Directorate.
              </div>

              <p>
                Authorized by: <strong className="text-slate-900">{currentUser.name}</strong> ({currentUser.role}). This action will be permanently recorded in the institutional audit log.
              </p>

              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Type <span className="text-rose-600 font-mono font-bold">WIPE</span> below to confirm:
                </label>
                <input
                  type="text"
                  value={wipeConfirmText}
                  onChange={(e) => setWipeConfirmText(e.target.value)}
                  placeholder="Type WIPE"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-mono focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsWipeModalOpen(false);
                  setWipeConfirmText('');
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmWipe}
                disabled={wipeConfirmText.trim().toUpperCase() !== 'WIPE'}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm & Wipe Student Database</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Wiping Staff Records */}
      {isWipeStaffModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setIsWipeStaffModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-rose-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Wipe Staff Roster Data?
                  </h3>
                  <p className="text-xs text-rose-700 font-medium">
                    Personnel Directory Flush
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsWipeStaffModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                <strong className="block mb-1 font-bold">Action Warning:</strong>
                This action will completely flush out all <strong>{staff.length} staff personnel records</strong> from the directory and payroll roster.
                The roster will be reset to 0 records, ready for your authentic staff Excel / CSV import.
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Type <span className="text-rose-600 font-mono font-bold">WIPE</span> below to confirm:
                </label>
                <input
                  type="text"
                  value={wipeStaffConfirmText}
                  onChange={(e) => setWipeStaffConfirmText(e.target.value)}
                  placeholder="Type WIPE"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-mono focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsWipeStaffModalOpen(false);
                  setWipeStaffConfirmText('');
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmWipeStaff}
                disabled={wipeStaffConfirmText.trim().toUpperCase() !== 'WIPE'}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm & Wipe Staff Roster</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Wiping Leadership Profiles */}
      {isWipeProfilesModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-100"
          onClick={() => setIsWipeProfilesModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3 border-b border-rose-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Wipe Test Leadership Profiles?
                  </h3>
                  <p className="text-xs text-rose-700 font-medium">
                    Institutional Leadership Directory Reset
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsWipeProfilesModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                <strong className="block mb-1 font-bold">Action Warning:</strong>
                This action will delete all <strong>{directoryCredentials.length} test leadership profiles</strong> from the directory so you can provision your authentic administrative team. You can restore them anytime.
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Type <span className="text-rose-600 font-mono font-bold">WIPE</span> below to confirm:
                </label>
                <input
                  type="text"
                  value={wipeProfilesConfirmText}
                  onChange={(e) => setWipeProfilesConfirmText(e.target.value)}
                  placeholder="Type WIPE"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-mono focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsWipeProfilesModalOpen(false);
                  setWipeProfilesConfirmText('');
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmWipeProfiles}
                disabled={wipeProfilesConfirmText.trim().toUpperCase() !== 'WIPE'}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm & Wipe Profiles</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Staff Credential Self-Service Modal */}
      <ChangePassword
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
};
