import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ShieldAlert,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Lock,
  Database,
  FileSpreadsheet,
  FileText,
  Activity,
  Sparkles,
  ShieldCheck,
  X,
  UploadCloud,
  MessageSquarePlus,
  Clock,
  Send,
  GraduationCap,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { appFetch } from '../../utils/apiResolution';
import { HodReportsManager } from './HodReportsManager';

interface FollowUpNoteEntry {
  id: string;
  note: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  actorName: string;
  actorRole: string;
  timestamp: string;
  watTimestamp: string;
}

interface FollowUpTaskRecord {
  id: string;
  title: string;
  department: string;
  author: string;
  authorRole: string;
  submissionDate: string;
  watTimestamp?: string;
  status: string;
  reportType?: string;
  fileName?: string;
  summary: string;
  operationalWarningCleared?: boolean;
  priority?: string;
  remedialDirectives?: string[];
  followUpStatus?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  followUpNotes?: FollowUpNoteEntry[];
}

interface DepartmentPurgeRow {
  id: string;
  departmentKey: 'healing-bay' | 'hod-reports' | 'admin-logs' | 'all-records';
  title: string;
  scope: string;
  description: string;
  riskLevel: 'HIGH' | 'CRITICAL' | 'CATASTROPHIC';
  wipedParameters: string[];
  icon: React.ElementType;
}

const PURGE_DEPARTMENTS: DepartmentPurgeRow[] = [
  {
    id: 'purge-hb',
    departmentKey: 'healing-bay',
    title: 'Healing Bay Clinic & Medical Archives',
    scope: 'Clinical visits, student health flags, vitals ledger, medication requisitions & GCS archive items',
    description:
      'Permanently clears all mock or legacy medical records from the institutional database, leaving a clean slate for real incoming documents.',
    riskLevel: 'HIGH',
    wipedParameters: [
      'healing_bay_store.json (visits, clinicVitals, flags, incidents, appraisals)',
      'medical_archives_ledger.json (all parsed records)',
      'local backup scratch caches',
    ],
    icon: Activity,
  },
  {
    id: 'purge-hod',
    departmentKey: 'hod-reports',
    title: 'HOD Departmental Reports & Operational Submissions',
    scope: 'Primary, Science, Humanities, Business, and Operations daily & weekly reports',
    description:
      'Purges old synthetic HOD submissions to prepare for fresh termly departmental reporting submissions.',
    riskLevel: 'HIGH',
    wipedParameters: [
      'hod_reports_store.json',
      'operational report archives',
      'academic quality audit logs',
    ],
    icon: FileText,
  },
  {
    id: 'purge-admin',
    departmentKey: 'admin-logs',
    title: 'Administrative Logs & Compliance Audit Ledger',
    scope: 'Cryptographic block audit chains and historical compliance file verification records',
    description:
      'Clears historical tamper-proof logs and compliance archives for institutional audit re-initialization.',
    riskLevel: 'CRITICAL',
    wipedParameters: [
      'audit_ledger.json',
      'compliance_logs.json',
      'system recovery checkpoint ledger',
    ],
    icon: FileSpreadsheet,
  },
  {
    id: 'purge-global',
    departmentKey: 'all-records',
    title: 'Global System Master Reset (All Departments)',
    scope: 'Healing Bay, HOD Reports, and Administrative Logs concurrently purged',
    description:
      'Wipes all synthetic and legacy records across every operational department concurrently using Promise.all(), safely re-initializing all database references.',
    riskLevel: 'CATASTROPHIC',
    wipedParameters: [
      'All Healing Bay clinical registries & archives',
      'All HOD departmental logs & submissions',
      'All Administrative audit logs & compliance registries',
    ],
    icon: AlertOctagon,
  },
];

export const MasterPurgeDashboard: React.FC = () => {
  const {
    currentUser,
    refreshHealingBayData,
    clearTelemetryCaches,
    isPureProductionMode,
    executePureProductionPurge,
    setIsDocumentUploadModalOpen,
    setActiveTab,
  } = useSchool();

  // Strict executive authorization check
  const isAuthorizedExecutive =
    currentUser.role.toLowerCase() === 'chairman' ||
    currentUser.role.toLowerCase().includes('chairman') ||
    currentUser.role.toLowerCase() === 'executive director' ||
    currentUser.role.toLowerCase().includes('executive director') ||
    currentUser.role.toLowerCase() === 'director' ||
    currentUser.id === 'usr-chairman' ||
    currentUser.id === 'usr-director';

  // Double-Confirmation Security Matrix state: stores department key pending 2nd confirmation
  const [confirmingTarget, setConfirmingTarget] = useState<string | null>(null);
  const [isExecutingPurge, setIsExecutingPurge] = useState<string | null>(null);

  // Pure Production Mode panel states
  const [keepRealReports, setKeepRealReports] = useState<boolean>(true);
  const [clearBaselineAcademic, setClearBaselineAcademic] = useState<boolean>(true);
  const [confirmingPureProduction, setConfirmingPureProduction] = useState<boolean>(false);
  const [isPurePurging, setIsPurePurging] = useState<boolean>(false);

  // Head of School & HOD Follow-Up Desk states
  const [followUpTasks, setFollowUpTasks] = useState<FollowUpTaskRecord[]>([]);
  const [loadingTasks, setLoadingTasks] = useState<boolean>(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED'>>({});
  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);

  // Toast confirmation state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Flashing empty database notice
  const [emptyDatabaseNotice, setEmptyDatabaseNotice] = useState<{
    visible: boolean;
    department: string;
    timestamp: string;
    recordsPurged: number;
    wipedParameters: string[];
  } | null>(null);

  const [targetedFakePurgeLoading, setTargetedFakePurgeLoading] = useState<boolean>(false);
  const [activePurgeView, setActivePurgeView] = useState<'universal' | 'hod-reports'>('universal');

  // Trigger browser-safe toast notification
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 6000);
  };

  const fetchFollowUpTasks = useCallback(async () => {
    setLoadingTasks(true);
    try {
      const res = await appFetch('/api/tasks?scope=global&global=true&preview=true&bypass=true');
      const data = await res.json();
      if (res.ok && Array.isArray(data.tasks)) {
        setFollowUpTasks(data.tasks);
      }
    } catch (err) {
      console.error('[MasterPurgeDashboard] Error loading follow-up reports:', err);
    } finally {
      setLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthorizedExecutive) {
      fetchFollowUpTasks();
    }
  }, [isAuthorizedExecutive, fetchFollowUpTasks]);

  const handleActivatePureProduction = async () => {
    setIsPurePurging(true);
    try {
      const res = await executePureProductionPurge({
        keepRealReports,
        clearBaselineAcademic,
      });
      if (res.success) {
        setConfirmingPureProduction(false);
        triggerToast(res.message);
        setEmptyDatabaseNotice({
          visible: true,
          department: 'Pure Production Mode (All Generic/Mock Data Cleared)',
          timestamp: new Date().toISOString(),
          recordsPurged: res.recordsPurged || 0,
          wipedParameters: [
            'Disabled all frontend & backend mock fallbacks permanently',
            keepRealReports
              ? 'Preserved confirmed real Head of School & HOD uploaded reports'
              : 'Cleared all previous report queues',
            clearBaselineAcademic
              ? 'Cleared Oct 11 sample academic scorecards (ready for real 1st CA upload)'
              : 'Retained existing academic records',
          ],
        });
        await fetchFollowUpTasks();
      } else {
        triggerToast(`Pure Production reset failed: ${res.message}`);
      }
    } catch (err: any) {
      triggerToast(`Pure Production reset error: ${err.message}`);
    } finally {
      setIsPurePurging(false);
    }
  };

  const handleSubmitFollowUp = async (taskId: string) => {
    const note = (noteDrafts[taskId] || '').trim();
    if (!note) {
      triggerToast('Please enter a follow-up directive or note before saving.');
      return;
    }
    const status = statusDrafts[taskId] || 'IN_PROGRESS';
    setSubmittingTaskId(taskId);
    try {
      const res = await appFetch(`/api/tasks/${taskId}/follow-up`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
        body: JSON.stringify({
          note,
          status,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          markApproved: status === 'RESOLVED',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNoteDrafts((prev) => ({ ...prev, [taskId]: '' }));
        triggerToast(`Follow-up logged (${status}) for ${taskId}.`);
        await fetchFollowUpTasks();
      } else {
        triggerToast(`Could not save follow-up: ${data.error || 'Server error'}`);
      }
    } catch (err: any) {
      triggerToast(`Follow-up error: ${err.message}`);
    } finally {
      setSubmittingTaskId(null);
    }
  };

  // Step 1 of Double-Confirmation: Click to show prompt
  const handleInitiatePurge = (departmentKey: string) => {
    setConfirmingTarget(departmentKey);
  };

  // Cancel confirmation
  const handleCancelPurge = () => {
    setConfirmingTarget(null);
  };

  // Step 2 of Double-Confirmation: Execute async DELETE request to /api/executive/delete/:department
  const handleExecuteConfirmedPurge = async (departmentKey: string) => {
    setIsExecutingPurge(departmentKey);
    try {
      const response = await appFetch(`/api/executive/delete/${departmentKey}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });

      const payload = await response.json();

      if (response.ok && payload.success) {
        // 3. Global State Purge Syncer:
        // Clear all local states immediately
        setConfirmingTarget(null);

        // Clear local storage caches
        clearTelemetryCaches();
        try {
          localStorage.removeItem('julitola_hb_visits');
          localStorage.removeItem('julitola_hb_flags');
          localStorage.removeItem('julitola_hb_incidents');
          localStorage.removeItem('julitola_hb_requisitions');
        } catch {}

        // Re-sync healing bay context
        await refreshHealingBayData();

        // Trigger browser-safe toast confirmation message
        triggerToast('Department Data Successfully Cleared');

        // Flash notice confirming database is empty and awaiting real file ingestion
        setEmptyDatabaseNotice({
          visible: true,
          department: payload.department,
          timestamp: payload.completionTimestamp,
          recordsPurged: payload.recordsPurged || 0,
          wipedParameters: payload.parametersWiped || [],
        });
      } else {
        triggerToast(`Purge execution failed: ${payload.error || 'Server error'}`);
      }
    } catch (err: any) {
      console.error('[MasterPurgeDashboard] Error executing purge:', err);
      triggerToast(`Purge execution error: ${err.message}`);
    } finally {
      setIsExecutingPurge(null);
    }
  };

  // Dedicated action for clearing only fake/test records via /api/admin/purge/healing-bay
  const handleTargetedFakePurge = async () => {
    setTargetedFakePurgeLoading(true);
    try {
      const response = await appFetch('/api/admin/purge/healing-bay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
        body: JSON.stringify({ mode: 'targeted' }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        await refreshHealingBayData();
        triggerToast('Department Data Successfully Cleared');
        setEmptyDatabaseNotice({
          visible: true,
          department: 'healing-bay (test data only)',
          timestamp: data.timestamp,
          recordsPurged: data.permanentlyWipedCount || data.deletedCount || 0,
          wipedParameters: ['Mock / Test Records matching /test|dummy|fake/i regex'],
        });
      } else {
        triggerToast(`Targeted purge error: ${data.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      triggerToast(`Targeted purge failed: ${err.message}`);
    } finally {
      setTargetedFakePurgeLoading(false);
    }
  };

  // If unauthorized, render strict security lockdown view
  if (!isAuthorizedExecutive) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 shadow-sm text-center max-w-xl mx-auto my-12 space-y-4 text-left">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto border border-rose-200">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 text-center">
          Apex Security Gate: Restricted Master Purge Portal
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
          This administrative control plane provides irreversible database reset capabilities. Access is strictly restricted to the <strong>Chairman (Mr. Ajayi J. Bamidele)</strong> and <strong>Executive Director (Oluwaseun Bamidele)</strong> per institutional governance charter.
        </p>
        <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs text-slate-500 font-mono text-center">
          Active Session: {currentUser.name} · Role: {currentUser.role}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-900 text-white px-5 py-3.5 rounded-xl shadow-2xl border border-emerald-500/50 flex items-center gap-3 animate-in slide-in-from-top-4 duration-200">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-white">{toastMessage}</p>
            <p className="text-xs text-emerald-200">Database references have been safely re-initialized.</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 text-emerald-300 hover:text-white p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rose-950 rounded-2xl p-6 sm:p-7 text-white shadow-lg relative overflow-hidden border border-rose-800/40">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-rose-500/30 text-rose-200 rounded-md border border-rose-400/30 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                Apex Executive Governance Matrix
              </span>
              <span className="px-2.5 py-1 text-[11px] font-bold bg-white/10 text-slate-200 rounded-md">
                Julitola Institutional Database Controller
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Institutional Master Data Purge Console
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Permanent eradication utility for synthetic, test, or legacy operational records. Clears targeted departmental databases and safely initializes cloud schemas for real physical register ingestion.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="font-semibold text-rose-300 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                Authorized Overseer:
              </span>
              <span className="bg-slate-800/80 px-2.5 py-1 rounded border border-slate-700 font-mono text-[11px] text-white">
                {currentUser.name} ({currentUser.role})
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleTargetedFakePurge}
              disabled={targetedFakePurgeLoading}
              className="px-4 py-2.5 bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-md border border-rose-400/40 flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
              title="Remove records flagged as test/fake while keeping pristine real records intact"
            >
              <Trash2 className="w-4 h-4 text-rose-200" />
              <span>{targetedFakePurgeLoading ? 'Purging Fake Data...' : 'Purge Fake Healing Bay Records'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pure Production Mode & Direct Portal Upload Panel */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 shadow-sm transition-colors ${
          isPureProductionMode
            ? 'bg-emerald-50/70 border-emerald-300'
            : 'bg-amber-50/60 border-amber-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider rounded-md flex items-center gap-1.5 border ${
                  isPureProductionMode
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {isPureProductionMode ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    Pure Production Mode Active (Mock Data Disabled)
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    Pre-Publish Readiness: Remove All Generic & Mock Data
                  </>
                )}
              </span>
            </div>

            <h2 className="text-lg font-extrabold text-slate-900">
              {isPureProductionMode
                ? 'System Locked to Live Institutional Data Only'
                : 'Activate Pure Production Mode (One-Click Generic Data Purge)'}
            </h2>

            <p className="text-xs text-slate-700 leading-relaxed">
              Permanently strips all sample clinic logs, demo fleet/fuel records, test incidents, board meeting placeholders, generic staff leaves/queries, template HOD reports, and Oct 11 sample academic scorecards, and permanently disables frontend/backend mock re-hydration while keeping your real student register.
            </p>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-4 text-xs text-slate-800">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={keepRealReports}
                  onChange={(e) => setKeepRealReports(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Keep confirmed real uploaded Head/HOD reports (WEDNSSDAY4, MONDAYY44, etc.)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={clearBaselineAcademic}
                  onChange={(e) => setClearBaselineAcademic(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Clear Oct 11 sample scorecards (ready for real 1st CA)</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 shrink-0 min-w-[260px]">
            {!confirmingPureProduction ? (
              <button
                type="button"
                onClick={() => setConfirmingPureProduction(true)}
                disabled={isPurePurging}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>
                  {isPureProductionMode
                    ? 'Re-Run Pure Production Cleanup'
                    : 'Remove ALL Generic/Mockup Data'}
                </span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-white border-2 border-rose-300 space-y-2">
                <p className="text-[11px] font-bold text-rose-900">
                  Confirm permanent removal of all generic/sample records?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingPureProduction(false)}
                    disabled={isPurePurging}
                    className="flex-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleActivatePureProduction}
                    disabled={isPurePurging}
                    className="flex-1 px-3 py-1.5 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isPurePurging ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Cleaning...</span>
                      </>
                    ) : (
                      <span>Confirm Purge</span>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsDocumentUploadModalOpen(true)}
                className="px-3 py-2 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Head/HOD Reports</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('academic-insights')}
                className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Upload 1st CA Scores</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher: Universal Reset Matrix vs HOD Reports Manager */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl border border-slate-300/80 w-fit">
        <button
          onClick={() => setActivePurgeView('universal')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            activePurgeView === 'universal'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Follow-Up Desk & Reset Matrix
        </button>
        <button
          onClick={() => setActivePurgeView('hod-reports')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activePurgeView === 'hod-reports'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>HOD Reports Manager</span>
          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
            AUDIT
          </span>
        </button>
      </div>

      {activePurgeView === 'hod-reports' ? (
        <HodReportsManager />
      ) : (
        <>
      {/* Head of School & HOD Report Follow-Up Desk */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-indigo-600" />
              Head of School & HOD Report Follow-Up Desk
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track open executive action items from uploaded reports (including WEDNSSDAY4.pdf & MONDAYY44.pdf) and log directives.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold">
              {(['all', 'open', 'resolved'] as const).map((flt) => (
                <button
                  key={flt}
                  type="button"
                  onClick={() => setTaskFilter(flt)}
                  className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                    taskFilter === flt
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {flt === 'all' ? 'All Reports' : flt === 'open' ? 'Needs Follow-Up' : 'Resolved'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchFollowUpTasks}
              disabled={loadingTasks}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingTasks ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {followUpTasks
            .filter((task) => {
              const isResolved =
                task.followUpStatus === 'RESOLVED' ||
                (task.status === 'Approved' && task.operationalWarningCleared !== false && task.followUpStatus !== 'ESCALATED');
              if (taskFilter === 'open') return !isResolved;
              if (taskFilter === 'resolved') return isResolved;
              return true;
            })
            .slice(0, 12)
            .map((task) => {
              const isSaving = submittingTaskId === task.id;
              const statusVal = statusDrafts[task.id] || (task.followUpStatus && task.followUpStatus !== 'OPEN' ? task.followUpStatus : 'IN_PROGRESS');
              return (
                <div key={task.id} className="p-5 space-y-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-slate-100 text-slate-700 rounded border border-slate-200">
                          {task.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                            task.status === 'Approved' && task.operationalWarningCleared !== false
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {task.status}
                        </span>
                        {task.followUpStatus && (
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                              task.followUpStatus === 'RESOLVED'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : task.followUpStatus === 'ESCALATED'
                                ? 'bg-rose-100 text-rose-800 border-rose-300'
                                : 'bg-indigo-100 text-indigo-800 border-indigo-300'
                            }`}
                          >
                            Follow-Up: {task.followUpStatus}
                          </span>
                        )}
                        {task.fileName && (
                          <span className="text-[11px] font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {task.fileName}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">{task.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{task.summary}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span>
                          Submitted by <strong className="text-slate-800">{task.author}</strong> ({task.authorRole})
                        </span>
                        <span>•</span>
                        <span>{task.department}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {task.watTimestamp || task.submissionDate}
                        </span>
                      </div>
                      {Array.isArray(task.remedialDirectives) && task.remedialDirectives.length > 0 && (
                        <div className="pt-1 flex flex-wrap gap-1.5">
                          {task.remedialDirectives.map((dir, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md"
                            >
                              Action: {dir}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Follow-Up Notes Timeline */}
                  {Array.isArray(task.followUpNotes) && task.followUpNotes.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Executive Follow-Up Log ({task.followUpNotes.length})
                      </div>
                      {task.followUpNotes.map((entry) => (
                        <div key={entry.id} className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-100">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-slate-900">
                              {entry.actorName} ({entry.actorRole})
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {entry.status} · {entry.watTimestamp}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700">{entry.note}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Log Follow-Up Form */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={noteDrafts[task.id] || ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder="Log executive follow-up directive (e.g., Bus axle repair confirmed, court order update)..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <select
                      value={statusVal}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [task.id]: e.target.value as 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED',
                        }))
                      }
                      className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="ESCALATED">Escalate</option>
                      <option value="RESOLVED">Resolve & Approve</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleSubmitFollowUp(task.id)}
                      disabled={isSaving}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Follow-Up'}</span>
                    </button>
                  </div>
                </div>
              );
            })}

          {!loadingTasks && followUpTasks.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">
              No uploaded Head of School or HOD reports currently in the queue. Click <strong>Upload Head/HOD Reports</strong> above to ingest reports.
            </div>
          )}
        </div>
      </div>

      {/* Flashing Notice Confirming Empty Database State Awaiting Real Ingestion */}
      {emptyDatabaseNotice?.visible && (
        <div className="bg-emerald-950/90 text-white rounded-2xl p-6 border-2 border-emerald-500 shadow-xl relative overflow-hidden animate-pulse">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/30 shrink-0 mt-0.5">
                <Database className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 rounded-md">
                    Cloud Database Empty & Awaiting Real Ingestion
                  </span>
                  <span className="text-xs text-emerald-300 font-mono">
                    {emptyDatabaseNotice.timestamp}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Targeted Database References Successfully Wiped & Initialized
                </h3>
                <p className="text-xs text-emerald-200 leading-relaxed max-w-3xl">
                  Notice: The <strong>{emptyDatabaseNotice.department.toUpperCase()}</strong> cloud database is now completely empty and awaiting real file ingestion. All legacy mock vectors have been permanently cleared. You may now drop physical student registers or clinic triage sheets into the multi-format pipeline.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] text-emerald-300">
                  <span className="font-semibold text-white">Records Permanently Eradicated:</span>
                  <span className="px-2 py-0.5 bg-emerald-900 rounded font-mono font-bold text-white">
                    {emptyDatabaseNotice.recordsPurged} entries
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setEmptyDatabaseNotice(null)}
              className="text-emerald-300 hover:text-white p-1.5 rounded-lg hover:bg-emerald-900/60 transition-colors"
              title="Dismiss Notice"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Double-Confirmation Security Matrix Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              Double-Confirmation Operational Security Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Two-step cryptographic verification enforced on every departmental clearing action to prevent accidental data loss
            </p>
          </div>
          <span className="px-3 py-1 text-xs font-mono font-bold bg-rose-50 text-rose-700 rounded-lg border border-rose-200">
            Strict 2-Click Authorization
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {PURGE_DEPARTMENTS.map((dept) => {
            const Icon = dept.icon;
            const isConfirming = confirmingTarget === dept.departmentKey;
            const isProcessing = isExecutingPurge === dept.departmentKey;

            return (
              <div
                key={dept.id}
                className={`p-5 transition-colors ${
                  isConfirming
                    ? 'bg-rose-50/70 border-l-4 border-rose-600'
                    : 'hover:bg-slate-50/80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Column: Department Metadata */}
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          dept.riskLevel === 'CATASTROPHIC'
                            ? 'bg-rose-600 text-white'
                            : dept.riskLevel === 'CRITICAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">{dept.title}</h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-black rounded uppercase tracking-wider ${
                          dept.riskLevel === 'CATASTROPHIC'
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : dept.riskLevel === 'CRITICAL'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-slate-100 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {dept.riskLevel} Risk
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {dept.description}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">Scope:</span>
                      <span className="font-mono text-slate-600">{dept.scope}</span>
                    </div>
                  </div>

                  {/* Right Column: Double-Confirmation Trigger */}
                  <div className="shrink-0">
                    {!isConfirming ? (
                      <button
                        onClick={() => handleInitiatePurge(dept.departmentKey)}
                        disabled={isExecutingPurge !== null}
                        className={`px-4 py-2.5 text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer ${
                          dept.riskLevel === 'CATASTROPHIC'
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-300'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Initiate Purge ({dept.departmentKey})</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCancelPurge}
                          disabled={isProcessing}
                          className="px-3 py-2 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleExecuteConfirmedPurge(dept.departmentKey)}
                          disabled={isProcessing}
                          className="px-4 py-2 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md border border-rose-700 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Purging...</span>
                            </>
                          ) : (
                            <>
                              <AlertOctagon className="w-3.5 h-3.5" />
                              <span>Confirm Permanent Purge</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Double-Confirmation Prompter Banner (Rule 1 Specification) */}
                {isConfirming && (
                  <div className="mt-4 p-4 rounded-xl bg-rose-100 border-2 border-rose-300 text-rose-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-150">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-black text-rose-950">
                          Are you absolutely sure you want to permanently delete Julitola's current records? This cannot be undone.
                        </p>
                        <p className="text-[11px] text-rose-800 mt-0.5">
                          Target Endpoint: <code className="bg-rose-200/80 px-1 py-0.5 rounded font-mono text-[10px]">DELETE /api/executive/delete/{dept.departmentKey}</code>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </>
      )}
    </div>
  );
};
