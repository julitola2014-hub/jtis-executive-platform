import React, { useState, useEffect } from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  AlertOctagon,
  CheckCircle2,
  RefreshCw,
  Hash,
  Database,
  KeyRound,
  FileCheck2,
  RotateCcw,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';

interface AuditLedgerEntry {
  blockIndex: number;
  logId: string;
  submissionDate: string;
  timestamp: string;
  department: string;
  profileType: string;
  officerName: string;
  complianceScore: number;
  complianceGrade: string;
  payloadHash: string;
  previousHash: string;
  sealHash: string;
  signature: string;
  sealedBy: string;
  isTampered?: boolean;
}

interface VerificationResult {
  isCompromised: boolean;
  tamperCount: number;
  totalBlocks: number;
  status: 'VERIFIED_PRISTINE' | 'CODE_RED_VIOLATION';
  compromisedBlocks: Array<{
    blockIndex: number;
    logId: string;
    department: string;
    expectedHash: string;
    actualHash: string;
    reason: string;
  }>;
  verifiedAt: string;
}

export const ImmutableAuditLockWidget: React.FC<{
  highlightForChairman?: boolean;
}> = ({ highlightForChairman = false }) => {
  const [ledger, setLedger] = useState<AuditLedgerEntry[]>([]);
  const [verification, setVerification] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const fetchLedger = async () => {
    setIsLoading(true);
    try {
      const res = await appFetch('/api/middleware/auditLock/ledger');
      const data = await res.json();
      if (data.success) {
        setLedger(data.ledger || []);
        setVerification(data.verification || null);
      }
    } catch (err) {
      console.warn('Failed to load audit ledger:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyNow = async () => {
    setIsLoading(true);
    setActionFeedback(null);
    try {
      const res = await appFetch('/api/middleware/auditLock/verify', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.verification) {
        setVerification(data.verification);
        setActionFeedback(
          data.verification.isCompromised
            ? 'CODE-RED EXCEPTION DETECTED: Historical log integrity hash violation!'
            : 'Integrity verified: All SHA-256 blocks and HMAC signatures match pristine baseline.'
        );
      }
    } catch (err: any) {
      setActionFeedback('Verification check failed: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulateTamper = async () => {
    setIsLoading(true);
    setActionFeedback(null);
    try {
      const res = await appFetch('/api/middleware/auditLock/simulate-tamper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockIndex: 2, fakeScore: 48.0 }),
      });
      const data = await res.json();
      if (data.success) {
        setActionFeedback('Simulation active: Block #2 compliance score tampered retroactively. Immediate Code-Red triggered.');
        fetchLedger();
      }
    } catch (err: any) {
      setActionFeedback('Tamper simulation error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestoreIntegrity = async () => {
    setIsLoading(true);
    setActionFeedback(null);
    try {
      const res = await appFetch('/api/middleware/auditLock/restore', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setActionFeedback('Audit ledger restored to pristine state. Code-Red exception cleared.');
        fetchLedger();
      }
    } catch (err: any) {
      setActionFeedback('Restore error: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const isCodeRed = verification?.isCompromised;

  return (
    <div
      className={`rounded-2xl border transition-all ${
        isCodeRed
          ? 'bg-red-50/90 border-red-500 shadow-lg ring-2 ring-red-500/30'
          : 'bg-white border-slate-200 shadow-xs'
      } p-5 sm:p-6`}
    >
      {/* Code-Red Alert Banner (Flags immediately on Chairman's dashboard) */}
      {isCodeRed && (
        <div className="mb-5 p-4 rounded-xl bg-red-600 text-white shadow-md animate-pulse">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-6 h-6 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black uppercase tracking-wider">
                  CODE-RED VALIDATION EXCEPTION — TAMPER AUDIT TRIGGERED
                </h4>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-white text-red-700 rounded-md">
                  CHAIRMAN ALERT
                </span>
              </div>
              <p className="text-xs text-red-100 mt-1 leading-relaxed">
                Unauthorized retroactive modification detected in sealed departmental log ledger. Cryptographic hash
                chain broken at Block #{verification?.compromisedBlocks?.[0]?.blockIndex || 2} ({verification?.compromisedBlocks?.[0]?.department}).
                Historical KPI score or grade records altered without apex executive sign-off!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Widget Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200/80 gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              isCodeRed
                ? 'bg-red-100 text-red-700 border-red-300'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isCodeRed ? <Unlock className="w-5 h-5 text-red-600" /> : <Lock className="w-5 h-5 text-emerald-600" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Immutable Log Audit-Trail System
              </h3>
              <span
                className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full border ${
                  isCodeRed
                    ? 'bg-red-100 text-red-800 border-red-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}
              >
                {isCodeRed ? 'CODE-RED EXCEPTION' : 'SEAL: PRISTINE'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Cryptographically seals evaluated logs with SHA-256 HMAC chaining. Zero tolerance for retroactive data manipulation.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleVerifyNow}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Verify Chain</span>
          </button>

          {!isCodeRed ? (
            <button
              onClick={handleSimulateTamper}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
              title="Test Code-Red flag by modifying a historical record without key"
            >
              <AlertOctagon className="w-3.5 h-3.5 text-amber-600" />
              <span>Simulate Tamper</span>
            </button>
          ) : (
            <button
              onClick={handleRestoreIntegrity}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              <span>Restore Baseline Seal</span>
            </button>
          )}
        </div>
      </div>

      {actionFeedback && (
        <div
          className={`mt-3 p-3 rounded-lg text-xs font-medium border flex items-center gap-2 ${
            isCodeRed
              ? 'bg-red-100 text-red-900 border-red-300'
              : 'bg-emerald-50 text-emerald-900 border-emerald-200'
          }`}
        >
          {isCodeRed ? (
            <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Ledger Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <th className="py-2.5 px-3">Block #</th>
              <th className="py-2.5 px-3">Department & Officer</th>
              <th className="py-2.5 px-3 text-center">Score & Grade</th>
              <th className="py-2.5 px-3">SHA-256 Seal Hash</th>
              <th className="py-2.5 px-3 text-right">Integrity Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ledger.map((entry) => {
              const isTamperedBlock = entry.isTampered;
              return (
                <tr
                  key={entry.blockIndex}
                  className={`hover:bg-slate-50/50 transition-colors ${
                    isTamperedBlock ? 'bg-red-100/70 font-semibold' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                    #{entry.blockIndex}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{entry.department}</div>
                    <div className="text-[11px] text-slate-500">{entry.officerName} · {entry.submissionDate}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-black ${
                        isTamperedBlock
                          ? 'bg-red-200 text-red-900'
                          : entry.complianceScore >= 90
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {entry.complianceScore.toFixed(1)}% ({entry.complianceGrade})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500 max-w-[200px] truncate" title={entry.sealHash}>
                    {entry.sealHash.slice(0, 16)}...{entry.sealHash.slice(-8)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {isTamperedBlock ? (
                      <span className="inline-flex items-center gap-1 text-red-700 font-bold text-[11px]">
                        <AlertOctagon className="w-3.5 h-3.5 text-red-600" />
                        <span>TAMPER EXCEPTION</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>SEALED</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-3.5 h-3.5 text-slate-400" />
          <span>Ledger Depth: {ledger.length} verified immutable blocks</span>
        </div>
        <div className="flex items-center gap-2">
          <KeyRound className="w-3.5 h-3.5 text-slate-400" />
          <span>Dual Sign-Off Key: Chairman & ED Joint Custody</span>
        </div>
      </div>
    </div>
  );
};
