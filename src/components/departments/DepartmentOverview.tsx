import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import { DepartmentName } from '../../types';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';
import { Building2, Users, FileText, AlertTriangle, Award, CalendarCheck, TrendingUp, X, ArrowRight, ChevronRight, ShieldCheck } from 'lucide-react';

export const DepartmentOverview: React.FC = () => {
  const {
    currentUser,
    departments,
    issues,
    reports,
    improvements,
    achievements,
    selectedDepartmentName,
    setSelectedDepartmentName,
    setSelectedIssueId,
    setSelectedReportId,
    setActiveTab,
  } = useSchool();

  const [search, setSearch] = useState('');

  const isHOD = currentUser.role === 'HOD';
  const isHOS = currentUser.role === 'Head of School';

  const q = (search || '').toLowerCase();
  const filteredDepts = departments.filter((d) =>
    (d.name || '').toLowerCase().includes(q) ||
    (d.hod || '').toLowerCase().includes(q)
  );

  const activeDept = selectedDepartmentName
    ? departments.find((d) => d.name === selectedDepartmentName)
    : null;

  const deptIssues = activeDept
    ? issues.filter((i) => i.department === activeDept.name)
    : [];

  const deptReports = activeDept
    ? reports.filter((r) => r.department === activeDept.name)
    : [];

  const deptImprovements = activeDept
    ? improvements.filter((imp) => imp.department === activeDept.name)
    : [];

  const deptAchievements = activeDept
    ? achievements.filter((a) => a.department === activeDept.name)
    : [];

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Departments & Accountability Centers
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Overview of the 9 operational and academic units of {SCHOOL_INFO.name}
          </p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by department or HOD..."
          className="text-xs px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 outline-none w-64 focus:border-slate-400"
        />
      </div>

      {/* Role Scoping Notice */}
      {isHOD && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white text-amber-800 border border-amber-300 text-[10px]">
              Subject Area Scope
            </span>
            <span>
              You are logged in as <strong>{currentUser.name}</strong> ({currentUser.title}). In accordance with your JD, your administrative and operational reach is specific to <strong>{currentUser.department}</strong>.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-amber-800 hidden sm:inline">
            Field: {currentUser.department}
          </span>
        </div>
      )}

      {isHOS && (
        <div className="p-3.5 rounded-xl bg-jtis-50 border border-jtis-200 text-jtis-950 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-jtis-600 shrink-0" />
            <span>
              <strong>Head of School Academic Coordination Reach:</strong> Working collaboratively with the Head of Primary, HOD Science, HOD Humanities, and HOD Business across all instructional delivery, classroom evaluations, and syllabus delivery.
            </span>
          </div>
          <span className="px-2 py-0.5 rounded bg-white text-jtis-700 text-[10px] font-bold border border-jtis-200 uppercase shrink-0">
            Academic Lead
          </span>
        </div>
      )}

      {/* Grid of Department Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDepts.map((dept) => {
          const isUserDept = isHOD && dept.name === currentUser.department;
          return (
            <div
              key={dept.name}
              onClick={() => setSelectedDepartmentName(dept.name)}
              className={`bg-white rounded-xl border p-5 shadow-2xs hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between ${
                isUserDept
                  ? 'border-jtis-400 ring-2 ring-jtis-500/20 bg-jtis-50/20'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {dept.name}
                      </h3>
                      {isUserDept && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-jtis-600 text-white uppercase">
                          Your Field
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      HOD: <strong className="text-slate-700">{dept.hod}</strong>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
                    {dept.staffCount} Staff
                  </span>
                </div>

              {/* Quick Metrics */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-center text-xs">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-[10px] text-slate-400">Reports</div>
                  <div className="font-bold text-slate-900 tabular-nums">
                    {dept.reportsSubmittedMonth}
                  </div>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-[10px] text-slate-400">Pending Issues</div>
                  <div
                    className={`font-bold tabular-nums ${
                      dept.pendingIssuesCount > 0 ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {dept.pendingIssuesCount}
                  </div>
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-[10px] text-slate-400">Attendance</div>
                  <div className="font-bold text-emerald-700 tabular-nums">
                    {dept.attendanceAvg}%
                  </div>
                </div>
              </div>

              <div className="mt-3 text-[11px] text-slate-500 line-clamp-1 italic">
                <Award className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}{dept.recentAchievement}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-blue-600 font-semibold group-hover:text-blue-800">
              <span>View Department Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        );
      })}
      </div>

      {/* SECTION 13: DEPARTMENT DETAIL PAGE MODAL */}
      {activeDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50/70">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 bg-slate-200 rounded">
                    Department Scorecard
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-500">
                    HOD: <strong>{activeDept.hod}</strong> ({activeDept.hodEmail})
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {activeDept.name} Department
                </h2>
              </div>

              <button
                onClick={() => setSelectedDepartmentName(null)}
                aria-label="Close Department Scorecard"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
              {/* Stat Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Staff Count</span>
                  <span className="text-base font-bold text-slate-900 mt-0.5 block tabular-nums">
                    {activeDept.staffCount} Members
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Reports This Month</span>
                  <span className="text-base font-bold text-blue-700 mt-0.5 block tabular-nums">
                    {activeDept.reportsSubmittedMonth} Submitted
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Pending Issues</span>
                  <span className="text-base font-bold text-amber-700 mt-0.5 block tabular-nums">
                    {activeDept.pendingIssuesCount} Open
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">Attendance Rate</span>
                  <span className="text-base font-bold text-emerald-700 mt-0.5 block tabular-nums">
                    {activeDept.attendanceAvg}%
                  </span>
                </div>
              </div>

              {/* Department Issues */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    <span>Recent Department Issues ({deptIssues.length})</span>
                  </h3>
                </div>

                <div className="space-y-2">
                  {deptIssues.length === 0 ? (
                    <div className="p-4 bg-slate-50 rounded-lg text-xs text-slate-400 text-center">
                      No issues currently logged for {activeDept.name}.
                    </div>
                  ) : (
                    deptIssues.map((issue) => (
                      <div
                        key={issue.id}
                        onClick={() => {
                          setSelectedDepartmentName(null);
                          setSelectedIssueId(issue.id);
                          setActiveTab('issues');
                        }}
                        className="p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {issue.code}: {issue.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Assigned to: {issue.assignedTo} · Pending: {issue.daysPending} days
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <PriorityBadge priority={issue.priority} />
                          <StatusBadge status={issue.status} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Department Reports */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-500" />
                    <span>Recent Reports Submitted ({deptReports.length})</span>
                  </h3>
                </div>

                <div className="space-y-2">
                  {deptReports.length === 0 ? (
                    <div className="p-4 bg-slate-50 rounded-lg text-xs text-slate-400 text-center">
                      No reports filed under {activeDept.name}.
                    </div>
                  ) : (
                    deptReports.map((rep) => (
                      <div
                        key={rep.id}
                        onClick={() => {
                          setSelectedDepartmentName(null);
                          setSelectedReportId(rep.id);
                          setActiveTab('hod-reports');
                        }}
                        className="p-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {rep.code} ({rep.period}) · {rep.date}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {rep.academicActivities}
                          </div>
                        </div>
                        <StatusBadge status={rep.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Department Achievements & Improvements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>Achievements ({deptAchievements.length})</span>
                  </h3>
                  <div className="space-y-2">
                    {deptAchievements.length === 0 ? (
                      <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-400">
                        No achievements recorded for this department yet.
                      </div>
                    ) : (
                      deptAchievements.map((ach) => (
                        <div key={ach.id} className="p-3 rounded-lg bg-emerald-50/40 border border-emerald-200 text-xs">
                          <div className="font-semibold text-emerald-950">{ach.title}</div>
                          <div className="text-[11px] text-emerald-800 mt-0.5">{ach.description}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                    <span>Daily Improvements ({deptImprovements.length})</span>
                  </h3>
                  <div className="space-y-2">
                    {deptImprovements.length === 0 ? (
                      <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-400">
                        No improvements recorded yet.
                      </div>
                    ) : (
                      deptImprovements.map((imp) => (
                        <div key={imp.id} className="p-3 rounded-lg bg-blue-50/40 border border-blue-200 text-xs">
                          <div className="font-semibold text-blue-950">{imp.title}</div>
                          <div className="text-[11px] text-blue-800 mt-0.5">{imp.after}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <span>Department Code: {activeDept.name.replace(/[^A-Z]/g, '')}</span>
              <button
                onClick={() => setSelectedDepartmentName(null)}
                className="px-4 py-2 font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
