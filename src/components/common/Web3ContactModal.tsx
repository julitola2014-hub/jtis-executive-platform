import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Mail,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Phone,
  User,
  MessageSquare,
  Building2,
  HelpCircle,
} from 'lucide-react';

interface Web3ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubject?: string;
  defaultCategory?: string;
}

export const Web3ContactModal: React.FC<Web3ContactModalProps> = ({
  isOpen,
  onClose,
  defaultSubject = 'General Inquiry & Message',
  defaultCategory = 'General Inquiry',
}) => {
  const { addAuditLog } = useSchool();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus('idle');
    setStatusMessage('');

    try {
      const payload = {
        access_key: '20107076-572e-41f0-b94a-8bf0a83ffb4a',
        name,
        email,
        phone: phone || 'Not provided',
        category,
        subject: `[Julitola International Schools (JTIS)] ${category}: ${subject || 'Inquiry'}`,
        message,
        from_name: 'Julitola International Schools (JTIS) Portal',
      };

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        setStatus('success');
        setStatusMessage(result.message || 'Your message has been successfully transmitted via Web3Forms!');
        addAuditLog(
          `Sent Web3Forms Contact Message: ${name}`,
          `Category: ${category} · Email: ${email}`
        );
        // Reset form fields
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      } else {
        setStatus('error');
        setStatusMessage(result.message || 'Transmission failed. Please verify your connection and try again.');
      }
    } catch (err: any) {
      console.error('Web3Forms submission error:', err);
      setStatus('error');
      setStatusMessage('An unexpected network error occurred while submitting via Web3Forms.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickPreset = (presetCategory: string, presetSubject: string, presetMessage: string) => {
    setCategory(presetCategory);
    setSubject(presetSubject);
    setMessage(presetMessage);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden text-left my-8">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/30 text-indigo-300">
              <Mail className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">
                  Send Message / Inquiry
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded uppercase font-mono">
                  Web3Forms API
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Direct email transmission to Julitola school administration and designated officers.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap text-xs">
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Quick Inquiries:</span>
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() =>
                handleQuickPreset(
                  'Admissions',
                  'Inquiry on Year 7 Intake & Enrollment',
                  'Good day, I would like to inquire regarding registration requirements, school bus routes, and boarding availability for new students.'
                )
              }
              className="px-2 py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/60 rounded-md transition-colors cursor-pointer"
            >
              Admissions Inquiry
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickPreset(
                  'Parent Feedback',
                  'Feedback Regarding School Transit Bus',
                  'Hello, reaching out regarding bus pickup schedules and morning transit routes for my ward.'
                )
              }
              className="px-2 py-1 text-[11px] font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 rounded-md transition-colors cursor-pointer"
            >
              Parent Feedback
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {status === 'success' && (
          <div className="m-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3 animate-in zoom-in-95">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="font-bold text-sm">Message Sent Successfully!</div>
              <div className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
                {statusMessage} School administration has received your message and will respond promptly.
              </div>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-2 text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {status === 'error' && (
          <div className="m-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* The Form */}
        <form
          action="https://api.web3forms.com/submit"
          method="POST"
          onSubmit={handleSubmit}
          className="p-5 space-y-4 text-left"
        >
          {/* Hidden Required Access Key */}
          <input
            type="hidden"
            name="access_key"
            value="20107076-572e-41f0-b94a-8bf0a83ffb4a"
          />
          <input
            type="hidden"
            name="from_name"
            value="Julitola International Schools Portal"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Your Full Name *
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  name="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Engr. Bamidele Oluwaseun"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  name="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. engrbamz@gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Admissions">Admissions & Enrollment</option>
                <option value="Parent Feedback">Parent Feedback / Grievance</option>
                <option value="Operations & Transport">Operations & Transport</option>
                <option value="Executive Management">Executive Management</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  name="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 123 4567"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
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
              placeholder="Summary of inquiry or issue"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Your Message *
            </label>
            <textarea
              name="message"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message, inquiry, or operational update here..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
            ></textarea>
          </div>

          {/* Web3Forms Integration Badge */}
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Target: Julitola Institutional Email Gateway</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400">Key: 2010...b4a</span>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer ring-1 ring-indigo-500/30"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Message</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
