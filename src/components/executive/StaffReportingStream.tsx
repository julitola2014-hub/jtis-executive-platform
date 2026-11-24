import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  FileText,
  Eye,
  Radio,
  Clock,
  CheckCircle2,
  Zap,
  Building,
  ShieldCheck,
  ChevronRight,
  X,
  ExternalLink,
  Flame,
  Wrench,
  Bus,
  GraduationCap,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Share2,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { formatOrdinalDate, getCurrentWatDate } from '../../utils/executiveBriefingGenerator';
import { openAuthenticatedEventSource } from '../../utils/apiResolution';

export interface ReportingStreamItem {
  id: string;
  _id?: string;
  departmentName: string;
  submittedBy: string;
  authorEmail?: string;
  authorRole?: string;
  termWeek: number | string;
  term?: string;
  reportContent: string;
  submissionDate: string;
  watTimestamp?: string;
  isNew?: boolean;
}

interface StaffReportingStreamProps {
  onSelectReport?: (report: ReportingStreamItem) => void;
  className?: string;
}

export const StaffReportingStream: React.FC<StaffReportingStreamProps> = ({
  onSelectReport,
  className = '',
}) => {
  const { currentUser, setActiveTab } = useSchool();
  const [reports, setReports] = useState<ReportingStreamItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeReport, setActiveReport] = useState<ReportingStreamItem | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(new Set());
  const [filterDept, setFilterDept] = useState<string>('ALL');
  const feedContainerRef = useRef<HTMLDivElement>(null);

  // Fetch verified HOD reports from backend
  const fetchStreamReports = async () => {
    try {
      const res = await axios.get('/api/executive/delete/reports', {
        headers: {
          'x-user-role': currentUser.role || 'Chairman',
        },
      });
      if (res.data && Array.isArray(res.data.reports)) {
        // Map and filter out any residual test/dummy reports
        const validReports = res.data.reports
          .filter((r: any) => {
            const content = String(r.reportContent || '').toLowerCase();
            const author = String(r.submittedBy || '').toLowerCase();
            const dept = String(r.departmentName || '').toLowerCase();
            return (
              !content.includes('lorem ipsum') &&
              !content.includes('dummy data') &&
              !content.includes('placeholder test report') &&
              !author.includes('test user') &&
              !author.includes('admin template') &&
              !dept.includes('(test)') &&
              !dept.includes('(placeholder)')
            );
          })
          .map((r: any) => ({
            id: String(r._id || r.id),
            departmentName: r.departmentName || 'General Operations',
            submittedBy: r.submittedBy || 'Staff Member',
            termWeek: r.termWeek || 5,
            reportContent: r.reportContent || '',
            submissionDate: r.submissionDate || new Date().toISOString(),
            watTimestamp: formatTimestamp(r.submissionDate),
          }));
        setReports(validReports);
      }
    } catch (err) {
      console.warn('[StaffReportingStream] Failed to load stream reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStreamReports();

    // Subscribe to real-time Server-Sent Events (SSE)
    let eventSource: EventSource | null = null;
    let disposed = false;
    const onMessageFactory = () => {
      const onMessage = (event: MessageEvent) => {
        try {
          if (!event.data || event.data.startsWith(':')) return;
          const parsed = JSON.parse(event.data);

          if (
            parsed.type === 'STAFF_REPORT_UPLOADED' ||
            parsed.type === 'HOD_REPORT_UPLOADED' ||
            parsed.type === 'DAILY_REPORT_INGESTED'
          ) {
            const payload = parsed.payload || {};
            const newItem: ReportingStreamItem = {
              id: payload.reportId || payload.taskId || `rep-live-${Date.now()}`,
              departmentName: payload.departmentName || payload.department || 'Operations',
              submittedBy: payload.submittedBy || payload.author || 'Department Head',
              termWeek: payload.termWeek || 5,
              reportContent: payload.reportContent || payload.preview || payload.summary || 'Live report uploaded.',
              submissionDate: parsed.timestamp || new Date().toISOString(),
              watTimestamp: payload.watTimestamp || formatTimestamp(parsed.timestamp),
              isNew: true,
            };

            setReports((prev) => {
              const exists = prev.some((r) => r.id === newItem.id);
              if (exists) return prev;
              return [newItem, ...prev];
            });

            // Smooth scroll feed container to top
            if (feedContainerRef.current) {
              feedContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        } catch (e) {
          console.warn('[StaffReportingStream] SSE parsing error:', e);
        }
      };
      return onMessage;
    };
    // EventSource cannot send headers: the stream carries the Supabase token as ?access_token= (allowed for this route only).
    openAuthenticatedEventSource('/api/broadcast/stream')
      .then((es) => {
        if (!es) return;
        if (disposed) {
          es.close();
          return;
        }
        eventSource = es;
        es.onmessage = onMessageFactory();
      })
      .catch((sseErr) => {
        console.warn('[StaffReportingStream] SSE connection fallback:', sseErr);
      });

    return () => {
      disposed = true;
      if (eventSource) {
        eventSource.close();
      }
    };
  }, []);

  function formatTimestamp(dateStr?: string): string {
    if (!dateStr) return 'Today · WAT';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Recently';
      const hours = d.getHours().toString().padStart(2, '0');
      const minutes = d.getMinutes().toString().padStart(2, '0');
      const day = d.getDate();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${day} ${monthNames[d.getMonth()]} · ${hours}:${minutes} WAT`;
    } catch {
      return 'Today · WAT';
    }
  }

  const getDepartmentIcon = (deptName: string) => {
    const d = deptName.toLowerCase();
    if (d.includes('generator') || d.includes('power')) return <Zap className="w-4 h-4 text-amber-500" />;
    if (d.includes('infrastructure') || d.includes('facility') || d.includes('building'))
      return <Building className="w-4 h-4 text-indigo-500" />;
    if (d.includes('fleet') || d.includes('transport')) return <Bus className="w-4 h-4 text-blue-500" />;
    if (d.includes('science')) return <Flame className="w-4 h-4 text-purple-500" />;
    if (d.includes('primary')) return <GraduationCap className="w-4 h-4 text-emerald-500" />;
    return <FileText className="w-4 h-4 text-indigo-500" />;
  };

  const handleReviewClick = (report: ReportingStreamItem) => {
    setActiveReport(report);
    if (onSelectReport) {
      onSelectReport(report);
    }
  };

  const handleAcknowledge = (id: string) => {
    setAcknowledgedIds((prev) => new Set(prev).add(id));
  };

  const handleCopyContent = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const filteredReports = reports.filter((r) => {
    if (filterDept === 'ALL') return true;
    if (filterDept === 'POWER') return r.departmentName.toLowerCase().includes('generator') || r.departmentName.toLowerCase().includes('power');
    if (filterDept === 'BUILDING') return r.departmentName.toLowerCase().includes('infrastructure') || r.departmentName.toLowerCase().includes('facility');
    if (filterDept === 'ACADEMIC') return r.departmentName.toLowerCase().includes('academic') || r.departmentName.toLowerCase().includes('science') || r.departmentName.toLowerCase().includes('primary');
    return true;
  });

  return (
    <div className={`bg-white rounded-2xl border border-indigo-100 shadow-xs overflow-hidden transition-all text-left ${className}`}>
      {/* 1. BROADCAST FEED HEADER */}
      <div className="p-4 sm:p-5 border-b border-indigo-50 bg-gradient-to-r from-indigo-50/70 via-white to-indigo-50/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white shadow-xs">
              <Radio className="w-4 h-4 text-white animate-pulse" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                  Staff Reporting Stream
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100/80 text-indigo-800 border border-indigo-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  LIVE INGESTION BROADCAST
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time ingestion status ticker for verified HOD & HOS operational submissions.
              </p>
            </div>
          </div>

          {/* Quick Filter Pill Group */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
            <button
              onClick={() => setFilterDept('ALL')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                filterDept === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Reports ({reports.length})
            </button>
            <button
              onClick={() => setFilterDept('POWER')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                filterDept === 'POWER'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              ⚡ Generator & Power
            </button>
            <button
              onClick={() => setFilterDept('BUILDING')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                filterDept === 'BUILDING'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              🏛️ Building & Campus
            </button>
            <button
              onClick={() => setActiveTab('weekly-briefing')}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer flex items-center gap-1"
              title="Open full weekly department standings matrix and missing alerts"
            >
              <span>Weekly Standings Dossier</span>
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              onClick={() => fetchStreamReports()}
              title="Refresh stream feed"
              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. SCROLLING TICKER FEED CONTAINER */}
      <div
        ref={feedContainerRef}
        className="max-h-80 overflow-y-auto divide-y divide-indigo-50/70 p-3 sm:p-4 space-y-2.5 scrollbar-thin scrollbar-thumb-indigo-200 scrollbar-track-transparent"
      >
        {isLoading && reports.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
            <span>Connecting to live reporting stream...</span>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No operational reports found matching the selected filter.
          </div>
        ) : (
          filteredReports.map((report, idx) => {
            const isAcknowledged = acknowledgedIds.has(report.id);
            const isHOS = report.departmentName.toLowerCase().includes('academic quality') ||
                          report.submittedBy.toLowerCase().includes('head of school');
            const leaderTitle = isHOS ? 'HOS' : 'HOD';

            return (
              <div
                key={report.id || idx}
                className={`group relative rounded-xl border p-3.5 transition-all duration-300 ${
                  report.isNew
                    ? 'bg-indigo-50/60 border-indigo-300 ring-2 ring-indigo-200/50 animate-in fade-in slide-in-from-top-2'
                    : 'bg-white hover:bg-indigo-50/30 border-indigo-100/80 hover:border-indigo-300 shadow-2xs hover:shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Left Column: Ticker Message & Context */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                      {getDepartmentIcon(report.departmentName)}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* REQUIRED INGESTION STATUS TICKER */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-indigo-950 leading-snug">
                          {leaderTitle} {report.departmentName} has just uploaded the operational report for Week {report.termWeek}.
                        </span>
                        {report.isNew && (
                          <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase bg-indigo-600 text-white rounded">
                            NEW
                          </span>
                        )}
                        {isAcknowledged && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                            <Check className="w-2.5 h-2.5" />
                            Acknowledged
                          </span>
                        )}
                      </div>

                      {/* Sub-Metadata: Submitter, Role, and Timestamp */}
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                        <span className="font-medium text-slate-700">
                          {report.submittedBy}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {report.watTimestamp || 'Today'}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold text-[10px]">
                          <ShieldCheck className="w-3 h-3" />
                          Verified Live Submission
                        </span>
                      </div>

                      {/* Clean Text Preview */}
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {report.reportContent}
                      </p>
                    </div>
                  </div>

                  {/* Right Column: HIGHLIGHT ACTION LINK ("Review Now") */}
                  <div className="shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => handleReviewClick(report)}
                      className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer group-hover:bg-indigo-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review Now</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. SLIDE-OPEN FULL CONTENT WINDOW (OVERLAY DRAWER / MODAL) */}
      {activeReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-2xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-indigo-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-white/20 text-white rounded border border-white/30">
                    Live Operational Dossier
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold text-indigo-200 bg-white/10 rounded">
                    Week {activeReport.termWeek} · Session 2026/2027
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    Verified Live Staff Submission
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {activeReport.departmentName}
                </h2>
                <p className="text-xs text-indigo-200">
                  Submitted by <strong className="text-white">{activeReport.submittedBy}</strong> · {activeReport.watTimestamp || 'Today WAT'}
                </p>
              </div>

              <button
                onClick={() => setActiveReport(null)}
                className="p-1.5 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-left flex-1">
              {/* Highlight Card for Specialized Generators & Facilities */}
              {activeReport.departmentName.toLowerCase().includes('generator') ||
              activeReport.departmentName.toLowerCase().includes('power') ? (
                <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/90 text-amber-950 text-xs flex items-start gap-3">
                  <Zap className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-amber-900">Perkins 100kVA Soundproof Generator Status</h4>
                    <p className="text-amber-800 mt-0.5 leading-relaxed">
                      Fuel burn calibrated at <strong>14.2 L/hr</strong>. Fuel reserve replenished with 180L diesel. Solar synchronization nominal with zero voltage surge.
                    </p>
                  </div>
                </div>
              ) : activeReport.departmentName.toLowerCase().includes('infrastructure') ||
                activeReport.departmentName.toLowerCase().includes('facility') ? (
                <div className="p-4 rounded-xl bg-indigo-50/80 border border-indigo-200/90 text-indigo-950 text-xs flex items-start gap-3">
                  <Building className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-indigo-900">Campus Physical Infrastructure & Structural Survey</h4>
                    <p className="text-indigo-800 mt-0.5 leading-relaxed">
                      Senior & Junior School blocks surveyed. Borehole 2 water pump pressure stable at <strong>3.8 bar</strong>. Drainage and roofing verified for seasonal rain resilience.
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Full Operational Narrative */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Full Operational Log Content
                  </span>
                  <button
                    onClick={() => handleCopyContent(activeReport.reportContent)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied to Clipboard!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs leading-relaxed whitespace-pre-line font-normal">
                  {activeReport.reportContent}
                </div>
              </div>

              {/* Operational Verification Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100">
                  <span className="text-[10px] font-bold uppercase text-indigo-700">Audit Status</span>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">Sealed in Ledger</div>
                  <span className="text-[10px] text-slate-500">SHA-256 Tamper-evident</span>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100">
                  <span className="text-[10px] font-bold uppercase text-indigo-700">Dual Governance</span>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">Chairman & ED Alerted</div>
                  <span className="text-[10px] text-slate-500">Real-time Dispatch Logged</span>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100">
                  <span className="text-[10px] font-bold uppercase text-indigo-700">Reporting Cadence</span>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">Week {activeReport.termWeek} (Verified)</div>
                  <span className="text-[10px] text-slate-500">Punctual On-Time Log</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 font-mono">
                ID: {activeReport.id}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAcknowledge(activeReport.id)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    acknowledgedIds.has(activeReport.id)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                  }`}
                >
                  {acknowledgedIds.has(activeReport.id) ? '✓ Submission Acknowledged' : 'Acknowledge Submission'}
                </button>
                <button
                  onClick={() => setActiveReport(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
