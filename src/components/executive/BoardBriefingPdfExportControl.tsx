import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  Building2,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { ACTIVE_DASHBOARD_DATE_VARIABLE } from '../../utils/executiveBriefingGenerator';
import { appFetch } from '../../utils/apiResolution';

export const BoardBriefingPdfExportControl: React.FC<{
  sessionDate?: string;
  variant?: 'button' | 'card' | 'compact';
}> = ({ sessionDate = ACTIVE_DASHBOARD_DATE_VARIABLE, variant = 'card' }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [lastDownloadedAt, setLastDownloadedAt] = useState<string | null>(null);

  const handleExportPdf = async () => {
    setIsExporting(true);
    const pdfUrl = `/api/report/export-pdf?sessionDate=${encodeURIComponent(sessionDate)}`;
    try {
      const response = await appFetch(pdfUrl);
      if (!response.ok) throw new Error('Failed to download PDF briefing');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Julitola_International_Schools_JTIS_Board_Briefing_${sessionDate.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setLastDownloadedAt(new Date().toLocaleTimeString());
    } catch (err: any) {
      console.error('PDF export error:', err);
      // No unauthenticated fallback: a plain navigation cannot carry the session token and would only be refused.
      window.alert(err?.message || 'The board briefing PDF could not be generated. Please sign in again and retry.');
    } finally {
      setIsExporting(false);
    }
  };

  if (variant === 'button') {
    return (
      <button
        onClick={handleExportPdf}
        disabled={isExporting}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg shadow-xs transition-all active:scale-95 cursor-pointer"
        title={`Download official Board Briefing PDF (${sessionDate})`}
      >
        {isExporting ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
            <span>Generating Board Briefing PDF...</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Export Official Board PDF</span>
          </>
        )}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={handleExportPdf}
          disabled={isExporting}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-2xs transition-colors cursor-pointer"
        >
          {isExporting ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
          )}
          <span>One-Click Board Briefing (PDF)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                One-Click Board Briefing Generator
              </h3>
              <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 rounded-full">
                JTIS Standards · JTOS
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Formal institutional report for Julitola International Schools (JTIS) Board of Governors ({sessionDate}).
            </p>
          </div>
        </div>

        <button
          onClick={handleExportPdf}
          disabled={isExporting}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-400 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer self-start sm:self-auto"
        >
          {isExporting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-slate-900" />
              <span>Compiling Board PDF...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4 text-slate-900" />
              <span>Download Board Briefing (PDF)</span>
            </>
          )}
        </button>
      </div>

      {/* Report Structure Indicators */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Julitola International Schools (JTIS) Accreditation Seal</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Includes official compliance grade (A- 0.9420), statutory checklist, and dual sign-off blocks.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Active Session Parameters</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Locked to session date ({sessionDate}, Week 3) with dynamic financial variance matrices.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
          <div className="flex items-center gap-1.5 text-indigo-400 font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gemini Remedial Directives</span>
          </div>
          <p className="text-[11px] text-slate-300">
            5 Core Principles of Accountability workflow with 24h to 48h remedial enforcement timelines.
          </p>
        </div>
      </div>

      {lastDownloadedAt && (
        <div className="mt-3 text-[11px] text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Briefing downloaded successfully at {lastDownloadedAt}. Ready for board presentation.</span>
        </div>
      )}
    </div>
  );
};
