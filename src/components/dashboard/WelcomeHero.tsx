import React, { useEffect, useState } from 'react';
import { Users, UserCheck, AlertTriangle, FileText, ClipboardList, Inbox, Sparkles, UserPlus, UploadCloud, HeartPulse } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { CountUp } from '../common/CountUp';

const greeting = (h: number) => (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');

const Ring: React.FC<{ pct: number; color: string }> = ({ pct, color }) => {
  const r = 18, c = 2 * Math.PI * r;
  const [p, setP] = useState(0);
  useEffect(() => { const t = setTimeout(() => setP(Math.max(0, Math.min(100, pct))), 120); return () => clearTimeout(t); }, [pct]);
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="rgb(255 255 255 / .15)" strokeWidth="4" />
      <circle cx="22" cy="22" r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)' }} />
    </svg>
  );
};

export const WelcomeHero: React.FC = () => {
  const { currentUser, stats, academicSession, academicTerm, setActiveTab, canAccessTab, canEnrollStudents,
    setIsEnrollModalOpen, setIsAssistantOpen, setIsDocumentUploadModalOpen } = useSchool();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const first = (currentUser.name || '').replace(/^(Mr|Mrs|Ms|Dr|Prof|Engr|Pastor)\.?\s+/i, '').split(' ')[0];
  const date = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Africa/Lagos' });
  const hour = Number(now.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }));
  const attention = (stats.criticalAlertsCount || 0) + (stats.pendingIssuesCount || 0);

  const tiles = [
    { label: 'Learners enrolled', value: String(stats.totalStudents), icon: Users, tab: 'students', ring: null as number | null, color: '#8cc63f' },
    { label: 'Staff on duty', value: `${stats.staffPresentPercentage}%`, icon: UserCheck, tab: 'staff', ring: stats.staffPresentPercentage, color: '#f7b32b' },
    { label: 'Open issues', value: String(stats.pendingIssuesCount), icon: AlertTriangle, tab: 'issues', ring: null, color: '#ee6a2b' },
    { label: 'Reports received', value: String(stats.reportsReceived), icon: FileText, tab: 'hod-reports', ring: null, color: '#c78dfb' },
  ];

  const actions = [
    { label: 'Daily briefing', icon: ClipboardList, tab: 'daily-briefing', show: canAccessTab('daily-briefing') || canAccessTab('dashboard') },
    { label: 'Approval desk', icon: Inbox, tab: 'unified-approvals', show: canAccessTab('unified-approvals') },
    { label: 'Healing Bay', icon: HeartPulse, tab: 'healing-bay', show: canAccessTab('healing-bay') },
  ].filter(a => a.show);

  return (
    <section className="relative isolate overflow-hidden rounded-3xl text-white shadow-lg bg-gradient-to-br from-forest via-[#0c4a30] to-forest-deep jt-sheen">
      {/* ambient crest-colour glows */}
      <div aria-hidden="true" className="absolute -top-24 -left-16 w-96 h-96 rounded-full bg-lime-crest/25 blur-3xl animate-drift -z-10" />
      <div aria-hidden="true" className="absolute -bottom-32 left-1/3 w-[30rem] h-80 rounded-full bg-gold-crest/15 blur-3xl animate-drift -z-10" />
      <div aria-hidden="true" className="absolute -top-20 right-0 w-96 h-96 rounded-full bg-crown/30 blur-3xl animate-drift -z-10" />
      <img src="/src/assets/school-logo.png" alt="" aria-hidden="true"
        className="absolute right-6 lg:right-12 top-1/2 -translate-y-1/2 h-[78%] hidden md:block opacity-[0.22] lg:opacity-[0.28] pointer-events-none select-none animate-float -z-10" />

      <div className="p-5 sm:p-7 lg:p-8">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-white/12 ring-1 ring-white/20 backdrop-blur">{academicSession}</span>
          <span className="px-2.5 py-1 rounded-full bg-gold-crest/90 text-forest-deep">{academicTerm}</span>
          <span className="text-white/70 tabular-nums">{date} · {time} WAT</span>
        </div>

        <h1 className="mt-4 text-3xl sm:text-4xl lg:text-[2.6rem] leading-[1.08] font-display font-semibold max-w-2xl">
          {greeting(hour)}, {first}.
        </h1>
        <p className="mt-2 text-sm sm:text-base text-white/80 max-w-xl">
          {attention > 0
            ? <>You have <strong className="text-gold-crest font-bold">{attention} item{attention === 1 ? '' : 's'}</strong> waiting for attention across {stats.totalStudents} learners today.</>
            : <>Everything is on track across {stats.totalStudents} learners today.</>}
        </p>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
          {tiles.map(t => (
            <button key={t.label} type="button" onClick={() => canAccessTab(t.tab) && setActiveTab(t.tab)}
              className="group text-left rounded-2xl bg-white/10 hover:bg-white/16 ring-1 ring-white/15 hover:ring-white/30 backdrop-blur-md p-3.5 transition-all hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <t.icon className="w-4 h-4" style={{ color: t.color }} />
                {t.ring !== null && <Ring pct={t.ring} color={t.color} />}
              </div>
              <div className="mt-1 text-2xl font-display font-semibold tabular-nums"><CountUp value={t.value} /></div>
              <div className="text-[11px] text-white/70 font-medium">{t.label}</div>
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {actions.map(a => (
            <button key={a.label} type="button" onClick={() => setActiveTab(a.tab)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-forest-deep text-xs font-bold shadow-sm hover:bg-gold-crest transition-colors">
              <a.icon className="w-3.5 h-3.5" />{a.label}
            </button>
          ))}
          {canEnrollStudents && (
            <button type="button" onClick={() => setIsEnrollModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/12 ring-1 ring-white/25 text-xs font-bold hover:bg-white/20">
              <UserPlus className="w-3.5 h-3.5" />Enroll student
            </button>
          )}
          <button type="button" onClick={() => setIsDocumentUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/12 ring-1 ring-white/25 text-xs font-bold hover:bg-white/20">
            <UploadCloud className="w-3.5 h-3.5" />Upload report
          </button>
          <button type="button" onClick={() => setIsAssistantOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 text-xs font-bold shadow-sm hover:from-indigo-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />Ask AI
          </button>
        </div>
      </div>
    </section>
  );
};
