import React, { useState, useEffect } from 'react';
import { Clock, Lock, Edit3, ShieldAlert } from 'lucide-react';
import { checkIntegrityWindow, IntegrityWindowStatus } from '../../utils/dataIntegrity';

interface DataIntegrityEditButtonProps {
  createdAt?: string;
  onEdit: () => void;
  recordLabel?: string;
  className?: string;
}

export const DataIntegrityEditButton: React.FC<DataIntegrityEditButtonProps> = ({
  createdAt,
  onEdit,
  recordLabel = 'Transaction',
  className = '',
}) => {
  const [status, setStatus] = useState<IntegrityWindowStatus>(() => checkIntegrityWindow(createdAt));
  const [showLockedNotice, setShowLockedNotice] = useState(false);

  useEffect(() => {
    // Tick every second to refresh remaining time
    const interval = setInterval(() => {
      setStatus(checkIntegrityWindow(createdAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [createdAt]);

  if (status.isEditable) {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          onClick={onEdit}
          title={`Click to edit ${recordLabel.toLowerCase()} (${status.formattedTimeRemaining})`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md transition-all active:scale-95 cursor-pointer shadow-2xs group"
        >
          <Edit3 className="w-3 h-3 text-emerald-600 group-hover:scale-110 transition-transform" />
          <span>Edit {recordLabel}</span>
          <span className="inline-flex items-center gap-1 text-[9px] font-mono text-emerald-700 bg-emerald-100/80 px-1 py-0.2 rounded border border-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{status.minutesRemaining}m left</span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => setShowLockedNotice((prev) => !prev)}
        title="60-Minute Data Integrity Window Expired. Record is permanently locked."
        className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-500 bg-slate-100/90 border border-slate-200/90 rounded-md transition-colors cursor-pointer hover:bg-slate-200"
      >
        <Lock className="w-2.5 h-2.5 text-slate-400" />
        <span className="hidden sm:inline">Locked</span>
        <span className="text-[9px] text-slate-400 font-mono">(60m+)</span>
      </button>

      {showLockedNotice && (
        <div className="absolute right-0 top-full mt-1.5 z-40 w-64 p-3 bg-slate-900 text-white rounded-lg shadow-xl text-[11px] space-y-1.5 border border-slate-700 animate-in fade-in zoom-in-95">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Data Integrity Locked</span>
          </div>
          <p className="text-slate-300 text-[10px] leading-relaxed">
            This {recordLabel.toLowerCase()} was submitted at <strong>{status.submissionTimeString}</strong> ({status.elapsedMinutes} mins ago).
            The 60-minute correction window has expired. Historical ledger records are permanently sealed against tampering.
          </p>
          <button
            type="button"
            onClick={() => setShowLockedNotice(false)}
            className="w-full mt-1 py-1 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded text-center"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
