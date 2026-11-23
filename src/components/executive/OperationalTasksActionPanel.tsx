import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Inbox,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  Building2,
  User,
  ShieldCheck,
  RefreshCw,
  UploadCloud,
  Zap,
  Radio,
  Terminal,
  Copy,
  Check,
  Activity,
  DollarSign,
  Mail,
  ChevronDown,
  ChevronUp,
  Search,
  AlertCircle,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { appFetch } from '../../utils/apiResolution';
import { UnifiedApprovalDesk, NormalizedSubmission } from './UnifiedApprovalDesk';

export interface CriticalActionDecision {
  alertType: 'CRITICAL_DECISION_REQUIRED';
  anomalyId: string;
  metricKey: string;
  metricLabel: string;
  currentValue: number;
  targetBaseline: number;
  comparisonOperator: 'GTE' | 'LTE' | 'EQ' | 'RANGE';
  unit: string;
  breachSeverity: 'CRITICAL' | 'HIGH' | 'MODERATE';
  assignedDecisionOwner: 'Chairman' | 'Executive Director' | 'Principal' | 'Fleet Manager' | 'Head of School' | 'Proprietress';
  reviewCadence: 'daily' | 'weekly' | 'termly' | 'quarterly';
  associatedDecision: string;
  commandDirective: string;
  lastReviewedAt: string;
  actionTriggered: boolean;
  status: 'PENDING_DECISION' | 'APPROVED' | 'INTERVENTION_TRIGGERED' | 'DEFERRED_TO_BOARD';
  actionTakenNotes?: string;
  actionTakenBy?: string;
  actionTakenAt?: string;
  timestamp: string;
}

export function formatWATDisplay(watTimestamp?: string, timestamp?: string, fallbackDate?: string): string {
  if (watTimestamp) return watTimestamp;
  const iso = timestamp || (fallbackDate ? `${fallbackDate}T08:00:00.000Z` : undefined);
  if (!iso) return 'Pending Upload';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d) + ' WAT';
  } catch {
    return String(iso);
  }
}

export const OperationalTasksActionPanel: React.FC<{
  onOpenUploadModal?: () => void;
}> = ({ onOpenUploadModal }) => {
  const { currentUser, refreshTelemetry, setIsDocumentUploadModalOpen } = useSchool();

  // Primary Workspace Mode: Unified Approval Desk is default
  const [activeTab, setActiveTab] = useState<'UNIFIED_APPROVALS' | 'CRITICAL_DECISIONS' | 'N8N_GATEWAY'>('UNIFIED_APPROVALS');

  // Governance Decisions Tray
  const [criticalDecisions, setCriticalDecisions] = useState<CriticalActionDecision[]>([]);
  const [selectedDecisionIndex, setSelectedDecisionIndex] = useState<number>(0);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [decisionFeedback, setDecisionFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  // n8n status
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);

  // 1. Fetch live accountable decisions from server
  const fetchCriticalDecisions = useCallback(async () => {
    try {
      const res = await appFetch('/api/governance/audit-operational-metrics');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.criticalDecisions)) {
          setCriticalDecisions(data.criticalDecisions);
        }
      }
    } catch (err) {
      console.error('Failed to load governance decisions:', err);
    }
  }, []);

  useEffect(() => {
    fetchCriticalDecisions();
  }, [fetchCriticalDecisions]);

  // Executive Decision Action Handler
  const handleExecuteDecision = async (
    actionType: 'APPROVE_PLAN' | 'TRIGGER_INTERVENTION' | 'DEFER_TO_BOARD'
  ) => {
    const activeDecision = criticalDecisions[selectedDecisionIndex];
    if (!activeDecision) return;

    try {
      setActionInProgress(actionType);
      setDecisionFeedback(null);

      const actorName = currentUser.name || 'Executive Authority';
      const actorRole = currentUser.role || activeDecision.assignedDecisionOwner;

      const res = await appFetch('/api/governance/execute-decision', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
        },
        body: JSON.stringify({
          anomalyId: activeDecision.anomalyId,
          actionType,
          actorName,
          actorRole,
          notes: `Executed via Operational Tasks Action Tray by ${actorName} (${actorRole}).`,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed action: HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        setDecisionFeedback({
          type: 'success',
          message: data.message || `Action executed on ${activeDecision.metricLabel}.`,
        });

        setCriticalDecisions((prev) =>
          prev.map((d) => (d.anomalyId === activeDecision.anomalyId ? data.decision : d))
        );

        if (refreshTelemetry) refreshTelemetry();
        window.dispatchEvent(new CustomEvent('jtos-database-mutation'));
      }
    } catch (err: any) {
      setDecisionFeedback({
        type: 'error',
        message: err.message || 'Failed to execute executive decision.',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const activeDecision: CriticalActionDecision | undefined = criticalDecisions[selectedDecisionIndex];

  return (
    <div className="space-y-5 text-left transition-all">
      {/* Tab Switcher: Unified Approval Desk / Critical Decisions / n8n Gateway */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('UNIFIED_APPROVALS')}
            className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'UNIFIED_APPROVALS'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Inbox className="w-4 h-4 text-indigo-600" />
            <span>Unified Approval Desk (Forms & Vouchers)</span>
            <span className="px-1.5 py-0.2 text-[10px] font-bold bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200">
              Live
            </span>
          </button>

          <button
            onClick={() => setActiveTab('CRITICAL_DECISIONS')}
            className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'CRITICAL_DECISIONS'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Decisions First Tray ({criticalDecisions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('N8N_GATEWAY')}
            className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'N8N_GATEWAY'
                ? 'bg-white text-slate-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Radio className="w-4 h-4 text-emerald-500" />
            <span>n8n Integration Stream</span>
          </button>
        </div>

        {onOpenUploadModal && (
          <button
            onClick={onOpenUploadModal}
            className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
            <span>Upload Document</span>
          </button>
        )}
      </div>

      {/* 1. PRIMARY VIEW: UNIFIED APPROVAL DESK */}
      {activeTab === 'UNIFIED_APPROVALS' && (
        <UnifiedApprovalDesk onOpenUploadModal={onOpenUploadModal} />
      )}

      {/* 2. CRITICAL DECISIONS TRAY */}
      {activeTab === 'CRITICAL_DECISIONS' && (
        <div className="rounded-xl border border-amber-300/80 bg-gradient-to-br from-amber-50/70 via-orange-50/30 to-amber-50/50 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/70">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-2xs">
                <Zap className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 rounded border border-amber-300">
                    CRITICAL ACTION TRAY
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-white rounded">
                    Decisions First, Data Second
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Single-Click Strategic Remediation Directives
                </h3>
              </div>
            </div>

            {criticalDecisions.length > 1 && (
              <div className="flex items-center gap-1 bg-amber-100/80 p-1 rounded-lg border border-amber-300">
                {criticalDecisions.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedDecisionIndex(idx);
                      setDecisionFeedback(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-bold rounded cursor-pointer transition-colors ${
                      selectedDecisionIndex === idx
                        ? 'bg-amber-600 text-white shadow-2xs'
                        : 'text-amber-800 hover:bg-amber-200/70'
                    }`}
                  >
                    Directive {idx + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeDecision ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white/90 border border-amber-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{activeDecision.metricLabel}</span>
                  <span className="font-mono text-amber-800 font-bold">
                    Actual: {activeDecision.currentValue}{activeDecision.unit} vs Target: {activeDecision.targetBaseline}{activeDecision.unit}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {activeDecision.commandDirective}
                </p>
                <div className="text-[11px] text-slate-500 flex items-center gap-2 pt-1 border-t border-slate-100">
                  <span>Assigned Owner: <strong>{activeDecision.assignedDecisionOwner}</strong></span>
                  <span>·</span>
                  <span>Cadence: <strong>{activeDecision.reviewCadence}</strong></span>
                </div>
              </div>

              {decisionFeedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold ${
                    decisionFeedback.type === 'success'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : 'bg-rose-100 text-rose-900 border border-rose-300'
                  }`}
                >
                  {decisionFeedback.message}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => handleExecuteDecision('APPROVE_PLAN')}
                  disabled={Boolean(actionInProgress)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{actionInProgress === 'APPROVE_PLAN' ? 'Ratifying...' : 'Ratify Remedial Plan'}</span>
                </button>

                <button
                  onClick={() => handleExecuteDecision('TRIGGER_INTERVENTION')}
                  disabled={Boolean(actionInProgress)}
                  className="py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-4 h-4" />
                  <span>{actionInProgress === 'TRIGGER_INTERVENTION' ? 'Triggering...' : 'Deploy Intervention'}</span>
                </button>

                <button
                  onClick={() => handleExecuteDecision('DEFER_TO_BOARD')}
                  disabled={Boolean(actionInProgress)}
                  className="py-2.5 px-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{actionInProgress === 'DEFER_TO_BOARD' ? 'Deferring...' : 'Defer to Board'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-amber-800 bg-white/70 rounded-xl">
              All strategic metric anomalies currently resolved. Zero critical decisions pending.
            </div>
          )}
        </div>
      )}

      {/* 3. N8N INTEGRATION GATEWAY */}
      {activeTab === 'N8N_GATEWAY' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Radio className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Institutional n8n Webhook Endpoint & Event Stream
              </h3>
              <p className="text-xs text-slate-500">
                Incoming workflow events are mathematically verified, sealed in SHA-256 audit ledger, and routed to the Unified Approval Desk.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs flex items-center justify-between">
            <span>POST /api/v1/automation/webhook</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText('curl -X POST https://julitola.edu.ng/api/v1/automation/webhook -H "Content-Type: application/json" -d \'{"type":"voucher_submission"}\'');
                setCopiedCurl(true);
                setTimeout(() => setCopiedCurl(false), 2000);
              }}
              className="text-indigo-400 hover:text-indigo-300 text-[11px] flex items-center gap-1"
            >
              {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCurl ? 'Copied' : 'Copy cURL'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
