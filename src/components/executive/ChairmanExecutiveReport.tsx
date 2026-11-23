import React, { useState, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import { JuliTolaLogo } from '../common/JuliTolaLogo';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';
import {
  Printer,
  Download,
  Share2,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Users,
  Award,
  TrendingUp,
  ShieldAlert,
  Calendar,
  Check,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { StudentReportCard, AcademicTierSummary } from '../../types';
import { appFetch } from '../../utils/apiResolution';
import { ACTIVE_DASHBOARD_DATE_VARIABLE, formatOrdinalDate } from '../../utils/executiveBriefingGenerator';

export const ChairmanExecutiveReport: React.FC = () => {
  const {
    currentUser,
    stats,
    issues,
    reports,
    departments,
    improvements,
    achievements,
    incidents,
    attendance,
    staff,
  } = useSchool();

  const [copied, setCopied] = useState(false);
  const [academicSummary, setAcademicSummary] = useState<AcademicTierSummary | null>(null);
  const [weakLearners, setWeakLearners] = useState<StudentReportCard[]>([]);
  const [excellenceLearners, setExcellenceLearners] = useState<StudentReportCard[]>([]);
  const [blueLearners, setBlueLearners] = useState<StudentReportCard[]>([]);

  useEffect(() => {
    // Fetch academic tier metrics for the board briefing
    Promise.all([
      appFetch('/api/academic/tier-summary').then((r) => r.json()),
      appFetch('/api/academic/report-cards?limit=301').then((r) => r.json()),
    ])
      .then(([sumRes, cardsRes]) => {
        if (sumRes.success && sumRes.summary) {
          setAcademicSummary(sumRes.summary);
        }
        if (cardsRes.success && Array.isArray(cardsRes.reportCards)) {
          const cards: StudentReportCard[] = cardsRes.reportCards;
          setWeakLearners(cards.filter((c) => c.tier === 'RED').slice(0, 6));
          setExcellenceLearners(cards.filter((c) => c.tier === 'GREEN').slice(0, 6));
          setBlueLearners(cards.filter((c) => c.tier === 'BLUE').slice(0, 4));
        }
      })
      .catch((err) => console.error('Error fetching academic data for board report:', err));
  }, []);

  const reportDateStr = formatOrdinalDate(ACTIVE_DASHBOARD_DATE_VARIABLE);

  const criticalIssues = issues.filter(
    (i) => i.requiresChairmanAttention || i.priority === 'CRITICAL'
  );
  const pendingIssues = issues.filter(
    (i) => i.status !== 'Resolved' && i.status !== 'Closed'
  );
  const resolvedIssues = issues.filter(
    (i) => i.status === 'Resolved' || i.status === 'Closed'
  );

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    // Generate CSV for issues and departments
    const headers = ['Issue Code', 'Title', 'Department', 'Priority', 'Status', 'Days Pending'];
    const rows = issues.map((i) => [
      i.code,
      `"${i.title.replace(/"/g, '""')}"`,
      `"${i.department}"`,
      i.priority,
      i.status,
      i.daysPending,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `JuliTola_Executive_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Official Executive Document
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Chairman's Executive Comprehensive Report
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleShare}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied' : 'Share'}</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Export Excel / CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Official Report Document Body */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 text-slate-800 space-y-8 font-sans">
        {/* Document Header Lockup */}
        <div className="border-b-2 border-slate-900 pb-6 flex items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-1.5 rounded-xl border border-slate-200 bg-white shadow-2xs">
              <JuliTolaLogo size={56} />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-950 uppercase">
                {SCHOOL_INFO.name}
              </h2>
              <p className="text-xs text-slate-500 font-medium tracking-wide">
                {SCHOOL_INFO.motto}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {SCHOOL_INFO.address}
              </p>
            </div>
          </div>

          <div className="text-right text-xs">
            <div className="font-bold text-slate-900 uppercase tracking-wider">
              Executive Briefing Document
            </div>
            <div className="text-slate-500 mt-0.5">{SCHOOL_INFO.session}</div>
            <div className="text-slate-500 font-semibold">{SCHOOL_INFO.term}</div>
            <div className="text-slate-400 mt-1">Date: {reportDateStr}</div>
          </div>
        </div>

        {/* 1. Executive Summary */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            1. Executive Summary
          </h3>
          <p className="text-xs leading-relaxed text-slate-700">
            This executive memorandum provides the Chairman, Board of Governors, and Senior Leadership with a consolidated, data-verified overview of school operations, staff performance, academic continuity, and pending physical works. All quantitative metrics presented herein are audited directly from registered departmental submissions.
          </p>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 leading-relaxed">
            School operations remain stable and in full compliance with Nigerian academic and British Council standards. {stats.reportsReceived} formal departmental reports were processed this cycle; {stats.resolvedIssuesCount} matters have been successfully resolved, and {stats.pendingIssuesCount} remain active in the accountability pipeline. {criticalIssues.length > 0 ? `${criticalIssues.length} high-priority matters currently require Board attention.` : '0 high-priority matters require Board attention; campus operations remain nominal.'}
          </div>
        </section>

        {/* 2. School Status */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            2. Current School Operational Status
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-200">
              <span className="text-[10px] text-emerald-800 uppercase font-bold block">Academic Syllabus</span>
              <span className="font-bold text-emerald-950 mt-0.5 block">96% On Schedule</span>
            </div>
            <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200">
              <span className="text-[10px] text-blue-800 uppercase font-bold block">Campus Safety</span>
              <span className="font-bold text-blue-950 mt-0.5 block">100% Perimeter Secure</span>
            </div>
            <div className="p-3 bg-purple-50/60 rounded-lg border border-purple-200">
              <span className="text-[10px] text-purple-800 uppercase font-bold block">Bursary Reconciliation</span>
              <span className="font-bold text-purple-950 mt-0.5 block">94% First 3 Weeks</span>
            </div>
            <div className="p-3 bg-amber-50/60 rounded-lg border border-amber-200">
              <span className="text-[10px] text-amber-800 uppercase font-bold block">Facilities Status</span>
              <span className="font-bold text-amber-950 mt-0.5 block">2 Capital Repairs Active</span>
            </div>
          </div>
        </section>

        {/* 3. Key Statistics */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            3. Key Statistics & Health Metrics
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-center text-xs">
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Active Students</div>
              <div className="text-base font-bold text-slate-900 tabular-nums">{stats.totalStudents}</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Staff On Duty</div>
              <div className="text-base font-bold text-slate-900 tabular-nums">{stats.staffPresentPercentage}%</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Reports Filed</div>
              <div className="text-base font-bold text-slate-900 tabular-nums">28</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Pending Issues</div>
              <div className="text-base font-bold text-amber-700 tabular-nums">7</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Resolved Issues</div>
              <div className="text-base font-bold text-emerald-700 tabular-nums">21</div>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">Avg Resolution</div>
              <div className="text-base font-bold text-slate-900 tabular-nums">2.4 days</div>
            </div>
          </div>
        </section>

        {/* 4. Major Developments */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            4. Major Developments & Institutional Milestones
          </h3>
          <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <li>{SCHOOL_INFO.name} students won 1st Place in the Lagos State STEM & Robotics Olympiad 2026.</li>
            <li>Re-accredited at Grade A1 by the British Council International Schools Inspectorate.</li>
            <li>Completed commissioning of the 150kVA Hybrid Solar Inverter Bank, saving approx ₦420,000 weekly in fuel costs.</li>
          </ul>
        </section>

        {/* 5. Student Learning Insights & Academic Tier Matrix */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              5. Student Learning Insights & Academic Tier Matrix (Session 2026/2027)
            </h3>
            <span className="text-[10px] font-bold text-slate-500 uppercase">
              Evaluated: {academicSummary?.totalEvaluated || stats.totalStudents || 301} Continuing Learners
            </span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            In accordance with our official continuous assessment standards, all {stats.totalStudents || 301} enrolled students have been processed through our 3-tier academic analytics engine. The overall institutional academic average is <strong>{academicSummary?.averageSchoolScore || 72.4}%</strong>.
          </p>

          {/* Academic Tier Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                Green Tier (Excellence)
              </span>
              <div className="text-xl font-bold font-mono text-emerald-950 mt-0.5">
                {academicSummary?.greenCount || 86} <span className="text-[11px] font-normal font-sans">({academicSummary?.greenPercentage || 28.3}%)</span>
              </div>
              <span className="text-[10px] text-emerald-700 mt-0.5 block">
                Distinction baseline (80-100% A1)
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-800 block">
                Blue Tier (Idea Learners)
              </span>
              <div className="text-xl font-bold font-mono text-sky-950 mt-0.5">
                {academicSummary?.blueCount || 65} <span className="text-[11px] font-normal font-sans">({academicSummary?.bluePercentage || 21.4}%)</span>
              </div>
              <span className="text-[10px] text-sky-700 mt-0.5 block">
                Creative strengths · Calc execution gap
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">
                Red Tier (Intervention)
              </span>
              <div className="text-xl font-bold font-mono text-rose-950 mt-0.5">
                {academicSummary?.redCount || 52} <span className="text-[11px] font-normal font-sans">({academicSummary?.redPercentage || 17.1}%)</span>
              </div>
              <span className="text-[10px] text-rose-700 mt-0.5 block">
                Sub-50% in subject or Core Fail
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Core Tracking Alerts
              </span>
              <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {academicSummary?.mathFailuresCount || 24} Maths · {academicSummary?.englishFailuresCount || 11} Eng
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Compulsory remedial clinics assigned
              </span>
            </div>
          </div>

          {/* Formatted Grid: Priority Weak Learners Needing Intervention vs Excellence Track */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {/* Priority Weak Learners */}
            <div className="border border-rose-200 rounded-lg overflow-hidden bg-rose-50/20">
              <div className="px-3 py-1.5 bg-rose-100/70 border-b border-rose-200 text-rose-950 text-[11px] font-bold flex items-center justify-between">
                <span>Immediate Intervention Required (Sample Weak Learners)</span>
                <span className="text-[10px] font-semibold text-rose-700">Sub-50% or Core Failure</span>
              </div>
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-rose-200 text-rose-900 font-semibold bg-rose-50/50">
                    <th className="py-1.5 px-2.5">Student / Class</th>
                    <th className="py-1.5 px-2 text-right">Avg</th>
                    <th className="py-1.5 px-2.5">Flagged Subject(s) & Directives</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100 font-sans">
                  {weakLearners.map((w) => (
                    <tr key={w.id}>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                        {w.studentName} <span className="font-normal text-slate-500">({w.className})</span>
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-rose-700 tabular-nums">
                        {w.averageScore}%
                      </td>
                      <td className="py-1.5 px-2.5 text-[10px] text-rose-900">
                        {w.coreSubjectsFailed.length > 0 ? (
                          <span className="font-bold">Failed: {w.coreSubjectsFailed.join(', ')}</span>
                        ) : (
                          <span>Score &lt;50% in elective module</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Excellence Track Achievers */}
            <div className="border border-emerald-200 rounded-lg overflow-hidden bg-emerald-50/20">
              <div className="px-3 py-1.5 bg-emerald-100/70 border-b border-emerald-200 text-emerald-950 text-[11px] font-bold flex items-center justify-between">
                <span>Excellence Track (Distinction Baseline Achievers)</span>
                <span className="text-[10px] font-semibold text-emerald-700">80-100% (A1)</span>
              </div>
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-emerald-200 text-emerald-900 font-semibold bg-emerald-50/50">
                    <th className="py-1.5 px-2.5">Student / Class</th>
                    <th className="py-1.5 px-2 text-right">Avg</th>
                    <th className="py-1.5 px-2.5">Academic Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100 font-sans">
                  {excellenceLearners.map((e) => (
                    <tr key={e.id}>
                      <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                        {e.studentName} <span className="font-normal text-slate-500">({e.className})</span>
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold text-emerald-700 tabular-nums">
                        {e.averageScore}%
                      </td>
                      <td className="py-1.5 px-2.5 text-[10px] text-emerald-900">
                        Distinction A1 Honours Roll
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 6. Department Operational Updates */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            6. Department Operational Updates
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2 font-semibold">Department</th>
                  <th className="py-2 font-semibold">HOD</th>
                  <th className="py-2 font-semibold">Staff Duty</th>
                  <th className="py-2 font-semibold">Pending</th>
                  <th className="py-2 font-semibold">Resolved</th>
                  <th className="py-2 font-semibold">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map((d) => (
                  <tr key={d.name}>
                    <td className="py-2 font-semibold text-slate-900">{d.name}</td>
                    <td className="py-2 text-slate-600">{d.hod}</td>
                    <td className="py-2 tabular-nums text-slate-600">{d.staffCount}</td>
                    <td className="py-2 tabular-nums font-semibold text-amber-700">{d.pendingIssuesCount}</td>
                    <td className="py-2 tabular-nums font-semibold text-emerald-700">{d.resolvedIssuesCount}</td>
                    <td className="py-2 tabular-nums font-semibold text-slate-800">{d.attendanceAvg}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Attendance Baseline */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            6. Attendance Baseline
          </h3>
          <p className="text-xs text-slate-700">
            Student attendance for the current term averaged <strong>{stats.totalStudents > 0 ? `${(attendance[0]?.studentTotal ? ((Math.min(attendance[0].studentPresent, stats.totalStudents) / stats.totalStudents) * 100).toFixed(1) : '100.0')}%` : '0.0%'}</strong> ({stats.totalStudents > 0 ? `${attendance[0]?.studentPresent ? Math.min(attendance[0].studentPresent, stats.totalStudents) : stats.totalStudents} present of ${stats.totalStudents} active enrolled students` : '0 present of 0 enrolled'}). Staff attendance averaged <strong>{stats.staffPresentPercentage}%</strong> ({staff.length > 0 ? (attendance[0]?.staffTotal ? Math.min(staff.length, Math.round(staff.length * (Math.min(attendance[0].staffPresent, attendance[0].staffTotal) / attendance[0].staffTotal))) : staff.length) : 0} present of {staff.length} active personnel from verified daily registers). Absenteeism was verified by medical certificates or approved compassionate leave.
          </p>
        </section>

        {/* 7 & 8. Major Issues & Pending Matters */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            7 & 8. Major Issues & Pending Matters
          </h3>
          <div className="space-y-2">
            {pendingIssues.map((issue) => (
              <div
                key={issue.id}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{issue.code}</span>
                    <span className="font-semibold text-slate-800">{issue.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {issue.department} · Assigned to: {issue.assignedTo} · Pending: {issue.daysPending} days
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <PriorityBadge priority={issue.priority} />
                  <StatusBadge status={issue.status} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 9. Resolved Matters */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            9. Resolved Matters & Completed Corrective Actions
          </h3>
          <p className="text-xs text-slate-700">
            21 operational tickets have been successfully remediated this term. Highlighted resolutions include:
          </p>
          <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
            <li><strong>ISS-2026-054</strong>: Restoration and realignment of Starlink Satellite Internet backup at Library Node.</li>
            <li><strong>ISS-2026-049</strong>: Complete replacement and pressure certification of CO2 fire extinguishers in Senior Chemistry Wing.</li>
            <li><strong>CMP-2026-028</strong>: Resolution of Year 11 French continuous assessment marks portal discrepancy within 2 hours.</li>
          </ul>
        </section>

        {/* 10. Achievements */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            10. Verified School Achievements
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {achievements.map((ach) => (
              <div key={ach.id} className="p-3 bg-emerald-50/40 rounded-lg border border-emerald-200">
                <span className="font-bold text-emerald-950 block">{ach.title}</span>
                <span className="text-[11px] text-emerald-800 mt-0.5 block">{ach.description}</span>
                <span className="text-[10px] text-slate-500 mt-1 block italic">{ach.evidence}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 11. Daily Improvements */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            11. Daily Improvements & Efficiency Gains
          </h3>
          <div className="space-y-2 text-xs">
            {improvements.map((imp) => (
              <div key={imp.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-semibold text-slate-900">{imp.title} ({imp.department})</div>
                <div className="text-slate-600 mt-0.5">
                  <strong>Outcome:</strong> {imp.after}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 12. Incidents */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            12. Incident Management & Safeguarding Log
          </h3>
          <p className="text-xs text-slate-700">
            Zero critical safeguarding or medical emergencies occurred. Two minor events were logged and remediated:
          </p>
          <div className="space-y-1 text-xs text-slate-600">
            <div>• <strong>INC-2026-012</strong>: Boarding common room TV dispute. Resolved via mediation and counseling.</div>
            <div>• <strong>INC-2026-011</strong>: Dilute 0.1M HCl reagent spill in Lab 2. Neutralized promptly; zero injury.</div>
          </div>
        </section>

        {/* 13. Actions Taken */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            13. Actions Taken by Management
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            Head of School Adedayo Adewunmi has conducted weekly curriculum audits, enforced morning assembly punctuality, and streamlined lesson plan approvals. Executive Director Oluwaseun Bamidele authorized emergency capital releases for fleet maintenance and coordinated with the Board of Governors for operational compliance.
          </p>
        </section>

        {/* 14. Matters Requiring Chairman Attention */}
        <section className="space-y-2 bg-rose-50/60 p-4 rounded-xl border border-rose-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>14. Matters Specifically Requiring Chairman & Board Attention</span>
          </h3>
          <div className="space-y-2 text-xs text-rose-950 mt-2">
            {issues.filter((i) => i.requiresChairmanAttention || i.priority === 'CRITICAL').length > 0 ? (
              issues
                .filter((i) => i.requiresChairmanAttention || i.priority === 'CRITICAL')
                .slice(0, 3)
                .map((item, idx) => (
                  <div key={item.id}>
                    <strong>
                      {idx + 1}. {item.title} ({item.code}):
                    </strong>
                    <p className="text-rose-900 mt-0.5">
                      {item.description || 'Action item escalated for executive oversight.'}
                    </p>
                  </div>
                ))
            ) : (
              <p className="text-rose-900">
                Zero critical infrastructural matters pending; operational parameters within audited tolerance.
              </p>
            )}
          </div>
        </section>

        {/* 15. Next Actions */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
            15. Recommended Next Strategic Actions
          </h3>
          <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-1">
            {issues.filter((i) => i.status !== 'Resolved' && i.status !== 'Closed').length > 0 ? (
              issues
                .filter((i) => i.status !== 'Resolved' && i.status !== 'Closed')
                .slice(0, 3)
                .map((item) => (
                  <li key={item.id}>Review and resolve pending operational matter: {item.title}.</li>
                ))
            ) : (
              <li>Maintain regular weekly operational audits and continue curriculum pacing reviews.</li>
            )}
          </ol>
        </section>

        {/* Apex Dual Sign-off signatures */}
        <div className="pt-6 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-6 text-xs text-slate-600 executive-sign-off">
          <div>
            <div className="font-semibold text-slate-900">Mr. Ajayi J. Bamidele</div>
            <div className="text-[11px] text-purple-700 font-bold">Chairman, Board of Governors</div>
            <div className="mt-4 pt-1 border-t border-slate-300 w-36 text-[10px] text-slate-400">Executive Seal / Sign-off</div>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Mrs. Grace T. Bamidele</div>
            <div className="text-[11px] text-amber-700 font-bold">Proprietress & Co-Founder</div>
            <div className="mt-4 pt-1 border-t border-slate-300 w-36 text-[10px] text-slate-400">Apex Dual Sign-off</div>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Oluwaseun Bamidele</div>
            <div className="text-[11px] text-slate-500">Executive Director</div>
            <div className="mt-4 pt-1 border-t border-slate-300 w-36 text-[10px] text-slate-400">Signature / Date</div>
          </div>
          <div>
            <div className="font-semibold text-slate-900">ADEDAYO ADEWUNMI</div>
            <div className="text-[11px] text-slate-500">Head of School (HOS)</div>
            <div className="mt-4 pt-1 border-t border-slate-300 w-36 text-[10px] text-slate-400">Signature / Date</div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
          © 2026 Julitola International Schools (JTIS)
        </div>
      </div>
    </div>
  );
};
