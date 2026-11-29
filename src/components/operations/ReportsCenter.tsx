import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StatusBadge } from '../common/PriorityBadge';
import { HODReport, DepartmentName } from '../../types';
import { FileText, Search, Plus, CheckCircle, RotateCcw, Clock, ChevronRight, Filter, Download, Printer, X, MessageSquare, AlertCircle, UserCheck, UploadCloud, RefreshCw, Trash2, FileDown, Shield, CheckCircle2, AlertTriangle } from 'lucide-react';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';

export const ReportsCenter: React.FC<{ onOpenCreateModal: () => void }> = ({
  onOpenCreateModal,
}) => {
  const {
    activeTab,
    reports,
    departments,
    currentUser,
    approveReport,
    returnReport,
    deleteReport,
    selectedReportId,
    setSelectedReportId,
    setIsDocumentUploadModalOpen,
    syncReports,
    isReportsSyncing,
    lastReportsSync,
    isMockupPurgedState,
    purgeMockupReports,
    exportReportsArchive,
  } = useSchool();

  const [activeSubTab, setActiveSubTab] = useState<
    'all' | 'pending-review' | 'approved' | 'returned' | 'hos-reports' | 'head-primary'
  >(() => (activeTab === 'hos-review' ? 'pending-review' : 'all'));
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [reviewComment, setReviewComment] = useState('');
  const [returnComment, setReturnComment] = useState('');
  const [isReturning, setIsReturning] = useState(false);

  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [purgeMode, setPurgeMode] = useState<'mock-only' | 'clear-all'>('mock-only');
  const [purgeStatus, setPurgeStatus] = useState<string | null>(null);
  const [isPurging, setIsPurging] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // Individual Report Deletion State
  const [reportToDelete, setReportToDelete] = useState<HODReport | null>(null);
  const [isDeletingReport, setIsDeletingReport] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const canExecutiveDelete = useMemo(() => {
    return isExecutiveDeleteAuthorized(currentUser?.role, currentUser?.id);
  }, [currentUser]);

  const selectedReport = reports.find((r) => r.id === selectedReportId);

  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      const matchSearch =
        search === '' ||
        rep.code.toLowerCase().includes(search.toLowerCase()) ||
        rep.department.toLowerCase().includes(search.toLowerCase()) ||
        rep.hodName.toLowerCase().includes(search.toLowerCase()) ||
        rep.academicActivities.toLowerCase().includes(search.toLowerCase());

      const matchDept = deptFilter === 'All' || rep.department === deptFilter;

      let matchSubTab = true;
      if (activeSubTab === 'pending-review') {
        matchSubTab = rep.status === 'Submitted' || rep.status === 'Under Review';
      } else if (activeSubTab === 'approved') {
        matchSubTab = rep.status === 'Approved';
      } else if (activeSubTab === 'returned') {
        matchSubTab = rep.status === 'Returned for Correction';
      } else if (activeSubTab === 'hos-reports') {
        matchSubTab =
          rep.hodName.includes('HOS') ||
          rep.hodName.includes('Head of School') ||
          rep.code.includes('HOS');
      } else if (activeSubTab === 'head-primary') {
        matchSubTab =
          rep.hodName.includes('Primary') || rep.department === 'Primary School';
      }

      return matchSearch && matchDept && matchSubTab;
    });
  }, [reports, search, deptFilter, activeSubTab]);

  const handleApprove = (reportId: string) => {
    approveReport(reportId, reviewComment || 'Reviewed and approved by Head of School.');
    setReviewComment('');
    setSelectedReportId(null);
  };

  const handleReturn = (reportId: string) => {
    if (!returnComment.trim()) return;
    returnReport(reportId, returnComment);
    setReturnComment('');
    setIsReturning(false);
    setSelectedReportId(null);
  };

  const handleExecutePurge = async () => {
    setIsPurging(true);
    setPurgeStatus(null);
    try {
      const res = await purgeMockupReports(purgeMode === 'clear-all');
      if (res.success) {
        setPurgeStatus(res.message);
        setTimeout(() => {
          setIsPurgeModalOpen(false);
          setPurgeStatus(null);
        }, 1600);
      } else {
        setPurgeStatus(res.message || 'Purge failed.');
      }
    } catch (err: any) {
      setPurgeStatus(err.message || 'Error executing purge.');
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Operations & HOD Reporting Center
            </h1>
            <span className="px-2 py-0.5 text-xs font-bold text-slate-700 bg-slate-100 rounded-full tabular-nums">
              {filteredReports.length} Reports
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Hierarchical workflow: HOD Submission → Head of School Approval → Director Consolidation → Chairman Summary.
          </p>
          <div className="flex items-center gap-2 mt-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
              <span>Live Cloud Registry Synced ({reports.length} Verified Records)</span>
            </span>
            <button
              onClick={() => syncReports()}
              disabled={isReportsSyncing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-md transition-all shadow-2xs cursor-pointer disabled:opacity-50"
              title="Force immediate re-sync with central production database"
            >
              <RefreshCw className={`w-3 h-3 text-jtis-600 ${isReportsSyncing ? 'animate-spin' : ''}`} />
              <span>{isReportsSyncing ? 'Syncing...' : '↻ Sync Live Records'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Export Reports Archive */}
          <div className="relative">
            <button
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer"
              title="Download previously posted reports archive directly to your device"
            >
              <FileDown className="w-4 h-4 text-emerald-600" />
              <span>Export Archive</span>
            </button>
            {isExportMenuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-30 p-1.5 space-y-1">
                <button
                  onClick={() => {
                    exportReportsArchive('json');
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Export as JSON</span>
                  <span className="text-[10px] text-slate-400 ">.json</span>
                </button>
                <button
                  onClick={() => {
                    exportReportsArchive('csv');
                    setIsExportMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>Export as CSV</span>
                  <span className="text-[10px] text-slate-400 ">.csv</span>
                </button>
              </div>
            )}
          </div>

          {/* Purge Mockup Data Button */}
          <button
            onClick={() => setIsPurgeModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
            title="Permanently remove demo/mockup reports to monitor only genuine live data"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Purge Mockup Data</span>
          </button>

          <button
            onClick={() => setIsDocumentUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg transition-all shadow-sm cursor-pointer active:scale-95"
            title="Upload and AI-parse .pdf, .docx, or .xlsx operational reports"
          >
            <UploadCloud className="w-4 h-4 text-amber-300" />
            <span>Upload Operational Reports</span>
          </button>
          <button
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Submit HOD Report</span>
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer no-print"
            title="Print clean Executive Reports Summary A4 layout for Board meeting"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Print Board Summary (A4)</span>
          </button>
        </div>
      </div>

      {/* Production Mode Status Banner */}
      {isMockupPurgedState ? (
        <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">
              Pure Production Mode Active: All placeholder & mockup data has been permanently cleared. Only genuine school reports are monitored.
            </span>
          </div>
          <span className="px-2.5 py-0.5 bg-emerald-200/80 text-emerald-900 text-[10px] font-bold rounded-full uppercase tracking-wider self-start sm:self-auto">
            100% Live Records
          </span>
        </div>
      ) : (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Initial Demo Data Present:</strong> Sample template reports are currently visible. Click <strong>"Purge Mockup Data"</strong> to permanently clean the database for your real school records.
            </span>
          </div>
          <button
            onClick={() => setIsPurgeModalOpen(true)}
            className="px-2.5 py-1 text-[11px] font-bold bg-amber-600 text-white hover:bg-amber-700 rounded-lg transition-colors shrink-0 shadow-2xs cursor-pointer self-start sm:self-auto"
          >
            Purge Mockups Now
          </button>
        </div>
      )}

      {/* Workflow Indicator Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">Chain of Accountability:</span>
            <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-medium">HOD</span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold border border-blue-200">
              Head of School (Review & Approval)
            </span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-0.5 bg-jtis-50 text-jtis-700 rounded font-semibold border border-jtis-200">
              Director (Consolidation)
            </span>
            <span className="text-slate-400">→</span>
            <span className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded font-bold border border-amber-200">
              Chairman (Executive Brief)
            </span>
          </div>

          <div className="text-[11px] text-slate-500">
            Active reviewer persona: <strong className="text-slate-900">{currentUser.name}</strong> ({currentUser.role})
          </div>
        </div>
      </div>

      {/* Tabs and Filters */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Sub-tabs */}
          <div className="flex flex-wrap items-center p-1 bg-slate-100 rounded-lg text-xs gap-1">
            <button
              onClick={() => setActiveSubTab('all')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Reports ({reports.length})
            </button>
            <button
              onClick={() => setActiveSubTab('pending-review')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'pending-review'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending Approval Queue (
              {reports.filter((r) => r.status === 'Submitted' || r.status === 'Under Review').length}
              )
            </button>
            <button
              onClick={() => setActiveSubTab('hos-reports')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'hos-reports'
                  ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                  : 'text-blue-700 hover:text-blue-900 bg-blue-50/50'
              }`}
            >
              HOS Executive Reports
            </button>
            <button
              onClick={() => setActiveSubTab('head-primary')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'head-primary'
                  ? 'bg-emerald-600 text-white shadow-2xs font-semibold'
                  : 'text-emerald-700 hover:text-emerald-900 bg-emerald-50/50'
              }`}
            >
              Head Primary (Grace Femmy)
            </button>
            <button
              onClick={() => setActiveSubTab('approved')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'approved'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Approved (
              {reports.filter((r) => r.status === 'Approved').length}
              )
            </button>
            <button
              onClick={() => setActiveSubTab('returned')}
              className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                activeSubTab === 'returned'
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Returned (
              {reports.filter((r) => r.status === 'Returned for Correction').length}
              )
            </button>
          </div>

          {/* Department Filter & Search */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search report notes..."
                className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 outline-none w-48 focus:border-slate-400"
              />
            </div>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Report Code</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">HOD Author</th>
                <th className="py-3 px-4 font-semibold">Period & Date</th>
                <th className="py-3 px-4 font-semibold">Staff Duty</th>
                <th className="py-3 px-4 font-semibold">Student Att.</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                        <FileText className="w-6 h-6 text-slate-400" />
                      </div>
                      <div className="text-sm font-bold text-slate-800">
                        {isMockupPurgedState ? 'Pure Production Mode Active' : 'No Operational Reports Found'}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {isMockupPurgedState
                          ? 'All template demo mockups have been permanently removed. Awaiting genuine filings from your Head of School and Department Heads.'
                          : 'No reports match your selected department or filter criteria.'}
                      </p>
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <button
                          onClick={onOpenCreateModal}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                        >
                          + Submit Live HOD Report
                        </button>
                        <button
                          onClick={() => setIsDocumentUploadModalOpen(true)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors cursor-pointer"
                        >
                          Upload Report Document
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => (
                  <tr
                    key={report.id}
                    onClick={() => setSelectedReportId(report.id)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {report.code}
                    </td>

                    <td className="py-3 px-4 font-semibold text-slate-900 group-hover:text-blue-600">
                      {report.department}
                    </td>

                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {report.hodName}
                    </td>

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{report.period}</span> · {report.date}
                    </td>

                    <td className="py-3 px-4 tabular-nums text-slate-600 whitespace-nowrap">
                      {report.staffPresent} / {report.staffTotal} ({Math.round((report.staffPresent / report.staffTotal) * 100)}%)
                    </td>

                    <td className="py-3 px-4 tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                      {report.studentsAttendanceRate}%
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={report.status} />
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedReportId(report.id);
                          }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Inspect & Review</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        {canExecutiveDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReportToDelete(report);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors border border-transparent hover:border-rose-200 cursor-pointer"
                            title="Delete this report (Executive Only)"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL & HEAD OF SCHOOL APPROVAL ACTION DRAWER */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50/70">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {selectedReport.code}
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs font-semibold text-slate-700">
                    {selectedReport.period} Report
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <StatusBadge status={selectedReport.status} />
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedReport.department} Department Report
                </h2>
                <div className="text-xs text-slate-500 mt-0.5">
                  Submitted by <strong>{selectedReport.hodName}</strong> on {selectedReport.date}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs no-print cursor-pointer"
                  title="Print this HOD report on A4"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>Print Dossier (A4)</span>
                </button>
                <button
                  onClick={() => setSelectedReportId(null)}
                  aria-label="Close Report"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 no-print cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: All 15 Comprehensive Sections */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-left">
              {/* Review status note if returned or approved */}
              {selectedReport.reviewComment && (
                <div
                  className={`p-4 rounded-xl border text-xs ${
                    selectedReport.status === 'Approved'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-gold-50 border-gold-200 text-gold-900'
                  }`}
                >
                  <div className="font-bold mb-0.5">
                    {selectedReport.status === 'Approved' ? 'Head of School Sign-off:' : 'Revision Requested:'}
                  </div>
                  <p>{selectedReport.reviewComment}</p>
                  {selectedReport.reviewedBy && (
                    <div className="mt-1 text-[11px] opacity-80">
                      Signed: {selectedReport.reviewedBy} ({selectedReport.reviewedAt})
                    </div>
                  )}
                </div>
              )}

              {/* Attendance metrics */}
              <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Staff Present</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {selectedReport.staffPresent} of {selectedReport.staffTotal}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Student Attendance</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {selectedReport.studentsAttendanceRate}%
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Department</span>
                  <span className="font-semibold text-slate-800">{selectedReport.department}</span>
                </div>
              </div>

              {/* Academic activities */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Academic Activities Carried Out
                </h4>
                <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 leading-relaxed">
                  {selectedReport.academicActivities}
                </div>
              </div>

              {/* Completed vs Pending */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Completed Activities
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    {selectedReport.completedActivities}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Pending / Ongoing Activities
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    {selectedReport.pendingActivities}
                  </div>
                </div>
              </div>

              {/* Issues & Complaints */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Student Issues & Sick Bay
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {selectedReport.studentIssues}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Staff Welfare & Punctuality
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {selectedReport.staffIssues}
                  </div>
                </div>
              </div>

              {/* Infrastructure & Parent complaints */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Parent Communications / Inquiries
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {selectedReport.parentComplaints}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Infrastructure & Equipment
                  </h4>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {selectedReport.infrastructureIssues}
                  </div>
                </div>
              </div>

              {/* Achievements & Improvements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1">
                    Department Achievements
                  </h4>
                  <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200 text-xs text-emerald-950">
                    {selectedReport.departmentAchievements}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1">
                    Daily Improvements
                  </h4>
                  <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-200 text-xs text-blue-950">
                    {selectedReport.improvements}
                  </div>
                </div>
              </div>

              {/* Items requiring Head of School Attention */}
              {selectedReport.issuesRequiringHeadOfSchoolAttention && (
                <div className="p-3.5 rounded-lg bg-rose-50/70 border border-rose-200 text-xs">
                  <div className="font-bold text-rose-900 flex items-center gap-1.5 mb-1">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>Matter Requiring Head of School Attention:</span>
                  </div>
                  <p className="text-rose-800 pl-5">
                    {selectedReport.issuesRequiringHeadOfSchoolAttention}
                  </p>
                </div>
              )}

              {/* Head of School Approval / Return Controls */}
              {selectedReport.status !== 'Approved' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Head of School Review Panel
                    </span>
                    <span className="text-xs text-slate-500">
                      Logged in: <strong>{currentUser.name}</strong> ({currentUser.role})
                    </span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Reviewer Feedback / Commendation Comment:
                    </label>
                    <textarea
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Add commendations or directives before granting executive approval..."
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      onClick={() => setIsReturning(!isReturning)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-gold-700 bg-gold-50 hover:bg-gold-100 border border-gold-200 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Return for Correction</span>
                    </button>

                    <button
                      onClick={() => handleApprove(selectedReport.id)}
                      className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Approve & Consolidate Report</span>
                    </button>
                  </div>

                  {/* Return note drawer */}
                  {isReturning && (
                    <div className="p-3 bg-gold-50 rounded-lg border border-gold-200 space-y-2 mt-2">
                      <label className="text-xs font-semibold text-gold-900 block">
                        Specify Required Corrections for HOD:
                      </label>
                      <textarea
                        rows={2}
                        value={returnComment}
                        onChange={(e) => setReturnComment(e.target.value)}
                        placeholder="State what needs revision (e.g. attach remedial reading intervention, clarify absent staff coverage)..."
                        className="w-full text-xs p-2 rounded border border-gold-200 bg-white text-slate-800 outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setIsReturning(false)}
                          className="px-2.5 py-1 text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleReturn(selectedReport.id)}
                          className="px-3 py-1 text-xs font-semibold text-white bg-gold-700 hover:bg-gold-800 rounded"
                        >
                          Send Return Notification to HOD
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <span>School Accountability System · Archival ID: {selectedReport.id}</span>
              <div className="flex items-center gap-2">
                {canExecutiveDelete && (
                  <button
                    onClick={() => {
                      const rep = selectedReport;
                      setSelectedReportId(null);
                      setReportToDelete(rep);
                    }}
                    className="px-3 py-1.5 font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Delete Report</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedReportId(null)}
                  className="px-4 py-2 font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PURGE MOCKUP DATA & CLEAN SLATE MODAL */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-left">
            <div className="p-5 border-b border-slate-200 bg-rose-50/60 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Purge Mockup Data & Clean Slate
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Permanently remove pre-loaded demo records to monitor only genuine live data.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsPurgeModalOpen(false);
                  setPurgeStatus(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Backup Warning & 1-Click Export */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileDown className="w-4 h-4 text-emerald-600" />
                  <span>Download Backup Archive First (Recommended)</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  You can download a full backup copy of all reports currently in the database to your computer before purging:
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => exportReportsArchive('json')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer shadow-2xs"
                  >
                    <Download className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Download Backup (.JSON)
                  </button>
                  <button
                    onClick={() => exportReportsArchive('csv')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer shadow-2xs"
                  >
                    <Download className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Download Spreadsheet (.CSV)
                  </button>
                </div>
              </div>

              {/* Mode Selection */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-800 block">
                  Select Purge Mode:
                </label>

                <label className={`block p-3.5 rounded-xl border transition-all cursor-pointer ${purgeMode === 'mock-only' ? 'bg-jtis-50/50 border-jtis-400 ring-1 ring-jtis-300' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="purgeMode"
                      checked={purgeMode === 'mock-only'}
                      onChange={() => setPurgeMode('mock-only')}
                      className="mt-0.5 text-jtis-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Purge Sample & Demo Templates Only (Recommended)
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        Permanently removes all initial mock template reports, while keeping any live submissions posted by you or your staff.
                      </p>
                    </div>
                  </div>
                </label>

                <label className={`block p-3.5 rounded-xl border transition-all cursor-pointer ${purgeMode === 'clear-all' ? 'bg-rose-50/50 border-rose-400 ring-1 ring-rose-300' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                  <div className="flex items-start gap-2.5">
                    <input
                      type="radio"
                      name="purgeMode"
                      checked={purgeMode === 'clear-all'}
                      onChange={() => setPurgeMode('clear-all')}
                      className="mt-0.5 text-rose-600"
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        100% Fresh Start (Wipe All Reports)
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        Permanently clears every existing report record so your reporting center starts from zero for real-world production logging.
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              {/* Status Message */}
              {purgeStatus && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{purgeStatus}</span>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => {
                  setIsPurgeModalOpen(false);
                  setPurgeStatus(null);
                }}
                disabled={isPurging}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecutePurge}
                disabled={isPurging}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isPurging ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Executing Purge...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm & Purge Mockup Data</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INDIVIDUAL REPORT DELETION CONFIRMATION MODAL */}
      {reportToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => !isDeletingReport && setReportToDelete(null)}
        >
          <div
            className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-rose-200 overflow-hidden text-left p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-3 rounded-xl bg-rose-100 text-rose-700">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Departmental Report</h3>
                <p className="text-xs text-slate-500">Executive Data Removal</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete report <strong className="text-slate-900">{reportToDelete.code}</strong> ({reportToDelete.department} · {reportToDelete.hodName})?
            </p>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Executive Governance Note:</span>
              </div>
              <p>
                This action permanently purges the report from the central ledger and recalculates cycle report counts.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReportToDelete(null)}
                disabled={isDeletingReport}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsDeletingReport(true);
                  try {
                    const res = await deleteReport(reportToDelete.id);
                    setReportToDelete(null);
                    setActionFeedback(res.message);
                  } catch (err: any) {
                    console.error('Failed to delete report:', err);
                  } finally {
                    setIsDeletingReport(false);
                  }
                }}
                disabled={isDeletingReport}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {isDeletingReport ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Permanently Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
