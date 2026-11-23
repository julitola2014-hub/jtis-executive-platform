import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Phone,
  User,
  MapPin,
  Clock,
  Building2,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { SCHOOL_INFO } from '../../data/mockData';

export const ContactInquiryModule: React.FC = () => {
  const { addAuditLog } = useSchool();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Admissions');
  const [subject, setSubject] = useState('New Student Admission Inquiry');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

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
        setStatusMessage(result.message || 'Your inquiry has been successfully transmitted via Web3Forms!');
        addAuditLog(
          `Submitted Web3Forms Contact Form: ${name}`,
          `Category: ${category} · Email: ${email}`
        );
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      } else {
        setStatus('error');
        setStatusMessage(result.message || 'Submission failed. Please check your network and retry.');
      }
    } catch (err: any) {
      console.error('Web3Forms error:', err);
      setStatus('error');
      setStatusMessage('An unexpected network error occurred while submitting.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 rounded border border-indigo-200">
              Institutional Communications Gateway
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Powered by Web3Forms</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Admissions, Inquiries & Support Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Directly email school administration, admissions registrars, and operational leads via verified Web3Forms API.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Gateway Online & Verified</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contact Form Card */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">
                Official Web3Forms Submission Form
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Key: 2010...b4a
            </span>
          </div>

          {/* Success Banner */}
          {status === 'success' && (
            <div className="m-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <div className="font-bold text-sm">Message Delivered Successfully!</div>
                <p className="text-xs text-emerald-700 mt-0.5">
                  {statusMessage} School officers will review and reply to your email address promptly.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {status === 'error' && (
            <div className="m-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <form
            action="https://api.web3forms.com/submit"
            method="POST"
            onSubmit={handleSubmit}
            className="p-5 space-y-4"
          >
            {/* Hidden Access Key */}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sender Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chief / Engr. / Mrs. Full Name"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. parent.name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department / Subject Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium"
                >
                  <option value="Admissions">Admissions & New Intake</option>
                  <option value="School Bus & Fleet">School Bus & Transport Logistics</option>
                  <option value="Residential Boarding">Residential Boarding Care</option>
                  <option value="Academic Records">Academic Curriculum & Records</option>
                  <option value="Accounts & Bursary">Bursary & School Fees</option>
                  <option value="General Support">General Inquiries & Feedback</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    name="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject Headline
              </label>
              <input
                type="text"
                name="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your inquiry"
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
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please describe your inquiry, question, student admission details, or operational matter..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
              ></textarea>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-400">
                Transmitted securely to the school's configured recipient mailbox.
              </span>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all flex items-center gap-1.5 shadow-sm cursor-pointer ring-1 ring-indigo-500/30"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Submitting to Web3Forms...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit via Web3Forms</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* School Information & Direct Contacts Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">
                School Secretariat
              </span>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <strong className="text-slate-800 block">{SCHOOL_INFO.name}</strong>
                  <span>{SCHOOL_INFO.address}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{SCHOOL_INFO.contactPhone}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-indigo-600 font-medium">{SCHOOL_INFO.contactEmail}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Monday – Friday: 7:00 AM – 5:00 PM</span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-xl p-5 text-white shadow-2xs space-y-2">
            <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Web3Forms API Integration</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This form is connected to access key <code className="px-1.5 py-0.5 bg-black/40 rounded text-amber-300 font-mono text-[10px]">20107076-572e-41f0-b94a-8bf0a83ffb4a</code>. Submissions are delivered to your registered inbox without requiring a backend email server.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
