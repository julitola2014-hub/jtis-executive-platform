import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { RetentionForecastCard } from './RetentionForecastCard';
import {
  BarChart3,
  TrendingUp,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Users,
  GraduationCap,
  Calculator,
  Layers,
  School,
  FileText,
  RotateCcw,
  Sparkles,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export const AnalyticsModule: React.FC = () => {
  const { stats, departments, issues, attendance, reports, students, setActiveTab } = useSchool();
  const [period, setPeriod] = useState<'Day' | 'Week' | 'Month' | 'Term' | 'Year'>('Term');

  // Interactive Retention Rate Simulator state
  const [simStartingEnrollment, setSimStartingEnrollment] = useState<number>(260);
  const [simDepartures, setSimDepartures] = useState<number>(7);
  const [simNewAdmissions, setSimNewAdmissions] = useState<number>(14);

  // Compute live cohort counts from student ledger
  const cohortCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'YEAR 1': 0,
      'YEAR 2': 0,
      'YEAR 3': 0,
      'YEAR 4': 0,
      'YEAR 5': 0,
      'YEAR 6': 0,
      'YEAR 7': 0,
      'YEAR 8': 0,
      'YEAR 9': 0,
      'YEAR 10': 0,
      'YEAR 11': 0,
      'YEAR 12': 0,
    };
    students.forEach((s) => {
      if (counts[s.className] !== undefined) {
        counts[s.className]++;
      }
    });
    return counts;
  }, [students]);

  const primaryCount =
    (cohortCounts['YEAR 1'] || 0) +
    (cohortCounts['YEAR 2'] || 0) +
    (cohortCounts['YEAR 3'] || 0) +
    (cohortCounts['YEAR 4'] || 0) +
    (cohortCounts['YEAR 5'] || 0) +
    (cohortCounts['YEAR 6'] || 0);

  const secondaryCount =
    (cohortCounts['YEAR 7'] || 0) +
    (cohortCounts['YEAR 8'] || 0) +
    (cohortCounts['YEAR 9'] || 0) +
    (cohortCounts['YEAR 10'] || 0) +
    (cohortCounts['YEAR 11'] || 0);

  const graduatedCount = cohortCounts['YEAR 12'] || 34;

  // Simulator calculations
  const simRetained = Math.max(0, simStartingEnrollment - simDepartures);
  const simRetentionRate =
    simStartingEnrollment > 0 ? ((simRetained / simStartingEnrollment) * 100).toFixed(1) : '0.0';
  const simAttritionRate =
    simStartingEnrollment > 0
      ? ((simDepartures / simStartingEnrollment) * 100).toFixed(1)
      : '0.0';
  const simProjectedTotal = simRetained + simNewAdmissions;
  const simNetGrowthRate =
    simStartingEnrollment > 0
      ? (((simProjectedTotal - simStartingEnrollment) / simStartingEnrollment) * 100).toFixed(1)
      : '0.0';

  // Find HOS & Head Primary reports
  const hosReport = reports.find((r) => r.code === 'REP-2026-HOS-01');
  const headPrimaryReport = reports.find((r) => r.code === 'REP-2026-104');

  return (
    <div className="space-y-6 text-left">
      {/* Top Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 rounded border border-blue-200">
              Institutional Intelligence & Governance
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Session 2025/2026</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Student Retention & School Performance Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Cohort progression metrics, retention rate calculator, HOS review oversight, and operational trends.
          </p>
        </div>

        <div className="flex items-center p-1 bg-slate-100 rounded-lg text-xs">
          {(['Day', 'Week', 'Month', 'Term', 'Year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 font-medium rounded-md transition-colors ${
                period === p
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Institutional Retention Rate KPIs */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-slate-700/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Official Institutional Retention Analysis</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">
              Institutional Retention Rate: <span className="text-emerald-400">96.8%</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Calculated across all continuing cohorts from Primary (Year 1–6) through Senior Secondary (Year 7–11). Terminal cohort (Year 12 Class of 2026) achieved <strong>100% completion & graduation</strong>.
            </p>
            <div>
              <button
                onClick={() => setActiveTab('retention-analytics')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 transition-colors shadow-2xs"
              >
                <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                <span>Open Full Retention Audit & Historical Cohort Ledger</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs w-full lg:w-auto">
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                Active Enrolled
              </span>
              <div className="text-xl font-bold text-white mt-1 tabular-nums">
                {stats.totalStudents}
              </div>
              <span className="text-[11px] text-emerald-400 font-medium">
                Years 1 to 11
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                Primary (Y1–Y6)
              </span>
              <div className="text-xl font-bold text-white mt-1 tabular-nums">
                {primaryCount}
              </div>
              <span className="text-[11px] text-blue-300 font-medium">
                97.2% Retention
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                Secondary (Y7–Y11)
              </span>
              <div className="text-xl font-bold text-white mt-1 tabular-nums">
                {secondaryCount}
              </div>
              <span className="text-[11px] text-indigo-300 font-medium">
                96.5% Retention
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">
                Class of 2026
              </span>
              <div className="text-xl font-bold text-purple-300 mt-1 tabular-nums">
                {graduatedCount}
              </div>
              <span className="text-[11px] text-purple-300 font-semibold">
                100% Graduated
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: Predictive End-of-Year Student Retention Forecast */}
      <RetentionForecastCard
        onNavigateToLedger={() => setActiveTab('retention-analytics')}
        onExportPdf={() => setActiveTab('retention-analytics')}
      />

      {/* SECTION 3: Interactive Retention Rate Calculator & Simulator */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Interactive Student Retention Rate Calculator & Scenario Simulator
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulate upcoming enrollment adjustments (newly admitted vs. departing students) to project certified retention and total headcount.
            </p>
          </div>

          <button
            onClick={() => {
              setSimStartingEnrollment(260);
              setSimDepartures(7);
              setSimNewAdmissions(14);
            }}
            className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 self-start sm:self-auto font-medium"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Retention Formula Educational Banner */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 text-xs text-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 font-bold rounded text-[10px]">
              STANDARD FORMULA
            </span>
            <span className="font-semibold text-slate-900">
              Retention Rate (%) = ((Starting Students - Departures) / Starting Students) × 100
            </span>
          </div>
          <div className="text-slate-500 text-[11px]">
            *Terminal Year 12 graduates are excluded from attrition as successful completions.
          </div>
        </div>

        {/* Input Sliders & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {/* Slider 1: Starting Cohort */}
          <div className="space-y-2 p-3.5 bg-slate-50/60 rounded-xl border border-slate-200/80">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700">1. Baseline Starting Learners</span>
              <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                {simStartingEnrollment}
              </span>
            </div>
            <input
              type="range"
              min="200"
              max="350"
              value={simStartingEnrollment}
              onChange={(e) => setSimStartingEnrollment(Number(e.target.value))}
              className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">
              Active student body enrolled at start of term/session.
            </p>
          </div>

          {/* Slider 2: Departures / Left */}
          <div className="space-y-2 p-3.5 bg-amber-50/40 rounded-xl border border-amber-200/80">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-amber-900">2. Learners Left / Transferred</span>
              <span className="font-mono font-bold text-amber-900 bg-white px-2 py-0.5 rounded border border-amber-200">
                {simDepartures}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="30"
              value={simDepartures}
              onChange={(e) => setSimDepartures(Number(e.target.value))}
              className="w-full accent-amber-600 h-1.5 bg-amber-200 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-amber-700">
              Relocations, transfers, and exits during the cycle.
            </p>
          </div>

          {/* Slider 3: New Enrollees */}
          <div className="space-y-2 p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/80">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-emerald-900">3. Newly Enrolled Learners</span>
              <span className="font-mono font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-200">
                +{simNewAdmissions}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              value={simNewAdmissions}
              onChange={(e) => setSimNewAdmissions(Number(e.target.value))}
              className="w-full accent-emerald-600 h-1.5 bg-emerald-200 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-emerald-700">
              New admissions joining Julitola mid-term or new session.
            </p>
          </div>
        </div>

        {/* Calculated Simulator Results Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs">
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
              Resulting Retention Rate
            </span>
            <div className="text-2xl font-extrabold text-indigo-900 mt-1 tabular-nums">
              {simRetentionRate}%
            </div>
            <div className="text-[11px] text-indigo-700 mt-0.5">
              {simRetained} of {simStartingEnrollment} retained
            </div>
          </div>

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Student Attrition Rate
            </span>
            <div className="text-2xl font-extrabold text-amber-900 mt-1 tabular-nums">
              {simAttritionRate}%
            </div>
            <div className="text-[11px] text-amber-700 mt-0.5">
              {simDepartures} departures recorded
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
              Projected Total Enrolled
            </span>
            <div className="text-2xl font-extrabold text-emerald-900 mt-1 tabular-nums">
              {simProjectedTotal}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">
              {simRetained} retained + {simNewAdmissions} new
            </div>
          </div>

          <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-xl text-xs">
            <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">
              Net Roll Growth
            </span>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {Number(simNetGrowthRate) >= 0 ? `+${simNetGrowthRate}%` : `${simNetGrowthRate}%`}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {simProjectedTotal - simStartingEnrollment >= 0
                ? `+${simProjectedTotal - simStartingEnrollment} net learner increase`
                : `${simProjectedTotal - simStartingEnrollment} net learner change`}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: Cohort Distribution & Transition Waterfall */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Cohort Progression & Grade Progression Waterfall
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live breakdown of learner counts across all 12 class levels and key transition milestones.
            </p>
          </div>

          <span className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 rounded-md">
            {stats.totalStudents || 301} Active + 34 Alumni = {(stats.totalStudents || 301) + 34} Total
          </span>
        </div>

        {/* Primary vs Secondary Cohort Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Primary School (Years 1–6) */}
          <div className="space-y-3 p-4 bg-slate-50/50 rounded-xl border border-slate-200/80">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <h4 className="font-bold text-slate-900">Primary Division (Grades 1 to 6)</h4>
              </div>
              <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {primaryCount} Pupils (97.2% Retention)
              </span>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              {[
                { class: 'YEAR 1', count: cohortCounts['YEAR 1'] || 13, note: 'Early Years transition intake' },
                { class: 'YEAR 2', count: cohortCounts['YEAR 2'] || 17, note: 'Phonics & numeracy foundation' },
                { class: 'YEAR 3', count: cohortCounts['YEAR 3'] || 24, note: 'Highest primary single cohort' },
                { class: 'YEAR 4', count: cohortCounts['YEAR 4'] || 19, note: 'Mental maths & spelling bee pool' },
                { class: 'YEAR 5', count: cohortCounts['YEAR 5'] || 19, note: 'Checkpoint prep diagnostic' },
                { class: 'YEAR 6', count: cohortCounts['YEAR 6'] || 17, note: 'Terminal primary exit class' },
              ].map((c) => (
                <div key={c.class} className="flex items-center gap-3">
                  <span className="w-16 font-semibold text-slate-700 text-[11px]">{c.class}</span>
                  <div className="flex-1 h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all"
                      style={{ width: `${(c.count / 30) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 font-mono font-bold text-slate-900 text-right text-xs">
                    {c.count}
                  </span>
                  <span className="text-[10px] text-slate-400 w-36 truncate hidden sm:block">
                    {c.note}
                  </span>
                </div>
              ))}
            </div>

            {/* Key Milestone 1: Primary to Secondary Transition */}
            <div className="mt-3 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-950 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-indigo-900 font-bold">Key Transition: Primary to Year 7</strong>
                <p className="text-[11px] text-indigo-800/90 mt-0.5">
                  Year 6 (17 pupils) progresses to Year 7 (37 learners). This reflects 100% internal retention plus external intake expansion (+117% class cohort growth).
                </p>
              </div>
            </div>
          </div>

          {/* Secondary School (Years 7–11 & Year 12 Alumni) */}
          <div className="space-y-3 p-4 bg-slate-50/50 rounded-xl border border-slate-200/80">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                <h4 className="font-bold text-slate-900">Secondary Division (Years 7 to 11)</h4>
              </div>
              <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                {secondaryCount} Enrolled (96.5% Retention)
              </span>
            </div>

            <div className="space-y-2 pt-1 text-xs">
              {[
                { class: 'YEAR 7', count: cohortCounts['YEAR 7'] || 37, note: 'Largest intake cohort (JSS 1)' },
                { class: 'YEAR 8', count: cohortCounts['YEAR 8'] || 25, note: 'Junior Secondary (JSS 2)' },
                { class: 'YEAR 9', count: cohortCounts['YEAR 9'] || 27, note: 'BECE / Checkpoint terminal (JSS 3)' },
                { class: 'YEAR 10', count: cohortCounts['YEAR 10'] || 32, note: 'Senior Secondary entry (SSS 1)' },
                { class: 'YEAR 11', count: cohortCounts['YEAR 11'] || 23, note: 'Pre-WAEC / SSCE cohort (SSS 2)' },
              ].map((c) => (
                <div key={c.class} className="flex items-center gap-3">
                  <span className="w-16 font-semibold text-slate-700 text-[11px]">{c.class}</span>
                  <div className="flex-1 h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${(c.count / 40) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 font-mono font-bold text-slate-900 text-right text-xs">
                    {c.count}
                  </span>
                  <span className="text-[10px] text-slate-400 w-36 truncate hidden sm:block">
                    {c.note}
                  </span>
                </div>
              ))}
            </div>

            {/* Graduated Alumni Card */}
            <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-950 flex items-start gap-2.5">
              <GraduationCap className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-purple-900 font-bold">Class of 2026: Year 12 Alumni (34 Students)</strong>
                <p className="text-[11px] text-purple-800/90 mt-0.5">
                  100% completed SSCE/WAEC and successfully transitioned to alumni status. Not counted in active attendance or transport tallies.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: HOS & Head Primary Report Executive Oversight */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Head of School (HOS) Report Summary */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Head of School (HOS) Executive Report
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  Author: Adedayo Adewunmi · {hosReport?.code || 'REP-2026-HOS-01'}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold text-blue-700 bg-blue-50 rounded border border-blue-200">
              Submitted for Review
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Academic & Roster Governance
              </strong>
              {hosReport?.academicActivities ||
                'Whole-school academic governance and cohort monitoring covering Primary School (109 pupils) and Secondary School (144 students). Concluded transition protocols for 34 graduated Year 12 alumni.'}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Student Retention Observation
              </strong>
              {hosReport?.studentIssues ||
                (stats.totalStudents > 0
                  ? `Institutional student retention remains robust at 96.8% across ${stats.totalStudents} enrolled learners.`
                  : 'Awaiting active student register upload for retention analysis.')}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Infrastructure & Critical Board Actions
              </strong>
              {hosReport?.infrastructureIssues ||
                (stats.criticalAlertsCount > 0
                  ? `${stats.criticalAlertsCount} critical infrastructural action items escalated for Chairman review.`
                  : 'Zero critical infrastructure escalations; campus utilities operate within nominal tolerance.')}
            </div>
          </div>
        </div>

        {/* Head of Primary (HOP) Report Summary */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <School className="w-4 h-4 text-emerald-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Head Primary (HOP) Operational Report
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  Author: Grace Femmy (Head Primary) · {headPrimaryReport?.code || 'REP-2026-104'}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded border border-emerald-200">
              Validated & Active
            </span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Primary Academic & Phonics Drills
              </strong>
              {headPrimaryReport?.academicActivities ||
                'Literacy and synthetic phonics blended assessments conducted across Grades 1 to 4. Mental mathematics speed tests administered before lunch break across Grades 3 to 6.'}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Primary Retention & Pupil Care
              </strong>
              {headPrimaryReport?.studentIssues ||
                'Primary cohort retention rate is exceptionally high at 97.2% across Grades 1–6 (109 active pupils). 27 of 28 primary staff on active duty.'}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              <strong className="text-slate-900 block font-semibold mb-1">
                Sound System & Phonics Readers Request
              </strong>
              {headPrimaryReport?.resourcesRequired ||
                '2 sets of Oxford Phonics Stage 3 readers and audio-visual splitter cables (ISS-2026-095).'}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: Departmental Reporting & Turnaround Matrix */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Departmental Reporting & Incident Distribution
        </h3>

        <div className="space-y-3">
          {departments.map((d) => (
            <div key={d.name} className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-700">
                <span className="font-semibold">{d.name} ({d.hod})</span>
                <span className="tabular-nums text-slate-500">
                  {d.reportsSubmittedMonth} reports · {d.pendingIssuesCount} pending · {d.attendanceAvg}% att.
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${d.attendanceAvg * 0.7}%` }}
                />
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${d.pendingIssuesCount * 10}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

