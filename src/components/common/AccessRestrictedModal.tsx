import React from 'react';
import { useSchool } from '../../context/SchoolContext';
import { ShieldAlert, Lock, X, ArrowRight, UserCheck } from 'lucide-react';

interface AccessRestrictedModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionTitle?: string;
  requiredRole?: string;
  reason?: string;
  onSwitchToAuthorized?: () => void;
}

export const AccessRestrictedModal: React.FC<AccessRestrictedModalProps> = ({
  isOpen,
  onClose,
  actionTitle = 'This Action',
  requiredRole = 'Admin Officer or Executive Director',
  reason,
  onSwitchToAuthorized,
}) => {
  const { currentUser, switchRole, switchUser } = useSchool();

  if (!isOpen) return null;

  const defaultReason = reason || `${actionTitle} is restricted to ${requiredRole} per institutional governance policies. Your active session (${currentUser.name} · ${currentUser.role}) does not have permission to execute this operation.`;

  const handleSwitchToAdmin = () => {
    switchUser('usr-admin-officer');
    onClose();
    if (onSwitchToAuthorized) {
      onSwitchToAuthorized();
    }
  };

  const handleSwitchToDirector = () => {
    switchUser('usr-director');
    onClose();
    if (onSwitchToAuthorized) {
      onSwitchToAuthorized();
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-rose-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 border border-rose-200">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700 block font-mono">
                Access Restricted
              </span>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                Permission Policy Enforced
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Attempted Action:</span>
              <span className="font-bold text-slate-900">{actionTitle}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Authorized Roles:</span>
              <span className="font-bold text-indigo-700">{requiredRole}</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
              <span className="text-slate-500 font-medium">Active Session:</span>
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {currentUser.name} ({currentUser.role})
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {defaultReason}
          </p>

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Quick Role Switch for Testing & Demo:
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSwitchToAdmin}
                className="px-2.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-center"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Switch to Admin</span>
              </button>
              <button
                type="button"
                onClick={handleSwitchToDirector}
                className="px-2.5 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-center"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Executive Director</span>
              </button>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Understood / Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
