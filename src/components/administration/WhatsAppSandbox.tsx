import React, { useState, useEffect, useId } from 'react';
import {
  MessageSquare,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Send,
  RotateCcw,
} from 'lucide-react';
import {
  sendWhatsAppRedirect,
  sanitizeWhatsAppNumber,
  formatWhatsAppDisplay,
  getWhatsAppUrl,
  validateAndSanitizeWhatsAppNumber,
  WhatsAppRedirectResult,
} from '../../utils/whatsappService';

interface WhatsAppSandboxProps {
  defaultPhone?: string;
  defaultMessage?: string;
  className?: string;
}

const MESSAGE_PRESETS = [
  {
    label: 'Staff Welcome',
    text: 'Hello from Julitola International Schools. Welcome to the portal! Your account is active and verified.',
  },
  {
    label: 'Fees Notice',
    text: 'Dear Parent, this is an official reminder regarding Term 2 academic fees clearance for Julitola International Schools (JTIS).',
  },
  {
    label: 'Logistics Update',
    text: 'Campus Transit Alert: Julitola International Schools (JTIS) Bus 02 has departed terminal on schedule. ETA: 25 minutes.',
  },
];

export const WhatsAppSandbox: React.FC<WhatsAppSandboxProps> = ({
  defaultPhone = '0803 551 2299',
  defaultMessage = 'Hello, this is a test communication from Julitola International Schools (JTIS) administration.',
  className = '',
}) => {
  const phoneInputId = useId();
  const messageInputId = useId();

  const [phoneNumber, setPhoneNumber] = useState(defaultPhone);
  const [messageBody, setMessageBody] = useState(defaultMessage);
  const [lastResult, setLastResult] = useState<WhatsAppRedirectResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (defaultPhone) {
      setPhoneNumber(defaultPhone);
    }
  }, [defaultPhone]);

  useEffect(() => {
    if (defaultMessage) {
      setMessageBody(defaultMessage);
    }
  }, [defaultMessage]);

  // Live sanitization preview
  const validationPreview = validateAndSanitizeWhatsAppNumber(phoneNumber);
  const currentUrlPreview = validationPreview.isValid
    ? getWhatsAppUrl(phoneNumber, messageBody)
    : null;

  const handleLaunchChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const result = sendWhatsAppRedirect(phoneNumber, messageBody);
    setLastResult(result);
  };

  const handleCopyLink = async () => {
    if (!currentUrlPreview) return;
    try {
      await navigator.clipboard.writeText(currentUrlPreview);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleReset = () => {
    setPhoneNumber(defaultPhone);
    setMessageBody(defaultMessage);
    setLastResult(null);
  };

  return (
    <div
      className={`bg-white rounded-2xl border border-emerald-200/80 shadow-xs overflow-hidden text-left ${className}`}
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shadow-inner shrink-0">
            {/* WhatsApp Logo Icon */}
            <svg
              className="w-5 h-5 fill-current text-white"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12.001 2.002c-5.522 0-9.999 4.477-9.999 9.999 0 1.764.46 3.48 1.333 4.996L2 22l5.132-1.314c1.468.802 3.125 1.226 4.869 1.226 5.522 0 10-4.477 10-10s-4.478-10.01-10-10.01zm5.834 14.164c-.244.688-1.42 1.323-1.956 1.365-.494.039-1.127.058-3.64-1.004-3.109-1.314-5.092-4.512-5.247-4.724-.153-.213-1.258-1.688-1.258-3.22 0-1.533.791-2.288 1.072-2.602.282-.314.615-.392.82-.392.205 0 .41.002.589.01.19.01.442-.072.691.527.256.615.872 2.127.95 2.282.077.155.128.337.026.541-.103.205-.154.333-.308.513-.154.179-.323.4-.462.537-.154.153-.314.32-.135.628.179.308.795 1.313 1.706 2.125 1.173 1.045 2.161 1.368 2.469 1.522.308.154.488.128.667-.077.179-.205.769-.897.974-1.205.205-.308.41-.256.692-.154.282.103 1.795.846 2.102.999.308.154.513.231.589.359.077.128.077.744-.167 1.432z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-white tracking-tight">
                WhatsApp Connection Sandbox
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-emerald-100 border border-white/25">
                wa.me Router Active
              </span>
            </div>
            <p className="text-xs text-emerald-100/90 mt-0.5">
              Isolated testing tool for manual messaging outside the bulk upload queue with real-time 234 sanitization
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="text-xs text-emerald-100 hover:text-white flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors self-start sm:self-auto cursor-pointer"
          title="Reset to default test values"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Fields</span>
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Isolated Input Form */}
        <form onSubmit={handleLaunchChat} className="space-y-4">
          {/* 1. Test Phone Number */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={phoneInputId}
                className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <span>Test Phone Number</span>
                <span className="text-rose-500">*</span>
              </label>

              {/* Real-time 234 normalization badge */}
              {validationPreview.isValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Sanitized 234: {validationPreview.formatted} ({validationPreview.sanitized})</span>
                </span>
              ) : phoneNumber.trim() ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <AlertCircle className="w-3 h-3 text-amber-600" />
                  <span>{validationPreview.error || 'Enter 10-11 digit Nigerian number'}</span>
                </span>
              ) : null}
            </div>

            <div className="relative">
              <input
                id={phoneInputId}
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 0803 551 2299 or +234 803 551 2299"
                className="w-full px-3.5 py-2.5 text-xs text-slate-900 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl outline-none font-mono transition-all shadow-2xs"
                required
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Accepts local formats (e.g. <code className="bg-slate-100 px-1 py-0.2 rounded font-mono">08035512299</code>, <code className="bg-slate-100 px-1 py-0.2 rounded font-mono">+234 803 551 2299</code>, or <code className="bg-slate-100 px-1 py-0.2 rounded font-mono">+234080...</code>). Automatically sanitized to international 234 standard.
            </p>
          </div>

          {/* 2. Test Message Body */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={messageInputId}
                className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
              >
                <span>Test Message Body</span>
                <span className="text-slate-400 font-normal text-[11px]">(Optional or customized)</span>
              </label>

              <span className="text-[11px] text-slate-400 tabular-nums">
                {messageBody.length} characters
              </span>
            </div>

            <textarea
              id={messageInputId}
              rows={3}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder="Enter message body to test via WhatsApp web..."
              className="w-full px-3.5 py-2.5 text-xs text-slate-900 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl outline-none transition-all shadow-2xs resize-y"
            />

            {/* Quick Preset Message Chips */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Presets:</span>
              {MESSAGE_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessageBody(preset.text)}
                  className="px-2 py-0.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-md transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Launch Sandbox WhatsApp Chat Button with authentic polished WhatsApp green (#25D366) */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="submit"
              className="px-6 py-3 bg-[#25D366] hover:bg-[#20bd5a] active:bg-[#1caa51] text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer ring-2 ring-[#25D366]/60 hover:ring-[#20bd5a] group tracking-tight"
            >
              {/* WhatsApp Brand Icon */}
              <div className="w-5 h-5 rounded-full bg-slate-950 text-[#25D366] flex items-center justify-center shrink-0 shadow-xs">
                <svg
                  className="w-3.5 h-3.5 fill-current group-hover:scale-110 transition-transform"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M12.001 2.002c-5.522 0-9.999 4.477-9.999 9.999 0 1.764.46 3.48 1.333 4.996L2 22l5.132-1.314c1.468.802 3.125 1.226 4.869 1.226 5.522 0 10-4.477 10-10s-4.478-10.01-10-10.01zm5.834 14.164c-.244.688-1.42 1.323-1.956 1.365-.494.039-1.127.058-3.64-1.004-3.109-1.314-5.092-4.512-5.247-4.724-.153-.213-1.258-1.688-1.258-3.22 0-1.533.791-2.288 1.072-2.602.282-.314.615-.392.82-.392.205 0 .41.002.589.01.19.01.442-.072.691.527.256.615.872 2.127.95 2.282.077.155.128.337.026.541-.103.205-.154.333-.308.513-.154.179-.323.4-.462.537-.154.153-.314.32-.135.628.179.308.795 1.313 1.706 2.125 1.173 1.045 2.161 1.368 2.469 1.522.308.154.488.128.667-.077.179-.205.769-.897.974-1.205.205-.308.41-.256.692-.154.282.103 1.795.846 2.102.999.308.154.513.231.589.359.077.128.077.744-.167 1.432z" />
                </svg>
              </div>
              <span>Launch Sandbox WhatsApp Chat</span>
              <ExternalLink className="w-4 h-4 ml-0.5 text-slate-950/80 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {currentUrlPreview && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                title="Copy wa.me link to clipboard"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy wa.me URL</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>

        {/* Feedback / Launch Status */}
        {lastResult && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 animate-in fade-in duration-150 ${
              lastResult.success
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {lastResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 flex-1">
                <div className="font-bold flex items-center gap-2 flex-wrap">
                  {lastResult.success ? (
                    <span>WhatsApp Web window opened in a new tab!</span>
                  ) : (
                    <span>Routing Error:</span>
                  )}
                  {lastResult.sanitizedPhone && (
                    <span className="text-[10px] font-mono bg-emerald-200/70 text-emerald-900 px-1.5 py-0.2 rounded font-semibold">
                      +{lastResult.sanitizedPhone}
                    </span>
                  )}
                </div>

                {lastResult.success ? (
                  <div className="text-[11px] text-slate-600 space-y-0.5">
                    <div>
                      Target URL:{' '}
                      <a
                        href={lastResult.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-emerald-800 underline hover:text-emerald-950 break-all"
                      >
                        {lastResult.url}
                      </a>
                    </div>
                    <p className="text-slate-500">
                      Standard universal <code className="font-mono">wa.me</code> link rendered. Your browser has launched the WhatsApp Web / App conversation interface.
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-700">{lastResult.error}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active URL & Protocol Documentation Card */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-mono text-[11px] text-slate-600">
              Protocol: <strong className="text-slate-900">https://wa.me/234XXXXXXXXXX?text=...</strong>
            </span>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <span>Workflow:</span>
            <span className="font-semibold text-slate-700">Manual Direct Sandbox</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">Separate from Bulk Upload Queue</span>
          </div>
        </div>
      </div>
    </div>
  );
};
