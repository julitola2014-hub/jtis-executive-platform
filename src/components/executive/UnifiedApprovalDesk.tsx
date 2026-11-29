import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSchool } from '../../context/SchoolContext';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';
import { Trash2, Download, FileText, RefreshCw, CheckCircle2, AlertOctagon, Lock, XCircle } from 'lucide-react';

export interface SubmissionItem {
  id: string;
  formType: 'Continuous Improvement' | 'Voucher Requisition' | 'Fleet Requisition' | string;
  submittedBy: string;
  contactEmail: string;
  department: string;
  timestamp: string;
  priorityLevel: 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  contentSummary: string;
  metadata: {
    voucherCode?: string;
    amount?: number;
    justification?: string;
    tieredApprovalGate?: string;
    executiveFeedbackNotes?: string;
    urgency?: string;
    vehicleAssetCode?: string;
    driverName?: string;
    logType?: string;
    isFleetLog?: boolean;
    [key: string]: any;
  };
}

export type NormalizedSubmission = SubmissionItem;

export interface UnifiedApprovalDeskProps {
  userRole?: string;
  onOpenUploadModal?: () => void;
}

export function UnifiedApprovalDesk({ userRole: propUserRole, onOpenUploadModal }: UnifiedApprovalDeskProps = {}) {
  const { currentUser } = useSchool();
  const userRole = propUserRole || currentUser?.role || 'Executive Director';

  const [queue, setQueue] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [feedbackNotes, setFeedbackNotes] = useState<{ [key: string]: string }>({});
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSyncingInbox, setIsSyncingInbox] = useState<boolean>(false);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/executive/all-submissions', {
        headers: { 'x-user-role': userRole },
      });
      setQueue(response.data);
    } catch (err) {
      console.error('Failed querying the institutional governance queue:', err);
      setAlert('Error establishing live sync connection with database collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [userRole]);

  // Dedicated inbox migration and outstanding reports extraction
  const handleMigrateInbox = async () => {
    setIsSyncingInbox(true);
    setAlert(null);
    try {
      const response = await axios.post(
        '/api/executive/migrate-inbox',
        {},
        {
          headers: { 'x-user-role': userRole },
        }
      );

      const data = response.data;
      const importedCount = data.importedCount ?? 0;
      const skippedCount = data.skippedCount ?? 0;
      const msg =
        data.message ||
        `Successfully synced inbox: ${importedCount} reports migrated (${skippedCount} duplicates skipped).`;

      setToastMessage(`${msg}`);
      setAlert(msg);

      // Auto-clear toast after 6 seconds
      setTimeout(() => {
        setToastMessage(null);
      }, 6000);

      // Instantly refresh queue so newly migrated staff reports render as pending cards
      await fetchQueue();
    } catch (err: any) {
      console.error('Failed migrating email inbox:', err);
      const errMsg =
        err.response?.data?.error ||
        err.message ||
        'Network connection fault encountered while connecting to mail synchronization service.';
      setAlert(`Inbox Sync Error: ${errMsg}`);
    } finally {
      setIsSyncingInbox(false);
    }
  };

  const handleExecutiveAction = async (id: string, status: 'APPROVED' | 'REJECTED', isVoucher: boolean) => {
    setActioningId(id);
    const notes = feedbackNotes[id] || '';

    const targetItem = queue.find((q) => q.id === id);
    const isFleetLog = Boolean(targetItem?.metadata?.isFleetLog);

    try {
      await axios.put(
        `/api/executive/respond/${id}`,
        {
          status,
          executiveFeedbackNotes: notes,
          isVoucher,
          isFleetLog,
        },
        {
          headers: { 'x-user-role': userRole },
        }
      );

      setAlert(`Successfully marked submission as ${status}. Decision dispatched to staff portal profile.`);

      // Optimistically clean the card from queue view
      setQueue((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setAlert('Failed to securely commit executive sign-off mutation.');
    } finally {
      setActioningId(null);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this submission record?')) return;
    try {
      await axios.delete(`/api/executive/submissions/${id}`, {
        headers: {
          'x-user-role': userRole,
          'x-user-id': currentUser?.id || '',
          'x-user-name': currentUser?.name || '',
        },
      });
      setQueue((prev) => prev.filter((item) => item.id !== id));
      setToastMessage('Submission deleted successfully.');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      setQueue((prev) => prev.filter((item) => item.id !== id));
      setToastMessage('Submission deleted from local view.');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  if (loading && queue.length === 0) {
    return (
      <div className="p-8 text-center bg-white border border-gray-100 rounded-xl shadow-sm">
        <div className="animate-spin inline-block w-6 h-6 border-[3px] border-current border-t-transparent text-jtis-600 rounded-full mb-2"></div>
        <p className="text-xs text-gray-500 font-medium">Synchronizing cross-departmental submission pipelines...</p>
      </div>
    );
  }

  const pendingItems = queue.filter((item) => item.status === 'PENDING');

  return (
    <div className="w-full space-y-6">
      {/* Upper Header Control Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <span><Download className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span> Unified Approvals Desk
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Live operational stream capturing continuous improvements and voucher requisitions.
          </p>
        </div>

        {/* Action Controls & Email Sync */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Dedicated Inbox Migration Sync Button */}
          <button
            onClick={handleMigrateInbox}
            disabled={isSyncingInbox}
            className="text-xs font-bold px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 disabled:opacity-60 text-white border border-amber-600 shadow-sm rounded-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            title="Scan official reporting email inbox for unread reports and expense vouchers"
          >
            {isSyncingInbox ? (
              <>
                <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Syncing Inbox Elements...</span>
              </>
            ) : (
              <>
                <span><Download className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span>
                <span>Pull Outstanding Reports From Email</span>
              </>
            )}
          </button>

          {onOpenUploadModal && (
            <button
              onClick={onOpenUploadModal}
              className="text-xs font-semibold px-3 py-2 bg-jtis-50 text-jtis-700 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileText className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Upload Log
            </button>
          )}

          <button
            onClick={fetchQueue}
            disabled={loading}
            className="text-xs font-semibold px-3 py-2 bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            title="Refresh stream from database"
          >
            <span className={loading ? 'animate-spin inline-block' : ''}><RefreshCw className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span>
            <span>Refresh Stream</span>
          </button>
        </div>
      </div>

      {/* Toast Notification Alert Banner */}
      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-900 flex justify-between items-center shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <span className="font-bold">Inbox Sync:</span>
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-500 hover:text-emerald-700 font-bold cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Standard Feedback Alert */}
      {alert && !toastMessage && (
        <div className="p-3 bg-jtis-50 border border-jtis-100 rounded-xl text-xs font-medium text-jtis-700 flex justify-between items-center">
          <span>{alert}</span>
          <button
            onClick={() => setAlert(null)}
            className="text-jtis-400 hover:text-jtis-600 font-bold cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Pending Items Queue */}
      <div className="space-y-4">
        {pendingItems.length === 0 ? (
          <div className="p-12 text-center bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl">
            <span className="text-3xl block mb-2"><CheckCircle2 className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span>
            <p className="text-sm font-bold text-gray-800">Clear Slate Workspace</p>
            <p className="text-xs text-gray-400 mt-1">
              Zero unreviewed administrative vouchers or improvement forms require your attention.
            </p>
          </div>
        ) : (
          pendingItems.map((item) => {
            const isVoucher =
              item.formType === 'Voucher Requisition' ||
              item.formType === 'Fleet Requisition' ||
              (item.metadata && typeof item.metadata.amount === 'number' && item.metadata.amount > 0);
            return (
              <div
                key={item.id}
                className={`bg-white border rounded-xl shadow-sm transition-all duration-200 overflow-hidden ${
                  isVoucher ? 'border-amber-300 ring-1 ring-amber-100' : 'border-gray-200'
                }`}
              >
                {/* Header Context Stripe */}
                <div
                  className={`p-3 text-xs font-bold flex justify-between items-center ${
                    isVoucher
                      ? 'bg-amber-50/60 text-amber-800 border-b border-amber-200/60'
                      : 'bg-gray-50 text-gray-700 border-b border-gray-100'
                  }`}
                >
                  <span className="uppercase tracking-wider px-2 py-0.5 rounded bg-white border shadow-sm">
                    {item.formType}
                  </span>
                  <span className="text-gray-400 font-normal">
                    {new Date(item.timestamp).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}
                  </span>
                </div>

                {/* Submitter Bio Profile */}
                <div className="p-5 space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">{item.submittedBy}</h3>
                      <p className="text-xs text-gray-500 font-medium">
                        {item.department} Department • <span className="underline">{item.contactEmail}</span>
                      </p>
                    </div>
                    {item.priorityLevel === 'URGENT' && (
                      <span className="bg-red-50 text-red-600 font-bold text-[10px] tracking-wider uppercase px-2 py-1 rounded-md border border-red-200 animate-pulse">
                        <AlertOctagon className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Urgent Action
                      </span>
                    )}
                  </div>

                  {/* Isolated Financial Information rendering for Mrs. Olumorin's trip voucher */}
                  {isVoucher ? (
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50/30 border border-amber-200 rounded-xl p-4 space-y-3">
                      <div className="flex justify-between items-center border-b border-amber-200/60 pb-2">
                        <div>
                          <p className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                            Voucher Ledger Identity
                          </p>
                          <p className="font-mono font-bold text-gray-900 text-sm">{item.metadata.voucherCode}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                            Requested Budget
                          </p>
                          <p className="text-xl font-black text-amber-700">
                            ₦{item.metadata.amount?.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs space-y-1 text-gray-700">
                        <p className="font-bold text-gray-900">Proposed Operational Action:</p>
                        <p className="bg-white/80 p-2.5 rounded-lg border border-amber-100 italic leading-relaxed text-gray-600">
                          {item.contentSummary}
                        </p>
                      </div>

                      <div className="text-xs space-y-1 text-gray-700 pt-1">
                        <p className="font-bold text-gray-900">Institutional Justification:</p>
                        <p className="text-gray-600">{item.metadata.justification}</p>
                      </div>

                      <div className="text-[11px] font-medium text-amber-800 bg-white px-2 py-1 rounded border border-amber-200 w-max">
                        <Lock className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Target Sign-Off Gate: {item.metadata.tieredApprovalGate}
                      </div>
                    </div>
                  ) : (
                    // Regular form display
                    <div className="p-3 bg-gray-50 border border-gray-100 rounded-lg text-xs leading-relaxed text-gray-600">
                      <span className="font-bold text-gray-800 block mb-1">
                        Category Element: {item.contentSummary}
                      </span>
                      {item.metadata.urgency && <p className="mb-2">Urgency Scaling: {item.metadata.urgency}</p>}
                    </div>
                  )}

                  {/* Bi-Directional Decision Submission Input Context */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <label className="block text-xs font-bold text-gray-700">
                      Executive Directive Notes / Feedback Comments
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackNotes[item.id] || ''}
                      onChange={(e) => setFeedbackNotes({ ...feedbackNotes, [item.id]: e.target.value })}
                      placeholder="Type official directives or structural feedback here. These notes will post instantly to the staff member's portal dashboard account..."
                      className="w-full text-xs p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-jtis-500 focus:outline-none transition-colors text-gray-800"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      disabled={actioningId === item.id}
                      onClick={() => handleExecutiveAction(item.id, 'APPROVED', isVoucher)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      {actioningId === item.id ? (
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <span><CheckCircle2 className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Approve & Authorize</span>
                      )}
                    </button>
                    <button
                      disabled={actioningId === item.id}
                      onClick={() => handleExecutiveAction(item.id, 'REJECTED', isVoucher)}
                      className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      {actioningId === item.id ? (
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <span><XCircle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Reject with Feedback</span>
                      )}
                    </button>

                    {isExecutiveDeleteAuthorized(currentUser?.role, currentUser?.id) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSubmission(item.id)}
                        className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Delete this submission (ED, Chairman, Proprietress only)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default UnifiedApprovalDesk;
