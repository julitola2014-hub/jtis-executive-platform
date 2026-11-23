import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';
import { IssueStatus, Priority, DepartmentName } from '../../types';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';
import {
  Search,
  Plus,
  Filter,
  AlertTriangle,
  ArrowUpDown,
  Download,
  Clock,
  ChevronRight,
  ShieldAlert,
  Wrench,
  Trash2,
  FileDown,
  UploadCloud,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';

export const IssuesList: React.FC<{ onOpenCreateModal: () => void }> = ({
  onOpenCreateModal,
}) => {
  const {
    issues,
    departments,
    setSelectedIssueId,
    stats,
    isMockupIssuesPurgedState,
    purgeMockupIssues,
    exportIssuesArchive,
    setIsDocumentUploadModalOpen,
    deleteIssue,
    activeTab,
    currentUser,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Purge & Export States
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [purgeMode, setPurgeMode] = useState<'mock-only' | 'clear-all'>('mock-only');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeMessage, setPurgeMessage] = useState<string | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [deletingIssueId, setDeletingIssueId] = useState<string | null>(null);

  // Tab-specific configuration for Pending Actions, Escalations, Resolutions, or Issues
  const viewConfig = useMemo(() => {
    switch (activeTab) {
      case 'pending-actions':
        return {
          title: 'Pending Actions & Unresolved Matters',
          description: 'Operational tasks, maintenance directives, and accountability items awaiting action.',
          filter: (issue: any) => issue.status !== 'Resolved' && issue.status !== 'Closed',
          badge: 'Pending Actions',
        };
      case 'escalations':
        return {
          title: 'Executive & Board Escalations',
          description: 'Critical operational alerts, high-priority safety items, and matters requiring Chairman & Board intervention.',
          filter: (issue: any) =>
            issue.status === 'Escalated' || issue.requiresChairmanAttention || issue.priority === 'CRITICAL',
          badge: 'Escalations',
        };
      case 'resolutions':
        return {
          title: 'Operational Resolutions & Audited Outcomes',
          description: 'Completed corrective actions, resolved defects, and verified solutions with audited timestamp records.',
          filter: (issue: any) => issue.status === 'Resolved' || issue.status === 'Closed',
          badge: 'Resolutions',
        };
      default:
        return {
          title: 'Issues & Accountability Management',
          description: 'Track operational defects, classroom infrastructure, disciplinary escalations, and accountability timelines.',
          filter: (_issue: any) => true,
          badge: 'All Issues',
        };
    }
  }, [activeTab]);

  const handlePurge = async () => {
    setIsPurging(true);
    setPurgeMessage(null);
    try {
      const res = await purgeMockupIssues(purgeMode === 'clear-all');
      setPurgeMessage(res.message);
      setTimeout(() => {
        setIsPurgeModalOpen(false);
        setPurgeMessage(null);
      }, 1500);
    } catch (e: any) {
      setPurgeMessage(e.message || 'Error purging mockup issues');
    } finally {
      setIsPurging(false);
    }
  };

  const handleDeleteIssue = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteIssue(id);
    setDeletingIssueId(null);
  };

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (!viewConfig.filter(issue)) return false;

      const q = (search || '').toLowerCase();
      const matchSearch =
        q === '' ||
        (issue.title || '').toLowerCase().includes(q) ||
        (issue.code || '').toLowerCase().includes(q) ||
        (issue.assignedTo || '').toLowerCase().includes(q) ||
        (issue.reportedBy || '').toLowerCase().includes(q) ||
        (issue.category || '').toLowerCase().includes(q);

      const matchDept = departmentFilter === 'All' || issue.department === departmentFilter;
      const matchStatus = statusFilter === 'All' || issue.status === statusFilter;
      const matchPriority = priorityFilter === 'All' || issue.priority === priorityFilter;
      const matchCategory = categoryFilter === 'All' || issue.category === categoryFilter;

      return matchSearch && matchDept && matchStatus && matchPriority && matchCategory;
    });
  }, [issues, search, departmentFilter, statusFilter, priorityFilter, categoryFilter, viewConfig]);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {viewConfig.title}
            </h1>
            <span className="px-2 py-0.5 text-xs font-bold text-slate-700 bg-slate-100 rounded-full tabular-nums">
              {filteredIssues.length} of {issues.length}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md">
              {viewConfig.badge}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {viewConfig.description}
          </p>

          {/* Pure Production Mode Indicator */}
          {isMockupIssuesPurgedState && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pure Production Mode: Mockup issues permanently purged. Tracking genuine records only.</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Export Issues Archive */}
          <div className="relative">
            <button
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors shadow-2xs cursor-pointer"
              title="Download issues archive directly to your device"
            >
              <FileDown className="w-4 h-4 text-emerald-600" />
              <span>Export Archive</span>
            </button>
            {isExportMenuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-30 p-1.5 space-y-1">
                <button
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    exportIssuesArchive('csv');
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition-colors flex items-center justify-between"
                >
                  <span>Spreadsheet (.csv)</span>
                  <span className="text-[10px] text-slate-400">Excel / Sheets</span>
                </button>
                <button
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    exportIssuesArchive('json');
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg transition-colors flex items-center justify-between"
                >
                  <span>Master JSON (.json)</span>
                  <span className="text-[10px] text-slate-400">Full backup</span>
                </button>
              </div>
            )}
          </div>

          {/* Purge Mockup Issues Button */}
          <button
            onClick={() => setIsPurgeModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
            title="Permanently remove demo/mockup issues to monitor only genuine live operational accountability"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Purge Mockup Issues</span>
          </button>

          {/* Upload & Extract from Report */}
          <button
            onClick={() => setIsDocumentUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-sm cursor-pointer active:scale-95"
            title="Upload and AI-extract operational issues from PDF, Word, or Excel reports"
          >
            <UploadCloud className="w-4 h-4 text-amber-300" />
            <span>Upload & Extract Issues</span>
          </button>

          <button
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Log New Issue</span>
          </button>
        </div>
      </div>

      {/* KPI Mini Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-slate-500 font-medium block">Total Pending</span>
          <span className="text-lg font-bold text-slate-900 tabular-nums mt-0.5 block">
            {stats.pendingIssuesCount}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-slate-500 font-medium block">Critical / Board Level</span>
          <span className="text-lg font-bold text-rose-700 tabular-nums mt-0.5 block">
            {stats.criticalAlertsCount}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-slate-500 font-medium block">Resolved Turnaround</span>
          <span className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5 block">
            2.4 days
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-slate-500 font-medium block">Total Closed This Term</span>
          <span className="text-lg font-bold text-slate-700 tabular-nums mt-0.5 block">
            {stats.resolvedIssuesCount}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, title, assignee..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 outline-none focus:border-slate-400"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium"
          >
            <option value="All">All Categories</option>
            <option value="Transportation (mechanical)">Transportation (mechanical)</option>
            <option value="Fleet & Transport">Fleet & Transport</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Academic">Academic</option>
            <option value="Discipline">Discipline</option>
            <option value="Safety & Security">Safety & Security</option>
            <option value="Finance">Finance</option>
            <option value="ICT & Systems">ICT & Systems</option>
            <option value="Parent Complaint">Parent Complaint</option>
            <option value="Staff Welfare">Staff Welfare</option>
          </select>

          {/* Department Filter */}
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Under Review">Under Review</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Waiting for Action">Waiting for Action</option>
            <option value="Escalated">Escalated</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium"
          >
            <option value="All">All Priorities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
      </div>

      {/* Issues Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Issue ID</th>
                <th className="py-3 px-4 font-semibold">Title & Description</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Reported By</th>
                <th className="py-3 px-4 font-semibold">Assigned To</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Pending</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIssues.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No issues found matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredIssues.map((issue) => (
                  <tr
                    key={issue.id}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {issue.code}
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-1">
                        {issue.title}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        {issue.description}
                      </div>
                      {issue.requiresChairmanAttention && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 mt-1">
                          <ShieldAlert className="w-3 h-3 text-rose-600" />
                          Chairman Attention
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap font-medium">
                      {issue.category === 'Transportation (mechanical)' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-50 text-amber-900 border border-amber-300">
                          <Wrench className="w-3 h-3 text-amber-600" />
                          <span>Transportation (mech)</span>
                        </span>
                      ) : issue.category === 'Fleet & Transport' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                          <span>Fleet & Transport</span>
                        </span>
                      ) : (
                        <span className="text-slate-600">{issue.category}</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap font-medium">
                      {issue.department}
                    </td>

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {issue.reportedBy}
                    </td>

                    <td className="py-3 px-4 text-slate-800 whitespace-nowrap font-medium">
                      {issue.assignedTo}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>

                    <td className="py-3 px-4 tabular-nums text-slate-600 whitespace-nowrap font-medium">
                      {issue.daysPending} days
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={issue.status} />
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIssueId(issue.id);
                          }}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Timeline</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        {/* Individual Delete Action - Strictly restricted to ED, Chairman, Proprietress */}
                        {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                          deletingIssueId === issue.id ? (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-0.5 rounded-md"
                            >
                              <span className="text-[10px] font-bold text-rose-700 pl-1">Delete?</span>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteIssue(e, issue.id)}
                                className="px-1.5 py-0.5 text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors cursor-pointer"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingIssueId(null);
                                }}
                                className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingIssueId(issue.id);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                              title="Permanently delete this issue (Executive Authority only)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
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

      {/* Purge Confirmation Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Purge Issues & Accountability Data
                  </h3>
                  <p className="text-xs text-slate-500">
                    Clean up demo records for pure production monitoring
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPurgeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <label
                onClick={() => setPurgeMode('mock-only')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'mock-only'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeMode"
                  checked={purgeMode === 'mock-only'}
                  onChange={() => setPurgeMode('mock-only')}
                  className="mt-0.5 text-indigo-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Purge Demo / Mockup Issues Only (Recommended)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Deletes predefined demonstration issues (buses, generator, locks). Any real issues extracted from your uploaded HOS/HOD reports or manually logged will be strictly preserved.
                  </span>
                </div>
              </label>

              <label
                onClick={() => setPurgeMode('clear-all')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'clear-all'
                    ? 'border-rose-600 bg-rose-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeMode"
                  checked={purgeMode === 'clear-all'}
                  onChange={() => setPurgeMode('clear-all')}
                  className="mt-0.5 text-rose-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-rose-900 block">
                    100% Clean Slate (Delete All Current Issues)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Removes all issues and resets the accountability tracker to 0 items, ready for incoming reports.
                  </span>
                </div>
              </label>
            </div>

            {purgeMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{purgeMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                disabled={isPurging}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePurge}
                disabled={isPurging}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isPurging ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Purging...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm & Purge</span>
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

