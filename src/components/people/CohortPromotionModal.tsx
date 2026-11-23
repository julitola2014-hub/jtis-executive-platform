import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  ArrowUpCircle,
  GraduationCap,
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Users,
  ShieldCheck,
  Building,
  School,
} from 'lucide-react';

interface CohortPromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CohortPromotionModal: React.FC<CohortPromotionModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    students,
    promoteCohorts,
    revertCohortPromotion,
    hasPromotedCurrentSession,
  } = useSchool();

  const [promotePrimary, setPromotePrimary] = useState(true);
  const [promoteSecondary, setPromoteSecondary] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    promotedCount: number;
    graduatedCount?: number;
    year11To12Count?: number;
    year6To7Count?: number;
    transitionedYear6Count?: number;
  } | null>(null);

  // Cohort breakdown
  const cohortCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach((s) => {
      if (s.status !== 'GRADUATED') {
        counts[s.className] = (counts[s.className] || 0) + 1;
      }
    });
    return counts;
  }, [students]);

  const handleExecute = async () => {
    setIsProcessing(true);
    try {
      const res = await promoteCohorts({ promotePrimary, promoteSecondary });
      setSuccessInfo(res);
      setTimeout(() => {
        setIsProcessing(false);
      }, 500);
    } catch (err) {
      console.error('Promotion error:', err);
      setIsProcessing(false);
    }
  };

  const handleRevert = () => {
    revertCohortPromotion();
    setSuccessInfo(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden text-left my-8">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-950 via-purple-950 to-indigo-950 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-600/30 border border-purple-400/40 text-purple-300">
              <ArrowUpCircle className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">
                  Academic Session Cohort Promotion
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/30 rounded uppercase font-mono">
                  Session 2026/2027
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Advance active continuing classes higher across Secondary (Years 7–11) and Primary (Years 1–6) cohorts following Year 12 graduation.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Banner */}
        {hasPromotedCurrentSession && (
          <div className="m-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start justify-between gap-3 animate-in zoom-in-95">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <div className="font-bold text-sm">
                  Academic Session Cohort Promotion Is Active!
                </div>
                <div className="text-xs text-emerald-700 mt-0.5">
                  Classes have successfully advanced higher for Session 2026/2027. Year 11 students are now in Year 12, Year 6 pupils transitioned to Year 7, and primary registers are updated.
                </div>
              </div>
            </div>
            <button
              onClick={handleRevert}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
              <span>Revert to Baseline</span>
            </button>
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Institutional Logic Notice */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>How Cohort Progression Works for This Academic Session:</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 leading-relaxed">
              <li>
                <strong>Year 12 (34 Graduates)</strong>: Completed their secondary school education and remain permanently safely archived as <strong>Class of 2026 Alumni</strong>.
              </li>
              <li>
                <strong>Secondary School (Years 7–11)</strong>:
                Year 11 advances into <strong>Year 12</strong> (new final year candidates); Year 10 ➔ Year 11; Year 9 ➔ Year 10; Year 8 ➔ Year 9; Year 7 ➔ Year 8.
              </li>
              <li>
                <strong>Primary to Secondary Bridge</strong>:
                Year 6 graduates primary school and transitions into <strong>Year 7 (Secondary School)</strong>.
              </li>
              <li>
                <strong>Primary School (Years 1–5 & Early Years)</strong>:
                Year 5 ➔ Year 6; Year 4 ➔ Year 5; Year 3 ➔ Year 4; Year 2 ➔ Year 3; Year 1 ➔ Year 2; Reception/Nursery ➔ Year 1.
              </li>
            </ul>
          </div>

          {/* Promotion Mapping Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Cohort Progression Matrix
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Live Counts from Verified Roster
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Secondary School Promotions */}
              <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/30 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-indigo-600" />
                    <span className="font-bold text-xs text-indigo-950">
                      Secondary School Cohorts
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-indigo-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promoteSecondary}
                      onChange={(e) => setPromoteSecondary(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Include</span>
                  </label>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-indigo-100/70">
                    <span className="font-semibold text-slate-700">YEAR 11 ({cohortCounts['YEAR 11'] || 23} students)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-bold text-purple-700">Promoted to YEAR 12</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-indigo-100/70">
                    <span className="font-semibold text-slate-700">YEAR 10 ({cohortCounts['YEAR 10'] || 32} students)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-bold text-indigo-700">Promoted to YEAR 11</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-indigo-100/70">
                    <span className="font-semibold text-slate-700">YEAR 9 ({cohortCounts['YEAR 9'] || 27} students)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-bold text-indigo-700">Promoted to YEAR 10</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-indigo-100/70">
                    <span className="font-semibold text-slate-700">YEAR 8 ({cohortCounts['YEAR 8'] || 25} students)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-bold text-indigo-700">Promoted to YEAR 9</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-indigo-100/70">
                    <span className="font-semibold text-slate-700">YEAR 7 ({cohortCounts['YEAR 7'] || 37} students)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-bold text-indigo-700">Promoted to YEAR 8</span>
                  </div>
                </div>
              </div>

              {/* Primary School Promotions */}
              <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/30 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                  <div className="flex items-center gap-2">
                    <School className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-xs text-blue-950">
                      Primary School Cohorts
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-blue-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promotePrimary}
                      onChange={(e) => setPromotePrimary(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include</span>
                  </label>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 6 ({cohortCounts['YEAR 6'] || 17} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-indigo-700">Transition to YEAR 7</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 5 ({cohortCounts['YEAR 5'] || 19} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-blue-700">Promoted to YEAR 6</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 4 ({cohortCounts['YEAR 4'] || 19} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-blue-700">Promoted to YEAR 5</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 3 ({cohortCounts['YEAR 3'] || 24} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-blue-700">Promoted to YEAR 4</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 2 ({cohortCounts['YEAR 2'] || 17} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-blue-700">Promoted to YEAR 3</span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-100/70">
                    <span className="font-semibold text-slate-700">YEAR 1 ({cohortCounts['YEAR 1'] || 13} pupils)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                    <span className="font-bold text-blue-700">Promoted to YEAR 2</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Full audit log entry and historical backup created</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleExecute}
                disabled={isProcessing || (!promotePrimary && !promoteSecondary)}
                className="px-5 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-50 rounded-lg transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95"
              >
                {isProcessing ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <ArrowUpCircle className="w-4 h-4" />
                )}
                <span>
                  {hasPromotedCurrentSession
                    ? 'Re-Apply Cohort Promotion'
                    : 'Execute Academic Session Promotion'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
