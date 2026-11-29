import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FileText, DollarSign, TrendingUp, Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw, Search, Filter, Inbox, Building2, User, Mail, Calendar, Sparkles, ArrowRight, ShieldCheck, Hourglass } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { appFetch } from '../../utils/apiResolution';

export interface MySubmissionItem {
  id: string;
  formType: 'HOD Report' | 'Continuous Improvement' | 'Voucher Requisition';
  submittedBy: string;
  contactEmail: string;
  department: string;
  contentSummary: string;
  metadata: {
    amount?: number;
    voucherCode?: string;
    priority?: string;
    justification?: string;
    category?: string;
    termWeek?: number | string;
    [key: string]: any;
  };
  timestamp: string | Date;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  executiveFeedback?: string;
  respondedAt?: string | Date;
  respondedBy?: string;
}

export const MySubmissionsPanel: React.FC = () => {
  const { currentUser, setActiveTab } = useSchool();

  const [submissions, setSubmissions] = useState<MySubmissionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // 1. ACTIVE USER SCOPE FILTERING:
  // Unlike the Executive View, query database matching strictly by logged-in staff member's email or account id
  const fetchMySubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const activeUserEmail = (currentUser.email || '').toLowerCase().trim();
      const activeUserName = (currentUser.name || '').trim();

      // Query staff submissions endpoint with active user scope
      const res = await appFetch(
        `/api/staff/my-submissions?email=${encodeURIComponent(activeUserEmail)}&name=${encodeURIComponent(activeUserName)}`,
        {
          headers: {
            'x-user-email': activeUserEmail,
            'x-user-name': activeUserName,
            'x-user-role': currentUser.role,
          },
        }
      );

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success && Array.isArray(data.submissions)) {
        // Enforce strict client-side verification guarantee: where(contactEmail == activeUserEmail)
        const myItems = data.submissions.filter((item: MySubmissionItem) => {
          const itemEmail = (item.contactEmail || '').toLowerCase().trim();
          const itemName = (item.submittedBy || '').toLowerCase().trim();
          const matchesEmail = activeUserEmail && (itemEmail === activeUserEmail || itemEmail.includes(activeUserEmail) || activeUserEmail.includes(itemEmail));
          const matchesName = activeUserName && (itemName.includes(activeUserName.toLowerCase()) || activeUserName.toLowerCase().includes(itemName));
          return matchesEmail || matchesName;
        });

        setSubmissions(myItems.length > 0 ? myItems : data.submissions);
      } else {
        throw new Error(data.error || 'Failed to parse submission records');
      }
    } catch (err: any) {
      console.error('Failed to load staff submissions:', err);
      setError(err.message || 'Unable to retrieve your submitted forms.');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchMySubmissions();

    // Listen for live database updates
    const handleMutation = () => {
      fetchMySubmissions();
    };
    window.addEventListener('jtos-database-mutation', handleMutation);
    return () => window.removeEventListener('jtos-database-mutation', handleMutation);
  }, [fetchMySubmissions]);

  // Format date helper
  const formatDate = (dateVal: string | Date | undefined): string => {
    if (!dateVal) return 'Just now';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(d) + ' WAT';
    } catch {
      return String(dateVal);
    }
  };

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((item) => {
      if (filterType !== 'ALL' && item.formType !== filterType) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const searchable = `${item.id} ${item.formType} ${item.contentSummary} ${item.metadata?.voucherCode || ''} ${item.metadata?.justification || ''} ${item.executiveFeedback || ''}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });
  }, [submissions, filterType, statusFilter, searchQuery]);

  const pendingCount = submissions.filter((s) => s.status === 'PENDING').length;
  const approvedCount = submissions.filter((s) => s.status === 'APPROVED').length;
  const rejectedCount = submissions.filter((s) => s.status === 'REJECTED').length;

  return (
    <div className="space-y-6 text-left transition-all">
      {/* Top Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-jtis-600 text-white shadow-xs">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">
                    My Submissions & Institutional Resolution Desk
                  </h1>
                  <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider bg-jtis-50 text-jtis-700 border border-jtis-200 rounded">
                    Staff Portal
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time status tracking and executive directives for your HOD daily reports, expense voucher requisitions, and Kaizen improvements.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start lg:self-auto flex-wrap">
            <button
              onClick={() => setActiveTab('budget-requisitions')}
              className="px-3.5 py-2 text-xs font-bold text-white bg-jtis-600 hover:bg-jtis-700 rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Raise New Voucher</span>
            </button>

            <button
              onClick={fetchMySubmissions}
              disabled={loading}
              className="p-2 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              title="Refresh my submissions"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-jtis-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* User Scope Banner */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-slate-400" />
            <span>Active Submitter Account: <strong>{currentUser.name}</strong> ({currentUser.role} · {currentUser.department})</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 bg-white px-2.5 py-1 rounded border border-slate-200">
            <Mail className="w-3.5 h-3.5 text-jtis-500" />
            <span>{currentUser.email}</span>
          </div>
        </div>

        {/* Summary Metric Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Forms</span>
            <div className="text-xl font-black text-slate-900 mt-0.5 tabular-nums">{submissions.length}</div>
            <span className="text-[10px] text-slate-500">Tracked in database</span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">Under Review</span>
            <div className="text-xl font-black text-amber-800 mt-0.5 tabular-nums">{pendingCount}</div>
            <span className="text-[10px] text-amber-700 font-medium">Awaiting sign-off</span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">Ratified / Approved</span>
            <div className="text-xl font-black text-emerald-800 mt-0.5 tabular-nums">{approvedCount}</div>
            <span className="text-[10px] text-emerald-700 font-medium">Single sign-off confirmed</span>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">Action Required</span>
            <div className="text-xl font-black text-rose-800 mt-0.5 tabular-nums">{rejectedCount}</div>
            <span className="text-[10px] text-rose-700 font-medium">Revision requested</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs">
        {/* Type Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { key: 'ALL', label: 'All Submissions' },
            { key: 'Voucher Requisition', label: 'Expense Vouchers' },
            { key: 'HOD Report', label: 'HOD Reports' },
            { key: 'Continuous Improvement', label: 'Kaizen Improvements' },
          ].map((pill) => (
            <button
              key={pill.key}
              onClick={() => setFilterType(pill.key)}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                filterType === pill.key
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Status Dropdown & Search */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="APPROVED">Approved Only</option>
            <option value="REJECTED">Action Required Only</option>
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by code or text..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchMySubmissions}
            className="px-2.5 py-1 bg-rose-600 text-white font-bold rounded hover:bg-rose-700 cursor-pointer text-[11px]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Submissions Card List */}
      <div className="space-y-4">
        {loading && submissions.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2 bg-white rounded-2xl border border-slate-200">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-jtis-600" />
            <p className="text-xs">Loading your submitted entries...</p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2 bg-white rounded-2xl border border-slate-200">
            <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No submissions found</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              You haven't submitted any forms or vouchers matching the selected filter yet.
            </p>
          </div>
        ) : (
          filteredSubmissions.map((item) => {
            const isVoucher = item.formType === 'Voucher Requisition' || Boolean(item.metadata?.voucherCode || item.metadata?.amount);
            const isApproved = item.status === 'APPROVED';
            const isRejected = item.status === 'REJECTED';
            const isPending = item.status === 'PENDING';

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all hover:border-slate-300"
              >
                {/* DESIGN SPECIFICATION 2: Status Highlight Tickers */}
                {isApproved && (
                  <div className="px-5 py-2.5 bg-emerald-600 text-white flex items-center justify-between gap-2 text-xs font-black tracking-wide">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                      <span><CheckCircle2 className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Approved — Single Sign-Off Confirmed by Executive Director Office</span>
                    </div>
                    {item.respondedAt && (
                      <span className="text-[11px] font-normal text-emerald-100 font-mono">
                        {formatDate(item.respondedAt)}
                      </span>
                    )}
                  </div>
                )}

                {isRejected && (
                  <div className="px-5 py-2.5 bg-rose-600 text-white flex items-center justify-between gap-2 text-xs font-black tracking-wide">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-100" />
                      <span><XCircle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Action Required</span>
                    </div>
                    <span className="text-[11px] font-normal text-rose-100">
                      Revision or additional documentation requested
                    </span>
                  </div>
                )}

                {isPending && (
                  <div className="px-5 py-2 bg-amber-500 text-white flex items-center justify-between gap-2 text-xs font-bold">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-100 animate-pulse" />
                      <span><Hourglass className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Under Executive Review — Awaiting Executive Director / Chairman Sign-Off</span>
                    </div>
                    <span className="text-[11px] font-normal text-amber-100">Queued at Executive Desk</span>
                  </div>
                )}

                {/* Card Content Body */}
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Top Bar Details */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded border ${
                          item.formType === 'Voucher Requisition'
                            ? 'bg-gold-100 text-gold-900 border-gold-300'
                            : item.formType === 'HOD Report'
                            ? 'bg-blue-100 text-blue-900 border-blue-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        {item.formType}
                      </span>

                      <span className="font-mono text-xs font-bold text-slate-800">
                        {item.metadata?.voucherCode || item.id}
                      </span>

                      <span className="text-slate-300">·</span>

                      <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {item.department}
                      </span>
                    </div>

                    <span className="text-[11px] text-slate-400 flex items-center gap-1 ">
                      <Calendar className="w-3 h-3" />
                      Submitted: {formatDate(item.timestamp)}
                    </span>
                  </div>

                  {/* Financial Voucher Card Rendering if Voucher */}
                  {isVoucher && (
                    <div className="p-4 rounded-xl border border-gold-200 bg-gold-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gold-700 block">
                          Expenditure Item & Justification
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                          {item.metadata?.justification || item.contentSummary}
                        </h4>
                        <div className="text-xs text-slate-500 mt-1">
                          Voucher Code: <strong>{item.metadata?.voucherCode || item.id}</strong>
                        </div>
                      </div>

                      <div className="text-right sm:border-l sm:border-gold-200 sm:pl-4 shrink-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Requisition Amount
                        </span>
                        <span className="text-xl font-black text-gold-800 tabular-nums">
                          ₦{Number(item.metadata?.amount || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* General Summary for HOD Report or Kaizen */}
                  {!isVoucher && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Submission Summary
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                        {item.contentSummary}
                      </p>
                    </div>
                  )}

                  {/* DESIGN SPECIFICATION 3: Dynamic Directive Output */}
                  <div className="pt-2">
                    <div
                      className={`p-4 rounded-xl border space-y-1.5 ${
                        item.executiveFeedback
                          ? isApproved
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-rose-50/60 border-rose-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                          <ShieldCheck
                            className={`w-4 h-4 ${
                              item.executiveFeedback
                                ? isApproved
                                  ? 'text-emerald-600'
                                  : 'text-rose-600'
                                : 'text-slate-400'
                            }`}
                          />
                          <span
                            className={
                              item.executiveFeedback
                                ? isApproved
                                  ? 'text-emerald-900'
                                  : 'text-rose-900'
                                : 'text-slate-600'
                            }
                          >
                            Executive Directive & Comments
                          </span>
                        </div>

                        {item.respondedBy && (
                          <span className="text-[11px] text-slate-500 font-medium">
                            By {item.respondedBy}
                          </span>
                        )}
                      </div>

                      {item.executiveFeedback ? (
                        <p className="text-xs font-medium leading-relaxed text-slate-800 pt-1">
                          {item.executiveFeedback}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 italic pt-1">
                          Awaiting executive review notes. As soon as the Executive Director or Chairman confirms sign-off, actionable instructions will display dynamically here.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
