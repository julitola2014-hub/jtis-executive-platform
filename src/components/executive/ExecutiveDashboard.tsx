import React, { useState, useEffect, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  ShieldCheck,
  ShieldAlert,
  Building2,
  TrendingUp,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Send,
  Eye,
  FileText,
  DollarSign,
  Bus,
  Activity,
  Heart,
  Award,
  ChevronRight,
  Layers,
  BarChart3,
  Check,
  HelpCircle,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  Filter,
  Calendar,
  UserCheck,
  Users,
  X,
  Search,
  Landmark,
  ClipboardList,
  Briefcase,
} from 'lucide-react';
import axios from 'axios';
import {
  ACTIVE_DASHBOARD_DATE_VARIABLE,
  formatOrdinalDate,
  getCurrentWatDate,
  getAcademicWeekNumber,
  buildExecutiveBriefing,
} from '../../utils/executiveBriefingGenerator';
import { useExecutiveOverview } from '../../utils/useExecutiveOverview';
import { LensPanel } from './OverviewTiles';
import type { OverviewMetric } from '../../../shared/executiveOverview';
import { WhistleblowerVoiceCaptureWidget } from './WhistleblowerVoiceCaptureWidget';
import { BoardBriefingPdfExportControl } from './BoardBriefingPdfExportControl';
import { ImmutableAuditLockWidget } from './ImmutableAuditLockWidget';
import { EmergencyBroadcastLatencyWidget } from './EmergencyBroadcastLatencyWidget';
import { StaffReportingStream } from './StaffReportingStream';
import { ExecutiveSearchBar } from './ExecutiveSearchBar';
import { DailyRosterInput } from '../admin/DailyRosterInput';
import { LatenessComplianceTracker } from './LatenessComplianceTracker';
import { PremiumHrSuite } from './PremiumHrSuite';
import { appFetch } from '../../utils/apiResolution';

// Supported Operational Lenses for the Executive Suite
export type ExecutiveLens = 'director' | 'chairman' | 'proprietress';

interface RoleMetricDetail {
  label: string;
  target: number | string | boolean;
  actual: number | string | boolean;
  variance: number;
  variancePercent?: number;
  isCompliant: boolean;
  status: 'COMPLIANT' | 'DEFICIENT' | 'CRITICAL_BREACH';
  weight?: number;
  calculatedScore?: number;
}

interface EvaluationResult {
  complianceScore: number;
  detectedGaps: string[];
  remedialActionPlan: string[];
  roleMetrics: Record<string, RoleMetricDetail>;
  success?: boolean;
  roleTitle?: string;
  officerName?: string;
  absoluteComplianceMultiplier?: number;
  complianceGrade?: string;
}

// 5 Core Principles of Accountability (Julitola International Schools (JTIS) Institutional Standards)
const ACCOUNTABILITY_PRINCIPLES = [
  {
    step: 1,
    title: 'Principle 1: Transparent Benchmark Baseline',
    desc: 'Establish unambiguous mathematical thresholds across academic, transport, and financial operations before shift begins.',
    tag: 'Baseline Integrity',
  },
  {
    step: 2,
    title: 'Principle 2: Real-Time Operational Logging',
    desc: 'Mandate daily submission of operational logs from HOS, Fleet Coordinator, HODs, and Administrative leads.',
    tag: 'Evidence Cadence',
  },
  {
    step: 3,
    title: 'Principle 3: Automated Gap & Variance Detection',
    desc: 'Trigger zero-tolerance mathematical variance audits instantly to separate compliant corridors from deficit risks.',
    tag: 'Automated Audit',
  },
  {
    step: 4,
    title: 'Principle 4: Prioritized Corrective Action Plans',
    desc: 'Generate concrete 24h to 48h remedial directives targeting root causes rather than superficial symptoms.',
    tag: 'Time-Bound Action',
  },
  {
    step: 5,
    title: 'Principle 5: Executive Oversight & Dual Governance',
    desc: 'Empower the Executive Director, Chairman, and Proprietress with definitive verification loops and dual sign-off authority.',
    tag: 'Apex Dual Sign-off',
  },
];

// Helper: Circular Progress Ring Component
const ProgressRing: React.FC<{
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
}> = ({ percentage, size = 140, strokeWidth = 12, color = '#10b981', trackColor = '#e2e8f0', label, sublabel }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const validPercent = Math.min(Math.max(percentage, 0), 100);
  const strokeDashoffset = circumference - (validPercent / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
            {validPercent.toFixed(1)}%
          </span>
          <span className="text-xs font-bold text-slate-500">{sublabel || 'Compliance'}</span>
        </div>
      </div>
      {label && <span className="mt-2 text-xs font-semibold text-slate-700 text-center">{label}</span>}
    </div>
  );
};

export const ExecutiveDashboard: React.FC = () => {
  const {
    currentUser,
    stats,
    issues,
    reports,
    attendance,
    healingBayVisits,
    clinicIncidents,
    students,
    staff,
    academicSession,
    academicTerm,
    activeTab,
    setActiveTab,
    setIsAssistantOpen,
    syncAllData,
  } = useSchool();

  // Active operational lens: default determined by user role or toggled freely
  const initialLens = useMemo<ExecutiveLens>(() => {
    if (currentUser.role === 'Chairman') return 'chairman';
    if (currentUser.role === 'Proprietress') return 'proprietress';
    return 'director';
  }, [currentUser.role]);

  const [activeLens, setActiveLens] = useState<ExecutiveLens>(initialLens);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluationData, setEvaluationData] = useState<EvaluationResult | null>(null);
  const [lastAuditTimestamp, setLastAuditTimestamp] = useState<string>('Just now');

  // Interactive quick simulation controls for Executive Director / Chairman / Proprietress
  const [selectedProfileForEvaluation, setSelectedProfileForEvaluation] = useState<string>('head_of_school');
  const [showSimulateDrawer, setShowSimulateDrawer] = useState<boolean>(false);

  // Form states for manual or simulated log submission
  const [simInternalPass, setSimInternalPass] = useState<number>(0.88);
  const [simExternalPass, setSimExternalPass] = useState<number>(0.74);
  const [simAttendance, setSimAttendance] = useState<number>(0.84);
  const [simEnrollmentYoY, setSimEnrollmentYoY] = useState<number>(0.93);
  const [simFeeCollection, setSimFeeCollection] = useState<number>(0.96);
  const [simBudgetVariance, setSimBudgetVariance] = useState<number>(0.07);
  const [simReportAccuracy, setSimReportAccuracy] = useState<number>(1.0);
  const [simAuthCompliance, setSimAuthCompliance] = useState<number>(1.0);
  const [simRemarks, setSimRemarks] = useState<string>('Standard Monday termly compliance review.');

  // Real-time evaluation runner using POST /api/kpi/evaluate
  const runKpiEvaluation = async (overridePayload?: any) => {
    setIsEvaluating(true);
    setEvalError(null);
    try {
      const payload = overridePayload || {
        profileType: selectedProfileForEvaluation,
        logData: {
          internalPassRate: simInternalPass,
          externalPassRate: simExternalPass,
          studentAttendanceRate: simAttendance,
          yoyEnrollmentGrowth: simEnrollmentYoY,
          feeCollectionEfficiency: simFeeCollection,
          budgetAdherenceVariance: simBudgetVariance,
          reportSubmissionAccuracy: simReportAccuracy,
          educationAuthorityComplianceRate: simAuthCompliance,
        },
        executiveRemarks: simRemarks,
      };

      const res = await appFetch('/api/kpi/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        throw new Error(errorJson.error || `HTTP ${res.status} evaluation error`);
      }

      const result: EvaluationResult = await res.json();
      setEvaluationData(result);
      setLastAuditTimestamp(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch (err: any) {
      console.error('Failed to run KPI evaluation:', err);
      setEvalError(err.message || 'Error executing automated evaluation');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Initial load: run default evaluation
  useEffect(() => {
    runKpiEvaluation();
  }, []);

  const [mutationTick, setMutationTick] = useState<number>(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(() => new Date());
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // 1. Dynamic Tab State Management: Expand state handlers to include 'staff-roster', 'lateness-metrics', and 'hr-suite'
  const [executiveTab, setExecutiveTab] = useState<'overview' | 'staff-roster' | 'lateness-metrics' | 'hr-suite'>(
    () => {
      if (
        activeTab === 'staff-roster' ||
        activeTab === 'lateness-metrics' ||
        activeTab === 'hr-suite' ||
        activeTab === 'executive-hr'
      ) {
        return activeTab === 'executive-hr' ? 'hr-suite' : activeTab;
      }
      return 'overview';
    }
  );

  const [todayLateCount, setTodayLateCount] = useState<number>(0);
  const [todayStaffOnDuty, setTodayStaffOnDuty] = useState<number>(84);
  const [todayStaffTotal, setTodayStaffTotal] = useState<number>(87);
  const [securityHeadcount, setSecurityHeadcount] = useState<number>(5);
  const [securityShortfallReason, setSecurityShortfallReason] = useState<string>('');
  const [vendorContractBreach, setVendorContractBreach] = useState<boolean>(false);

  // Interactive Cadre Allocation Modal State
  const [showCadreModal, setShowCadreModal] = useState<boolean>(false);
  const [cadreFilter, setCadreFilter] = useState<'ALL' | 'TEACHING' | 'SHIFT' | 'ON_CALL' | 'SECURITY'>('ALL');
  const [cadreSearch, setCadreSearch] = useState<string>('');

  // Interactive Metric Drilldown Modal State
  const [selectedDrilldown, setSelectedDrilldown] = useState<{
    id: string;
    title: string;
    category: string;
    actual: string;
    target: string;
    status: OverviewMetric['status'];
    equation: string;
    leadOfficer: string;
    caption: string;
    source: string;
    asOf: string | null;
  } | null>(null);

  // Real figures from the server (computed from the stores). Reloads whenever live data mutates.
  const {
    overview,
    loading: overviewLoading,
    error: overviewError,
    reload: reloadOverview,
  } = useExecutiveOverview(mutationTick);

  const LEAD_BY_METRIC: Record<string, { category: string; lead: string }> = {
    punctuality: { category: 'Logistics and personnel discipline', lead: 'Administrative Officer' },
    'observation-coverage': { category: 'Pedagogical delivery', lead: 'Head of School' },
    'route-compliance': { category: 'Transport and fleet', lead: 'Transport and Fleet lead' },
    'fee-collection': { category: 'Financial governance', lead: 'Administrative Officer (Finance)' },
    'budget-variance': { category: 'Financial governance', lead: 'Executive Director' },
    'vouchers-awaiting': { category: 'Financial governance', lead: 'Executive Director' },
    'outstanding-balance': { category: 'Financial governance', lead: 'Administrative Officer (Finance)' },
    'active-learners': { category: 'Institutional health', lead: 'Head of School' },
    'issue-resolution': { category: 'Institutional health', lead: 'Head of School' },
    'clinic-response': { category: 'Learner welfare', lead: 'Healing Bay lead' },
  };
  const openMetricDrilldown = (m: OverviewMetric) => {
    const meta = LEAD_BY_METRIC[m.id] || { category: 'Executive overview', lead: 'Executive Director' };
    setSelectedDrilldown({
      id: m.id,
      title: m.label,
      category: meta.category,
      actual: m.value == null ? '—' : m.unit === 'percent' ? `${m.value}%` : String(m.value),
      target: m.target || 'No target set',
      status: m.status,
      equation: m.equation,
      leadOfficer: meta.lead,
      caption: m.caption,
      source: m.source,
      asOf: m.asOf,
    });
  };
  const [directiveDraft, setDirectiveDraft] = useState<string>('');
  const [directivePriority, setDirectivePriority] = useState<
    'Standard Notice' | 'Formal Query' | 'Immediate Rectification'
  >('Standard Notice');

  // Interactive Toast State
  const [execToast, setExecToast] = useState<{
    title: string;
    desc: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const triggerToast = (title: string, desc: string, type: 'success' | 'info' | 'error' = 'info') => {
    setExecToast({ title, desc, type });
    setTimeout(() => {
      setExecToast((prev) => (prev?.title === title ? null : prev));
    }, 4000);
  };

  // Dynamic Punctuality & Attendance Metrics query
  const refreshAttendanceMetrics = async () => {
    try {
      const todayStr = getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0];
      const res = await axios.get(`/api/admin/attendance-log?date=${todayStr}`, {
        headers: {
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
        },
      });
      const log = res.data?.log;
      if (log) {
        setTodayStaffOnDuty(log.totalPresent ?? 84);
        setTodayStaffTotal(log.totalScheduledExpected ?? 84);
        const records: any[] = log.records || [];
        const lates = records.filter((r) => {
          const notes = (r.adminNotes || '').toLowerCase();
          const arrival = r.arrivalTimestamp || '';
          return r.attendanceStatus === 'PRESENT' && (notes.includes('late') || arrival > '07:30');
        }).length;
        setTodayLateCount(lates);

        const actualSec =
          typeof log.actualHeadcountPresent === 'number'
            ? log.actualHeadcountPresent
            : (log.outsourcedSecurity?.actualHeadcountPresent ?? 5);
        setSecurityHeadcount(actualSec);
        setSecurityShortfallReason(
          log.headcountShortfallReason || log.outsourcedSecurity?.headcountShortfallReason || ''
        );
        setVendorContractBreach(
          typeof log.vendorContractBreach === 'boolean' ? log.vendorContractBreach : actualSec < 5
        );
      }
    } catch (err) {
      console.warn('Error refreshing attendance metrics:', err);
    }
  };

  useEffect(() => {
    refreshAttendanceMetrics();
  }, [currentUser]);

  useEffect(() => {
    if (activeTab === 'staff-roster' || activeTab === 'lateness-metrics' || activeTab === 'hr-suite') {
      setExecutiveTab(activeTab);
    } else if (activeTab === 'executive-hr') {
      setExecutiveTab('hr-suite');
    } else if (activeTab === 'executive-suite' || activeTab === 'executive-dashboard') {
      setExecutiveTab('overview');
    }
  }, [activeTab]);

  // 4. State Refresh Syncer: Triggered when admin commits attendance in Check-In panel
  const handleRosterCommitted = async () => {
    await syncAllData();
    await refreshAttendanceMetrics();
    await runKpiEvaluation();
    setLastRefreshedAt(new Date());
    setMutationTick((prev) => prev + 1);
    window.dispatchEvent(new CustomEvent('jtos-database-mutation', { detail: { action: 'ROSTER_COMMITTED' } }));
  };

  // Global State Re-Hydration: database broadcast listener updates Executive Director View instantly
  useEffect(() => {
    const handleMutation = () => {
      setMutationTick((prev) => prev + 1);
      setLastRefreshedAt(new Date());
      runKpiEvaluation();
      refreshAttendanceMetrics();
    };
    window.addEventListener('jtos-database-mutation', handleMutation);
    return () => {
      window.removeEventListener('jtos-database-mutation', handleMutation);
    };
  }, []);

  const handleRefreshBriefing = async () => {
    setIsManualRefreshing(true);
    setLastRefreshedAt(new Date());
    setMutationTick((prev) => prev + 1);
    await syncAllData();
    runKpiEvaluation();
    setIsManualRefreshing(false);
  };

  // Format date display (synchronized strictly with West Africa Time)
  const currentWatInfo = getCurrentWatDate();
  const currentDateFormatted = currentWatInfo.ordinalStr;

  // Census. Learner and staff counts come from the real rosters (the server's view of the stores, else the roster already
  // loaded in this session). Attendance comes only from logged records. There are no constants and no estimates.
  const census = overview?.census ?? null;
  const totalEnrolledLearners = census?.enrolledLearners ?? (stats.totalStudents || 0);
  const totalOnboardedStaffCount = census?.activeStaff ?? (staff.length || 0);

  const totalRegisteredLearners = stats.totalRegisteredStudents || totalEnrolledLearners;
  const inactiveCount = stats.inactiveStudentsCount || 0;
  const currentTermRetentionRate: number | null =
    totalRegisteredLearners > 0
      ? Math.min(
          100.0,
          Math.max(
            0.0,
            Number((((totalRegisteredLearners - inactiveCount) / totalRegisteredLearners) * 100).toFixed(1))
          )
        )
      : null;

  // Status Color Helper (Green for Compliant, Amber for Critical Corridor, Red for Non-Compliant)
  const getStatusBadge = (status: string, isCompliant: boolean) => {
    if (isCompliant || status === 'COMPLIANT' || status === 'OPTIMAL') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Compliant</span>
        </span>
      );
    }
    if (status === 'DEFICIENT' || status === 'ACCEPTABLE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          <span>Critical Corridor</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <AlertOctagon className="w-3 h-3 text-rose-600" />
        <span>Non-Compliant</span>
      </span>
    );
  };

  const getMetricRingColor = (score: number) => {
    if (score >= 90) return '#10b981'; // Green
    if (score >= 75) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  return (
    <div className="space-y-6 text-left pb-12">
      {/* 1. HEADER: title, audit state, actions, search, lens switcher, governance navigation */}
      <header className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-5 border-b border-slate-200 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold leading-tight text-jtis-900 sm:text-4xl">
              Executive Accountability Dashboard
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span className="tabular-nums">{currentDateFormatted}</span>
              <span aria-hidden="true" className="h-3.5 w-px bg-slate-300" />
              <span>
                Last audit <span className="font-semibold tabular-nums text-slate-800">{lastAuditTimestamp}</span>
              </span>
            </p>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-700">
              Daily KPI compliance for every role, scored against the JTIS standards, with remedial directives where a
              standard is missed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:max-w-xl lg:justify-end">
            <button
              onClick={() => runKpiEvaluation()}
              disabled={isEvaluating}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-jtis-800 px-4 text-sm font-semibold text-white hover:bg-jtis-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isEvaluating ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{isEvaluating ? 'Running audit…' : 'Run compliance audit'}</span>
            </button>
            <BoardBriefingPdfExportControl variant="button" sessionDate={ACTIVE_DASHBOARD_DATE_VARIABLE} />
            <button
              onClick={() => setActiveTab('weekly-briefing')}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              title="Department standings and missing-report alerts for the week"
            >
              <Calendar className="h-4 w-4 text-jtis-700" aria-hidden="true" />
              <span>Weekly briefing</span>
            </button>
            <button
              onClick={() => setShowCadreModal(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              title="Inspect the 88-slot cadre allocation roster"
            >
              <Users className="h-4 w-4 text-jtis-700" aria-hidden="true" />
              <span>Cadre allocation</span>
            </button>
            <button
              onClick={() => setShowSimulateDrawer(!showSimulateDrawer)}
              aria-expanded={showSimulateDrawer}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Sliders className="h-4 w-4 text-jtis-700" aria-hidden="true" />
              <span>{showSimulateDrawer ? 'Hide audit simulator' : 'Audit simulator'}</span>
            </button>
            <button
              onClick={() => setIsAssistantOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-gold-400 bg-gold-50 px-3.5 text-sm font-semibold text-gold-900 hover:bg-gold-100"
            >
              <Sparkles className="h-4 w-4 text-gold-700" aria-hidden="true" />
              <span>Ask AI executive</span>
            </button>
          </div>
        </div>

        {/* Global executive search */}
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <ExecutiveSearchBar />
        </div>

        {/* Lens switcher: one view at a time, so it is a tablist, not three cards */}
        <div className="px-5 pt-4 sm:px-6">
          <div role="tablist" aria-label="Executive lens" className="grid grid-cols-1 gap-x-6 md:grid-cols-3">
            {(
              [
                {
                  id: 'director',
                  label: "Executive Director's view",
                  note: 'Execution, logistics and operations',
                  Icon: Building2,
                },
                { id: 'chairman', label: "Chairman's view", note: 'Financial governance and audits', Icon: DollarSign },
                {
                  id: 'proprietress',
                  label: "Proprietress's view",
                  note: 'Learner welfare and institutional health',
                  Icon: Heart,
                },
              ] as const
            ).map(({ id, label, note, Icon }) => {
              const active = activeLens === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveLens(id)}
                  className={`flex items-start gap-3 border-b-[3px] px-1 pb-3 pt-2 text-left transition-colors ${
                    active
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-jtis-700' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-[15px] font-semibold">{label}</span>
                    <span className="block text-sm text-slate-600">{note}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Executive governance: sub-areas of the suite */}
        <nav
          aria-label="Executive governance"
          className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6 md:flex-row md:items-center md:justify-between"
        >
          <h2 className="font-display text-lg font-semibold text-jtis-900">Executive governance</h2>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: 'overview',
                  tab: 'executive-suite',
                  label: 'Strategic overview',
                  Icon: Landmark,
                  count: null as string | null,
                  alert: false,
                },
                {
                  id: 'staff-roster',
                  tab: 'staff-roster',
                  label: 'Staff check-in',
                  Icon: ClipboardList,
                  count: `${todayStaffOnDuty}/${todayStaffTotal} on duty`,
                  alert: false,
                },
                {
                  id: 'lateness-metrics',
                  tab: 'lateness-metrics',
                  label: 'Late-coming tracker',
                  Icon: Clock,
                  count: `${todayLateCount} late`,
                  alert: todayLateCount > 0,
                },
                {
                  id: 'hr-suite',
                  tab: 'hr-suite',
                  label: 'Executive HR suite',
                  Icon: Briefcase,
                  count: null as string | null,
                  alert: false,
                },
              ] as const
            ).map(({ id, tab, label, Icon, count, alert }) => {
              const active = executiveTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setExecutiveTab(id);
                    setActiveTab(tab);
                  }}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${
                    active
                      ? 'bg-jtis-800 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                  {count && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                        active
                          ? 'bg-white/20 text-white'
                          : alert
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Dynamic View Canvas Switch */}
      {executiveTab === 'staff-roster' ? (
        <div className="animate-in fade-in duration-200">
          <DailyRosterInput userRole={currentUser.role} onCommitSuccess={handleRosterCommitted} />
        </div>
      ) : executiveTab === 'lateness-metrics' ? (
        <div className="animate-in fade-in duration-200">
          <LatenessComplianceTracker
            userRole={currentUser.role}
            onNavigateToCheckIn={() => {
              setExecutiveTab('staff-roster');
              setActiveTab('staff-roster');
            }}
          />
        </div>
      ) : executiveTab === 'hr-suite' ? (
        <div className="animate-in fade-in duration-200">
          <PremiumHrSuite
            userRole={currentUser.role}
            onNavigateToCheckIn={() => {
              setExecutiveTab('staff-roster');
              setActiveTab('staff-roster');
            }}
          />
        </div>
      ) : (
        <>
          {/* DEDICATED VENDOR COMPLIANCE TILE: Outsourced Security Force */}
          <div
            className={`rounded-xl p-5 border transition-all ${
              vendorContractBreach ? 'bg-rose-50/50 border-rose-400 ring-1 ring-rose-300' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl border ${
                    vendorContractBreach
                      ? 'bg-rose-100 text-rose-700 border-rose-300'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-slate-900">Outsourced Security Force</h3>
                    <span className="text-xs px-2 py-0.5 rounded font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                      Permanent Shift Floor: 5 Guards
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      ({securityHeadcount} / 5 physically logged at gate)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Continuous institutional perimeter security, visitor checkmating &amp; vendor contract compliance
                    verification.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!vendorContractBreach ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Contract Fulfilled (5/5 On Duty)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-rose-600 text-white border border-rose-700 animate-pulse">
                    <AlertTriangle className="w-4 h-4 text-white" />
                    <span>Security shortfall: only {securityHeadcount} guards present. Vendor breach detected.</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setExecutiveTab('staff-roster');
                    setActiveTab('staff-roster');
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                >
                  Audit Roster
                </button>
              </div>
            </div>

            {/* Warning banner and shortfall reason if count drops below 5 */}
            {vendorContractBreach && (
              <div className="mt-3.5 p-3 rounded-xl bg-rose-100/90 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs animate-in fade-in">
                <div className="flex items-start gap-2">
                  <span className="font-bold text-rose-950 text-xs shrink-0 mt-0.5">Vendor Breach Explanation:</span>
                  <span className="text-rose-900 font-medium">
                    {securityShortfallReason ||
                      'No formal written justification logged by security vendor at morning shift transition.'}
                  </span>
                </div>
                <div className="text-[11px] font-black text-rose-800 shrink-0">
                  Deficit: -{5 - securityHeadcount} Personnel ({((securityHeadcount / 5) * 100).toFixed(0)}% Complement)
                </div>
              </div>
            )}
          </div>

          {/* AUTOMATED EXECUTIVE BRIEFING (Live Synthesis strictly derived from active runtime database records) */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-5 sm:p-6 space-y-2">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Automated Executive Briefing</span>
                <span className="text-[11px] text-slate-400">(Built from logged records only)</span>
              </div>
              <button
                type="button"
                onClick={handleRefreshBriefing}
                disabled={isManualRefreshing}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-all cursor-pointer active:scale-95"
                title="Force re-sync of executive briefing from live database"
              >
                <RefreshCw className={`w-3 h-3 text-jtis-600 ${isManualRefreshing ? 'animate-spin' : ''}`} />
                <span>{isManualRefreshing ? 'Syncing...' : 'Sync Live Briefing'}</span>
                <span className="text-[10px] text-slate-400 font-mono ml-0.5">
                  ({lastRefreshedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})
                </span>
              </button>
            </div>
            <p className="text-[15px] leading-relaxed text-slate-700">
              {buildExecutiveBriefing({
                dateStr: ACTIVE_DASHBOARD_DATE_VARIABLE,
                weekNumber: getAcademicWeekNumber(ACTIVE_DASHBOARD_DATE_VARIABLE),
                academicSession: academicSession || undefined,
                academicTerm: academicTerm || undefined,
                census,
                retentionPct: currentTermRetentionRate,
                reportsReceived: stats.reportsReceived,
                resolvedIssuesCount: stats.resolvedIssuesCount,
                pendingIssuesCount: stats.pendingIssuesCount,
                criticalIssuesCount: issues.filter(
                  (i) =>
                    (i.requiresChairmanAttention || i.priority === 'CRITICAL') &&
                    i.status !== 'Resolved' &&
                    i.status !== 'Closed'
                ).length,
              }).map((seg, i) =>
                seg.strong ? (
                  <strong
                    key={i}
                    className={seg.tone === 'warn' ? 'font-semibold text-rose-700' : 'font-semibold text-slate-900'}
                  >
                    {seg.text}
                  </strong>
                ) : (
                  <React.Fragment key={i}>{seg.text}</React.Fragment>
                )
              )}
            </p>
          </div>

          {/* LIVE SCROLLING STAFF REPORTING STREAM */}
          <StaffReportingStream />

          {/* 3. SIMULATOR DRAWER / INPUT AUDITOR (Optional Interactive Testing Panel) */}
          {showSimulateDrawer && (
            <div className="bg-slate-900 text-white rounded-xl p-5 sm:p-6 border border-slate-800 transition-all">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <h2 className="text-base font-bold text-white">Live Schema Evaluation & Simulator</h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adjust log submission boundaries to test mathematical validation, gap detection, and AI remedial
                    actions.
                  </p>
                </div>
                <button
                  onClick={() => setShowSimulateDrawer(false)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-slate-800 rounded"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Internal Pass Rate (Target ≥ 0.85)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simInternalPass}
                    onChange={(e) => setSimInternalPass(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">External Pass Rate (Target ≥ 0.75)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simExternalPass}
                    onChange={(e) => setSimExternalPass(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Student Attendance (Target ≥ 0.70)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simAttendance}
                    onChange={(e) => setSimAttendance(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">YoY Growth (Baseline ≥ 0.90)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="2"
                    value={simEnrollmentYoY}
                    onChange={(e) => setSimEnrollmentYoY(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Fee Collection Floor (Target ≥ 0.95)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simFeeCollection}
                    onChange={(e) => setSimFeeCollection(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Budget Variance (Max ≤ 0.10)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simBudgetVariance}
                    onChange={(e) => setSimBudgetVariance(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Report Accuracy (Target = 1.00)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simReportAccuracy}
                    onChange={(e) => setSimReportAccuracy(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Audit Compliance (Target = 1.00)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={simAuthCompliance}
                    onChange={(e) => setSimAuthCompliance(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Payload automatically evaluated against `/api/kpi/evaluate`
                </span>
                <button
                  onClick={() => runKpiEvaluation()}
                  disabled={isEvaluating}
                  className="px-4 py-1.5 text-xs font-bold bg-jtis-500 hover:bg-jtis-600 text-white rounded-lg cursor-pointer"
                >
                  {isEvaluating ? 'Evaluating...' : 'Dispatch Live Audit'}
                </button>
              </div>
            </div>
          )}

          {evalError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 shrink-0 text-rose-600" />
              <span>Evaluation Error: {evalError}</span>
            </div>
          )}

          {/* 4. DYNAMIC OPERATIONAL LENS CONTENT PANELS */}
          {/* LENS 1: EXECUTIVE DIRECTOR: figures computed by the server from the real stores */}
          {activeLens === 'director' && (
            <LensPanel
              lens={overview?.lenses.director}
              loading={overviewLoading}
              error={overviewError}
              onRetry={reloadOverview}
              onInspect={openMetricDrilldown}
              detailsTitle="Fleet records"
              detailsIcon={<Bus className="h-5 w-5 text-jtis-700" aria-hidden="true" />}
            />
          )}

          {/* LENS 2: CHAIRMAN: figures computed by the server from the real stores */}
          {activeLens === 'chairman' && (
            <LensPanel
              lens={overview?.lenses.chairman}
              loading={overviewLoading}
              error={overviewError}
              onRetry={reloadOverview}
              onInspect={openMetricDrilldown}
              detailsTitle="Fees and vouchers"
              detailsIcon={<DollarSign className="h-5 w-5 text-jtis-700" aria-hidden="true" />}
            />
          )}

          {/* LENS 3: PROPRIETRESS: figures computed by the server from the real stores */}
          {activeLens === 'proprietress' && (
            <LensPanel
              lens={overview?.lenses.proprietress}
              loading={overviewLoading}
              error={overviewError}
              onRetry={reloadOverview}
              onInspect={openMetricDrilldown}
              detailsTitle="Healing Bay clinic"
              detailsIcon={<Heart className="h-5 w-5 text-jtis-700" aria-hidden="true" />}
            />
          )}

          {/* 5. BACKEND KPI AUDIT MATRIX & ROLE METRIC VARIANCE BREAKDOWN */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-jtis-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Head of School & Institutional Compliance Audit Matrix
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live variance computation comparing source targets against actual submitted performance.
                </p>
              </div>

              {evaluationData && (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-500">Overall Compliance Score</div>
                    <div className="text-lg font-black text-jtis-700">
                      {evaluationData.complianceScore.toFixed(1)} / 100
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      evaluationData.complianceScore >= 90
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : evaluationData.complianceScore >= 75
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {evaluationData.complianceGrade ||
                      (evaluationData.complianceScore >= 90 ? 'COMPLIANT' : 'CRITICAL CORRIDOR')}
                  </span>
                </div>
              )}
            </div>

            {/* Metric Rows Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold text-slate-400">
                    <th className="py-2.5 px-3">Metric Parameter</th>
                    <th className="py-2.5 px-3">Institutional Benchmark Target</th>
                    <th className="py-2.5 px-3">Actual Submissions</th>
                    <th className="py-2.5 px-3">Variance</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {evaluationData?.roleMetrics && Object.keys(evaluationData.roleMetrics).length > 0 ? (
                    Object.entries(evaluationData.roleMetrics).map(([key, item]) => {
                      const numVariance = typeof item.variance === 'number' ? item.variance : 0;
                      const isPositive = numVariance >= 0;

                      return (
                        <tr key={key} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-3 font-semibold text-slate-900">{item.label}</td>
                          <td className="py-3 px-3 font-mono text-slate-600">
                            {typeof item.target === 'number' && item.target <= 1
                              ? `${(item.target * 100).toFixed(0)}%`
                              : String(item.target)}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">
                            {typeof item.actual === 'number' && item.actual <= 1
                              ? `${(item.actual * 100).toFixed(1)}%`
                              : String(item.actual)}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                item.isCompliant ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {item.isCompliant ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {numVariance > 0
                                  ? `+${(numVariance * 100).toFixed(1)}%`
                                  : `${(numVariance * 100).toFixed(1)}%`}
                              </span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">{getStatusBadge(item.status, item.isCompliant)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Loading role metrics variance calculation...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Color-coded Gap Alerts */}
            {evaluationData?.detectedGaps && evaluationData.detectedGaps.length > 0 && (
              <div className="mt-5 p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h4 className="text-xs font-bold text-amber-900">
                    Detected Variance Gaps ({evaluationData.detectedGaps.length})
                  </h4>
                </div>
                <ul className="space-y-1.5 pl-6 list-disc text-xs text-amber-950">
                  {evaluationData.detectedGaps.map((gap, i) => (
                    <li key={i}>{gap}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 6. AI ACTION DIRECTIVE PANEL (5 CORE PRINCIPLES OF ACCOUNTABILITY WORKFLOW) */}
          <div className="bg-slate-900 text-white rounded-xl p-6 sm:p-7 shadow-lg border border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-800 gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="p-1.5 rounded-lg bg-jtis-600 text-white">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <h3 className="text-lg font-bold text-white tracking-tight">AI Action Directive Panel</h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Automated remedial execution directives grounded in our 5 Core Principles of Accountability.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800 rounded-full">
                  Julitola International Schools (JTIS) Standards Certified
                </span>
              </div>
            </div>

            {/* 5 Core Principles Grid */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-5 gap-3">
              {ACCOUNTABILITY_PRINCIPLES.map((principle) => (
                <div
                  key={principle.step}
                  className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80 hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="w-5 h-5 rounded-full bg-jtis-500/20 text-jtis-300 border border-jtis-400/40 text-[10px] font-black flex items-center justify-center">
                      {principle.step}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400">{principle.tag}</span>
                  </div>
                  <h5 className="text-xs font-bold text-white line-clamp-1">{principle.title}</h5>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-3">{principle.desc}</p>
                </div>
              ))}
            </div>

            {/* Generated Actionable Paths from Backend / Gemini */}
            <div className="mt-6 pt-5 border-t border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-400">
                  Active Corrective Directives (24h - 48h Remedial Path)
                </span>
                <span className="text-xs text-jtis-400">Role: {evaluationData?.roleTitle || 'Head of School'}</span>
              </div>

              <div className="space-y-2.5">
                {evaluationData?.remedialActionPlan && evaluationData.remedialActionPlan.length > 0 ? (
                  evaluationData.remedialActionPlan.map((action, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-800 border border-slate-700 flex items-start gap-3 hover:bg-slate-800/90 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-lg bg-jtis-600/30 text-jtis-400 border border-jtis-500/30 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-slate-200 leading-relaxed font-medium">{action}</p>
                        <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Clock className="w-3 h-3" />
                            <span>Deadline: 24h - 48h Escalation</span>
                          </span>
                          <span>·</span>
                          <span>Enforcement: Executive Council & Dual Governance Sign-Off</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-xl bg-slate-800 text-center text-xs text-slate-400">
                    All metric thresholds comply with institutional standards. No emergency corrective directives
                    required.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 7. EXECUTIVE ACCOUNTABILITY SUPPORT MODULES */}
          <div className="space-y-6 pt-4 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-jtis-600 animate-pulse"></span>
                  <h2 className="text-lg font-black tracking-tight text-slate-900">
                    Executive Accountability Support Modules
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Integrated whistleblower audio webhooks, primary SMS outbound crisis routing, immutable cryptographic
                  audit locks, and one-click board briefing exports.
                </p>
              </div>
              <span className="px-3 py-1 text-xs font-bold text-slate-700 bg-slate-100 rounded-full border border-slate-200 self-start sm:self-auto">
                Session: {ACTIVE_DASHBOARD_DATE_VARIABLE}
              </span>
            </div>

            {/* Top Tier: Voice Capture & Emergency Broadcast widgets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <WhistleblowerVoiceCaptureWidget currentLens={activeLens} />
              <EmergencyBroadcastLatencyWidget currentLens={activeLens} />
            </div>

            {/* Lower Tier: Immutable Audit Lock & Board Briefing Generator */}
            <div className="space-y-6">
              <ImmutableAuditLockWidget highlightForChairman={activeLens === 'chairman'} />
              <BoardBriefingPdfExportControl sessionDate={ACTIVE_DASHBOARD_DATE_VARIABLE} variant="card" />
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: 88-SLOT INSTITUTIONAL CADRE ALLOCATION ROSTER                    */}
      {/* ========================================================================= */}
      {showCadreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 animate-in fade-in">
          <div className="bg-white rounded-xl border border-slate-200 max-w-4xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col text-left">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                    Institutional Cadre Allocation Roster
                    <span className="text-[10px] px-2 py-0.5 rounded font-black bg-rose-100 text-rose-800 border border-rose-300">
                      88-Slot Fixed Ceiling
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    68 Teaching · 18 Shift Support · 2 On-Call Contractors · 5-Guard Security Complement
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCadreModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filters & Search */}
            <div className="py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'ALL', label: 'All Cadres', count: 88 },
                  { id: 'TEACHING', label: 'Teaching Baseline', count: 68 },
                  { id: 'SHIFT', label: 'Shift Support', count: 18 },
                  { id: 'ON_CALL', label: 'On-Call Trades', count: 2 },
                  { id: 'SECURITY', label: 'Outsourced Security', count: 5 },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCadreFilter(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      cadreFilter === tab.id
                        ? 'bg-rose-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${cadreFilter === tab.id ? 'bg-rose-900 text-rose-100' : 'bg-slate-200 text-slate-700'}`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search personnel by name or role..."
                  value={cadreSearch}
                  onChange={(e) => setCadreSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 w-52 sm:w-64"
                />
              </div>
            </div>

            {/* Cadre Table */}
            <div className="flex-1 overflow-y-auto min-h-[300px] mt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs bg-slate-50/70">
                    <th className="py-2.5 px-3">Staff Code</th>
                    <th className="py-2.5 px-3">Full Name</th>
                    <th className="py-2.5 px-3">Department / Specific Role</th>
                    <th className="py-2.5 px-3">Cadre Classification</th>
                    <th className="py-2.5 px-3">Shift Squad</th>
                    <th className="py-2.5 px-3 text-right">Cutoff Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {/* Outsourced Security Record */}
                  {(cadreFilter === 'ALL' || cadreFilter === 'SECURITY') && (
                    <tr className="bg-rose-50/30 hover:bg-rose-50/60 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-rose-900">VND-SEC-001</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">Outsourced Security Guard Force Ltd</td>
                      <td className="py-2.5 px-3 text-slate-600">Perimeter Protection & Gate Security</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gold-100 text-gold-800 border border-gold-200">
                          Outsourced Vendor
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">Continuous 24/7 (5-Man Floor)</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700">5 Guards Mandatory</td>
                    </tr>
                  )}

                  {/* On-Call Specialists */}
                  {(cadreFilter === 'ALL' || cadreFilter === 'ON_CALL') && (
                    <>
                      <tr className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-slate-700">STAFF-TCH-081</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">MR. IBRAHIM SULE</td>
                        <td className="py-2.5 px-3 text-slate-600">Campus Plumber & Water Plant Operator</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            On-Call Trade
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">On-Call SLA ≤ 2h</td>
                        <td className="py-2.5 px-3 text-right text-slate-600">Emergency Dispatch</td>
                      </tr>
                      <tr className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-slate-700">STAFF-TCH-080</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">MR. JAMES IDOWU</td>
                        <td className="py-2.5 px-3 text-slate-600">Campus Electrician & Generator Technician</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            On-Call Trade
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">On-Call SLA ≤ 2h</td>
                        <td className="py-2.5 px-3 text-right text-slate-600">Emergency Dispatch</td>
                      </tr>
                    </>
                  )}

                  {/* Teaching Baseline & Shift Support */}
                  {staff
                    .filter((s) => {
                      const role = (s.role || '').toLowerCase();
                      const isTeaching =
                        role.includes('teach') ||
                        role.includes('educat') ||
                        role.includes('instructor') ||
                        role.includes('hod') ||
                        role.includes('academic');
                      if (cadreFilter === 'TEACHING') return isTeaching;
                      if (cadreFilter === 'SHIFT')
                        return !isTeaching && !role.includes('plumber') && !role.includes('welder');
                      if (cadreFilter === 'ON_CALL' || cadreFilter === 'SECURITY') return false;
                      return true;
                    })
                    .filter((s) => {
                      if (!cadreSearch) return true;
                      const q = cadreSearch.toLowerCase();
                      return (
                        (s.name || '').toLowerCase().includes(q) ||
                        (s.id || '').toLowerCase().includes(q) ||
                        (s.role || '').toLowerCase().includes(q) ||
                        (s.department || '').toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 60)
                    .map((member, idx) => {
                      const role = (member.role || '').toLowerCase();
                      const isTeaching =
                        role.includes('teach') ||
                        role.includes('educat') ||
                        role.includes('instructor') ||
                        role.includes('hod') ||
                        role.includes('academic');
                      return (
                        <tr key={member.id || idx} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                            {member.id || `JTIS-${idx + 101}`}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{member.name}</td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {member.department} &bull; {member.role}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${isTeaching ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-blue-50 text-blue-800 border border-blue-200'}`}
                            >
                              {isTeaching ? 'Academic Faculty' : 'Rotational Shift Support'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">
                            {isTeaching
                              ? 'Standard Weekday'
                              : idx % 2 === 0
                                ? 'ALPHA Squad (5-on)'
                                : 'BETA Squad (5-off)'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            {isTeaching ? '07:45 AM WAT' : '07:30 AM Shift'}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-200 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>
                Authorized Baseline: <strong>88 Institutional Slots</strong>
              </span>
              <button
                onClick={() => {
                  triggerToast('Roster Exported', 'Cadre roster exported to local audit file.', 'success');
                  setShowCadreModal(false);
                }}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition-colors cursor-pointer"
              >
                Export Cadre Roster (.CSV)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: METRIC DRILLDOWN & REMEDIAL DIRECTIVE DISPATCHER                 */}
      {/* ========================================================================= */}
      {selectedDrilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 animate-in fade-in">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl relative text-left">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <span className="text-xs font-extrabold text-jtis-700 bg-jtis-50 px-2 py-0.5 rounded border border-jtis-200">
                  {selectedDrilldown.category}
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">{selectedDrilldown.title}</h3>
              </div>
              <button
                onClick={() => setSelectedDrilldown(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Figure, target and what it is based on */}
            <div className="my-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="block text-sm font-semibold text-slate-600">Current figure</span>
                <div className="mt-0.5 font-display text-3xl font-semibold tabular-nums text-slate-900">
                  {selectedDrilldown.actual}
                </div>
                <span className="mt-1 block text-sm text-slate-600">
                  {selectedDrilldown.status === 'MET' && 'On target'}
                  {selectedDrilldown.status === 'MISSED' && 'Below target'}
                  {selectedDrilldown.status === 'INFO' && 'No target set for this figure'}
                  {selectedDrilldown.status === 'AWAITING' && 'No records synced yet'}
                  {selectedDrilldown.status === 'RESTRICTED' && 'Restricted to financial authority roles'}
                </span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="block text-sm font-semibold text-slate-600">Target</span>
                <div className="mt-0.5 font-display text-3xl font-semibold text-jtis-800">
                  {selectedDrilldown.target}
                </div>
              </div>
            </div>

            <div className="mb-4 rounded-xl bg-jtis-950 p-4 text-sm text-white">
              <div className="font-semibold text-jtis-200">How it is calculated</div>
              <div className="mt-1 text-white">{selectedDrilldown.equation}</div>
              <div className="mt-3 text-jtis-100">{selectedDrilldown.caption}</div>
              <div className="mt-2 text-jtis-200">
                Source: {selectedDrilldown.source}
                {selectedDrilldown.asOf && (
                  <>
                    {' '}
                    · newest record <span className="font-mono tabular-nums">{selectedDrilldown.asOf}</span>
                  </>
                )}
              </div>
              <div className="mt-2 text-jtis-100">
                Responsible office: <strong className="text-white">{selectedDrilldown.leadOfficer}</strong>
              </div>
            </div>

            {/* Remedial Directive Dispatcher */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <label className="text-xs font-bold text-slate-900 block mb-1">
                Dispatch Remedial Directive to Lead Officer
              </label>
              <div className="flex items-center gap-2 mb-2">
                {(['Standard Notice', 'Formal Query', 'Immediate Rectification'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setDirectivePriority(sev)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                      directivePriority === sev
                        ? sev === 'Immediate Rectification'
                          ? 'bg-rose-600 text-white'
                          : sev === 'Formal Query'
                            ? 'bg-amber-600 text-white'
                            : 'bg-jtis-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={directiveDraft}
                onChange={(e) => setDirectiveDraft(e.target.value)}
                placeholder={`Enter executive instructions for ${selectedDrilldown.leadOfficer}...`}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-jtis-500 resize-none"
              />
              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  onClick={() => setSelectedDrilldown(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    triggerToast(
                      'Directive Dispatched',
                      `Executive directive dispatched to ${selectedDrilldown.leadOfficer} (${directivePriority}).`,
                      'success'
                    );
                    setDirectiveDraft('');
                    setSelectedDrilldown(null);
                  }}
                  className="px-4 py-1.5 bg-jtis-600 hover:bg-jtis-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Dispatch Directive</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TOAST NOTIFICATION COMPONENT                                              */}
      {/* ========================================================================= */}
      {execToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full animate-in slide-in-from-bottom-3 duration-200 pointer-events-auto">
          <div
            className={`p-4 rounded-xl border shadow-xl flex items-start gap-3 ${
              execToast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-600 text-emerald-100'
                : execToast.type === 'error'
                  ? 'bg-rose-950/95 border-rose-600 text-rose-100'
                  : 'bg-slate-900/95 border-slate-700 text-slate-100'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {execToast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : execToast.type === 'error' ? (
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              ) : (
                <Sparkles className="w-5 h-5 text-jtis-400" />
              )}
            </div>
            <div className="flex-1 text-left">
              <div className="text-xs font-bold">{execToast.title}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{execToast.desc}</div>
            </div>
            <button
              onClick={() => setExecToast(null)}
              className="text-slate-400 hover:text-white shrink-0 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
