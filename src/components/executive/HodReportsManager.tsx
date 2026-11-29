import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { FileText, Trash2, RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck, Search, Filter, Eye, X, Sparkles, ShieldAlert } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';

export interface BackendHodReport {
  _id?: string;
  id?: string;
  departmentName: string;
  submissionDate: string;
  reportContent: string;
  submittedBy: string;
  termWeek: number;
}

export interface StatusAlert {
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  details?: string[];
  timestamp?: string;
}

export const HodReportsManager: React.FC = () => {
  const { currentUser } = useSchool();

  // State definitions
  const [reports, setReports] = useState<BackendHodReport[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPurging, setIsPurging] = useState<boolean>(false);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<StatusAlert | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('All');
  const [previewReport, setPreviewReport] = useState<BackendHodReport | null>(null);

  // Overseer Role Validation: Strictly Chairman, Executive Director, or Proprietress
  const isExecutiveAuthorized = useMemo(() => {
    return isExecutiveDeleteAuthorized(currentUser.role, currentUser.id);
  }, [currentUser]);

  // Headers configuration for backend authorization
  const authHeaders = useMemo(() => {
    return {
      'Content-Type': 'application/json',
      'x-user-role': currentUser.role || 'Staff',
      'x-user-id': currentUser.id || 'usr-anonymous',
    };
  }, [currentUser]);

  // 1. Fetch HOD Reports from backend
  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/executive/delete/reports', {
        headers: authHeaders,
      });
      if (response.data && Array.isArray(response.data.reports)) {
        setReports(response.data.reports);
      } else {
        setReports([]);
      }
    } catch (err: any) {
      console.error('[HOD Reports Manager] Error fetching reports:', err);
      setAlert({
        type: 'error',
        title: 'Failed to Load Reports',
        message: err.response?.data?.error || err.message || 'Unable to connect to the backend reports registry.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // 2. Master Cleanup Mechanism: Mass-purge DELETE endpoint (/api/executive/delete/purge/hod-reports)
  const handleMassPurge = async () => {
    if (!isExecutiveAuthorized) {
      setAlert({
        type: 'error',
        title: 'Authorization Restricted',
        message: '403 Forbidden: Institutional overseer authorization required. Only Chairman or Executive Director can execute departmental data purges.',
      });
      return;
    }

    const firstConfirmation = window.confirm(
      'WARNING: Are you sure you want to mass-purge all synthetic, dummy, and placeholder HOD reports from the institutional database cluster?'
    );
    if (!firstConfirmation) return;

    setIsPurging(true);
    setAlert(null);

    try {
      const response = await axios.delete('/api/executive/delete/purge/hod-reports', {
        headers: authHeaders,
      });

      const { deletedCount, unlinkedRecords } = response.data;

      // Optimistically filter out purged records from current view
      setReports((prev) =>
        prev.filter((r) => {
          const dept = (r.departmentName || '').toLowerCase();
          const content = (r.reportContent || '').toLowerCase();
          const isDummy =
            dept.includes('test') ||
            dept.includes('dummy') ||
            dept.includes('fake') ||
            dept.includes('placeholder') ||
            content.includes('test') ||
            content.includes('dummy') ||
            content.includes('fake') ||
            content.includes('placeholder');
          return !isDummy;
        })
      );

      setAlert({
        type: 'success',
        title: 'Department Data Successfully Cleared',
        message: `Mass purge completed successfully. Removed ${deletedCount || 0} synthetic/placeholder report record(s) from the database cluster. Verified authentic operational reports remain intact.`,
        details: Array.isArray(unlinkedRecords)
          ? unlinkedRecords.map(
              (rec: any) =>
                `• [${rec.departmentName}] by ${rec.submittedBy} (Week ${rec.termWeek}): "${(rec.preview || '').slice(0, 60)}..."`
            )
          : undefined,
        timestamp: new Date().toLocaleTimeString('en-GB'),
      });
    } catch (err: any) {
      console.error('[Mass-Purge Error]:', err);
      const errorMsg =
        err.response?.data?.error || err.message || 'An unexpected error occurred during database mass purge.';
      setAlert({
        type: 'error',
        title: 'Mass Purge Failed',
        message: errorMsg,
      });
    } finally {
      setIsPurging(false);
    }
  };

  // 3. Individual "Remove" Action Button: Asynchronous DELETE /api/executive/delete/report/:id
  const handleIndividualRemove = async (report: BackendHodReport) => {
    const reportId = report._id || report.id;
    if (!reportId) return;

    if (!isExecutiveAuthorized) {
      setAlert({
        type: 'error',
        title: 'Access Restricted',
        message: 'Only the Chairman or Executive Director is authorized to permanently erase departmental reports.',
      });
      return;
    }

    // Required prompt text:
    const confirmed = window.confirm(
      'Are you completely sure you want to permanently delete the report from this department?'
    );
    if (!confirmed) return;

    setDeletingId(reportId);

    // Optimistically update the state to remove the row from the viewport without requiring a browser refresh
    const previousReports = [...reports];
    setReports((prev) => prev.filter((r) => (r._id || r.id) !== reportId));

    try {
      const response = await axios.delete(`/api/executive/delete/report/${encodeURIComponent(reportId)}`, {
        headers: authHeaders,
      });

      setAlert({
        type: 'success',
        title: 'Department Data Successfully Cleared',
        message:
          response.data?.message ||
          `Department Data Successfully Cleared: The report from "${report.departmentName}" submitted by ${report.submittedBy} has been permanently unlinked from the database cluster.`,
        timestamp: new Date().toLocaleTimeString('en-GB'),
      });
    } catch (err: any) {
      console.error('[Individual Delete Error]:', err);
      // Revert optimistic update on failure
      setReports(previousReports);

      const errorMsg =
        err.response?.data?.error || err.message || 'Failed to permanently erase the selected report.';
      setAlert({
        type: 'error',
        title: 'Erasure Failed',
        message: errorMsg,
      });
    } finally {
      setDeletingId(null);
    }
  };

  // 4. Safe Scrub Targeted Migration Handler
  const handleSafeScrubMigration = async () => {
    if (!isExecutiveAuthorized) return;
    setIsScrubbing(true);
    setAlert(null);

    try {
      const response = await axios.post(
        '/api/executive/delete/safe-scrub',
        { dryRun: false },
        { headers: authHeaders }
      );

      const summary = response.data;
      await fetchReports();

      setAlert({
        type: 'success',
        title: 'Safe Scrub Migration Executed',
        message: `Database scrubbed under preservation guarantee. Removed ${summary.dummyReportsRemoved} dummy records while safely preserving ${summary.verifiedReportsPreserved} verified staff submissions.`,
        details: Array.isArray(summary.removedRecords)
          ? summary.removedRecords.map((r: any) => `• Scrubbed [${r.departmentName}] (${r.submittedBy}): ${r.scrubReason || 'Dummy template'}`)
          : undefined,
        timestamp: new Date().toLocaleTimeString('en-GB'),
      });
    } catch (err: any) {
      setAlert({
        type: 'error',
        title: 'Scrub Migration Failed',
        message: err.response?.data?.error || err.message || 'Error executing safe scrub migration.',
      });
    } finally {
      setIsScrubbing(false);
    }
  };

  // 5. Restore seed reports if testing is needed
  const handleRestoreBaseline = async () => {
    if (!isExecutiveAuthorized) return;
    setIsLoading(true);
    try {
      const response = await axios.post('/api/executive/delete/reset-seed', {}, { headers: authHeaders });
      setAlert({
        type: 'info',
        title: 'Baseline Restored',
        message: response.data?.message || 'Baseline HOD reports successfully populated for testing and audit.',
      });
      await fetchReports();
    } catch (err: any) {
      setAlert({
        type: 'error',
        title: 'Restore Failed',
        message: err.response?.data?.error || err.message || 'Failed to restore baseline reports.',
      });
      setIsLoading(false);
    }
  };

  // Filtered reports view
  const departmentsList = useMemo(() => {
    const set = new Set<string>();
    reports.forEach((r) => {
      if (r.departmentName) set.add(r.departmentName);
    });
    return Array.from(set).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesSearch =
        searchQuery === '' ||
        (r.departmentName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.submittedBy || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.reportContent || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDept = selectedDeptFilter === 'All' || r.departmentName === selectedDeptFilter;

      return matchesSearch && matchesDept;
    });
  }, [reports, searchQuery, selectedDeptFilter]);

  // Helper to format date
  const formatDate = (dateString?: string): string => {
    if (!dateString) return '—';
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Helper to check if a row is detected as dummy (for subtle visual hint)
  const isSuspectedDummy = (r: BackendHodReport): boolean => {
    const dept = (r.departmentName || '').toLowerCase();
    const content = (r.reportContent || '').toLowerCase();
    const author = (r.submittedBy || '').toLowerCase();
    return (
      dept.includes('test') ||
      dept.includes('dummy') ||
      dept.includes('fake') ||
      dept.includes('placeholder') ||
      content.includes('lorem ipsum') ||
      content.includes('placeholder') ||
      content.includes('dummy data') ||
      author === 'test user' ||
      author === 'admin template'
    );
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto p-4 sm:p-6 font-sans">
      {/* Control Container & Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                Institutional Data Governance
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-xs text-slate-500">Database Cluster Control</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Head of Department (HOD) Reports Audit
            </h1>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Permanent institutional record erasure, database cluster scrubbing, and mass-purge controls. Restricted exclusively to the Chairman and Executive Director under strict data governance protocols.
            </p>
          </div>

          {/* Master Cleanup Mechanism: Top-right high-visibility purge button */}
          <div className="flex items-center flex-wrap gap-2.5 shrink-0">
            {isExecutiveAuthorized && (
              <>
                <button
                  type="button"
                  onClick={handleSafeScrubMigration}
                  disabled={isScrubbing || isPurging || isLoading}
                  title="Run targeted database migration scrubbing dummy data under the preservation guarantee"
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300/80 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className={`w-3.5 h-3.5 text-emerald-600 ${isScrubbing ? 'animate-spin' : ''}`} />
                  <span>{isScrubbing ? 'Scrubbing...' : 'Safe Scrub Migration'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleMassPurge}
                  disabled={isPurging || isScrubbing || isLoading}
                  title="Purge all synthetic, dummy, and test HOD records across the cluster"
                  className="px-4 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-lg shadow-sm transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className={`w-4 h-4 ${isPurging ? 'animate-spin' : ''}`} />
                  <span>{isPurging ? 'Purging Records...' : 'Purge All Dummy HOD Reports'}</span>
                </button>
              </>
            )}

            {!isExecutiveAuthorized && (
              <div className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-lg">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Executive Deletion Controls Locked (Requires Chairman / Executive Director)</span>
              </div>
            )}
          </div>
        </div>

        {/* Audit Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div>
            <div className="text-xs text-slate-500">Total Reports Stored</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">{reports.length}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Verified Real Reports</div>
            <div className="text-xl font-bold text-emerald-700 tabular-nums">
              {reports.filter((r) => !isSuspectedDummy(r)).length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Detected Dummy / Tests</div>
            <div className="text-xl font-bold text-amber-600 tabular-nums">
              {reports.filter((r) => isSuspectedDummy(r)).length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Cluster Security Policy</div>
            <div className="text-xs font-semibold text-slate-800 mt-1">Immutable Overseer Gate</div>
          </div>
        </div>
      </div>

      {/* Visual Feedback Alerts: Status messages */}
      {alert && (
        <div
          role="alert"
          className={`rounded-xl border p-4.5 transition-all shadow-2xs ${
            alert.type === 'success'
              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
              : alert.type === 'error'
              ? 'bg-rose-50/90 border-rose-200 text-rose-900'
              : alert.type === 'warning'
              ? 'bg-amber-50/90 border-amber-200 text-amber-900'
              : 'bg-blue-50/90 border-blue-200 text-blue-900'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {alert.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : alert.type === 'error' ? (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold tracking-tight">{alert.title}</h3>
                  {alert.timestamp && (
                    <span className="text-xs opacity-75">· {alert.timestamp}</span>
                  )}
                </div>
                <p className="text-xs leading-relaxed">{alert.message}</p>

                {alert.details && alert.details.length > 0 && (
                  <div className="mt-2 text-[11px] bg-white/70 p-2.5 rounded-lg border border-slate-200/60 max-h-36 overflow-y-auto space-y-1">
                    {alert.details.map((detail, idx) => (
                      <div key={idx}>{detail}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => setAlert(null)}
              className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by department, author, or report keywords..."
            className="w-full pl-9 pr-4 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filter Dept:</span>
          </div>
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="All">All Departments ({reports.length})</option>
            {departmentsList.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <button
            onClick={fetchReports}
            disabled={isLoading}
            title="Refresh reports from database"
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {isExecutiveAuthorized && reports.length === 0 && (
            <button
              onClick={handleRestoreBaseline}
              className="px-3 py-2 text-xs font-medium text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Seed Baseline Reports
            </button>
          )}
        </div>
      </div>

      {/* Formatted Record Grid: Clean Tailwind CSS data table mapping existing HOD reports */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Department Name</th>
                <th className="py-3 px-4">Author / Submitter</th>
                <th className="py-3 px-4">Term Timeline</th>
                <th className="py-3 px-4">Report Content Preview</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-slate-400 mb-2" />
                    <span>Loading HOD reports from cluster database...</span>
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <FileText className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    <div className="font-semibold text-slate-700">No HOD Reports Found</div>
                    <div className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {reports.length === 0
                        ? 'The HOD reports collection has been completely scrubbed clean.'
                        : 'No records match the active search or department filter.'}
                    </div>
                    {isExecutiveAuthorized && reports.length === 0 && (
                      <button
                        onClick={handleRestoreBaseline}
                        className="mt-4 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        Restore Baseline Test & Real Reports
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => {
                  const reportId = report._id || report.id || '';
                  const isDummy = isSuspectedDummy(report);
                  const isDeleting = deletingId === reportId;

                  return (
                    <tr
                      key={reportId}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isDummy ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* Department Name */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{report.departmentName}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <span>ID: {reportId.slice(0, 14)}</span>
                          {isDummy && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">Dummy Indicator</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Author / Submitter */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-800">{report.submittedBy}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {formatDate(report.submissionDate)}
                        </div>
                      </td>

                      {/* Term Timeline (e.g. Week Number) */}
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-800">
                          Week {report.termWeek}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Term Cadence
                        </div>
                      </td>

                      {/* Truncated text preview of report contents */}
                      <td className="py-3 px-4 align-top max-w-md">
                        <p className="text-slate-600 line-clamp-2 leading-relaxed">
                          {report.reportContent}
                        </p>
                        <button
                          type="button"
                          onClick={() => setPreviewReport(report)}
                          className="mt-1 text-[11px] font-medium text-jtis-600 hover:text-jtis-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View Full Text</span>
                        </button>
                      </td>

                      {/* Individual "Remove" Action Button */}
                      <td className="py-3 px-4 align-top text-right shrink-0">
                        {isExecutiveAuthorized ? (
                          <button
                            type="button"
                            onClick={() => handleIndividualRemove(report)}
                            disabled={isDeleting || isPurging}
                            title={`Permanently delete report from ${report.departmentName}`}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-lg shadow-2xs transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className={`w-3.5 h-3.5 ${isDeleting ? 'animate-spin' : ''}`} />
                            <span>{isDeleting ? 'Removing...' : 'Remove'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Locked</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            Showing <span className="font-semibold text-slate-700">{filteredReports.length}</span> of{' '}
            <span className="font-semibold text-slate-700">{reports.length}</span> departmental report(s)
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span>Active Session Role:</span>
            <span className="font-semibold text-slate-800">{currentUser.role || 'Staff'}</span>
            <span aria-hidden="true">·</span>
            <span className={isExecutiveAuthorized ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
              {isExecutiveAuthorized ? 'Overseer Authority Active' : 'Auditor View (Read-Only)'}
            </span>
          </div>
        </div>
      </div>

      {/* Modal: View Full Report Content */}
      {previewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Departmental Submission Audit
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {previewReport.departmentName}
                </h3>
              </div>
              <button
                onClick={() => setPreviewReport(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-slate-500">Author / Submitter</div>
                  <div className="font-semibold text-slate-800 text-sm mt-0.5">
                    {previewReport.submittedBy}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Term Timeline</div>
                  <div className="font-semibold text-slate-800 text-sm mt-0.5">
                    Academic Week {previewReport.termWeek}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Submission Date</div>
                  <div className="font-medium text-slate-700 mt-0.5">
                    {formatDate(previewReport.submissionDate)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Record Identifier</div>
                  <div className="font-mono text-slate-700 mt-0.5">
                    {previewReport._id || previewReport.id}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-slate-500 font-semibold mb-1.5 uppercase tracking-wider text-[11px]">
                  Full Narrative Report Content
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {previewReport.reportContent}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setPreviewReport(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg shadow-2xs"
              >
                Close Audit View
              </button>

              {isExecutiveAuthorized && (
                <button
                  type="button"
                  onClick={() => {
                    const r = previewReport;
                    setPreviewReport(null);
                    handleIndividualRemove(r);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Permanently Erase Record</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HodReportsManager;
