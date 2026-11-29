import React from 'react';
import { useSchool } from '../../context/SchoolContext';
import { ExpenseVoucherRequisition } from '../../types';
import { MessageSquare, X, CheckCheck, Send, UserCheck, Building2, AlertTriangle, ArrowRight, ShieldCheck, Smartphone } from 'lucide-react';

interface SmsSimulationModalProps {
  voucher: ExpenseVoucherRequisition | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SmsSimulationModal: React.FC<SmsSimulationModalProps> = ({
  voucher,
  isOpen,
  onClose,
}) => {
  const { switchUser } = useSchool();

  if (!isOpen || !voucher) return null;

  const handleSwitchToHOS = () => {
    switchUser('usr-hos');
    onClose();
  };

  const handleSwitchToDirector = () => {
    switchUser('usr-director');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-2xl max-w-lg w-full overflow-hidden text-left my-8 flex flex-col">
        {/* Modal Top Bar */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white tracking-wide">
                  Global SMS Gateway · Simulation Terminal
                </span>
                <span className="px-1.5 py-0.2 text-[9px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-600/40 rounded uppercase">
                  Live Dispatch
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Julitola International Schools Multi-Channel Dual Vetting Alert
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 bg-gradient-to-b from-slate-900 to-slate-950">
          {/* Simulated SMS Notification Card */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold border-b border-emerald-900/50 pb-2">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Simulated SMS Message Broadcast</span>
              </span>
              <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Delivered via Gateway</span>
              </span>
            </div>

            <div className="text-xs text-slate-200 leading-relaxed bg-slate-950/70 p-3 rounded-lg border border-slate-800">
              <span className="text-amber-400 font-bold">[JULITOLA SMS ALERT]</span> New Expense Voucher Requisition submitted: <strong className="text-white">{voucher.item}</strong> (₦{voucher.amount.toLocaleString()}) by <span className="text-jtis-300 font-semibold">{voucher.requestedBy}</span> ({voucher.department}). Urgency: <strong className="text-rose-400">{voucher.urgency}</strong>. Routed to HOS & Executive Director for dual vetting. Code: #{voucher.code}.
            </div>

            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1">
              <span>Origin: Voucher Submission Terminal</span>
              <span>Timestamp: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Dual Vetting SMS Recipients List */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              SMS Delivered to Vetting Authorities (Dual Sign-Off Gate)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {/* Recipient 1: HOS */}
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-800/40 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wide">
                    Stage 1: HOS Vetting
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="font-bold text-white text-xs">ADEDAYO ADEWUNMI</div>
                <div className="text-[11px] text-slate-300">Head of School (HOS)</div>
                <div className="text-[11px] font-mono text-emerald-400 mt-1 flex items-center gap-1">
                  <span><Smartphone className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}+234 805 771 8822</span>
                </div>
              </div>

              {/* Recipient 2: Director */}
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-800/40 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-jtis-400 uppercase tracking-wide">
                    Stage 2: Final Executive Sign-Off
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="font-bold text-white text-xs">Oluwaseun Bamidele</div>
                <div className="text-[11px] text-slate-300">Executive Director</div>
                <div className="text-[11px] font-mono text-emerald-400 mt-1 flex items-center gap-1">
                  <span><Smartphone className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}+234 802 331 4455</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Dual Vetting Persona Switchers */}
          <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-300">
                Instant Dual Vetting Testing: Switch Persona
              </span>
              <span className="text-[10px] text-slate-500 ">1-Click Fast Switch</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSwitchToHOS}
                className="px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Switch to HOS (ADEDAYO ADEWUNMI)</span>
              </button>

              <button
                type="button"
                onClick={handleSwitchToDirector}
                className="px-3 py-2 text-xs font-semibold text-white bg-jtis-600 hover:bg-jtis-500 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Switch to Executive Director</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Requisition #{voucher.code} registered in system ledger
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  );
};
