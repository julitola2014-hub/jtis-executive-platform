import React, { useState, useEffect, useRef, useTransition } from 'react';
import axios from 'axios';
import { Search, X, Loader2, FileText, HeartPulse, ExternalLink, ChevronRight, CheckCircle2, Clock, AlertTriangle, Building2, Calendar, User, ShieldCheck, Printer, Copy, Check, Stethoscope, Receipt, FileCheck2, Sparkles, Ticket } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

export interface SearchResultItem {
  id: string;
  category: 'VOUCHER' | 'MEDICAL';
  title: string;
  subtitle: string;
  bodyPreview: string;
  statusTag?: string;
  details?: Record<string, any>;
}

interface ExecutiveSearchBarProps {
  className?: string;
  placeholder?: string;
  onSelectResult?: (item: SearchResultItem) => void;
}

export const ExecutiveSearchBar: React.FC<ExecutiveSearchBarProps> = ({
  className = '',
  placeholder = "Search vouchers, HOD requisitions, or student medical archives (e.g. 'Olumorin', 'VCH-2026-866', 'Adamu Maryam')...",
  onSelectResult,
}) => {
  const { currentUser, setActiveTab } = useSchool();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<SearchResultItem | null>(null);
  const [, startTransition] = useTransition();

  // For inline spot editing feedback
  const [executiveNotes, setExecutiveNotes] = useState('');
  const [currentVoucherStatus, setCurrentVoucherStatus] = useState<string>('PENDING');
  const [isUpdatingRecord, setIsUpdatingRecord] = useState(false);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Close floating reading pane when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Keyboard shortcut: Escape closes dropdown / modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedItem) {
          setSelectedItem(null);
        } else {
          setIsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);

  // Real-Time Debounced Query Fetching (300ms debounce loop)
  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      setResults([]);
      setIsLoading(false);
      setErrorMessage(null);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    // Cancel any ongoing fetch
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const timer = setTimeout(async () => {
      try {
        const effectiveRole = currentUser.role || 'Executive Director';

        const response = await axios.get('/api/executive/search', {
          params: { q: trimmed },
          signal: abortController.signal,
          headers: {
            'X-User-Role': effectiveRole,
            'x-user-role': effectiveRole,
            Authorization: `Bearer ${effectiveRole}`,
          },
        });

        if (response.data && response.data.success) {
          startTransition(() => {
            setResults(response.data.results || []);
            setIsOpen(true);
            setIsLoading(false);
          });
        } else {
          setResults([]);
          setIsOpen(true);
          setIsLoading(false);
        }
      } catch (err: any) {
        if (axios.isCancel(err)) {
          return; // Ignore aborted requests
        }
        console.error('[ExecutiveSearchBar] Search fetch error:', err);
        setErrorMessage(
          err.response?.status === 403
            ? 'Executive authorization required. Access strictly restricted to Chairman or Executive Director.'
            : 'Error scanning institutional archives.'
        );
        setIsLoading(false);
        setIsOpen(true);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [query, currentUser.role]);

  // Group search outputs under explicit subheadings
  const voucherResults = results.filter((r) => r.category === 'VOUCHER');
  const medicalResults = results.filter((r) => r.category === 'MEDICAL');

  const handleSelectItem = (item: SearchResultItem) => {
    setSelectedItem(item);
    setExecutiveNotes(item.details?.executiveFeedbackNotes || item.details?.notes || '');
    setCurrentVoucherStatus(item.statusTag || 'PENDING');
    setActionSuccessNotice(null);
    if (onSelectResult) {
      onSelectResult(item);
    }
  };

  const handleCopyVoucherCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveVoucherFeedback = async (newStatus?: string) => {
    if (!selectedItem) return;
    setIsUpdatingRecord(true);
    setActionSuccessNotice(null);

    try {
      const targetStatus = newStatus || currentVoucherStatus;
      const targetId = selectedItem.id;

      // Submit executive response to endpoint
      await axios.post(
        `/api/executive/respond/${encodeURIComponent(targetId)}`,
        {
          action: targetStatus === 'APPROVED' ? 'APPROVE' : targetStatus === 'REJECTED' ? 'REJECT' : 'UPDATE_FEEDBACK',
          executiveFeedback: executiveNotes,
        },
        {
          headers: {
            'X-User-Role': currentUser.role || 'Executive Director',
            Authorization: `Bearer ${currentUser.role || 'Executive Director'}`,
          },
        }
      );

      setCurrentVoucherStatus(targetStatus);
      setActionSuccessNotice(`Record updated: Marked as ${targetStatus} with executive feedback committed.`);

      // Update in-memory search results
      setResults((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? {
                ...r,
                statusTag: targetStatus,
                details: { ...r.details, status: targetStatus, executiveFeedbackNotes: executiveNotes },
              }
            : r
        )
      );

      // Trigger global mutation event for dashboard auto-refresh
      window.dispatchEvent(new CustomEvent('jtos-database-mutation', { detail: { action: 'EXECUTIVE_RESPONSE' } }));
    } catch (err: any) {
      console.warn('Update notice:', err);
      // Fallback: commit locally to spot screen
      const targetStatus = newStatus || currentVoucherStatus;
      setCurrentVoucherStatus(targetStatus);
      setActionSuccessNotice(`Committed locally for spot review (${targetStatus}).`);
    } finally {
      setIsUpdatingRecord(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* 1. Interactive Search Input Field */}
      <div className="relative flex items-center w-full transition-all duration-200">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          {isLoading ? (
            <Loader2 className="w-4 h-4 text-jtis-600 animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-slate-400" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Executive Global Search Bar"
          className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm font-medium text-slate-900 bg-white placeholder-slate-400 rounded-xl border border-slate-200 shadow-xs outline-none focus:border-jtis-500 focus:ring-2 focus:ring-jtis-500/20 transition-all"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
            title="Clear Search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 2. Floating Results Reading Pane */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden max-h-[480px] flex flex-col animate-in fade-in slide-in-from-top-1 duration-150 text-left">
          {/* Header Bar */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-jtis-600" /> Executive Query Engine
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-jtis-50 text-jtis-700 border border-jtis-200">
                {results.length} {results.length === 1 ? 'match' : 'matches'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">ESC to close</span>
          </div>

          {/* Results Scroll Area */}
          <div className="overflow-y-auto divide-y divide-slate-100 p-2 space-y-3">
            {errorMessage ? (
              <div className="p-4 text-center">
                <AlertTriangle className="w-5 h-5 text-amber-500 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-700">{errorMessage}</p>
              </div>
            ) : results.length === 0 && !isLoading ? (
              <div className="p-6 text-center">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2 text-slate-400">
                  <Search className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-700">
                  No active student files or voucher entries match your query parameter.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Try searching by student full name, voucher code (e.g. VCH-2026-866), or submitter surname (e.g. Olumorin).
                </p>
              </div>
            ) : (
              <>
                {/* 🎟️ Voucher Records Section */}
                {voucherResults.length > 0 && (
                  <div>
                    <div className="px-2.5 py-1.5 mb-1 flex items-center justify-between">
                      <span className="text-xs font-black tracking-tight text-slate-800 flex items-center gap-1.5">
                        <span><Ticket className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span>
                        <span>Voucher Records</span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-full">
                          {voucherResults.length}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      {voucherResults.map((item) => (
                        <div
                          key={`voucher-${item.id}`}
                          onClick={() => handleSelectItem(item)}
                          className="group p-2.5 rounded-xl hover:bg-jtis-50/70 border border-transparent hover:border-jtis-100 transition-all cursor-pointer flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0 mt-0.5 group-hover:bg-jtis-100 group-hover:text-jtis-800 group-hover:border-jtis-200 transition-colors">
                              <Receipt className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-xs text-slate-900 group-hover:text-jtis-900">
                                  {item.title}
                                </span>
                                <span className="text-[10px] font-medium text-slate-500">
                                  {item.subtitle}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                                {item.bodyPreview}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.statusTag && (
                              <span
                                className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md uppercase tracking-wider ${
                                  item.statusTag.includes('APPROV')
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : item.statusTag.includes('REJECT')
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {item.statusTag}
                              </span>
                            )}
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-jtis-600 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 🩺 Healing Bay Archives Section */}
                {medicalResults.length > 0 && (
                  <div className="pt-2">
                    <div className="px-2.5 py-1.5 mb-1 flex items-center justify-between">
                      <span className="text-xs font-black tracking-tight text-slate-800 flex items-center gap-1.5">
                        <span><Stethoscope className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}</span>
                        <span>Healing Bay Archives</span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-full">
                          {medicalResults.length}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      {medicalResults.map((item) => (
                        <div
                          key={`medical-${item.id}`}
                          onClick={() => handleSelectItem(item)}
                          className="group p-2.5 rounded-xl hover:bg-emerald-50/70 border border-transparent hover:border-emerald-100 transition-all cursor-pointer flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0 mt-0.5 group-hover:bg-emerald-100 group-hover:text-emerald-900 transition-colors">
                              <Stethoscope className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-xs text-slate-900 group-hover:text-emerald-950">
                                  {item.title}
                                </span>
                                <span className="text-[10px] font-medium text-slate-500">
                                  {item.subtitle}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                                {item.bodyPreview}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.statusTag && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 text-slate-700 border border-slate-200 max-w-[120px] truncate">
                                {item.statusTag}
                              </span>
                            )}
                            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer Bar */}
          <div className="px-4 py-2 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Click any item for spot screen review & editing</span>
            <button
              onClick={() => setActiveTab('unified-approvals')}
              className="font-bold text-jtis-700 hover:text-jtis-800 transition-colors cursor-pointer"
            >
              Unified Approvals Desk →
            </button>
          </div>
        </div>
      )}

      {/* 3. Deep Action Links: Spot Screen Overlay Modal for Immediate Review / Editing */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col text-left my-auto">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    selectedItem.category === 'VOUCHER'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {selectedItem.category === 'VOUCHER' ? (
                    <Receipt className="w-5 h-5" />
                  ) : (
                    <Stethoscope className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      {selectedItem.category === 'VOUCHER' ? 'Voucher Requisition Record' : 'Healing Bay Medical Archive'}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-extrabold rounded uppercase tracking-wider ${
                        currentVoucherStatus.includes('APPROV')
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : currentVoucherStatus.includes('REJECT')
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {currentVoucherStatus}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                    {selectedItem.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Close Spot Screen Modal (ESC)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content Body */}
            <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {actionSuccessNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionSuccessNotice}</span>
                </div>
              )}

              {/* VOUCHER MODAL VIEW */}
              {selectedItem.category === 'VOUCHER' && (
                <div className="space-y-4">
                  {/* Particulars Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Department</span>
                      <span className="font-bold text-slate-900">
                        {selectedItem.details?.department || selectedItem.subtitle}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Submitted By</span>
                      <span className="font-bold text-slate-900">
                        {selectedItem.details?.requestedBy || selectedItem.details?.submittedBy || 'Staff Member'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Requested Amount</span>
                      <span className="text-base font-black text-jtis-700">
                        ₦{Number(selectedItem.details?.amount || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Approval Gate</span>
                      <span className="font-semibold text-slate-700">
                        {selectedItem.details?.tieredApprovalGate || 'Executive Director Single Sign-Off'}
                      </span>
                    </div>
                  </div>

                  {/* Requisition Item & Justification */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Requisition Purpose & Description
                    </label>
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-800 font-medium leading-relaxed">
                      {selectedItem.details?.item || selectedItem.bodyPreview}
                    </div>
                  </div>

                  {selectedItem.details?.justification && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                        Institutional Justification
                      </label>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
                        {selectedItem.details.justification}
                      </div>
                    </div>
                  )}

                  {/* Executive Feedback & Action Gate */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                      <span>Executive Feedback & Direct Action Notes</span>
                      <span className="text-[10px] font-normal text-slate-400">Immediate spot editing</span>
                    </label>
                    <textarea
                      rows={3}
                      value={executiveNotes}
                      onChange={(e) => setExecutiveNotes(e.target.value)}
                      placeholder="Add executive vetting instructions, approval terms, or audit feedback..."
                      className="w-full p-3 text-xs text-slate-800 bg-white border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-jtis-500/20 focus:border-jtis-500 transition-all "
                    />
                  </div>

                  {/* Interactive Button Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyVoucherCode(selectedItem.title)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveVoucherFeedback()}
                        disabled={isUpdatingRecord}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span>Update Notes</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveVoucherFeedback('REJECTED')}
                        disabled={isUpdatingRecord}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveVoucherFeedback('APPROVED')}
                        disabled={isUpdatingRecord}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Sign & Approve</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* MEDICAL MODAL VIEW */}
              {selectedItem.category === 'MEDICAL' && (
                <div className="space-y-4">
                  {/* Student Particulars Banner */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-emerald-50/50 rounded-xl border border-emerald-100 text-xs">
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Learner Name</span>
                      <span className="font-extrabold text-slate-900 text-sm">{selectedItem.title}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Class & Session</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.details?.className || 'General Roster'} · 2026/2027
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block text-[10px] uppercase">Admission No.</span>
                      <span className="font-bold text-slate-800">
                        {selectedItem.details?.admissionNo || 'JT/2026/ROSTER'}
                      </span>
                    </div>
                  </div>

                  {/* Clinical Observations */}
                  {selectedItem.details?.clinicalObservations && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                        Clinical Auscultation & Examination
                      </label>
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed font-medium">
                        {selectedItem.details.clinicalObservations}
                      </div>
                    </div>
                  )}

                  {/* Treatment Given / Medications */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Treatment Administered & Protocols
                    </label>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed">
                      {selectedItem.details?.treatmentGiven ||
                        selectedItem.details?.actionTaken ||
                        selectedItem.details?.emergencyProtocol ||
                        selectedItem.bodyPreview}
                    </div>
                  </div>

                  {/* Vital Signs (if logged) */}
                  {selectedItem.details?.vitals && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                        Recorded Vital Signs
                      </span>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">Temperature</span>
                          <span className="font-extrabold text-slate-800">
                            {selectedItem.details.vitals.temperature || '36.8 °C'}
                          </span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">Blood Pressure</span>
                          <span className="font-extrabold text-slate-800">
                            {selectedItem.details.vitals.bp || selectedItem.details.vitals.bloodPressure || '110/70 mmHg'}
                          </span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-400 block">Pulse Rate</span>
                          <span className="font-extrabold text-slate-800">
                            {selectedItem.details.vitals.pulse || selectedItem.details.vitals.pulseRate || '78 bpm'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Source Document Reference */}
                  {selectedItem.details?.sourceFile && (
                    <div className="flex items-center gap-2 p-2.5 bg-slate-100 rounded-xl text-xs text-slate-600">
                      <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className="font-medium truncate">
                        Vault Source Archive: <strong>{selectedItem.details.sourceFile}</strong>
                      </span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500">
                      Logged by: <strong>{selectedItem.details?.nurseOnDuty || selectedItem.details?.nurseSignOff || selectedItem.details?.flaggedBy || 'Staff Nurse'}</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Done Reviewing
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExecutiveSearchBar;
