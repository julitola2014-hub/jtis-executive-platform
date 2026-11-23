import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffDisciplinaryQuery } from '../../types';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
  MessageSquare,
  ShieldAlert,
  Send,
  HelpCircle,
} from 'lucide-react';

export const StaffDisciplinaryDesk: React.FC = () => {
  const {
    staff,
    staffQueries,
    createStaffQuery,
    updateStaffQuery,
    deleteStaffQuery,
    currentUser,
  } = useSchool();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'QUERY' | 'WARNING' | 'COMMENDATION'>('ALL');
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [selectedQueryForReply, setSelectedQueryForReply] = useState<StaffDisciplinaryQuery | null>(null);
  const [selectedQueryForVerdict, setSelectedQueryForVerdict] = useState<StaffDisciplinaryQuery | null>(null);
  const [queryToDelete, setQueryToDelete] = useState<StaffDisciplinaryQuery | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Issue Form State
  const [staffId, setStaffId] = useState('');
  const [actionType, setActionType] = useState<StaffDisciplinaryQuery['type']>('QUERY');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<StaffDisciplinaryQuery['severity']>('MODERATE');
  const [responseDeadline, setResponseDeadline] = useState(
    new Date(Date.now() + 48 * 3600 * 1000).toISOString().split('T')[0]
  );

  // Reply Form State
  const [staffExplanation, setStaffExplanation] = useState('');

  // Verdict Form State
  const [verdictType, setVerdictType] = useState<StaffDisciplinaryQuery['executiveVerdict']>('Exonerated');
  const [verdictRemarks, setVerdictRemarks] = useState('');

  const isExecutive = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  // Metrics
  const totalMemos = staffQueries.length;
  const pendingReply = staffQueries.filter((q) => q.status === 'PENDING_REPLY').length;
  const commendations = staffQueries.filter((q) => q.type === 'COMMENDATION').length;
  const resolved = staffQueries.filter((q) => q.status === 'RESOLVED' || q.status === 'COMMENDED').length;

  const filteredQueries = staffQueries.filter((q) => {
    const matchSearch =
      q.staffName.toLowerCase().includes(search.toLowerCase()) ||
      q.subject.toLowerCase().includes(search.toLowerCase()) ||
      q.department.toLowerCase().includes(search.toLowerCase());

    const matchType = typeFilter === 'ALL' || q.type === typeFilter;
    return matchSearch && matchType;
  });

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId) return;

    const chosenStaff = staff.find((s) => s.id === staffId || s.staffId === staffId);
    if (!chosenStaff) return;

    setIsSubmitting(true);
    try {
      await createStaffQuery({
        staffId: chosenStaff.id,
        staffName: chosenStaff.fullName,
        department: chosenStaff.department,
        type: actionType,
        subject,
        description,
        severity,
        responseDeadline,
        dateIssued: new Date().toISOString().split('T')[0],
        status: actionType === 'COMMENDATION' ? 'COMMENDED' : 'PENDING_REPLY',
      });
      setIsIssueModalOpen(false);
      setStaffId('');
      setSubject('');
      setDescription('');
    } catch (err) {
      console.error('Failed to issue memo:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQueryForReply) return;

    setIsSubmitting(true);
    try {
      await updateStaffQuery(selectedQueryForReply.id, {
        staffWrittenExplanation: staffExplanation,
        explanationDate: new Date().toISOString().split('T')[0],
        status: 'REPLIED',
      });
      setSelectedQueryForReply(null);
      setStaffExplanation('');
    } catch (err) {
      console.error('Failed to log explanation:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerdictSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQueryForVerdict) return;

    setIsSubmitting(true);
    try {
      await updateStaffQuery(selectedQueryForVerdict.id, {
        executiveVerdict: verdictType,
        executiveVerdictRemarks: verdictRemarks,
        executiveVerdictDate: new Date().toISOString().split('T')[0],
        status: verdictType === 'Exonerated' ? 'RESOLVED' : 'SANCTIONED',
      });
      setSelectedQueryForVerdict(null);
      setVerdictRemarks('');
    } catch (err) {
      console.error('Failed to submit verdict:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Recorded Memos
            </span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {totalMemos} Files
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
            Active session records
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Awaiting Reply
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {pendingReply} Pending
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5 font-medium">
            Within 48-hr response window
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Merit Commendations
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {commendations} Awards
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
            Exemplary performance citations
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Executive Closures
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {resolved} Ratified
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
            Full closure & clearance
          </div>
        </div>
      </div>

      {/* Action / Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search memo subject, staff member, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg text-xs font-semibold">
            {(['ALL', 'QUERY', 'WARNING', 'COMMENDATION'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsIssueModalOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Issue Memo / Commendation</span>
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Staff Disciplinary, Queries & Commendations Ledger
            </h3>
            <p className="text-[11px] text-slate-500">
              Official institutional memos, staff written representations, and ratified executive verdicts
            </p>
          </div>
          <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
            Due Process Enforced
          </span>
        </div>

        {filteredQueries.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            No disciplinary memos or commendations found matching current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200/70 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Faculty / Recipient</th>
                  <th className="px-3 py-3">Action Type</th>
                  <th className="px-3 py-3">Subject & Details</th>
                  <th className="px-3 py-3">Timeline & Issued By</th>
                  <th className="px-3 py-3">Status / Representation</th>
                  <th className="px-3 py-3">Executive Verdict</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredQueries.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      <div>{q.staffName}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{q.department}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          q.type === 'COMMENDATION'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : q.type === 'WARNING'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {q.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-700 max-w-[200px]">
                      <div className="font-semibold text-slate-900 truncate" title={q.subject}>
                        {q.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate" title={q.description}>
                        {q.description}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      <div>Issued: {q.dateIssued}</div>
                      <div className="text-[10px] text-slate-400">By: {q.issuedBy}</div>
                      {q.responseDeadline && q.status === 'PENDING_REPLY' && (
                        <div className="text-[10px] text-rose-600 font-medium">
                          Due: {q.responseDeadline}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {q.staffWrittenExplanation ? (
                        <div className="max-w-[160px]">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold block w-fit mb-0.5">
                            Reply Received
                          </span>
                          <div className="text-[10px] text-slate-600 truncate" title={q.staffWrittenExplanation}>
                            "{q.staffWrittenExplanation}"
                          </div>
                        </div>
                      ) : q.type === 'COMMENDATION' ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                          Commended
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold">
                          Awaiting Written Reply
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {q.executiveVerdict ? (
                        <div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              q.executiveVerdict === 'Exonerated'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : q.executiveVerdict === 'Commendation Bonus'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {q.executiveVerdict}
                          </span>
                          {q.executiveVerdictRemarks && (
                            <div className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5" title={q.executiveVerdictRemarks}>
                              {q.executiveVerdictRemarks}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Pending Decision</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {q.status === 'PENDING_REPLY' && (
                          <button
                            onClick={() => {
                              setSelectedQueryForReply(q);
                              setStaffExplanation('');
                            }}
                            className="px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors cursor-pointer"
                            title="Log staff explanation"
                          >
                            Log Reply
                          </button>
                        )}

                        {q.type !== 'COMMENDATION' && !q.executiveVerdict && isExecutive && (
                          <button
                            onClick={() => {
                              setSelectedQueryForVerdict(q);
                              setVerdictRemarks('');
                            }}
                            className="px-2 py-1 text-[11px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded transition-colors cursor-pointer"
                            title="Pass executive verdict"
                          >
                            Verdict
                          </button>
                        )}

                        <button
                          onClick={() => setQueryToDelete(q)}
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

      {/* Issue Memo / Commendation Modal */}
      {isIssueModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setIsIssueModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Issue Memo / Disciplinary / Commendation
                  </h3>
                  <p className="text-xs text-slate-500">Julitola Formal Administrative Communications</p>
                </div>
              </div>
              <button
                onClick={() => setIsIssueModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Recipient Faculty / Staff Member <span className="text-rose-500">*</span>
                </label>
                <select
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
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
                    Memo Action Type
                  </label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
                  >
                    <option value="QUERY">Formal Query Memo</option>
                    <option value="WARNING">Official Written Caution</option>
                    <option value="VERBAL_WARNING">Verbal Warning Record</option>
                    <option value="COMMENDATION">Formal Commendation / Merit Bonus</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Severity Level
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
                  >
                    <option value="LOW">Low (Minor Advisory)</option>
                    <option value="MODERATE">Moderate (Standard Formal)</option>
                    <option value="HIGH">High (Serious Concern)</option>
                    <option value="CRITICAL">Critical (Immediate Executive Attention)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject / Heading <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="e.g. Query on Unapproved Absence / Commendation for Science Fair"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Description & Specific Observations <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="State dates, incidents, classroom periods, or commendatory achievements in detail..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              {actionType !== 'COMMENDATION' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Written Reply Deadline
                  </label>
                  <input
                    type="date"
                    value={responseDeadline}
                    onChange={(e) => setResponseDeadline(e.target.value)}
                    required
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsIssueModalOpen(false)}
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
                  <span>{isSubmitting ? 'Logging...' : 'Dispatch & Record Memo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Staff Explanation Modal */}
      {selectedQueryForReply && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setSelectedQueryForReply(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Log Staff Written Explanation
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedQueryForReply.staffName} · {selectedQueryForReply.subject}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedQueryForReply(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReplySubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Staff Written Explanation / Defense <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={staffExplanation}
                  onChange={(e) => setStaffExplanation(e.target.value)}
                  required
                  placeholder="Transcribe or paste the formal explanation submitted by the faculty member..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedQueryForReply(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Saving...' : 'Record Explanation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pass Executive Verdict Modal */}
      {selectedQueryForVerdict && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setSelectedQueryForVerdict(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Executive Disciplinary Verdict
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedQueryForVerdict.staffName} · {selectedQueryForVerdict.subject}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedQueryForVerdict(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVerdictSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Executive Decision
                </label>
                <select
                  value={verdictType}
                  onChange={(e) => setVerdictType(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white font-semibold text-slate-900"
                >
                  <option value="Exonerated">Exonerated (Explanation Accepted / No Fault)</option>
                  <option value="Formal Written Caution">Formal Written Caution (Placed on Dossier)</option>
                  <option value="Surcharged / Fine">Surcharged / Fine (Salary Deduction)</option>
                  <option value="Suspension">Suspension with Half-Pay</option>
                  <option value="Commendation Bonus">Commendation Bonus / Merit Citation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Executive Directives & Remarks <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={verdictRemarks}
                  onChange={(e) => setVerdictRemarks(e.target.value)}
                  required
                  placeholder="Detail the management ruling, corrective measures, or commendation instructions..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedQueryForVerdict(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Submitting...' : 'Ratify Verdict'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deletion Safety Modal */}
      {queryToDelete && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setQueryToDelete(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-2.5 rounded-full bg-rose-100 text-rose-700">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Memo Entry</h3>
                <p className="text-xs text-slate-500">
                  {queryToDelete.staffName} · {queryToDelete.subject}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete this memo record? This option is provided in case of wrong inputation or duplicated records.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQueryToDelete(null)}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    await deleteStaffQuery(queryToDelete.id);
                    setQueryToDelete(null);
                  } catch (err) {
                    console.error('Delete query failed:', err);
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50 shadow-2xs"
              >
                {isSubmitting ? 'Deleting...' : 'Confirm Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
