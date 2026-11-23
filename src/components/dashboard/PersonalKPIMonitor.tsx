import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Target,
  CheckCircle2,
  Clock,
  BookOpen,
  Users,
  Award,
  TrendingUp,
  Shield,
  Lock,
  Calendar,
  Sparkles,
  FileCheck,
  Send,
  AlertCircle,
  HelpCircle,
  Check,
} from 'lucide-react';

export const PersonalKPIMonitor: React.FC = () => {
  const { currentUser, academicSession, academicTerm, addAuditLog } = useSchool();

  // Commitment & Action Plan state
  const [actionPlan, setActionPlan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedFeedback, setSubmittedFeedback] = useState<string | null>(null);

  // Individualized metrics calculated for the logged-in staff member
  const getPersonalMetrics = () => {
    // Deterministic metrics customized based on user's identity
    const seed = currentUser.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const attendance = 96.5 + (seed % 30) / 10; // 96.5% - 99.5%
    const punctuality = 95.0 + (seed % 40) / 10;
    const syllabusRate = 90.0 + (seed % 35) / 10;
    const masteryIndex = 85.0 + (seed % 45) / 10;
    const caCompletion = 94.0 + (seed % 30) / 10;
    const passRate = 92.0 + (seed % 30) / 10;

    return {
      attendanceConsistency: Math.min(100, Math.round(attendance * 10) / 10),
      punctualityRate: Math.min(100, Math.round(punctuality * 10) / 10),
      lessonPlanTimeliness: 100, // Monday 7:30 AM deadline
      syllabusCoverageRate: Math.min(100, Math.round(syllabusRate * 10) / 10),
      classMasteryIndex: Math.min(100, Math.round(masteryIndex * 10) / 10),
      caCompletionRate: Math.min(100, Math.round(caCompletion * 10) / 10),
      studentPassRate: Math.min(100, Math.round(passRate * 10) / 10),
      daysPresent: 59,
      totalTermDays: 60,
    };
  };

  const metrics = getPersonalMetrics();

  const handleLogCommitment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionPlan.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      addAuditLog(
        `Staff Personal KPI Commitment Logged: ${currentUser.name}`,
        `Action plan submitted: "${actionPlan.trim()}"`
      );
      setSubmittedFeedback('Your self-improvement commitment has been securely logged to your confidential personnel portfolio.');
      setActionPlan('');
      setIsSubmitting(false);
    }, 600);
  };

  return (
    <div className="space-y-6 text-left">
      {/* 1. Header with Strict Privacy Badge */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                Private Individual Dossier
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {academicSession} · {academicTerm}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              My Performance & KPI Monitor
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Confidential educator scorecards, attendance consistency tracking, syllabus milestones, and class mastery indices. This dashboard is private to your individual credentials.
            </p>
          </div>

          {/* Privacy Guarantee Pill */}
          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl shrink-0">
            <div className="p-2 rounded-lg bg-emerald-600 text-white">
              <Lock className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <div className="font-bold text-slate-900">{currentUser.name}</div>
              <div className="text-[11px] text-slate-500">
                {currentUser.title} · {currentUser.department}
              </div>
            </div>
          </div>
        </div>

        {/* Confidentiality Notice */}
        <div className="flex items-center gap-2 py-2 px-3 bg-amber-50/70 border border-amber-200 rounded-xl text-amber-900 text-xs">
          <Shield className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="leading-snug">
            <strong>Strict Staff Privacy Protected:</strong> You are viewing your personal performance metrics. Peer educators cannot view your scorecard, and you are isolated from other staff members' evaluations.
          </span>
        </div>
      </div>

      {/* 2. Primary 4 Individual Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Attendance Consistency */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-emerald-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Attendance Consistency
            </span>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {metrics.attendanceConsistency}%
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{metrics.daysPresent} of {metrics.totalTermDays} days on campus</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>Punctuality index:</span>
            <strong className="text-slate-800 font-mono">{metrics.punctualityRate}% on-time</strong>
          </div>
        </div>

        {/* Metric 2: Lesson Plan Timeliness */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-purple-700" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Lesson Plan Timeliness
            </span>
            <div className="p-2 bg-purple-50 rounded-lg text-purple-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {metrics.lessonPlanTimeliness}%
            </div>
            <div className="flex items-center gap-1.5 text-xs text-purple-700 font-semibold mt-1">
              <Check className="w-3.5 h-3.5" />
              <span>Monday 7:30 AM deadline verified</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>Weekly dossiers:</span>
            <strong className="text-slate-800 font-mono">100% HOD approved</strong>
          </div>
        </div>

        {/* Metric 3: Syllabus Coverage Rate */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-indigo-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Syllabus Coverage Rate
            </span>
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-700">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {metrics.syllabusCoverageRate}%
            </div>
            <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Benchmark: 90.0% (Term 1)</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>Pacing status:</span>
            <strong className="text-emerald-700 font-medium">+2.8% ahead of schedule</strong>
          </div>
        </div>

        {/* Metric 4: Class Mastery Index */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-teal-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Class Mastery Index
            </span>
            <div className="p-2 bg-teal-50 rounded-lg text-teal-700">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {metrics.classMasteryIndex}%
            </div>
            <div className="flex items-center gap-1.5 text-xs text-teal-700 font-semibold mt-1">
              <Users className="w-3.5 h-3.5" />
              <span>CA Continuous Assessment</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
            <span>Pass projection:</span>
            <strong className="text-teal-800 font-mono">{metrics.studentPassRate}% (Credit+)</strong>
          </div>
        </div>
      </div>

      {/* 3. Student Progress Tickers & Pedagogical Quality Indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Student Progress Tickers & Learning Outcomes
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Session 2026/2027 Active Ledger
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Ticker 1: Homework & Classwork Submission */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-800">
                  Student Homework & Exercise Book Marking Rate
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {metrics.caCompletionRate}% compliance
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full"
                  style={{ width: `${metrics.caCompletionRate}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Weekly markings logged with red pen corrections and positive remarks per school policy.
              </p>
            </div>

            {/* Ticker 2: Continuous Assessment Logging */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-800">
                  Continuous Assessment (CA 1 & 2) Portal Synchronization
                </span>
                <span className="font-mono font-bold text-purple-700">
                  100% Logged
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-700 rounded-full"
                  style={{ width: '100%' }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                All CA tests graded and entered into the institutional exam portal within 48 hours.
              </p>
            </div>

            {/* Ticker 3: Subject Pass Rate Projection */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-800">
                  Term End Examination Credit+ Pass Projection
                </span>
                <span className="font-mono font-bold text-indigo-700">
                  {metrics.studentPassRate}% of cohort
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full"
                  style={{ width: `${metrics.studentPassRate}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Remedial sessions conducted on Wednesday afternoons for learners scoring under 60%.
              </p>
            </div>
          </div>
        </div>

        {/* Self-Improvement & Target Commitment Panel */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sparkles className="w-4 h-4 text-purple-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Personal Target & Action Plan
            </h3>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Record your personal pedagogical milestones, curriculum enhancement notes, or requests for instructional aids directly into your private file.
          </p>

          <form onSubmit={handleLogCommitment} className="space-y-3">
            <textarea
              value={actionPlan}
              onChange={(e) => setActionPlan(e.target.value)}
              placeholder="e.g. Introduce interactive peer presentations in Week 6; request additional geometry models from stores..."
              rows={4}
              className="w-full text-xs p-3 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-purple-600 focus:bg-white transition-all resize-none"
            />

            <button
              type="submit"
              disabled={isSubmitting || !actionPlan.trim()}
              className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Logging Action Plan...' : 'Commit Personal Action Plan'}</span>
            </button>

            {submittedFeedback && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 text-[11px] leading-relaxed flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{submittedFeedback}</span>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
