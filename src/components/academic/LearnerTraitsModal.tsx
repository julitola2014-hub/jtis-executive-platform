import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  AlertCircle,
  Sparkles,
  Save,
  MessageSquare,
  HelpCircle,
  Lightbulb,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { StudentReportCard, LearnerTraits, AcademicTier } from '../../types';
import { appFetch } from '../../utils/apiResolution';

interface LearnerTraitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportCard: StudentReportCard | null;
  onSaved: (updatedCard: StudentReportCard) => void;
  currentUserRole?: string;
  currentUserName?: string;
}

export const LearnerTraitsModal: React.FC<LearnerTraitsModalProps> = ({
  isOpen,
  onClose,
  reportCard,
  onSaved,
  currentUserRole = 'HOD',
  currentUserName = 'Staff Member',
}) => {
  if (!isOpen || !reportCard) return null;

  const [traits, setTraits] = useState<LearnerTraits>(() => ({
    participatesVerbally: Boolean(reportCard.learnerTraits?.participatesVerbally),
    strugglesWithExamExecution: Boolean(reportCard.learnerTraits?.strugglesWithExamExecution),
    creativeThinker: Boolean(reportCard.learnerTraits?.creativeThinker),
    inattentive: Boolean(reportCard.learnerTraits?.inattentive),
    homeworkConsistency: reportCard.learnerTraits?.homeworkConsistency || 'Moderate',
    teacherNotes: reportCard.learnerTraits?.teacherNotes || '',
  }));

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync when report card changes
  useEffect(() => {
    if (reportCard) {
      setTraits({
        participatesVerbally: Boolean(reportCard.learnerTraits?.participatesVerbally),
        strugglesWithExamExecution: Boolean(reportCard.learnerTraits?.strugglesWithExamExecution),
        creativeThinker: Boolean(reportCard.learnerTraits?.creativeThinker),
        inattentive: Boolean(reportCard.learnerTraits?.inattentive),
        homeworkConsistency: reportCard.learnerTraits?.homeworkConsistency || 'Moderate',
        teacherNotes: reportCard.learnerTraits?.teacherNotes || '',
      });
    }
  }, [reportCard]);

  // Real-time simulated tier prediction based on toggles
  const predictedTier: { tier: AcademicTier; badge: string; reason: string } = React.useMemo(() => {
    const subjects = reportCard.subjects || [];
    const coreFailed = subjects.some(
      (s) =>
        (s.subjectName.toUpperCase().includes('MATHEMATICS') || s.subjectName.toUpperCase().includes('ENGLISH')) &&
        s.finalScore < 50
    );
    const anySub50 = subjects.some((s) => s.finalScore < 50);

    const creativeAvg =
      subjects
        .filter((s) => /BUSINESS|CULTURAL|ART|COMMERCE|LITERATURE/.test(s.subjectName.toUpperCase()))
        .reduce((sum, s, _, arr) => sum + s.finalScore / (arr.length || 1), 0) || 70;

    const calcAvg =
      subjects
        .filter((s) => /MATH|SCIENCE|PHYSICS|CHEMISTRY|QUANTITATIVE/.test(s.subjectName.toUpperCase()))
        .reduce((sum, s, _, arr) => sum + s.finalScore / (arr.length || 1), 0) || 60;

    const hasCreative = creativeAvg >= 70 || traits.creativeThinker || traits.participatesVerbally;
    const hasCalcGap = (creativeAvg - calcAvg >= 18) || calcAvg < 55 || traits.strugglesWithExamExecution;

    if (coreFailed && !traits.creativeThinker) {
      return {
        tier: 'RED',
        badge: 'Immediate Intervention Required',
        reason: 'Core baseline subject failure takes precedence.',
      };
    }

    if (hasCreative && hasCalcGap) {
      return {
        tier: 'BLUE',
        badge: 'High-Potential Track',
        reason: 'Creative & verbal strengths combined with execution friction in calculation modules.',
      };
    }

    if (anySub50) {
      return {
        tier: 'RED',
        badge: 'Immediate Intervention Required',
        reason: 'One or more subjects below 50% threshold.',
      };
    }

    if (reportCard.averageScore >= 80) {
      return {
        tier: 'GREEN',
        badge: 'Excellence Track',
        reason: 'Maintaining Distinction baseline (80-100% A1).',
      };
    }

    return {
      tier: 'PROGRESSING',
      badge: 'Standard Progress Track',
      reason: 'Solid consistent progress across all modules.',
    };
  }, [traits, reportCard]);

  const handleToggle = (field: keyof Omit<LearnerTraits, 'homeworkConsistency' | 'teacherNotes' | 'updatedAt' | 'updatedBy'>) => {
    setTraits((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await appFetch(`/api/academic/traits/${reportCard.studentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traits,
          updatedBy: `${currentUserName} (${currentUserRole})`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save learner traits.');
      }

      onSaved(data.reportCard);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error updating traits.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Departmental Observation Desk
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                learner_traits
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Behavioral Traits & Insight Checklist: {reportCard.studentName}
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              {reportCard.className} · Admission: <span className="font-mono">{reportCard.admissionNo}</span> · Avg: <span className="font-mono font-semibold">{reportCard.averageScore}%</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 mx-6 mt-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800 font-semibold">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-rose-600 hover:text-rose-900 cursor-pointer font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Dynamic Insight Tier Live Predictor */}
          <div
            className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${
              predictedTier.tier === 'RED'
                ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                : predictedTier.tier === 'GREEN'
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                : predictedTier.tier === 'BLUE'
                ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide">
                  Live Segmented Insight Tier:
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold ${
                    predictedTier.tier === 'RED'
                      ? 'bg-rose-600 text-white'
                      : predictedTier.tier === 'GREEN'
                      ? 'bg-emerald-600 text-white'
                      : predictedTier.tier === 'BLUE'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-700 text-white'
                  }`}
                >
                  {predictedTier.badge}
                </span>
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {predictedTier.reason}
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] font-bold uppercase block opacity-70">
                Current Average
              </span>
              <span className="text-lg font-bold font-mono tabular-nums">
                {reportCard.averageScore}%
              </span>
            </div>
          </div>

          {/* 4 Core Behavioral Toggles Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
            <div className="p-3 bg-slate-50/80 text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Observable Behavioral Toggles (HOD & Subject Teacher Input)</span>
              <span className="text-slate-500 font-normal">Click toggle to flip status</span>
            </div>

            {/* Toggle 1: Participates Verbally */}
            <div className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="space-y-0.5 pr-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Participates Verbally
                  </span>
                  {traits.participatesVerbally && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-semibold">
                      Active Oral Contributor
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Learner demonstrates high comprehension during oral questioning, debate, or verbal presentations, often explaining concepts more effectively out loud than on paper.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle('participatesVerbally')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  traits.participatesVerbally ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    traits.participatesVerbally ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 2: Struggles with Exam Execution */}
            <div className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="space-y-0.5 pr-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Struggles with Exam Execution
                  </span>
                  {traits.strugglesWithExamExecution && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
                      Testing Friction
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Exhibits a sharp divergence between continuous assessment coursework and timed terminal examination scores. May suffer from time anxiety or calculation procedure hurdles.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle('strugglesWithExamExecution')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  traits.strugglesWithExamExecution ? 'bg-amber-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    traits.strugglesWithExamExecution ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 3: Creative Thinker */}
            <div className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="space-y-0.5 pr-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Creative Thinker
                  </span>
                  {traits.creativeThinker && (
                    <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-semibold">
                      High Conceptual Potential
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Displays lateral problem-solving, innovative design in cultural & creative art or business enterprise projects, and generates rich non-traditional solutions.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle('creativeThinker')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  traits.creativeThinker ? 'bg-purple-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    traits.creativeThinker ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 4: Inattentive */}
            <div className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="space-y-0.5 pr-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    Inattentive
                  </span>
                  {traits.inattentive && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
                      Focus Support Needed
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Prone to distractibility during lengthy lecture blocks or independent desk drills; benefits from structured front-row seating and micro-milestone check-ins.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle('inattentive')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  traits.inattentive ? 'bg-rose-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    traits.inattentive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Homework Consistency & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Homework & Project Consistency
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['High', 'Moderate', 'Low'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setTraits((prev) => ({ ...prev, homeworkConsistency: level }))}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      traits.homeworkConsistency === level
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Pedagogical Notes & HOD Observations
              </label>
              <textarea
                rows={3}
                value={traits.teacherNotes || ''}
                onChange={(e) => setTraits((prev) => ({ ...prev, teacherNotes: e.target.value }))}
                placeholder="Log specific classroom behavioral notes, remedial clinic attendance, or specific calculation vs verbal observations..."
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:border-transparent resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/80">
          <div className="text-[11px] text-slate-500">
            Last logged by: <span className="font-semibold text-slate-700">{traits.updatedBy || 'Academic Registry'}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving & Re-Evaluating Tier...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Traits & Update Tier</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
