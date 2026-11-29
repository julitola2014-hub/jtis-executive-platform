import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';
import { AccountabilityTimeline } from '../common/AccountabilityTimeline';
import { IssueStatus, Priority } from '../../types';
import { X, Clock, Building2, User, Calendar, AlertTriangle, Flame, CheckCircle, MessageSquare, FileText, DollarSign, ShieldAlert, Send, Phone, Check, ExternalLink, Trash2, Smartphone, Bell } from 'lucide-react';

export const IssueDetailModal: React.FC = () => {
  const {
    selectedIssueId,
    setSelectedIssueId,
    issues,
    updateIssueStatus,
    escalateIssue,
    resolveIssue,
    deleteIssue,
    notifyPersonnelForIssue,
    currentUser,
  } = useSchool();

  const [statusNote, setStatusNote] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [isEscalating, setIsEscalating] = useState(false);
  const [escalationReason, setEscalationReason] = useState('');
  const [dispatchFeedback, setDispatchFeedback] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  if (!selectedIssueId) return null;
  const issue = issues.find((i) => i.id === selectedIssueId);
  if (!issue) return null;

  const handleStatusChange = (newStatus: IssueStatus) => {
    updateIssueStatus(issue.id, newStatus, statusNote || `Status updated to ${newStatus}`);
    setStatusNote('');
  };

  const handleEscalate = () => {
    escalateIssue(
      issue.id,
      escalationReason || 'Escalated for senior executive intervention and budget release.'
    );
    setIsEscalating(false);
    setEscalationReason('');
  };

  const handleResolve = () => {
    if (!resolutionText.trim()) return;
    resolveIssue(issue.id, resolutionText);
    setIsResolving(false);
    // Notify personnel of resolution
    const res = notifyPersonnelForIssue({
      issue: { ...issue, status: 'Resolved', resolutionNotes: resolutionText },
      channel: 'in_app',
    });
    setDispatchFeedback(`Issue marked Resolved. ${res.message}`);
    setResolutionText('');
    setTimeout(() => setDispatchFeedback(null), 5000);
  };

  const handleDispatchNotice = (channel: 'whatsapp' | 'sms' | 'in_app') => {
    const res = notifyPersonnelForIssue({
      issue,
      channel,
    });
    setDispatchFeedback(res.message);
    setTimeout(() => setDispatchFeedback(null), 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                {issue.code}
              </span>
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
              {issue.requiresChairmanAttention && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                  <ShieldAlert className="w-3 h-3 text-rose-600" />
                  <span>Chairman Attention</span>
                </span>
              )}
            </div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              {issue.title}
            </h2>
          </div>

          <button
            onClick={() => setSelectedIssueId(null)}
            aria-label="Close Issue Details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Category</span>
              <span className="font-semibold text-slate-900 mt-0.5 block">{issue.category}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Department</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">{issue.department}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Reported By</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">{issue.reportedBy}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned To</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">{issue.assignedTo}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Days Pending</span>
              <span className="font-semibold text-slate-800 mt-0.5 block tabular-nums">
                {issue.daysPending} days
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Issue Description & Impact
            </h3>
            <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed">
              {issue.description}
            </div>
          </div>

          {/* Estimated Financial Requisition if any */}
          {issue.costEstimate && (
            <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-emerald-900">
                  Estimated Repair / Replacement Budget:
                </span>
              </div>
              <span className="text-sm font-bold text-emerald-800 tabular-nums">
                ₦{issue.costEstimate.toLocaleString()}
              </span>
            </div>
          )}

          {/* Resolution Note if resolved */}
          {issue.resolvedAt && (
            <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Resolution Recorded ({issue.resolvedAt})</span>
              </div>
              <p className="text-emerald-800 pl-5 leading-relaxed">
                {issue.resolutionNotes}
              </p>
            </div>
          )}

          {/* SECTION 21: MANDATORY ACCOUNTABILITY TIMELINE */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Accountability Timeline ({issue.timeline.length} Events)</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                Audited timestamp sequence
              </span>
            </div>

            <AccountabilityTimeline
              events={issue.timeline}
              isResolved={issue.status === 'Resolved' || issue.status === 'Closed'}
            />
          </div>

          {/* Interactive Management Controls (Authorized Staff / HOD / Director / Chairman) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Operational Action & Status Control
              </span>
              <span className="text-[11px] text-slate-500">
                Acting as: <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.role})
              </span>
            </div>

            {/* Quick Actions Buttons */}
            {issue.status !== 'Resolved' && issue.status !== 'Closed' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleStatusChange('In Progress')}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  Mark In Progress
                </button>

                <button
                  onClick={() => handleStatusChange('Waiting for Action')}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  Mark Waiting for Action
                </button>

                <button
                  onClick={() => setIsEscalating(!isEscalating)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1"
                >
                  <Flame className="w-3.5 h-3.5 text-rose-600" />
                  <span>Escalate to Board / Chairman</span>
                </button>

                <button
                  onClick={() => setIsResolving(!isResolving)}
                  className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                >
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mark Resolved</span>
                </button>
              </div>
            )}

            {/* Escalation Form Drawer */}
            {isEscalating && (
              <div className="p-3 bg-rose-50/50 rounded-lg border border-rose-200 space-y-2 mt-2">
                <label className="text-xs font-semibold text-rose-900 block">
                  Escalation Justification for Executive Intervention:
                </label>
                <textarea
                  value={escalationReason}
                  onChange={(e) => setEscalationReason(e.target.value)}
                  placeholder="Detail reasons for board intervention, vendor delays, or emergency budget requirement..."
                  rows={2}
                  className="w-full text-xs p-2 rounded border border-rose-200 bg-white text-slate-800 outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsEscalating(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEscalate}
                    className="px-3 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors"
                  >
                    Confirm Board Escalation
                  </button>
                </div>
              </div>
            )}

            {/* Resolution Form Drawer */}
            {isResolving && (
              <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200 space-y-2 mt-2">
                <label className="text-xs font-semibold text-emerald-900 block">
                  Resolution Notes & Evidence:
                </label>
                <textarea
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Explain actions taken, verified test outcomes, replacement parts installed..."
                  rows={2}
                  className="w-full text-xs p-2 rounded border border-emerald-200 bg-white text-slate-800 outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsResolving(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleResolve}
                    className="px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors"
                  >
                    Confirm Issue Resolved
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Personnel Dispatch & Accountability Broadcast */}
          <div className="p-4 rounded-xl bg-jtis-50/60 border border-jtis-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-jtis-700" />
                <span className="text-xs font-bold uppercase tracking-wider text-jtis-950">
                  Notify Assigned Personnel & Stakeholders
                </span>
              </div>
              <span className="text-[11px] font-medium text-jtis-700">
                Assigned: <strong className="text-jtis-950">{issue.assignedTo}</strong>
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Dispatch real-time directives or resolution notices directly to the assigned officer ({issue.assignedTo} · {issue.assignedToDepartment || issue.department}):
            </p>

            {dispatchFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-100 border border-emerald-300 text-xs font-semibold text-emerald-900 flex items-center gap-2 animate-in fade-in duration-100">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{dispatchFeedback}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => handleDispatchNotice('whatsapp')}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-700" />
                <span><Smartphone className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Dispatch WhatsApp Notice</span>
              </button>

              <button
                onClick={() => handleDispatchNotice('sms')}
                className="px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Send className="w-3.5 h-3.5 text-sky-700" />
                <span><MessageSquare className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Send SMS Alert</span>
              </button>

              <button
                onClick={() => handleDispatchNotice('in_app')}
                className="px-3 py-1.5 text-xs font-semibold text-jtis-800 bg-white hover:bg-jtis-50 border border-jtis-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <MessageSquare className="w-3.5 h-3.5 text-jtis-700" />
                <span><Bell className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Broadcast Leadership Alert</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>Date Reported: {issue.dateReported}</span>

          <div className="flex items-center gap-2">
            {isConfirmingDelete ? (
              <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
                <span className="text-xs font-bold text-rose-700">Permanently delete this issue?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteIssue(issue.id);
                    setSelectedIssueId(null);
                  }}
                  className="px-2.5 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors cursor-pointer"
                >
                  Yes, Delete
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingDelete(false)}
                  className="px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingDelete(true)}
                className="px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Delete this issue from tracking ledger"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Delete Issue</span>
              </button>
            )}

            <button
              onClick={() => setSelectedIssueId(null)}
              className="px-4 py-2 font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
