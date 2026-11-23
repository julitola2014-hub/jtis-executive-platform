import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentName } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { X, FileText, Send, CheckCircle } from 'lucide-react';

interface HODReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HODReportModal: React.FC<HODReportModalProps> = ({ isOpen, onClose }) => {
  const { submitReport, currentUser, departments } = useSchool();

  const [department, setDepartment] = useState<DepartmentName>(
    currentUser.department || 'Senior Secondary'
  );
  const [hodName, setHodName] = useState(currentUser.name);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState<'Daily' | 'Weekly' | 'Monthly' | 'Termly'>('Daily');

  const [staffPresent, setStaffPresent] = useState(36);
  const [staffTotal, setStaffTotal] = useState(38);
  const [studentsAttendanceRate, setStudentsAttendanceRate] = useState(95.5);

  const [academicActivities, setAcademicActivities] = useState('');
  const [completedActivities, setCompletedActivities] = useState('');
  const [pendingActivities, setPendingActivities] = useState('');
  const [studentIssues, setStudentIssues] = useState('Nil. Students conducted themselves well.');
  const [staffIssues, setStaffIssues] = useState('All staff present and punctual.');
  const [parentComplaints, setParentComplaints] = useState('None recorded today.');
  const [infrastructureIssues, setInfrastructureIssues] = useState('All facilities operational.');
  const [departmentAchievements, setDepartmentAchievements] = useState('');
  const [improvements, setImprovements] = useState('');
  const [challenges, setChallenges] = useState('');
  const [resourcesRequired, setResourcesRequired] = useState('');
  const [actionsTaken, setActionsTaken] = useState('');
  const [issuesRequiringHeadOfSchoolAttention, setIssuesRequiringHeadOfSchoolAttention] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReport({
      department,
      hodName,
      date,
      period,
      staffPresent,
      staffTotal,
      studentsAttendanceRate,
      academicActivities: academicActivities || 'Scheduled syllabus instructional periods conducted.',
      completedActivities: completedActivities || 'All class sessions executed.',
      pendingActivities: pendingActivities || 'Continuous assessments marking.',
      studentIssues,
      staffIssues,
      parentComplaints,
      infrastructureIssues,
      departmentAchievements: departmentAchievements || 'High lesson attendance and classroom discipline.',
      improvements: improvements || 'Timely class transitions and digital attendance logging.',
      challenges: challenges || 'None critical.',
      resourcesRequired: resourcesRequired || 'Standard classroom stationary.',
      actionsTaken: actionsTaken || 'Active corridor monitoring.',
      issuesRequiringHeadOfSchoolAttention: issuesRequiringHeadOfSchoolAttention || 'None at this time.',
      recommendations: recommendations || 'Continue current instructional pace.',
      additionalNotes,
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'HOD Daily Report',
      subject: `Daily Operational Report: ${department} (${date})`,
      name: hodName,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: `Head of Department Daily Operational Report for ${department}.\n\n• Academic Activities: ${academicActivities || 'Standard scheduled lessons taught'}\n• Staff Attendance: ${staffPresent}/${staffTotal} present\n• Student Attendance: ${studentsAttendanceRate}%\n• Student Issues: ${studentIssues}\n• Staff Issues: ${staffIssues}\n• Facility Status: ${infrastructureIssues}\n• Key Achievements: ${departmentAchievements || 'Lesson continuity maintained'}\n• Recommendations: ${recommendations || 'Continue standard academic calendar'}`,
      details: {
        'Academic Department': department,
        'Reporting Officer': hodName,
        'Reporting Date': date,
        'Staff Present': `${staffPresent} of ${staffTotal}`,
        'Student Attendance Rate': `${studentsAttendanceRate}%`,
        'Urgent Escalations for Head of School': issuesRequiringHeadOfSchoolAttention || 'None',
      },
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Submit HOD Operations Report
              </h2>
              <p className="text-xs text-slate-500">
                Official accountability submission routed to Head of School
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Report Submission"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body: Full 15+ Section Nigerian School Standard */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
          {/* 1. Header Information */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              1. Basic Information & Attendance Baseline
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Department *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                >
                  {departments.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Reporting HOD *
                </label>
                <input
                  type="text"
                  required
                  value={hodName}
                  onChange={(e) => setHodName(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Report Date *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Period Cadence
                </label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as any)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none font-medium"
                >
                  <option value="Daily">Daily Report</option>
                  <option value="Weekly">Weekly Report</option>
                  <option value="Monthly">Monthly Report</option>
                  <option value="Termly">Termly Report</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Staff Present
                </label>
                <input
                  type="number"
                  value={staffPresent}
                  onChange={(e) => setStaffPresent(parseInt(e.target.value) || 0)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Total Staff
                </label>
                <input
                  type="number"
                  value={staffTotal}
                  onChange={(e) => setStaffTotal(parseInt(e.target.value) || 0)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Student Attendance Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={studentsAttendanceRate}
                  onChange={(e) => setStudentsAttendanceRate(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* 2. Academic Operations */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              2. Academic & Instructional Activities
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Academic Activities Carried Out *
                </label>
                <textarea
                  rows={3}
                  required
                  value={academicActivities}
                  onChange={(e) => setAcademicActivities(e.target.value)}
                  placeholder="Lessons, laboratory practicals, test series, continuous assessments..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Completed Activities *
                </label>
                <textarea
                  rows={3}
                  required
                  value={completedActivities}
                  onChange={(e) => setCompletedActivities(e.target.value)}
                  placeholder="Activities fully concluded today..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pending Activities
                </label>
                <textarea
                  rows={3}
                  value={pendingActivities}
                  onChange={(e) => setPendingActivities(e.target.value)}
                  placeholder="Carry-over assignments or deferred tasks..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Incidents, Complaints & Welfare */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              3. Students, Staff & Infrastructure Matters
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Student Issues / Sick Bay / Conduct
                </label>
                <input
                  type="text"
                  value={studentIssues}
                  onChange={(e) => setStudentIssues(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Staff Welfare & Punctuality
                </label>
                <input
                  type="text"
                  value={staffIssues}
                  onChange={(e) => setStaffIssues(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Parent Complaints / Communications
                </label>
                <input
                  type="text"
                  value={parentComplaints}
                  onChange={(e) => setParentComplaints(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Infrastructure & Facilities Defects
                </label>
                <input
                  type="text"
                  value={infrastructureIssues}
                  onChange={(e) => setInfrastructureIssues(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 4. Improvements & Achievements */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              4. Department Achievements & Improvements
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Department Achievements Recorded
                </label>
                <textarea
                  rows={2}
                  value={departmentAchievements}
                  onChange={(e) => setDepartmentAchievements(e.target.value)}
                  placeholder="Competitions won, high test scores, milestone milestones..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Daily Improvements Implemented
                </label>
                <textarea
                  rows={2}
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  placeholder="Processes optimized, paper waste eliminated, faster transitions..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 5. Executive Escalations & Recommendations */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              5. Management Attention & Recommendations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-rose-800 block mb-1">
                  Issues Requiring Head of School Attention
                </label>
                <textarea
                  rows={2}
                  value={issuesRequiringHeadOfSchoolAttention}
                  onChange={(e) => setIssuesRequiringHeadOfSchoolAttention(e.target.value)}
                  placeholder="Items requiring executive principal approval, budget sanction, or inter-department intervention..."
                  className="w-full text-xs p-2 rounded-lg border border-rose-200 bg-rose-50/30 text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  HOD Recommendations
                </label>
                <textarea
                  rows={2}
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  placeholder="Suggestions for academic or operational improvement..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Resources & Consumables Required
                </label>
                <textarea
                  rows={2}
                  value={resourcesRequired}
                  onChange={(e) => setResourcesRequired(e.target.value)}
                  placeholder="Lab reagents, projector lamps, print paper, chalk..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <span className="text-[11px] text-slate-500">
              Upon submission, status becomes <strong>Submitted</strong> and Head of School is notified.
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>SUBMIT REPORT</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
