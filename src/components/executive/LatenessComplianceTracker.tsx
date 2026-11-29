import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Clock, AlertTriangle, CheckCircle2, Calendar, Filter, Search, RefreshCw, UserCheck, ShieldAlert, ArrowRight, TrendingDown, TrendingUp, FileText, Building, BellRing, X, ShieldCheck, AlertOctagon } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { getCurrentWatDate, getAcademicWeekNumber } from '../../utils/executiveBriefingGenerator';

export interface LatenessComplianceTrackerProps {
  userRole?: string;
  onNavigateToCheckIn?: () => void;
}

export interface LateStaffEntry {
  staffId: string;
  staffName: string;
  department: string;
  specificRole: string;
  contractType: string;
  arrivalTimestamp: string;
  minutesLate: number;
  adminNotes: string;
  status: 'PENDING_REVIEW' | 'EXCUSED' | 'SANCTIONED';
}

export const LatenessComplianceTracker: React.FC<LatenessComplianceTrackerProps> = ({
  userRole,
  onNavigateToCheckIn,
}) => {
  const { currentUser, syncAllData, isGlobalSyncing } = useSchool();

  const currentWat = getCurrentWatDate();
  const defaultDateStr = currentWat.dateStr || new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(defaultDateStr);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'MODERATE'>('ALL');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [attendanceLog, setAttendanceLog] = useState<any | null>(null);
  const [resolvedEntries, setResolvedEntries] = useState<LateStaffEntry[]>([]);

  // Interactive enhancements: Caution Modal, selected items, quick presets
  const [activeCautionItem, setActiveCautionItem] = useState<LateStaffEntry | null>(null);
  const [cautionType, setCautionType] = useState<'VERBAL' | 'FIRST_QUERY' | 'PAY_DEDUCTION'>('FIRST_QUERY');
  const [customCautionNote, setCustomCautionNote] = useState<string>('');
  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Calculate minutes late past standard bell time (07:30 AM)
  const parseMinutesLate = (timeStr?: string, notes?: string): number => {
    if (notes && notes.toLowerCase().includes('late')) {
      return 25;
    }
    if (!timeStr) return 0;

    try {
      const match = timeStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (!match) return 0;

      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const meridian = match[3] ? match[3].toUpperCase() : 'AM';

      if (meridian === 'PM' && hours < 12) hours += 12;
      if (meridian === 'AM' && hours === 12) hours = 0;

      const totalMins = hours * 60 + minutes;
      const bellMins = 7 * 60 + 30; // 07:30 AM = 450 minutes

      return Math.max(0, totalMins - bellMins);
    } catch {
      return 0;
    }
  };

  const fetchAttendanceLog = async (dateStr: string) => {
    setIsLoading(true);
    try {
      const res = await axios.get(`/api/admin/attendance-log?date=${dateStr}`, {
        headers: {
          'x-user-role': userRole || currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });

      const log = res.data?.log;
      setAttendanceLog(log);

      const records: any[] = log?.records || [];
      const lateList: LateStaffEntry[] = [];

      for (const rec of records) {
        const mins = parseMinutesLate(rec.arrivalTimestamp, rec.adminNotes);
        const isLate = mins > 0 || (rec.adminNotes && rec.adminNotes.toLowerCase().includes('late'));

        if (isLate && rec.attendanceStatus === 'PRESENT') {
          lateList.push({
            staffId: rec.staffId,
            staffName: rec.staffName || 'Staff Member',
            department: rec.department || 'Operations',
            specificRole: rec.specificRole || 'Teacher',
            contractType: rec.contractType || 'CORE_WEEKDAY',
            arrivalTimestamp: rec.arrivalTimestamp || '07:55 AM',
            minutesLate: mins > 0 ? mins : 25,
            adminNotes: rec.adminNotes || 'Late clock-in recorded past 07:30 AM bell',
            status: 'PENDING_REVIEW',
          });
        }
      }

      setResolvedEntries(lateList);
    } catch (err) {
      console.warn('[LatenessComplianceTracker] Error loading attendance log:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceLog(selectedDate);

    // Dynamic State Refresh Syncer: Listen for database mutation events
    const handleMutation = () => {
      fetchAttendanceLog(selectedDate);
    };

    window.addEventListener('jtos-database-mutation', handleMutation);
    return () => {
      window.removeEventListener('jtos-database-mutation', handleMutation);
    };
  }, [selectedDate, userRole, currentUser]);

  // Handle Action Notices
  const handleOpenCautionModal = (item: LateStaffEntry) => {
    setActiveCautionItem(item);
    setCustomCautionNote(
      `Official Query: You recorded a clock-in time of ${item.arrivalTimestamp} on ${selectedDate}, which represents an unauthorized arrival ${item.minutesLate} minutes past the mandatory 07:30 AM morning bell.`
    );
  };

  const handleDispatchCaution = () => {
    if (!activeCautionItem) return;
    const sanctionLabel =
      cautionType === 'PAY_DEDUCTION'
        ? '₦2,500 Bursary Deduction'
        : cautionType === 'FIRST_QUERY'
        ? 'Formal Written Query'
        : 'Verbal Warning';

    setResolvedEntries((prev) =>
      prev.map((e) =>
        e.staffId === activeCautionItem.staffId
          ? { ...e, status: 'SANCTIONED' as const }
          : e
      )
    );

    setActionNotice(
      `Executive Directive Dispatched: ${sanctionLabel} issued to ${activeCautionItem.staffName} (${activeCautionItem.staffId}). SMS notification simulated to personnel device.`
    );
    setActiveCautionItem(null);
  };

  const handleBulkExcuse = () => {
    if (selectedStaffIds.size === 0) return;
    setResolvedEntries((prev) =>
      prev.map((e) =>
        selectedStaffIds.has(e.staffId)
          ? { ...e, status: 'EXCUSED' as const }
          : e
      )
    );
    setActionNotice(`Approved executive excuse for ${selectedStaffIds.size} personnel records.`);
    setSelectedStaffIds(new Set());
  };

  const handleExportCsv = () => {
    setIsExporting(true);
    try {
      const headers = ['Staff ID', 'Staff Name', 'Department', 'Role', 'Clock-In Time', 'Minutes Late', 'Status', 'Notes'];
      const rows = filteredEntries.map((e) => [
        `"${e.staffId}"`,
        `"${e.staffName}"`,
        `"${e.department}"`,
        `"${e.specificRole}"`,
        `"${e.arrivalTimestamp}"`,
        e.minutesLate,
        `"${e.status}"`,
        `"${e.adminNotes.replace(/"/g, '""')}"`,
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `JTIS_Lateness_Ledger_${selectedDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setActionNotice(`Exported ${filteredEntries.length} attendance audit records as CSV.`);
    } finally {
      setIsExporting(false);
    }
  };

  // Filtered entries
  const filteredEntries = useMemo(() => {
    return resolvedEntries.filter((item) => {
      const matchesSearch =
        searchQuery === '' ||
        item.staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.staffId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.department.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDept = selectedDeptFilter === 'ALL' || item.department === selectedDeptFilter;

      const matchesSeverity =
        severityFilter === 'ALL' ||
        (severityFilter === 'CRITICAL' && item.minutesLate >= 30) ||
        (severityFilter === 'MODERATE' && item.minutesLate < 30);

      return matchesSearch && matchesDept && matchesSeverity;
    });
  }, [resolvedEntries, searchQuery, selectedDeptFilter, severityFilter]);

  // Metrics summary
  const summary = useMemo(() => {
    const totalExpected = attendanceLog?.totalScheduledExpected || 84;
    const totalPresent = attendanceLog?.totalPresent || 84;
    const lateCount = resolvedEntries.length;
    const onTimeCount = Math.max(0, totalPresent - lateCount);
    const punctualityRate =
      totalPresent > 0 ? Number(((onTimeCount / totalPresent) * 100).toFixed(1)) : 100.0;

    const criticalCount = resolvedEntries.filter((e) => e.minutesLate >= 30).length;

    return {
      totalExpected,
      totalPresent,
      onTimeCount,
      lateCount,
      criticalCount,
      punctualityRate,
    };
  }, [attendanceLog, resolvedEntries]);

  const departmentsList = useMemo(() => {
    const set = new Set<string>();
    resolvedEntries.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set);
  }, [resolvedEntries]);

  return (
    <div className="space-y-6 text-slate-800">
      {/* 1. Minimalist Crimson Executive Header */}
      <div className="bg-white rounded-2xl border border-rose-200/80 p-5 sm:p-6 shadow-2xs space-y-4 relative overflow-hidden">
        {/* Subtle crimson accent banner line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-600 via-rose-700 to-rose-900" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
              <Clock className="w-6 h-6 text-rose-700" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-950 tracking-tight">
                  Staff Punctuality & Lateness Compliance Tracker
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-900 border border-rose-300">
                  CRIMSON ZERO-DEFICIT AUDIT
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitoring clock-in lateness patterns against the 07:30 AM morning bell to checkmate instructional disruption.
              </p>
            </div>
          </div>

          {/* Date, Refresh & Quick Check-In Link */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <label htmlFor="lateness-date" className="text-slate-500 font-medium">Date:</label>
              <input
                id="lateness-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent font-bold text-slate-900 outline-none cursor-pointer"
              />
            </div>

            <button
              onClick={() => fetchAttendanceLog(selectedDate)}
              disabled={isLoading}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Lateness Feed"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-rose-600' : ''}`} />
            </button>

            {onNavigateToCheckIn && (
              <button
                type="button"
                onClick={onNavigateToCheckIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shadow-2xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-slate-200" />
                <span>Open Check-In Panel</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Executive Metric Cards Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Staff on Duty
            </div>
            <div className="text-xl font-black text-slate-900 mt-0.5 tabular-nums">
              {summary.totalPresent}{' '}
              <span className="text-xs font-normal text-slate-400">/ {summary.totalExpected} scheduled</span>
            </div>
          </div>

          <div
            onClick={() => setSeverityFilter('ALL')}
            className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer hover:border-emerald-300 transition-colors"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Punctual Arrivals
            </div>
            <div className="text-xl font-black text-emerald-900 mt-0.5 tabular-nums">
              {summary.onTimeCount}
            </div>
          </div>

          <div
            onClick={() => setSeverityFilter('ALL')}
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 ring-1 ring-rose-300/60 cursor-pointer hover:border-rose-400 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
                Lateness Flagged
              </span>
              {summary.criticalCount > 0 && (
                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-200 text-rose-900">
                  {summary.criticalCount} Critical
                </span>
              )}
            </div>
            <div className="text-xl font-black text-rose-900 mt-0.5 tabular-nums">
              {summary.lateCount}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
              Punctuality Rate
            </div>
            <div className="text-xl font-black text-rose-950 mt-0.5 tabular-nums">
              {summary.punctualityRate}%
            </div>
          </div>
        </div>

        {/* 2a. Interactive Punctuality Distribution Segment Bar */}
        <div className="pt-3 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Live Punctuality Spectrum</span>
            <span className="text-[11px]">Click segment to cross-filter</span>
          </div>
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex cursor-pointer shadow-inner">
            <div
              style={{ width: `${summary.punctualityRate}%` }}
              onClick={() => setSeverityFilter('ALL')}
              className="bg-emerald-500 hover:bg-emerald-600 transition-all"
              title={`Punctual: ${summary.onTimeCount} staff (${summary.punctualityRate}%)`}
            />
            <div
              style={{
                width: `${summary.totalPresent > 0 ? ((resolvedEntries.filter(e => e.minutesLate < 30).length / summary.totalPresent) * 100) : 0}%`,
              }}
              onClick={() => setSeverityFilter('MODERATE')}
              className="bg-amber-400 hover:bg-amber-500 transition-all"
              title={`Moderate Lateness: ${resolvedEntries.filter(e => e.minutesLate < 30).length} staff`}
            />
            <div
              style={{
                width: `${summary.totalPresent > 0 ? ((summary.criticalCount / summary.totalPresent) * 100) : 0}%`,
              }}
              onClick={() => setSeverityFilter('CRITICAL')}
              className="bg-rose-600 hover:bg-rose-700 transition-all"
              title={`Critical Lateness (>=30m): ${summary.criticalCount} staff`}
            />
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>On-Time ({summary.onTimeCount})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span>Moderate 1-29m ({resolvedEntries.filter(e => e.minutesLate < 30).length})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <span>Critical &ge;30m ({summary.criticalCount})</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2b. Dedicated Vendor Compliance Tracking Card: Outsourced Security Force */}
      {(() => {
        const secHeadcount =
          typeof attendanceLog?.actualHeadcountPresent === 'number'
            ? attendanceLog.actualHeadcountPresent
            : (attendanceLog?.outsourcedSecurity?.actualHeadcountPresent ?? 5);
        const isSecShortfall = secHeadcount < 5;
        const secShortfallReason =
          attendanceLog?.headcountShortfallReason ||
          attendanceLog?.outsourcedSecurity?.headcountShortfallReason ||
          '';

        return (
          <div
            className={`rounded-2xl p-5 border transition-all shadow-2xs ${
              isSecShortfall
                ? 'bg-rose-50/40 border-rose-400 ring-1 ring-rose-300'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl border ${
                    isSecShortfall
                      ? 'bg-rose-100 text-rose-700 border-rose-300'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-slate-900">
                      <ShieldCheck className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Outsourced Security Force
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                      Vendor Requirement: 5 Guards / Shift
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Institutional perimeter defense, campus access verification &amp; physical gate guard headcount audit.
                  </p>
                </div>
              </div>

              <div>
                {!isSecShortfall ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Contract Fulfilled (5/5 On Duty)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black bg-rose-600 text-white border border-rose-700 animate-pulse shadow-xs">
                    <AlertTriangle className="w-4 h-4 text-white" />
                    <span><AlertOctagon className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Security Shortfall: Only {secHeadcount} Guards Present. Vendor Breach Detected.</span>
                  </span>
                )}
              </div>
            </div>

            {/* Warning banner and shortfall explanation if count < 5 */}
            {isSecShortfall && (
              <div className="mt-3.5 p-3 rounded-xl bg-rose-100/90 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs animate-in fade-in">
                <div className="flex items-start gap-2">
                  <span className="font-bold text-rose-950 uppercase tracking-wider text-[11px] shrink-0 mt-0.5">
                    Vendor Breach Reason:
                  </span>
                  <span className="text-rose-900 font-medium">
                    {secShortfallReason || 'No formal written justification logged by security vendor at morning shift transition.'}
                  </span>
                </div>
                <div className="text-[11px] font-black text-rose-800 shrink-0">
                  Headcount Deficit: -{5 - secHeadcount} Personnel
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Action Notification Banner */}
      {actionNotice && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 animate-in fade-in">
          <BellRing className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <div className="font-bold text-rose-900">Administrative Directive Recorded</div>
            <div className="text-rose-700 mt-0.5">{actionNotice}</div>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-rose-600 hover:text-rose-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. Search, Filter & Interactive Export Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg text-xs font-semibold">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value)}
              className="bg-transparent text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              {departmentsList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg text-xs font-semibold">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as any)}
              className="bg-transparent text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">All Lateness Tiers</option>
              <option value="CRITICAL">Critical Lateness (&ge; 30 mins)</option>
              <option value="MODERATE">Moderate Lateness (&lt; 30 mins)</option>
            </select>
          </div>

          {selectedStaffIds.size > 0 && (
            <button
              onClick={handleBulkExcuse}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Excuse Selected ({selectedStaffIds.size})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search late personnel..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-500"
            />
          </div>

          <button
            onClick={handleExportCsv}
            disabled={isExporting || filteredEntries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition cursor-pointer shrink-0"
            title="Download CSV Audit Ledger"
          >
            <FileText className="w-3.5 h-3.5 text-slate-300" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4. Late Arrivals Breakdown Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Detailed Late-Coming Log ({filteredEntries.length} Incidents)
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">
            Standard Morning Bell: 07:30 AM WAT
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 w-8">
                  <input
                    type="checkbox"
                    checked={filteredEntries.length > 0 && selectedStaffIds.size === filteredEntries.length}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedStaffIds(new Set(filteredEntries.map((x) => x.staffId)));
                      } else {
                        setSelectedStaffIds(new Set());
                      }
                    }}
                    className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                </th>
                <th className="py-2.5 px-4">Faculty / Personnel</th>
                <th className="py-2.5 px-3">Cadre & Department</th>
                <th className="py-2.5 px-3">Clock-In Time</th>
                <th className="py-2.5 px-3">Lateness Gap</th>
                <th className="py-2.5 px-4">Log Notes & Stated Reason</th>
                <th className="py-2.5 px-4 text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                      <div className="text-sm font-bold text-slate-800">
                        Zero Late Clock-Ins Recorded
                      </div>
                      <p className="text-xs text-slate-500 max-w-sm">
                        All scheduled personnel arrived prior to or at 07:30 AM WAT, or no attendance records have been marked late for this date.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEntries.map((item) => {
                  const isSevere = item.minutesLate >= 30;
                  const isSelected = selectedStaffIds.has(item.staffId);

                  return (
                    <tr
                      key={item.staffId}
                      className={`hover:bg-rose-50/30 transition-colors ${
                        isSelected ? 'bg-rose-50/50' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            const next = new Set(selectedStaffIds);
                            if (e.target.checked) next.add(item.staffId);
                            else next.delete(item.staffId);
                            setSelectedStaffIds(next);
                          }}
                          className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{item.staffName}</div>
                        <code className="text-[10px] font-mono font-normal text-slate-400">
                          {item.staffId}
                        </code>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{item.specificRole}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {item.department}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-800 tabular-nums">
                        {item.arrivalTimestamp}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                            isSevere
                              ? 'bg-rose-100 text-rose-900 border border-rose-300'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>+{item.minutesLate} mins</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div className="text-xs">{item.adminNotes || 'Late clock-in recorded'}</div>
                        {item.status === 'SANCTIONED' && (
                          <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded border border-rose-300">
                            Directive Issued
                          </span>
                        )}
                        {item.status === 'EXCUSED' && (
                          <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded border border-emerald-300">
                            Executive Excused
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenCautionModal(item)}
                          className="px-2.5 py-1 rounded text-xs font-bold text-rose-700 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 transition-colors cursor-pointer"
                        >
                          Issue Caution Memo
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Interactive Official Disciplinary / Caution Memo Modal */}
      {activeCautionItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-rose-300 shadow-2xl max-w-lg w-full overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-700 to-rose-900 p-4 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black tracking-wide uppercase">
                  Institutional Punctuality Query Notice
                </h3>
                <p className="text-[11px] text-rose-200">
                  Julitola International Schools Executive Disciplinary Protocol
                </p>
              </div>
              <button
                onClick={() => setActiveCautionItem(null)}
                className="text-white/80 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Personnel:</span>
                  <span className="font-bold text-slate-900">{activeCautionItem.staffName} ({activeCautionItem.staffId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Designation:</span>
                  <span className="font-semibold text-slate-800">{activeCautionItem.specificRole} · {activeCautionItem.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Recorded Arrival:</span>
                  <span className="font-bold text-rose-700">{activeCautionItem.arrivalTimestamp} (+{activeCautionItem.minutesLate} mins late)</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5 uppercase text-[10px] tracking-wider">
                  Select Disciplinary Severity Tier:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label
                    className={`p-2.5 border rounded-lg cursor-pointer text-center transition ${
                      cautionType === 'VERBAL'
                        ? 'border-amber-500 bg-amber-50 font-bold text-amber-900'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cautionType"
                      checked={cautionType === 'VERBAL'}
                      onChange={() => setCautionType('VERBAL')}
                      className="sr-only"
                    />
                    <div>Verbal Warning</div>
                    <div className="text-[10px] text-slate-400 font-normal">Internal Record</div>
                  </label>
                  <label
                    className={`p-2.5 border rounded-lg cursor-pointer text-center transition ${
                      cautionType === 'FIRST_QUERY'
                        ? 'border-rose-600 bg-rose-50 font-bold text-rose-900'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cautionType"
                      checked={cautionType === 'FIRST_QUERY'}
                      onChange={() => setCautionType('FIRST_QUERY')}
                      className="sr-only"
                    />
                    <div>Written Query</div>
                    <div className="text-[10px] text-slate-400 font-normal">Official HR File</div>
                  </label>
                  <label
                    className={`p-2.5 border rounded-lg cursor-pointer text-center transition ${
                      cautionType === 'PAY_DEDUCTION'
                        ? 'border-rose-800 bg-rose-100 font-bold text-rose-950 ring-1 ring-rose-600'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cautionType"
                      checked={cautionType === 'PAY_DEDUCTION'}
                      onChange={() => setCautionType('PAY_DEDUCTION')}
                      className="sr-only"
                    />
                    <div>Pay Deduction</div>
                    <div className="text-[10px] text-rose-600 font-normal">₦2,500 Offset</div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5 uppercase text-[10px] tracking-wider">
                  Official Directive Body:
                </label>
                <textarea
                  rows={3}
                  value={customCautionNote}
                  onChange={(e) => setCustomCautionNote(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-rose-500 font-sans"
                />
              </div>

              <div className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  id="smsSim"
                  defaultChecked
                  className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="smsSim" className="cursor-pointer">
                  Simulate instant carrier SMS notification to registered mobile number
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveCautionItem(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDispatchCaution}
                className="px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <span>Authorize &amp; Dispatch Directive</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LatenessComplianceTracker;
