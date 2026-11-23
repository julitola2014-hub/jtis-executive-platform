import React, { useState, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { WEB3FORMS_ACCESS_KEY, ADMIN_NOTIFICATION_EMAIL, sendWeb3FormNotification } from '../../services/web3forms';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  ShieldCheck,
  Clock,
  RotateCcw,
  ArrowRight,
  ExternalLink,
  UserCheck,
} from 'lucide-react';

interface DirectContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubject?: string;
}

export const DirectContactModal: React.FC<DirectContactModalProps> = ({
  isOpen,
  onClose,
  defaultSubject = 'Direct Executive Communication',
}) => {
  const { currentUser } = useSchool();

  const [name, setName] = useState(
    currentUser?.name ? `${currentUser.name} (${currentUser.role})` : ''
  );
  const [email, setEmail] = useState(currentUser?.email || '');
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Automatically populate name and email whenever the modal opens or currentUser changes
  useEffect(() => {
    if (isOpen && currentUser) {
      setName(currentUser.name ? `${currentUser.name} (${currentUser.role})` : '');
      setEmail(currentUser.email || '');
    }
  }, [isOpen, currentUser]);

  // Success state for the modal view
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    email: string;
    subject: string;
    timestamp: string;
  } | null>(null);

  // Floating toast notification state (persists even if modal closes)
  const [toast, setToast] = useState<{
    show: boolean;
    title: string;
    message: string;
  }>({
    show: false,
    title: '',
    message: '',
  });

  // Auto-dismiss toast after 6 seconds
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const submissionTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const result = await sendWeb3FormNotification({
      formType: 'General Contact & Direct Message',
      subject: subject || 'Direct Executive Communication',
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      details: {
        'Origin Portal': 'Julitola Web Portal',
        'Direct Dispatch Key': WEB3FORMS_ACCESS_KEY,
        'Target Admin Recipient': ADMIN_NOTIFICATION_EMAIL,
      },
    });

    setIsSubmitting(false);

    if (result.success) {
      // Set submitted record for the success screen
      setSubmittedData({
        name: name.trim(),
        email: email.trim(),
        subject: subject || 'Direct Executive Communication',
        timestamp: submissionTime,
      });

      // Trigger the floating toast notification
      setToast({
        show: true,
        title: 'Email Sent Successfully!',
        message: `Your message has been delivered to ${ADMIN_NOTIFICATION_EMAIL} via Web3Forms.`,
      });
    } else {
      setErrorMessage(result.message || 'Failed to dispatch email. Please check your internet connection.');
    }
  };

  const handleResetForm = () => {
    setName(currentUser?.name ? `${currentUser.name} (${currentUser.role})` : '');
    setEmail(currentUser?.email || '');
    setSubject(defaultSubject);
    setMessage('');
    setSubmittedData(null);
    setErrorMessage(null);
  };

  const handleClose = () => {
    handleResetForm();
    onClose();
  };

  const handleFastFill = () => {
    setName(currentUser?.name ? `${currentUser.name} (${currentUser.role})` : 'Administrator (Julitola)');
    setEmail(currentUser?.email || ADMIN_NOTIFICATION_EMAIL);
    setSubject('Verification Test: Julitola Web3Forms Notification Pipeline');
    setMessage(
      `Testing the live Web3Forms delivery pipeline. All system forms (Student Enrollment, Incident Reports, HOD Operational Reports, Complaints) are verified and routing directly to ${ADMIN_NOTIFICATION_EMAIL}.`
    );
  };

  // If neither modal nor toast is visible, render nothing
  if (!isOpen && !toast.show) return null;

  return (
    <>
      {/* 1. Global Floating Toast Notification (always stays on top) */}
      {toast.show && (
        <div className="fixed top-5 right-5 z-60 max-w-md w-full sm:w-auto animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-emerald-500/40 p-4 flex items-start gap-3 backdrop-blur-md">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 pr-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">
                  {toast.title}
                </span>
                <span className="px-1.5 py-0.2 text-[9px] font-bold bg-white/10 text-slate-300 rounded">
                  Web3Forms
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-0.5 leading-snug">
                {toast.message}
              </p>
              <div className="text-[10px] text-emerald-300/80 mt-1 flex items-center gap-1 font-medium">
                <Mail className="w-3 h-3 text-emerald-400" />
                <span>Inbox: {ADMIN_NOTIFICATION_EMAIL}</span>
              </div>
            </div>
            <button
              onClick={() => setToast((prev) => ({ ...prev, show: false }))}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-left my-8 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
                  <Mail className="w-5 h-5 text-indigo-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white">Direct Email Dispatcher</span>
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded uppercase font-mono">
                      Web3Forms Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Powered by Web3Forms · Sends live emails to your inbox
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Demo Banner (Only in input mode) */}
            {!submittedData && (
              <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] font-medium text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    Recipient: <strong className="text-indigo-900">{ADMIN_NOTIFICATION_EMAIL}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleFastFill}
                  className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Fill Test Message</span>
                </button>
              </div>
            )}

            {/* Error banner if submission fails */}
            {errorMessage && (
              <div className="mx-6 mt-4 p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs flex items-center gap-2.5 animate-in zoom-in-95">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <div className="font-bold">Submission Notice</div>
                  <div className="text-[11px] mt-0.5 opacity-90">{errorMessage}</div>
                </div>
              </div>
            )}

            {/* SUCCESS CONFIRMATION VIEW */}
            {submittedData ? (
              <div className="p-6 text-center space-y-5 animate-in zoom-in-95 duration-200">
                {/* Animated check badge */}
                <div className="relative inline-flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce-short">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <div className="absolute -inset-1.5 rounded-full border-2 border-emerald-500/30 animate-ping opacity-30" />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Email Sent Successfully!
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto">
                    Your message has been dispatched and delivered directly to{' '}
                    <span className="font-bold text-emerald-700 underline decoration-emerald-400">
                      {ADMIN_NOTIFICATION_EMAIL}
                    </span>
                    .
                  </p>
                </div>

                {/* Delivery Receipt Card */}
                <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 text-left text-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <span className="text-slate-500 font-medium">Delivery Status</span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Delivered (200 OK)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Recipient Inbox:</span>
                    <span className="font-bold text-slate-900">{ADMIN_NOTIFICATION_EMAIL}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Subject:</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[240px]">
                      {submittedData.subject}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Sender:</span>
                    <span className="text-slate-700">
                      {submittedData.name} ({submittedData.email})
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Timestamp:
                    </span>
                    <span className="font-mono text-slate-600">{submittedData.timestamp}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Send Another Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <span>Done</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              /* INPUT FORM VIEW */
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <input type="hidden" name="access_key" value={WEB3FORMS_ACCESS_KEY} />

                {/* Logged in User Context Indicator */}
                {currentUser && (
                  <div className="flex items-center justify-between text-[11px] bg-indigo-50/70 border border-indigo-100 rounded-lg px-3 py-2 text-indigo-950">
                    <span className="flex items-center gap-1.5 font-medium truncate">
                      <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>
                        Logged in as: <strong className="text-indigo-900">{currentUser.name}</strong>
                      </span>
                    </span>
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-white text-indigo-700 border border-indigo-200 rounded uppercase font-mono shrink-0 ml-2">
                      {currentUser.role}
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Your Name *
                    </label>
                    {currentUser?.name && (
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Auto-populated from account
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    name="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Engr. Bamz / Head of School / Parent"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Sender Email Address *
                    </label>
                    {currentUser?.email && (
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Auto-populated from account
                      </span>
                    )}
                  </div>
                  <input
                    type="email"
                    name="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={`e.g. ${ADMIN_NOTIFICATION_EMAIL}`}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Inquiries, Suggestions, or Urgent Request"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Message Content *
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Type your message or inquiry here. It will be emailed to ${ADMIN_NOTIFICATION_EMAIL}...`}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-indigo-600" />
                    <span>Sends to {ADMIN_NOTIFICATION_EMAIL}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Dispatching Email...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit & Send Email</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
