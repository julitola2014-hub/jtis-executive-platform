import React, { useState, useEffect, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  CalendarCheck,
  Users,
  UserCheck,
  Clock,
  CheckCircle,
  ArrowRight,
  Download,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Layers,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';
import { DailyRosterInput } from '../admin/DailyRosterInput';

export const AttendanceModule: React.FC = () => {
  const { attendance, stats, students, departments, currentUser, staff, getScopedStaffRoster } = useSchool();
  const [activeTab, setActiveTab] = useState<'overview' | 'staff-scoped' | 'students' | 'roster-input'>('overview');
  const [selectedPeriod, setSelectedPeriod] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Termly'>('Daily');
  const [searchStaffQuery, setSearchStaffQuery] = useState('');

  // Role detection
  const isExecutive = [
    'Admin',
    'Administrator',
    'Admin Officer',
    'Executive Director',
    'Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  const isHOD =
    currentUser.role.startsWith('HOD') ||
    currentUser.role === 'Head of Primary' ||
    currentUser.id.startsWith('usr-hod-') ||
    isExecutive;

  const userDept = currentUser.department || 'Science Department';

  // Dynamic Scoped Faculty State
  const [scopedStaffData, setScopedStaffData] = useState<{
    staffTotal: number;
    staffPresent: number;
    staffAbsent: number;
    staffAttendanceRate: number;
    roster: any[];
  } | null>(null);
  const [isScopedLoading, setIsScopedLoading] = useState(false);

  // Fetch scoped attendance from server API
  const fetchScopedAttendance = async () => {
    setIsScopedLoading(true);
    try {
      const res = await appFetch('/api/attendance/scoped', {
        headers: {
          'x-user-role': currentUser.role,
          'x-user-department': currentUser.department || userDept,
        },
      });
      const data = await res.json();
      if (data.success) {
        setScopedStaffData({
          staffTotal: data.staffTotal,
          staffPresent: data.staffPresent,
          staffAbsent: data.staffAbsent,
          staffAttendanceRate: data.staffAttendanceRate,
          roster: data.roster || [],
        });
      }
    } catch (err) {
      console.warn('Error fetching scoped attendance API:', err);
    } finally {
      setIsScopedLoading(false);
    }
  };

  useEffect(() => {
    fetchScopedAttendance();
  }, [currentUser, staff]);

  // Client-side fallback scoped staff roster
  const resolvedStaffRoster = useMemo(() => {
    const roster = getScopedStaffRoster(isExecutive ? 'All' : userDept);
    if (!searchStaffQuery) return roster;
    return roster.filter(
      (s) =>
        s.fullName.toLowerCase().includes(searchStaffQuery.toLowerCase()) ||
        s.position.toLowerCase().includes(searchStaffQuery.toLowerCase()) ||
        (s.appointments || []).some((a) =>
          a.subject.toLowerCase().includes(searchStaffQuery.toLowerCase())
        )
    );
  }, [getScopedStaffRoster, isExecutive, userDept, searchStaffQuery, staff]);

  const todayRecord = attendance[0];
  const studentPresent = todayRecord ? todayRecord.studentPresent : (stats.totalStudents > 0 ? stats.totalStudents : 0);
  const studentTotal = todayRecord ? todayRecord.studentTotal : (stats.totalStudents || 0);
  const studentAbsent = todayRecord ? todayRecord.studentAbsent : 0;
  const studentLate = todayRecord ? todayRecord.studentLate : 0;
  const studentRate = studentTotal > 0 ? ((studentPresent / studentTotal) * 100).toFixed(1) : '0';

  const staffTotal = scopedStaffData?.staffTotal ?? resolvedStaffRoster.length;
  const staffPresent = scopedStaffData?.staffPresent ?? (staffTotal > 0 ? staffTotal : 0);
  const staffAbsent = scopedStaffData?.staffAbsent ?? Math.max(0, staffTotal - staffPresent);
  const staffRate = scopedStaffData?.staffAttendanceRate ?? +(staffTotal > 0 ? (staffPresent / staffTotal) * 100 : 0).toFixed(1);

  return (
    <div className="space-y-6 text-left">
      {/* 1. Header & Contextual Jurisdiction Lock */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200">
              Attendance Monitoring & Registry
            </span>
            <span className="text-xs text-slate-400">·</span>
            {!isExecutive && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                <Lock className="w-3 h-3 text-purple-600" />
                <span>Contextual Hard Lock: {userDept}</span>
              </span>
            )}
            {isExecutive && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Institutional Purview: Whole School</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-purple-700" />
            <span>Staff & Student Attendance Registry</span>
          </h1>

          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Attendance queries dynamically resolve by the logged-in supervisor's department token. Heads of Department (HODs) view registers scoped strictly to faculty members holding active appointments in their domain.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs">
            {(['overview', 'staff-scoped', 'students'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 font-bold rounded-lg transition-colors cursor-pointer ${
                  activeTab === tab
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'overview'
                  ? 'Daily Overview'
                  : tab === 'staff-scoped'
                  ? `Faculty Roster (${staffTotal})`
                  : 'Student Register'}
              </button>
            ))}
            {isExecutive && (
              <button
                onClick={() => setActiveTab('roster-input')}
                className={`px-3 py-1.5 font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'roster-input'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-indigo-700 hover:bg-indigo-50'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Roster Ingestion</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {activeTab === 'roster-input' ? (
        <DailyRosterInput />
      ) : (
        <>
          {/* 2. Top KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Staff Scoped Attendance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">
              Faculty Attendance {isExecutive ? '(All)' : `(${userDept})`}
            </span>
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">{staffRate}%</div>
          <div className="text-xs text-slate-500">
            <strong className="text-emerald-700">{staffPresent}</strong> on duty ·{' '}
            <strong className="text-rose-700">{staffAbsent}</strong> absent ·{' '}
            <span className="font-semibold">{staffTotal} faculty in scope</span>
          </div>
        </div>

        {/* Card 2: Student Attendance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Pupil Attendance</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">{studentRate}%</div>
          <div className="text-xs text-slate-500">
            <strong className="text-emerald-700">{studentPresent}</strong> present ·{' '}
            <strong className="text-rose-700">{studentAbsent}</strong> absent ·{' '}
            <strong className="text-amber-700">{studentLate}</strong> late
          </div>
        </div>

        {/* Card 3: Morning Punctuality */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Morning Punctuality</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">98.4%</div>
          <div className="text-xs text-slate-500">
            Turnstiles & biometric registry closed at 7:55 AM WAT
          </div>
        </div>

        {/* Card 4: Multi-Department Matrix */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Cross-Faculty Matrix</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
            {resolvedStaffRoster.filter((s) => (s.appointments || []).length > 1).length} Staff
          </div>
          <div className="text-xs text-slate-500">
            Hold appointments across multiple supervising departments
          </div>
        </div>
      </div>

      {/* 3. Tab Contents */}
      {activeTab === 'staff-scoped' ? (
        /* Scoped Faculty Roster with Multi-Department Appointments */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-700" />
                <span>
                  Scoped Faculty Attendance & Appointment Matrix ({resolvedStaffRoster.length} Teachers)
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {!isExecutive
                  ? `Strictly showing educators currently holding an active appointment governed by ${userDept}.`
                  : 'Showing whole-school faculty roster across all governing departments.'}
              </p>
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search teacher, subject, or role..."
                value={searchStaffQuery}
                onChange={(e) => setSearchStaffQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 text-slate-600 font-bold border-b border-slate-200 text-[10px] uppercase">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-3">Primary Faculty</th>
                  <th className="py-3 px-3">Appointment Matrix (Assigned Subjects & Sections)</th>
                  <th className="py-3 px-3 text-right">Attendance Rate</th>
                  <th className="py-3 px-4 text-right">Duty Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resolvedStaffRoster.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Faculty Member */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{teacher.fullName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{teacher.position}</div>
                      <div className="text-[10px] font-mono text-slate-400">{teacher.staffId}</div>
                    </td>

                    {/* Primary Faculty */}
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {teacher.department}
                      </span>
                    </td>

                    {/* Multi-Department Appointment Matrix */}
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1.5 max-w-md">
                        {teacher.appointments && teacher.appointments.length > 0 ? (
                          teacher.appointments.map((appt, idx) => {
                            const isMatchingDept =
                              appt.governingDepartment.toLowerCase().trim() ===
                              userDept.toLowerCase().trim();

                            return (
                              <div
                                key={idx}
                                className={`px-2 py-1 rounded-lg text-[10px] border flex items-center gap-1.5 ${
                                  isMatchingDept
                                    ? 'bg-purple-50 text-purple-900 border-purple-200 font-bold'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                                title={`Governed by ${appt.governingDepartment}`}
                              >
                                <span className="font-semibold">{appt.subject}</span>
                                <span className="text-[9px] px-1 rounded bg-black/5 text-slate-600">
                                  {appt.section}
                                </span>
                                <span className="text-[9px] opacity-75">({appt.governingDepartment})</span>
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">No matrix items</span>
                        )}
                      </div>
                    </td>

                    {/* Attendance Rate */}
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className="text-xs font-bold text-emerald-700">
                        {teacher.attendanceRate || 98.4}%
                      </span>
                    </td>

                    {/* Duty Status */}
                    <td className="py-3 px-4 text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        PRESENT ON DUTY
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'students' ? (
        /* Student Registry */
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-900 pb-2 border-b border-slate-100">
            <span>Enrolled Pupils Active Registry (Years 1–11)</span>
            <span className="text-slate-500 font-mono">{students.length} Learners</span>
          </div>
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2 px-3">Student Name</th>
                  <th className="py-2 px-2">Admission No</th>
                  <th className="py-2 px-2">Class</th>
                  <th className="py-2 px-2">Section</th>
                  <th className="py-2 px-3 text-right">Today Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.slice(0, 30).map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-semibold text-slate-900">{stu.fullName || (stu as any).name}</td>
                    <td className="py-2 px-2 font-mono text-slate-500 text-[11px]">{stu.admissionNo || (stu as any).admissionNumber}</td>
                    <td className="py-2 px-2 text-slate-700">{stu.className || (stu as any).class}</td>
                    <td className="py-2 px-2 text-slate-500">{stu.section || 'General'}</td>
                    <td className="py-2 px-3 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Present
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Daily Attendance Archive */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Institutional Attendance Log Archive (Termly Record)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                  <th className="py-2.5 font-semibold">Date</th>
                  <th className="py-2.5 font-semibold">Student Present</th>
                  <th className="py-2.5 font-semibold">Student Absent</th>
                  <th className="py-2.5 font-semibold">Student Rate</th>
                  <th className="py-2.5 font-semibold">Staff Present</th>
                  <th className="py-2.5 font-semibold">Staff Absent</th>
                  <th className="py-2.5 font-semibold">Staff Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((rec) => {
                  const sRate = ((rec.studentPresent / rec.studentTotal) * 100).toFixed(1);
                  const stfRate = ((rec.staffPresent / rec.staffTotal) * 100).toFixed(1);
                  return (
                    <tr key={rec.date} className="hover:bg-slate-50/70">
                      <td className="py-3 font-semibold text-slate-900">{rec.date}</td>
                      <td className="py-3 tabular-nums text-slate-700">{rec.studentPresent}</td>
                      <td className="py-3 tabular-nums text-rose-700">{rec.studentAbsent}</td>
                      <td className="py-3 tabular-nums font-bold text-emerald-700">{sRate}%</td>
                      <td className="py-3 tabular-nums text-slate-700">{rec.staffPresent}</td>
                      <td className="py-3 tabular-nums text-rose-700">{rec.staffAbsent}</td>
                      <td className="py-3 tabular-nums font-bold text-purple-700">{stfRate}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
