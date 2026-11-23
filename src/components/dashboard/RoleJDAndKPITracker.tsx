import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { getRoleJDProfile, StaffKPI } from '../../data/kpiData';
import {
  Target,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Info,
  Check,
  Send,
  Lock,
} from 'lucide-react';

export const RoleJDAndKPITracker: React.FC = () => {
  const { currentUser, addAuditLog } = useSchool();
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);
  const [actionPlanText, setActionPlanText] = useState('');
  const [isSubmittingPlan, setIsSubmittingPlan] = useState(false);
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Record<string, boolean>>({});

  const profile = getRoleJDProfile(currentUser.role, currentUser.id);
  const kpis = profile.kpis;

  const offTargetKpis = kpis.filter((k) => k.status === 'OFF_TARGET');
  const atRiskKpis = kpis.filter((k) => k.status === 'AT_RISK');
  const onTargetKpis = kpis.filter((k) => k.status === 'ON_TARGET');
  const hasAlerts = offTargetKpis.length > 0 || atRiskKpis.length > 0;

  const handleAcknowledgeAlert = (kpiId: string, kpiTitle: string) => {
    setAcknowledgedAlerts((prev) => ({ ...prev, [kpiId]: true }));
    addAuditLog(
      'Acknowledged KPI Deviation Alert',
      `Officer ${currentUser.name} (${currentUser.role}) acknowledged lagging metric: "${kpiTitle}" and initiated corrective workflow.`
    );
  };

  const handleSubmitPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionPlanText.trim()) return;

    addAuditLog(
      'Logged KPI Corrective Action Plan',
      `Officer ${currentUser.name} (${currentUser.role}) submitted corrective plan: "${actionPlanText.trim()}"`
    );

    setIsSubmittingPlan(true);
    setTimeout(() => {
      setIsSubmittingPlan(false);
      setActionPlanText('');
      // mark all off target as acknowledged
      const ackAll: Record<string, boolean> = {};
      offTargetKpis.forEach((k) => {
        ackAll[k.id] = true;
      });
      setAcknowledgedAlerts((prev) => ({ ...prev, ...ackAll }));
    }, 800);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden text-left space-y-0">
      {/* 1. Header Banner */}
      <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded font-mono">
              Role JD & KPI Accountability Engine
            </span>
            <span className="text-slate-400 text-xs">·</span>
            <span className="text-xs text-slate-300 font-medium">
              {profile.jobTitle}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <span>{currentUser.name}</span>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 text-slate-200 rounded">
              {currentUser.department || profile.department}
            </span>
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            {profile.mandate}
          </p>
        </div>

        {/* Quick KPI Health Summary Pill */}
        <div className="flex items-center gap-2 shrink-0 bg-white/10 p-2.5 rounded-xl border border-white/10 self-start md:self-auto">
          <div className="text-center px-2 border-r border-white/20">
            <div className="text-base font-extrabold text-emerald-400 tabular-nums">
              {onTargetKpis.length}
            </div>
            <div className="text-[9px] uppercase font-bold text-slate-300 tracking-wider">
              On Target
            </div>
          </div>

          <div className="text-center px-2 border-r border-white/20">
            <div className="text-base font-extrabold text-amber-400 tabular-nums">
              {atRiskKpis.length}
            </div>
            <div className="text-[9px] uppercase font-bold text-slate-300 tracking-wider">
              At Risk
            </div>
          </div>

          <div className="text-center px-2">
            <div className="text-base font-extrabold text-rose-400 tabular-nums">
              {offTargetKpis.length}
            </div>
            <div className="text-[9px] uppercase font-bold text-slate-300 tracking-wider">
              Off Target
            </div>
          </div>
        </div>
      </div>

      {/* 2. PROMINENT ALERT BANNER (Shows when any KPI is Off Target or At Risk) */}
      {hasAlerts && (
        <div className="p-4 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-transparent border-b border-rose-200/80">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5 border border-rose-300">
                <AlertOctagon className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-rose-800">
                    KPI Performance Alert: {offTargetKpis.length + atRiskKpis.length} Objective(s) Trailing Desirable Target
                  </h4>
                  <span className="px-1.5 py-0.2 text-[9px] font-bold bg-rose-100 text-rose-800 rounded font-mono">
                    Attention Required
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-snug">
                  Your active performance metrics show deviation from institutional targets. Review the specific lagging areas below and initiate corrective interventions.
                </p>

                {/* List of Deviations */}
                <div className="space-y-1.5 pt-1">
                  {offTargetKpis.map((k) => (
                    <div
                      key={k.id}
                      className="text-xs bg-white/90 border border-rose-200 rounded-lg p-2.5 text-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs"
                    >
                      <div>
                        <div className="font-bold text-rose-900 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                          <span>{k.title}: Current {k.currentValue}{k.unit} vs Target {k.targetValue}{k.unit}</span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          <strong>Deviation:</strong> {k.alertReason}
                        </div>
                        {k.correctiveAction && (
                          <div className="text-[11px] text-emerald-800 font-medium mt-0.5 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span><strong>Required Action:</strong> {k.correctiveAction}</span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAcknowledgeAlert(k.id, k.title)}
                        disabled={acknowledgedAlerts[k.id]}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 transition-colors cursor-pointer flex items-center gap-1 ${
                          acknowledgedAlerts[k.id]
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-700 text-white hover:bg-rose-800 shadow-2xs'
                        }`}
                      >
                        {acknowledgedAlerts[k.id] ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Action Initiated</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Acknowledge & Correct</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}

                  {atRiskKpis.map((k) => (
                    <div
                      key={k.id}
                      className="text-xs bg-white/90 border border-amber-200 rounded-lg p-2 text-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="text-slate-700">
                        <span className="font-bold text-amber-900">{k.title}:</span>{' '}
                        Current {k.currentValue}{k.unit} (Target: {k.targetValue}{k.unit}) —{' '}
                        <span className="text-amber-800">{k.alertReason}</span>
                      </div>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 rounded shrink-0">
                        At Risk
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. KPI Metrics Cards Grid */}
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" />
              <span>Target vs. Actual Performance Matrix</span>
            </h3>
            <p className="text-xs text-slate-500">
              Assigned performance benchmarks tailored to your job description ({profile.jobTitle})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer"
          >
            <span>{isDetailsExpanded ? 'Hide Authority Scope' : 'View Scope of Authority & Restrictions'}</span>
            {isDetailsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((kpi) => {
            const isOff = kpi.status === 'OFF_TARGET';
            const isRisk = kpi.status === 'AT_RISK';
            const isOn = kpi.status === 'ON_TARGET';

            // Percentage of target for progress bar
            let progressPercent = 0;
            if (kpi.unit === '%') {
              progressPercent = Math.min(100, Math.max(0, kpi.currentValue));
            } else if (kpi.targetValue > 0) {
              progressPercent = Math.min(100, Math.round((kpi.currentValue / kpi.targetValue) * 100));
            }

            return (
              <div
                key={kpi.id}
                className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between ${
                  isOff
                    ? 'bg-rose-50/50 border-rose-200 ring-1 ring-rose-300/40'
                    : isRisk
                    ? 'bg-amber-50/40 border-amber-200'
                    : 'bg-slate-50/60 border-slate-200/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono truncate">
                      {kpi.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                        isOn
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : isRisk
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                      }`}
                    >
                      {isOn ? 'On Target' : isRisk ? 'At Risk' : 'Off Target'}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                    {kpi.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                    {kpi.targetDescription}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                        {kpi.currentValue}
                      </span>
                      <span className="text-xs text-slate-500 ml-0.5">{kpi.unit}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                        Target Goal
                      </span>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {kpi.targetValue} {kpi.unit}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isOn
                          ? 'bg-emerald-500'
                          : isRisk
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="text-[10px] text-slate-500 truncate">
                    Goal: {kpi.desirableGoal}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4. EXPANDABLE SECTION: Scope of Authority & Restrictions Matrix */}
        {isDetailsExpanded && (
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Institutional Role Boundaries & Partitioning per JTOS Charter
              </span>
              <span className="text-slate-500 text-[11px]">
                Reports to: <strong className="text-slate-800">{profile.reportsTo}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Authorized Scopes */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Authorized Scopes ({profile.jobTitle})</span>
                </div>
                <ul className="space-y-1.5 pl-1">
                  {profile.authorizedScopes.map((scope, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-700 text-[11px]">
                      <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                        ✓
                      </span>
                      <span>{scope}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Restricted Scopes */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-rose-800 text-xs">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Restricted Scopes (Partitioned)</span>
                </div>
                {profile.restrictedScopes.length > 0 ? (
                  <ul className="space-y-1.5 pl-1">
                    {profile.restrictedScopes.map((scope, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700 text-[11px]">
                        <span className="w-4 h-4 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                          ✕
                        </span>
                        <span>{scope}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-3 bg-purple-50 text-purple-900 border border-purple-200 rounded-lg text-[11px]">
                    <strong>Universal Super-Administrator Authority:</strong> Executive Directorate holds full administrative override into changing, adding, removing, or correcting all records across the institution.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
