import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Search,
  X,
  AlertTriangle,
  FileText,
  Users,
  GraduationCap,
  Building2,
  Award,
  ArrowRight,
} from 'lucide-react';

export const GlobalSearchModal: React.FC = () => {
  const {
    isSearchOpen,
    setIsSearchOpen,
    students,
    staff,
    issues,
    reports,
    departments,
    achievements,
    setSelectedIssueId,
    setSelectedReportId,
    setSelectedDepartmentName,
    setActiveTab,
    currentUser,
  } = useSchool();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isSearchOpen) {
      if (currentUser.role === 'Nurse') {
        setIsSearchOpen(false);
        return;
      }
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isSearchOpen, currentUser.role, setIsSearchOpen]);

  // Global key listener for ⌘K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (currentUser.role === 'Nurse') return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(!isSearchOpen);
      } else if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setIsSearchOpen, currentUser.role]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const matchedIssues = issues.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.department.toLowerCase().includes(q)
    );

    const matchedReports = reports.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.hodName.toLowerCase().includes(q) ||
        r.academicActivities.toLowerCase().includes(q)
    );

    const matchedStudents = students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );

    const matchedStaff = staff.filter(
      (st) =>
        st.fullName.toLowerCase().includes(q) ||
        st.staffId.toLowerCase().includes(q) ||
        st.position.toLowerCase().includes(q) ||
        st.department.toLowerCase().includes(q)
    );

    const matchedDepts = departments.filter((d) =>
      d.name.toLowerCase().includes(q)
    );

    const matchedAchievements = achievements.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );

    const totalCount =
      matchedIssues.length +
      matchedReports.length +
      matchedStudents.length +
      matchedStaff.length +
      matchedDepts.length +
      matchedAchievements.length;

    return {
      totalCount,
      issues: matchedIssues.slice(0, 4),
      reports: matchedReports.slice(0, 4),
      students: matchedStudents.slice(0, 4),
      staff: matchedStaff.slice(0, 4),
      departments: matchedDepts.slice(0, 4),
      achievements: matchedAchievements.slice(0, 3),
    };
  }, [query, issues, reports, students, staff, departments, achievements]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, staff, reports, issues, departments..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-slate-600 p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 border border-slate-200 rounded">
            ESC
          </kbd>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-left">
          {!query && (
            <div className="py-8 text-center text-xs text-slate-400">
              Type keywords to query live school databases: e.g. <span className="text-slate-600 font-medium">"bus"</span>, <span className="text-slate-600 font-medium">"Bamidele"</span>, <span className="text-slate-600 font-medium">"Durowaiye"</span>, or <span className="text-slate-600 font-medium">"voltage"</span>.
            </div>
          )}

          {query && results && results.totalCount === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching school records found for "{query}".
            </div>
          )}

          {results && results.issues.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Issues & Operational Alerts ({results.issues.length})</span>
              </div>
              <div className="space-y-1">
                {results.issues.map((issue) => (
                  <button
                    key={issue.id}
                    onClick={() => {
                      setSelectedIssueId(issue.id);
                      setActiveTab('issues');
                      setIsSearchOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-left transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                        {issue.code}: {issue.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {issue.department} · {issue.status} · Priority: {issue.priority}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.reports.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-500" />
                <span>Reports & Memoranda ({results.reports.length})</span>
              </div>
              <div className="space-y-1">
                {results.reports.map((rep) => (
                  <button
                    key={rep.id}
                    onClick={() => {
                      setSelectedReportId(rep.id);
                      setActiveTab('hod-reports');
                      setIsSearchOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-left transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                        {rep.code}: {rep.department} ({rep.period})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        By {rep.hodName} · {rep.date} · {rep.status}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.students.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
                <span>Students ({results.students.length})</span>
              </div>
              <div className="space-y-1">
                {results.students.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => {
                      setActiveTab('students');
                      setIsSearchOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-left transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 flex items-center gap-1.5">
                        <span>{student.fullName} ({student.admissionNo})</span>
                        {student.status === 'GRADUATED' && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            Graduated
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Class: {student.className} {student.status === 'GRADUATED' ? '(Alumni Class of 2026)' : ''} · Attendance: {student.attendanceRate}% · Parent: {student.parentName}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.departments.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-purple-500" />
                <span>Departments ({results.departments.length})</span>
              </div>
              <div className="space-y-1">
                {results.departments.map((dept) => (
                  <button
                    key={dept.name}
                    onClick={() => {
                      setSelectedDepartmentName(dept.name);
                      setActiveTab('departments');
                      setIsSearchOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-left transition-colors group"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-600">
                        {dept.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        HOD: {dept.hod} · Staff: {dept.staffCount} · Issues Pending: {dept.pendingIssuesCount}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Search index updated live from PostgreSQL / application state</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
};
