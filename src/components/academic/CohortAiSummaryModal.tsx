import React, { useState } from 'react';
import {
  X,
  Printer,
  Sparkles,
  Award,
  AlertTriangle,
  Lightbulb,
  Building2,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { AcademicTierSummary } from '../../types';
import { SCHOOL_INFO } from '../../data/mockData';
import { JuliTolaLogo } from '../common/JuliTolaLogo';
import { appFetch } from '../../utils/apiResolution';

interface CohortAiSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: AcademicTierSummary;
  selectedDepartment: string;
  selectedClass: string;
}

export const CohortAiSummaryModal: React.FC<CohortAiSummaryModalProps> = ({
  isOpen,
  onClose,
  summary,
  selectedDepartment,
  selectedClass,
}) => {
  if (!isOpen) return null;

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [data, setData] = useState<{
    executiveBriefing: string;
    keyVulnerabilities: string[];
    strategicDirectives: string[];
  } | null>(null);

  const fetchCohortAnalysis = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await appFetch('/api/academic/cohort-ai-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: selectedDepartment,
          className: selectedClass,
          summary,
        }),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to generate cohort summary.');
      }

      setData(resData.cohortSummary);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error generating cohort summary.');
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchCohortAnalysis();
  }, [selectedDepartment, selectedClass]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80 no-print">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Board Governance Dossier
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                Gemini 3.8 Flash Cohort Engine
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Academic Tier Synthesis & Executive Briefing
            </h2>
            <div className="text-xs text-slate-500 mt-0.5">
              Scope: <strong>{selectedDepartment === 'All' ? 'Whole School' : selectedDepartment}</strong> · Class: <strong>{selectedClass}</strong> · Evaluated: <span className="font-mono font-semibold">{summary.totalEvaluated} learners</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print A4</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs font-semibold text-rose-800 no-print">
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
          {/* Institutional Top Lockup */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <JuliTolaLogo size={46} />
              <div>
                <h3 className="text-base font-bold text-slate-950 uppercase font-serif">
                  {SCHOOL_INFO.name}
                </h3>
                <p className="text-xs text-slate-500 italic">
                  Academic Quality Assurance Council · Session 2026/2027
                </p>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="font-bold text-slate-900">BOARD BRIEFING</div>
              <div className="text-slate-500">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>

          {/* Metric Quad */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                Green Tier (Excellence)
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-900 mt-0.5">
                {summary.greenCount}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-semibold">
                {summary.greenPercentage}% · 80-100% A1
              </div>
            </div>

            <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-xl">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                Blue Tier (High-Potential)
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-sky-900 mt-0.5">
                {summary.blueCount}
              </div>
              <div className="text-[11px] text-sky-700 mt-0.5 font-semibold">
                {summary.bluePercentage}% · Creative/Verbal
              </div>
            </div>

            <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-xl">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
                Red Tier (Intervention)
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-rose-900 mt-0.5">
                {summary.redCount}
              </div>
              <div className="text-[11px] text-rose-700 mt-0.5 font-semibold">
                {summary.redPercentage}% · Sub-50% / Core Fail
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                School Average
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {summary.averageSchoolScore}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Math fails: {summary.mathFailuresCount} · Eng: {summary.englishFailuresCount}
              </div>
            </div>
          </div>

          {/* AI Executive Briefing Narrative */}
          {isLoading ? (
            <div className="p-8 text-center border border-slate-200 rounded-xl space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600" />
              <div className="text-xs font-semibold text-slate-700">
                Generating Cohort Analysis with Gemini 3.8 Flash...
              </div>
            </div>
          ) : data ? (
            <div className="space-y-5">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                  Executive Briefing for Chairman & Executive Director:
                </span>
                <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-sans">
                  {data.executiveBriefing}
                </p>
              </div>

              {/* 2-Column: Friction Points & Directives */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-rose-50/50 border border-rose-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-950">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Identified Academic Vulnerabilities:</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-rose-900">
                    {data.keyVulnerabilities.map((v, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-rose-600">!</span>
                        <span>{v}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-950">
                    <Lightbulb className="w-4 h-4 text-blue-600" />
                    <span>HOD Directives & Remedial Actions:</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-blue-900">
                    {data.strategicDirectives.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-blue-600">→</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50/80 no-print">
          <div className="text-[11px] text-slate-500">
            Certified for Board of Governors Review · Confidential Institutional Document
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
