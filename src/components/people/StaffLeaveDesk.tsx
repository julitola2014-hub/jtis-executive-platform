import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffLeaveRecord } from '../../types';
import {
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Trash2,
  Search,
  Filter,
  FileText,
  User,
  ShieldCheck,
  Send,
  X,
} from 'lucide-react';

export const StaffLeaveDesk: React.FC = () => {
  const {
    staff,
    staffLeaves,
    createStaffLeave,
    updateStaffLeaveStatus,
    deleteStaffLeave,
    currentUser,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedLeaveForAction, setSelectedLeaveForAction] = useState<StaffLeaveRecord | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | 'DELETE' | null>(null);
  const [directiveNotes, setDirectiveNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Leave Form State
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [leaveType, setLeaveType] = useState<StaffLeaveRecord['leaveType']>('CASUAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [daysCount, setDaysCount] = useState<number>(1);
  const [reliefStaffName, setReliefStaffName] = useState('');
  const [coverageNotes, setCoverageNotes] = useState('');
  const [reason, setReason] = useState('');

  // Executive auth check
  const isExecutive = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  // Metrics
  const activeTodayCount = staffLeaves.filter((l) => {
    if (l.status !== 'APPROVED') return false;
    const today = new Date().toISOString().split('T')[0];
    const start = l.startDate || l.startDateStr || '';
    const end = l.endDate || l.endDateStr || '';
    return Boolean(start && end && start <= today && end >= today);
  }).length;

  const pendingCount = staffLeaves.filter((l) => l.status === 'PENDING').length;
  const approvedCount = staffLeaves.filter((l) => l.status === 'APPROVED').length;
  const medicalCount = staffLeaves.filter((l) => l.leaveType === 'SICK' && l.status === 'APPROVED').length;

  // Filtered leaves
  const filteredLeaves = staffLeaves.filter((l) => {
    const matchSearch =
      l.staffName.toLowerCase().includes(search.toLowerCase()) ||
      (l.department || '').toLowerCase().includes(search.toLowerCase()) ||
      l.leaveType.toLowerCase().includes(search.toLowerCase()) ||
      (l.reason && l.reason.toLowerCase().includes(search.toLowerCase()));

    const matchStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) return;

    const chosenStaff = staff.find((s) => s.id === selectedStaffId || s.staffId === selectedStaffId);
    if (!chosenStaff) return;

    setIsSubmitting(true);
    try {
      await createStaffLeave({
        staffId: chosenStaff.id,
        staffName: chosenStaff.fullName,
        department: chosenStaff.department,
        role: chosenStaff.position || chosenStaff.role,
        leaveType,
        startDate,
        endDate,
        daysCount: Math.max(1, Number(daysCount)),
        reason,
        coverageTeacherName: reliefStaffName || 'Designated Colleague',
        coveragePlanDetails: coverageNotes || 'Lesson notes shared with department',
      });
      setIsApplyModalOpen(false);
      // Reset form
      setSelectedStaffId('');
      setReason('');
      setCoverageNotes('');
      setReliefStaffName('');
    } catch (err) {
      console.error('Leave submission failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!selectedLeaveForAction || !actionType) return;
    setIsSubmitting(true);
    try {
      if (actionType === 'APPROVE') {
        await updateStaffLeaveStatus(selectedLeaveForAction.id, 'APPROVED', directiveNotes);
      } else if (actionType === 'REJECT') {
        await updateStaffLeaveStatus(selectedLeaveForAction.id, 'REJECTED', directiveNotes);
      } else if (actionType === 'DELETE') {
        await deleteStaffLeave(selectedLeaveForAction.id);
      }
      setSelectedLeaveForAction(null);
      setActionType(null);
      setDirectiveNotes('');
    } catch (err) {
      console.error('Action failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Out of Office Today
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {activeTodayCount} Faculty
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5 font-medium">
            Active approved absence
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Pending Approvals
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {pendingCount} Requests
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
            Awaiting HOS / ED directive
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Approved This Term
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {approvedCount} Dispatched
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
            Fully covered & audited
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Medical / Sick Leaves
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {medicalCount} Certified
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
            Supported by clinical report
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search faculty name, department, leave reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Status Filters */}
          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg text-xs font-semibold">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsApplyModalOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Apply for Leave</span>
          </button>
        </div>
      </div>

      {/* Leaves Register Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Staff Leave & Absence Applications
            </h3>
            <p className="text-[11px] text-slate-500">
              Showing {filteredLeaves.length} registered absence records
            </p>
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-slate-200">
            Julitola HR Policy 2026
          </span>
        </div>

        {filteredLeaves.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No leave records found matching current criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200/70 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Faculty Member</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Leave Type</th>
                  <th className="px-3 py-3">Duration</th>
                  <th className="px-3 py-3">Relief Faculty</th>
                  <th className="px-3 py-3">Reason / Details</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeaves.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                          {l.staffName.charAt(0)}
                        </div>
                        <div>
                          <div>{l.staffName}</div>
                          <div className="text-[10px] text-slate-400 font-normal">{l.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{l.department}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          l.leaveType === 'ANNUAL'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : l.leaveType === 'SICK'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : l.leaveType === 'MATERNITY'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {l.leaveType}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      <div className="font-semibold">{l.daysCount} Day(s)</div>
                      <div className="text-[10px] text-slate-400">
                        {l.startDate} → {l.endDate}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      <div className="font-medium text-slate-800">{l.coverageTeacherName || '—'}</div>
                      {l.coveragePlanDetails && (
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]" title={l.coveragePlanDetails}>
                          {l.coveragePlanDetails}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600 max-w-[180px]">
                      <div className="truncate" title={l.reason}>
                        {l.reason}
                      </div>
                      {l.rejectionReason && (
                        <div className="text-[10px] text-rose-600 font-medium truncate" title={l.rejectionReason}>
                          Note: {l.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : l.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {l.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                        {l.status === 'REJECTED' && <XCircle className="w-3 h-3" />}
                        {l.status === 'PENDING' && <Clock className="w-3 h-3" />}
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {l.status === 'PENDING' && isExecutive && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedLeaveForAction(l);
                                setActionType('APPROVE');
                              }}
                              className="px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors cursor-pointer"
                              title="Approve leave"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                setSelectedLeaveForAction(l);
                                setActionType('REJECT');
                              }}
                              className="px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition-colors cursor-pointer"
                              title="Reject leave"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => {
                            setSelectedLeaveForAction(l);
                            setActionType('DELETE');
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="Delete entry (in case of wrong inputation)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply For Leave Modal */}
      {isApplyModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setIsApplyModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Apply for Staff Leave</h3>
                  <p className="text-xs text-slate-500">Official Institutional Absence Request</p>
                </div>
              </div>
              <button
                onClick={() => setIsApplyModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Staff Member <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => {
                    setSelectedStaffId(e.target.value);
                  }}
                  required
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white font-medium text-slate-900"
                >
                  <option value="">— Select Real Staff Member —</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.staffId} · {s.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Leave Type
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
                  >
                    <option value="CASUAL">Casual Leave</option>
                    <option value="ANNUAL">Annual Leave</option>
                    <option value="SICK">Sick / Medical Leave</option>
                    <option value="MATERNITY">Maternity Leave</option>
                    <option value="COMPASSIONATE">Compassionate / Bereavement</option>
                    <option value="STUDY">Study / Examination Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Number of Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Number(e.target.value))}
                    required
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Resumption Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Relief / Covering Faculty Member
                </label>
                <select
                  value={reliefStaffName}
                  onChange={(e) => setReliefStaffName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
                >
                  <option value="">— Select Designated Relief Teacher —</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.fullName}>
                      {s.fullName} ({s.position || s.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason / Purpose of Leave
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  placeholder="State operational reason, medical reason, or family circumstance..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Classroom & Lesson Coverage Plan
                </label>
                <textarea
                  rows={2}
                  value={coverageNotes}
                  onChange={(e) => setCoverageNotes(e.target.value)}
                  placeholder="Detail lesson notes, test assignments, or supervision handover..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsApplyModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Application'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Executive Action / Deletion Modal */}
      {selectedLeaveForAction && actionType && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setSelectedLeaveForAction(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div
                className={`p-2.5 rounded-full ${
                  actionType === 'DELETE'
                    ? 'bg-rose-100 text-rose-700'
                    : actionType === 'APPROVE'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {actionType === 'DELETE' && <Trash2 className="w-5 h-5" />}
                {actionType === 'APPROVE' && <CheckCircle2 className="w-5 h-5" />}
                {actionType === 'REJECT' && <XCircle className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {actionType === 'DELETE'
                    ? 'Delete Leave Record'
                    : actionType === 'APPROVE'
                    ? 'Approve Staff Leave'
                    : 'Reject Staff Leave'}
                </h3>
                <p className="text-xs text-slate-500">
                  Staff: {selectedLeaveForAction.staffName} ({selectedLeaveForAction.leaveType})
                </p>
              </div>
            </div>

            {actionType === 'DELETE' ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to delete this leave entry? This option is provided in case of wrong inputation.
              </p>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Executive Directive / Reason Notes
                </label>
                <textarea
                  rows={3}
                  value={directiveNotes}
                  onChange={(e) => setDirectiveNotes(e.target.value)}
                  placeholder={
                    actionType === 'APPROVE'
                      ? 'Approved subject to relief faculty coverage...'
                      : 'State reason for decline (e.g., examination period, pending syllabus)...'
                  }
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedLeaveForAction(null)}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteAction}
                disabled={isSubmitting}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg cursor-pointer disabled:opacity-50 shadow-2xs ${
                  actionType === 'DELETE'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : actionType === 'APPROVE'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isSubmitting
                  ? 'Processing...'
                  : actionType === 'DELETE'
                  ? 'Confirm Deletion'
                  : actionType === 'APPROVE'
                  ? 'Approve Application'
                  : 'Reject Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
