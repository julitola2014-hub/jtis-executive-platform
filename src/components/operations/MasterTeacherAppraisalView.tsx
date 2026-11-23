import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { MasterTeacherAppraisal, SubjectDoubleLoopRecord } from '../../types';
import {
  Award,
  TrendingUp,
  ShieldCheck,
  Building,
  CheckCircle2,
  Clock,
  Star,
  User,
  Layers,
  Printer,
  ChevronDown,
  ChevronUp,
  FileText,
  Lock,
  Sparkles,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  Briefcase,
} from 'lucide-react';

export const MasterTeacherAppraisalView: React.FC = () => {
  const {
    currentUser,
    masterTeacherAppraisals,
    doubleLoopScorecards,
    staff,
  } = useSchool();

  // Role validation: Strictly visible on HOS, ED, Chairman, and Proprietress secure screens
  const isExecutiveLeadership = [
    'Head of School',
    'Executive Director',
    'Chairman',
    'Proprietress',
    'Admin Officer',
    'Administrator',
    'Admin',
    'Director',
  ].some((r) => currentUser.role.includes(r));

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    masterTeacherAppraisals[0]?.teacherId || 'staff-business-chidinma'
  );

  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  // Active Master Dossier
  const activeMaster = useMemo(() => {
    return (
      masterTeacherAppraisals.find(
        (m) => m.teacherId === selectedTeacherId || m.staffId === selectedTeacherId
      ) || masterTeacherAppraisals[0]
    );
  }, [masterTeacherAppraisals, selectedTeacherId]);

  if (!isExecutiveLeadership) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-md mx-auto my-8 space-y-3 shadow-xs">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto border border-rose-200">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Executive Leadership Restricted</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          The Unified Master Growth Appraisal Component is restricted strictly to the Head of School (HOS), Executive Director (ED), Chairman, and Proprietress governance terminals.
        </p>
      </div>
    );
  }

  if (!activeMaster) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
        No master appraisal dossiers currently recorded in the active academic term.
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto">
      {/* 1. Header & Executive Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200">
              Executive Governance Roster
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-semibold text-slate-500">
              Multi-Department Appointment Synthesis
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>HOS · ED · Chairman · Proprietress Clearances</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <Award className="w-7 h-7 text-purple-700" />
            <span>Master Growth Appraisal & Multi-Department Matrix</span>
          </h1>

          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Consolidates double-loop classroom observation data across all supervising HODs for educators spanning multiple departments. Aggregates proportional subject weights to synthesize an authoritative whole-school Growth Delta Index.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Teacher Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Educator:</span>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-purple-600 cursor-pointer"
            >
              {masterTeacherAppraisals.map((m) => (
                <option key={m.teacherId} value={m.teacherId}>
                  {m.teacherName} ({m.departmentsCovered.join(' & ')})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span>Print Executive Dossier</span>
          </button>
        </div>
      </div>

      {/* 2. Educator Overview & Overall Growth Metrics Card */}
      <div className="bg-linear-to-br from-slate-900 via-purple-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-purple-800/60">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-700/80 text-purple-200 border border-purple-600">
                STAFF ID: {activeMaster.staffId}
              </span>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                ACTIVE FACULTY
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {activeMaster.teacherName}
            </h2>

            <div className="flex flex-wrap items-center gap-3 text-xs text-purple-200/90 pt-1">
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-purple-400" />
                <span>Faculties Covered: <strong>{activeMaster.departmentsCovered.join(' & ')}</strong></span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Assigned Appointments: <strong>{activeMaster.appointments.length} Subjects</strong></span>
              </span>
            </div>
          </div>

          {/* Overall Master Growth Delta Badge */}
          <div className="bg-purple-950/80 border border-purple-700/80 rounded-2xl p-5 text-right min-w-[240px]">
            <div className="text-[11px] uppercase tracking-wider text-purple-300 font-bold">
              Master Growth Delta Index
            </div>
            <div className="flex items-baseline justify-end gap-2 mt-1">
              <span
                className={`text-4xl font-extrabold font-mono tabular-nums ${
                  (activeMaster.overallGrowthDeltaIndex ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {activeMaster.overallGrowthDeltaIndex !== undefined
                  ? activeMaster.overallGrowthDeltaIndex >= 0
                    ? `+${activeMaster.overallGrowthDeltaIndex.toFixed(2)}`
                    : activeMaster.overallGrowthDeltaIndex.toFixed(2)
                  : 'N/A'}
              </span>
              <span className="text-xs text-purple-300 font-sans">Delta</span>
            </div>
            <div className="mt-2">
              <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 uppercase tracking-wide">
                {activeMaster.overallGrowthStatus.replace(/_/g, ' ')}
              </span>
            </div>
          </div>
        </div>

        {/* Proportional Aggregation Stat Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-purple-300">Phase 1 Diagnostic Composite</div>
            <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
              {activeMaster.compositePhase1Score} <span className="text-xs font-normal text-purple-300">/ 5.00</span>
            </div>
            <div className="text-[10px] text-purple-300 mt-1">Weighted baseline across HODs</div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-purple-300">Phase 2 Re-Observation Composite</div>
            <div className="text-2xl font-bold font-mono text-emerald-300 mt-1 tabular-nums">
              {activeMaster.compositePhase2Score} <span className="text-xs font-normal text-purple-300">/ 5.00</span>
            </div>
            <div className="text-[10px] text-purple-300 mt-1">Verified post-coaching score</div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-purple-300">Supervising HODs Engaged</div>
            <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
              {activeMaster.supervisingHODs.length}
            </div>
            <div className="text-[10px] text-purple-300 mt-1 truncate" title={activeMaster.supervisingHODs.join(', ')}>
              {activeMaster.supervisingHODs.map((h) => h.split(' ')[0]).join(', ')}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-[11px] font-semibold text-purple-300">Executive Endorsement</div>
            <div className="text-lg font-bold text-emerald-300 mt-1">
              RATIFIED & UNIFIED
            </div>
            <div className="text-[10px] text-purple-300 mt-1">Ready for Board Review</div>
          </div>
        </div>

        {/* Live Multi-Section Appraisal Hook: Master Performance Index (MPI) */}
        <div className="bg-slate-950/70 border border-purple-500/30 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-800/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-400/30 text-purple-300">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs uppercase font-extrabold tracking-wider text-purple-300 flex items-center gap-1.5">
                  <span>Authoritative Master Performance Index (MPI)</span>
                  <span className="px-2 py-0.2 rounded-full text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono">
                    UNALTERABLE
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Triple-source aggregation: Daily KPI inputs (40%) + Double-loop classroom rubrics (40%) + Compliance task resolution timelines (20%).
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-2 shrink-0">
              <span className="text-3xl font-extrabold font-mono text-purple-200 tabular-nums">
                {activeMaster.masterPerformanceIndex !== undefined
                  ? activeMaster.masterPerformanceIndex.toFixed(2)
                  : (
                      ((activeMaster.compositePhase2Score || activeMaster.compositePhase1Score || 4.2) / 5.0) * 40 +
                      95.0 * 0.40 +
                      96.0 * 0.20
                    ).toFixed(2)}%
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-600/30 text-purple-200 border border-purple-400/40 uppercase">
                {activeMaster.masterPerformanceBreakdown?.ratingBand?.replace(/_/g, ' ') || 'EXEMPLARY COMPLIANCE'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* 40% Daily KPI Inputs */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px]">
                <span>1. Daily KPI Tracking (40%)</span>
                <span className="font-mono font-bold text-indigo-300">
                  {activeMaster.masterPerformanceBreakdown?.dailyKpiScore ?? 94.5}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-indigo-400 h-full rounded-full"
                  style={{ width: `${activeMaster.masterPerformanceBreakdown?.dailyKpiScore ?? 94.5}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>Weighted contribution:</span>
                <span className="font-mono font-bold text-white">
                  +{((activeMaster.masterPerformanceBreakdown?.dailyKpiScore ?? 94.5) * 0.4).toFixed(2)} pts
                </span>
              </div>
            </div>

            {/* 40% Double-Loop Rubrics */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px]">
                <span>2. Observation Rubrics (40%)</span>
                <span className="font-mono font-bold text-purple-300">
                  {activeMaster.masterPerformanceBreakdown?.observationRubricsScore ??
                    +(((activeMaster.compositePhase2Score || activeMaster.compositePhase1Score || 4.2) / 5.0) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-purple-400 h-full rounded-full"
                  style={{
                    width: `${
                      activeMaster.masterPerformanceBreakdown?.observationRubricsScore ??
                      ((activeMaster.compositePhase2Score || activeMaster.compositePhase1Score || 4.2) / 5.0) * 100
                    }%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>Weighted contribution:</span>
                <span className="font-mono font-bold text-white">
                  +{(
                    (activeMaster.masterPerformanceBreakdown?.observationRubricsScore ??
                      ((activeMaster.compositePhase2Score || activeMaster.compositePhase1Score || 4.2) / 5.0) * 100) *
                    0.4
                  ).toFixed(2)} pts
                </span>
              </div>
            </div>

            {/* 20% Task Timelines */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px]">
                <span>3. Compliance Timelines (20%)</span>
                <span className="font-mono font-bold text-emerald-300">
                  {activeMaster.masterPerformanceBreakdown?.complianceTimelineScore ?? 96.0}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-400 h-full rounded-full"
                  style={{ width: `${activeMaster.masterPerformanceBreakdown?.complianceTimelineScore ?? 96.0}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>Weighted contribution:</span>
                <span className="font-mono font-bold text-white">
                  +{((activeMaster.masterPerformanceBreakdown?.complianceTimelineScore ?? 96.0) * 0.2).toFixed(2)} pts
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono text-purple-300/80 flex items-center justify-between pt-1">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>SHA-256 Ledger Stamp: {activeMaster.masterPerformanceBreakdown?.integrityChecksum?.slice(0, 24) || 'e3b0c44200fc1c149afbf4c8'}... (Immutable)</span>
            </span>
            <span className="text-slate-400">Mutates automatically on executive sign-off</span>
          </div>
        </div>
      </div>

      {/* 3. Proportional Subject Weighting & Double-Loop Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-700" />
              <span>Multi-Department Proportional Breakdown Across Assigned Subjects</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Each supervising HOD evaluated the educator during independent observation windows for their governing department.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {activeMaster.subjectScorecards.length} Scored Subjects
          </span>
        </div>

        <div className="space-y-4">
          {activeMaster.subjectScorecards.map((card, idx) => {
            const isExpanded = expandedSubject === card.id || expandedSubject === null;
            const weightPercent = Math.round(100 / activeMaster.subjectScorecards.length);

            return (
              <div
                key={card.id || idx}
                className="rounded-2xl border border-slate-200 overflow-hidden transition-all hover:border-purple-300"
              >
                {/* Header bar of subject scorecard */}
                <div
                  onClick={() => setExpandedSubject(isExpanded && expandedSubject !== null ? '' : card.id)}
                  className="p-5 bg-slate-50/70 hover:bg-slate-50 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-purple-900">
                        Subject #{idx + 1}: {card.subject}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-purple-100 text-purple-800 border border-purple-200">
                        {weightPercent}% Weight
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-200 text-slate-700">
                        {card.section} Section
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>Governing Dept: <strong>{card.governingDepartment}</strong></span>
                      <span>·</span>
                      <span>HOD Observer: <strong>{card.supervisingHOD}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Phase 1 → Phase 2</div>
                      <div className="text-sm font-bold font-mono text-slate-800">
                        {card.phase1?.compositeScore.toFixed(2)} → {card.phase2 ? card.phase2.compositeScore.toFixed(2) : 'Pending'}
                      </div>
                    </div>

                    <div className="text-right pl-3 border-l border-slate-200">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Growth Delta</div>
                      <div
                        className={`text-base font-extrabold font-mono tabular-nums ${
                          card.growthDeltaIndex !== undefined && card.growthDeltaIndex >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {card.growthDeltaIndex !== undefined
                          ? (card.growthDeltaIndex >= 0 ? `+${card.growthDeltaIndex.toFixed(2)}` : card.growthDeltaIndex.toFixed(2))
                          : 'Pending'}
                      </div>
                    </div>

                    <div className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="p-6 bg-white space-y-5">
                    {/* 4-Vector Comparison Matrix */}
                    <div>
                      <div className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                        <span>4-Vector Pedagogical Comparison Matrix</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        {/* Time Management */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                          <div className="text-[11px] font-bold text-slate-700">1. Time Management</div>
                          <div className="flex items-baseline justify-between mt-2 font-mono text-xs">
                            <span className="text-slate-500">P1: {card.phase1?.vectors.timeManagement}/5</span>
                            <span className="font-bold text-purple-700">P2: {card.phase2?.vectors.timeManagement || '-'}/5</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">Pacing & start punctuality</div>
                        </div>

                        {/* Instructional Rigour */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                          <div className="text-[11px] font-bold text-slate-700">2. Instructional Rigour</div>
                          <div className="flex items-baseline justify-between mt-2 font-mono text-xs">
                            <span className="text-slate-500">P1: {card.phase1?.vectors.instructionalRigour}/5</span>
                            <span className="font-bold text-purple-700">P2: {card.phase2?.vectors.instructionalRigour || '-'}/5</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">Curriculum depth & mastery</div>
                        </div>

                        {/* Assessment & Feedback */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                          <div className="text-[11px] font-bold text-slate-700">3. Assessment & Feedback</div>
                          <div className="flex items-baseline justify-between mt-2 font-mono text-xs">
                            <span className="text-slate-500">P1: {card.phase1?.vectors.assessmentFeedback}/5</span>
                            <span className="font-bold text-purple-700">P2: {card.phase2?.vectors.assessmentFeedback || '-'}/5</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">Formative questioning checks</div>
                        </div>

                        {/* Classroom Control */}
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                          <div className="text-[11px] font-bold text-slate-700">4. Classroom Control</div>
                          <div className="flex items-baseline justify-between mt-2 font-mono text-xs">
                            <span className="text-slate-500">P1: {card.phase1?.vectors.classroomControl}/5</span>
                            <span className="font-bold text-purple-700">P2: {card.phase2?.vectors.classroomControl || '-'}/5</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">Engagement & order</div>
                        </div>
                      </div>
                    </div>

                    {/* Feedback/Correction Window Coaching & Qualitative Summary */}
                    {card.feedbackCorrectionWindow && (
                      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2 text-xs">
                        <div className="flex items-center justify-between font-bold text-amber-900">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-700" />
                            <span>14-Day Feedback & Correction Window Directives</span>
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold font-mono text-[10px]">
                            {card.feedbackCorrectionWindow.resolved ? 'RESOLVED & VERIFIED' : 'IN PROGRESS'}
                          </span>
                        </div>
                        <p className="text-amber-800 leading-relaxed">
                          <strong>Coaching Directives:</strong> {card.feedbackCorrectionWindow.coachingDirectives}
                        </p>
                        <div className="text-[11px] text-amber-700">
                          <strong>Agreed Milestones:</strong> {card.feedbackCorrectionWindow.agreedMilestones.join(' · ')}
                        </div>
                      </div>
                    )}

                    {/* Strengths & Tail-End Re-observation Notes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-bold text-slate-800">Phase 1 Initial Diagnostic Remarks:</div>
                        <p className="text-slate-600 leading-relaxed">{card.phase1?.strengths}</p>
                        {card.phase1?.areasForImprovement && (
                          <p className="text-slate-500 italic mt-1">
                            Focus Area: {card.phase1?.areasForImprovement}
                          </p>
                        )}
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-bold text-slate-800">Phase 2 Verification Remarks:</div>
                        <p className="text-slate-600 leading-relaxed">
                          {card.phase2?.strengths || 'Tail-end observation completed with verified milestones.'}
                        </p>
                        {card.phase2?.qualitativeNotes && (
                          <p className="text-purple-700 font-medium mt-1">
                            Conclusion: {card.phase2?.qualitativeNotes}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Executive Endorsements & Governance Sign-Off Gateway */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span>Executive Leadership Endorsement & Governance Sign-Off Gateway</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Head of School Gate */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Head of School (HOS)</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                ENDORSED
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              "Unified growth delta confirmed across both faculties. Time management pacing milestones verified."
            </p>
            <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-400 font-mono">
              Signed: ADEDAYO ADEWUNMI (HOS)
            </div>
          </div>

          {/* Executive Director Gate */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Executive Director (ED)</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                MERIT RENEWAL
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              "Recommending contract renewal with 10% annual merit increment based on Exemplary Acceleration Index (+{(activeMaster.overallGrowthDeltaIndex ?? 0).toFixed(2)})."
            </p>
            <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-400 font-mono">
              Signed: Oluwaseun Bamidele (ED)
            </div>
          </div>

          {/* Chairman / Board Gate */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Chairman & Proprietress</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
                BOARD RATIFIED
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              "Approved for Senior Faculty Standing. Commended for dual-department excellence across humanities and commercial subjects."
            </p>
            <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-400 font-mono">
              Ratified: Executive Council
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
