import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  UserCheck,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  AcademicCalendarPeriod,
  HrPersonnelItem,
  buildHrHeaders,
  formatNaira,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrLeaveCalendarTabProps {
  personnel: HrPersonnelItem[];
  calendar: AcademicCalendarPeriod[];
  leaves: any[];
  currentUser: { id: string; name: string; role: string };
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const HrLeaveCalendarTab: React.FC<HrLeaveCalendarTabProps> = ({
  personnel,
  calendar,
  leaves,
  currentUser,
  onRefresh,
  onNotify,
}) => {
  // Academic Calendar Form
  const [calTitle, setCalTitle] = useState('');
  const [calType, setCalType] = useState<AcademicCalendarPeriod['type']>('MID_TERM_BREAK');
  const [calStart, setCalStart] = useState('');
  const [calEnd, setCalEnd] = useState('');
  const [calTerm, setCalTerm] = useState('First Term');
  const [calWorkingDays, setCalWorkingDays] = useState(false);
  const [isSavingCal, setIsSavingCal] = useState(false);

  // New Leave Request Form (Calendar-Aware + Substitute Nomination)
  const [leaveStaffId, setLeaveStaffId] = useState('');
  const [leaveType, setLeaveType] = useState('SICK_LEAVE');
  const [leaveStart, setLeaveStart] = useState(new Date().toISOString().split('T')[0]);
  const [leaveEnd, setLeaveEnd] = useState(new Date().toISOString().split('T')[0]);
  const [substituteId, setSubstituteId] = useState('');
  const [substituteRate, setSubstituteRate] = useState(5000);
  const [isPaidLeave, setIsPaidLeave] = useState(true);
  const [leaveReason, setLeaveReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  // Inline coverage editor state
  const [coverageDrafts, setCoverageDrafts] = useState<
    Record<string, { substituteStaffId: string; substituteDailyRate: number; isPaidLeave: boolean; coverageStatus: string }>
  >({});
  const [savingCoverageId, setSavingCoverageId] = useState<string | null>(null);

  // Live preview of school working days excluding weekends + non-working school breaks
  const calculatedDaysPreview = useMemo(() => {
    if (!leaveStart || !leaveEnd) return { schoolDays: 0, excludedBreaks: 0 };
    const start = new Date(`${leaveStart}T00:00:00Z`);
    const end = new Date(`${leaveEnd}T00:00:00Z`);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      return { schoolDays: 0, excludedBreaks: 0 };
    }
    const nonWorking = calendar.filter((c) => !c.countsAsWorkingSchoolDays);
    let schoolDays = 0;
    let excludedBreaks = 0;
    const cursor = new Date(start);
    let guard = 0;
    while (cursor <= end && guard < 366) {
      guard++;
      const day = cursor.getUTCDay();
      const iso = cursor.toISOString().split('T')[0];
      if (day !== 0 && day !== 6) {
        if (nonWorking.some((b) => iso >= b.startDate && iso <= b.endDate)) {
          excludedBreaks++;
        } else {
          schoolDays++;
        }
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return { schoolDays, excludedBreaks };
  }, [leaveStart, leaveEnd, calendar]);

  const handleAddCalendarPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calTitle.trim() || !calStart || !calEnd) {
      onNotify('error', 'Provide calendar title, start date, and end date.');
      return;
    }
    setIsSavingCal(true);
    try {
      const res = await appFetch('/api/hr/calendar', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          title: calTitle.trim(),
          type: calType,
          startDate: calStart,
          endDate: calEnd,
          termName: calTerm,
          countsAsWorkingSchoolDays: calWorkingDays,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save calendar period.');
      setCalTitle('');
      setCalStart('');
      setCalEnd('');
      onNotify('success', 'Academic calendar period saved.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message || 'Calendar update failed.');
    } finally {
      setIsSavingCal(false);
    }
  };

  const handleDeleteCalendarPeriod = async (id: string) => {
    try {
      const res = await appFetch(`/api/hr/calendar/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHrHeaders(currentUser),
      });
      if (!res.ok) throw new Error('Could not delete period.');
      onNotify('info', 'Calendar period removed.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveStaffId) {
      onNotify('error', 'Select the staff member requesting leave.');
      return;
    }
    const staff = personnel.find((p) => p.staffId === leaveStaffId);
    const sub = personnel.find((p) => p.staffId === substituteId);
    setIsSubmittingLeave(true);
    try {
      const res = await appFetch('/api/staff-leave', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          staffId: leaveStaffId,
          staffName: staff?.fullName || leaveStaffId,
          department: staff?.department || 'Operations',
          leaveType,
          startDate: leaveStart,
          endDate: leaveEnd,
          reason: leaveReason,
          substituteStaffId: substituteId || '',
          substituteStaffName: sub?.fullName || '',
          substituteDailyRate: Number(substituteRate || 5000),
          coverageStatus: substituteId ? 'ASSIGNED' : 'UNASSIGNED',
          schoolDaysCount: calculatedDaysPreview.schoolDays || 1,
          isPaidLeave,
          approvalStatus: 'APPROVED',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to log leave.');
      setLeaveStaffId('');
      setSubstituteId('');
      setLeaveReason('');
      onNotify('success', 'Calendar-aware leave & substitute assignment saved.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to record leave.');
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const handleUpdateLeaveApproval = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await appFetch(`/api/staff-leave/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({ approvalStatus: status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update leave status.');
      onNotify('success', `Leave request marked ${status}.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleSaveCoverage = async (lv: any) => {
    const draft = coverageDrafts[lv.id];
    if (!draft) return;
    const sub = personnel.find((p) => p.staffId === draft.substituteStaffId);
    setSavingCoverageId(lv.id);
    try {
      const res = await appFetch(`/api/hr/leaves/${encodeURIComponent(lv.id)}/coverage`, {
        method: 'PATCH',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          substituteStaffId: draft.substituteStaffId,
          substituteStaffName: sub?.fullName || '',
          substituteDailyRate: Number(draft.substituteDailyRate || 5000),
          coverageStatus: draft.coverageStatus || (draft.substituteStaffId ? 'ASSIGNED' : 'UNASSIGNED'),
          isPaidLeave: draft.isPaidLeave,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Coverage update failed.');
      onNotify('success', data.message || 'Substitute coverage updated.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setSavingCoverageId(null);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Top Grid: School Calendar Setup + Calendar-Aware Leave Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* School Calendar Periods */}
        <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-700" />
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  School Terms, Mid-Term Breaks &amp; Long Vacations
                </h3>
                <p className="text-[11px] text-slate-500">
                  Breaks &amp; vacations are automatically excluded from faculty leave day counts
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {calendar.map((period) => (
              <div
                key={period.id}
                className="px-3 py-2 rounded-md border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-slate-900">{period.title}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {period.startDate} to {period.endDate} · {period.type.replace(/_/g, ' ')} ·{' '}
                    {period.countsAsWorkingSchoolDays ? 'Working Days' : 'Holiday / Break (Excluded)'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCalendarPeriod(period.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                  title="Remove period"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCalendarPeriod} className="pt-2 border-t border-slate-100 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="e.g. Second Term Mid-Term Break"
                value={calTitle}
                onChange={(e) => setCalTitle(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md"
              />
              <select
                value={calType}
                onChange={(e) => {
                  const t = e.target.value as AcademicCalendarPeriod['type'];
                  setCalType(t);
                  setCalWorkingDays(t === 'TERM_SESSION' || t === 'INSET_PD_DAY');
                }}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md"
              >
                <option value="TERM_SESSION">Active Term Session</option>
                <option value="MID_TERM_BREAK">Mid-Term Break</option>
                <option value="LONG_VACATION">Long Vacation</option>
                <option value="PUBLIC_HOLIDAY">Public Holiday</option>
                <option value="INSET_PD_DAY">INSET / PD Day</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={calStart}
                onChange={(e) => setCalStart(e.target.value)}
                className="px-2 py-1.5 border border-slate-300 rounded-md font-mono"
              />
              <input
                type="date"
                value={calEnd}
                onChange={(e) => setCalEnd(e.target.value)}
                className="px-2 py-1.5 border border-slate-300 rounded-md font-mono"
              />
              <button
                type="submit"
                disabled={isSavingCal}
                className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Period</span>
              </button>
            </div>
          </form>
        </div>

        {/* Log Leave + Substitute Coverage */}
        <form onSubmit={handleSubmitLeave} className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-slate-700" />
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Log Leave &amp; Assign Substitute Teacher Coverage
                </h3>
                <p className="text-[11px] text-slate-500">
                  Automatically calculates working school days and credits substitute stipend to payroll
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Staff Member
              </label>
              <select
                value={leaveStaffId}
                onChange={(e) => setLeaveStaffId(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
              >
                <option value="">-- Select Staff --</option>
                {personnel.map((p) => (
                  <option key={p.staffId} value={p.staffId}>
                    {p.fullName} ({p.department})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Leave Type
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
              >
                <option value="SICK_LEAVE">Sick Leave</option>
                <option value="ANNUAL">Annual / Term Leave</option>
                <option value="MATERNITY">Maternity / Paternity</option>
                <option value="CASUAL">Casual Leave</option>
                <option value="COMPASSIONATE">Compassionate Leave</option>
                <option value="UNPAID">Unpaid Leave</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Return / End Date
              </label>
              <input
                type="date"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Substitute Teacher Coverage
              </label>
              <select
                value={substituteId}
                onChange={(e) => setSubstituteId(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
              >
                <option value="">-- Assign Substitute Later --</option>
                {personnel
                  .filter((p) => p.staffId !== leaveStaffId)
                  .map((p) => (
                    <option key={p.staffId} value={p.staffId}>
                      {p.fullName} ({p.dossier.payConfig.payStructure})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Sub Daily Rate (₦) &amp; Pay Status
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={substituteRate}
                  onChange={(e) => setSubstituteRate(Number(e.target.value || 0))}
                  className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                />
                <select
                  value={isPaidLeave ? 'PAID' : 'UNPAID'}
                  onChange={(e) => setIsPaidLeave(e.target.value === 'PAID')}
                  className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-semibold"
                >
                  <option value="PAID">Paid Leave</option>
                  <option value="UNPAID">Unpaid (Deduct)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <input
              type="text"
              placeholder="Handover notes / lesson plans location..."
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              disabled={isSubmittingLeave}
              className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isSubmittingLeave ? 'Saving...' : 'Authorize Leave & Sub'}
            </button>
          </div>

          <div className="px-3 py-2 rounded bg-slate-50 border border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
            <span>
              Calendar calculation: <strong className="font-mono text-slate-900">{calculatedDaysPreview.schoolDays} working school day(s)</strong>
              {calculatedDaysPreview.excludedBreaks > 0 && (
                <span className="text-emerald-700 font-semibold ml-1">
                  ({calculatedDaysPreview.excludedBreaks} break/holiday day(s) excluded)
                </span>
              )}
            </span>
            {substituteId && (
              <span className="font-mono text-slate-800 font-semibold">
                Est. Sub Stipend: {formatNaira(calculatedDaysPreview.schoolDays * substituteRate)}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Leave & Substitute Coverage Accountability Ledger */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Leave Ledger &amp; Classroom Substitute Coverage Accountability
            </h3>
            <p className="text-[11px] text-slate-500">
              Approved leaves flow automatically into Attendance Exemption &amp; Substitute Stipend Payroll
            </p>
          </div>
          <span className="font-mono text-[11px] font-bold text-slate-600">
            {leaves.length} Leave Record(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Staff Member</th>
                <th className="py-2.5 px-3">Window &amp; Calendar Days</th>
                <th className="py-2.5 px-3">Leave Status</th>
                <th className="py-2.5 px-3">Substitute Teacher Coverage</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    No leave applications logged yet.
                  </td>
                </tr>
              ) : (
                leaves.map((lv) => {
                  const draft = coverageDrafts[lv.id] || {
                    substituteStaffId: lv.substituteStaffId || '',
                    substituteDailyRate: lv.substituteDailyRate || 5000,
                    isPaidLeave: lv.isPaidLeave !== false,
                    coverageStatus: lv.coverageStatus || (lv.substituteStaffId ? 'ASSIGNED' : 'UNASSIGNED'),
                  };

                  return (
                    <tr key={lv.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{lv.staffName}</div>
                        <div className="text-[10.5px] font-mono text-slate-500">
                          {lv.staffId} · {lv.department} · {String(lv.leaveType || '').replace('_', ' ')}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <div className="text-slate-800">
                          {lv.startDateStr || String(lv.startDate).slice(0, 10)} →{' '}
                          {lv.endDateStr || String(lv.endDate).slice(0, 10)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {lv.schoolDaysCount || lv.totalDurationDays || 1} school day(s) ·{' '}
                          {draft.isPaidLeave ? 'Paid' : 'Unpaid Deduction'}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                            lv.approvalStatus === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : lv.approvalStatus === 'REJECTED'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {lv.approvalStatus === 'APPROVED' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : lv.approvalStatus === 'REJECTED' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{lv.approvalStatus}</span>
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <select
                            value={draft.substituteStaffId}
                            onChange={(e) =>
                              setCoverageDrafts((prev) => ({
                                ...prev,
                                [lv.id]: {
                                  ...draft,
                                  substituteStaffId: e.target.value,
                                  coverageStatus: e.target.value ? 'ASSIGNED' : 'UNASSIGNED',
                                },
                              }))
                            }
                            className="px-2 py-1 border border-slate-300 rounded text-[11px] max-w-[180px]"
                          >
                            <option value="">Uncovered (Select Substitute)</option>
                            {personnel
                              .filter((p) => p.staffId !== lv.staffId)
                              .map((p) => (
                                <option key={p.staffId} value={p.staffId}>
                                  {p.fullName}
                                </option>
                              ))}
                          </select>

                          <input
                            type="number"
                            value={draft.substituteDailyRate}
                            onChange={(e) =>
                              setCoverageDrafts((prev) => ({
                                ...prev,
                                [lv.id]: { ...draft, substituteDailyRate: Number(e.target.value || 0) },
                              }))
                            }
                            className="w-20 px-1.5 py-1 border border-slate-300 rounded font-mono text-[11px]"
                            title="Daily substitute stipend (₦)"
                          />

                          <select
                            value={draft.coverageStatus}
                            onChange={(e) =>
                              setCoverageDrafts((prev) => ({
                                ...prev,
                                [lv.id]: { ...draft, coverageStatus: e.target.value },
                              }))
                            }
                            className="px-1.5 py-1 border border-slate-300 rounded text-[11px]"
                          >
                            <option value="UNASSIGNED">Unassigned</option>
                            <option value="ASSIGNED">Assigned</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="MISSED">Missed</option>
                          </select>
                        </div>
                        {!draft.substituteStaffId && lv.approvalStatus === 'APPROVED' && (
                          <div className="text-[10px] text-amber-700 font-semibold flex items-center gap-1 mt-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Substitute coverage gap flagged for timetable</span>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!coverageDrafts[lv.id] || savingCoverageId === lv.id}
                            onClick={() => handleSaveCoverage(lv)}
                            className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            {savingCoverageId === lv.id ? 'Saving...' : 'Save Cover'}
                          </button>

                          {lv.approvalStatus === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdateLeaveApproval(lv.id, 'APPROVED')}
                                className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLeaveApproval(lv.id, 'REJECTED')}
                                className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
