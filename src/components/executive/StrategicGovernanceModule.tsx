import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Compass,
  Target,
  ShieldCheck,
  GraduationCap,
  Users,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  Search,
  Plus,
  Calendar,
  Layers,
  HelpCircle,
  Building,
} from 'lucide-react';
import { BoardGovernanceMeetingsModule } from './BoardGovernanceMeetingsModule';

export const StrategicGovernanceModule: React.FC = () => {
  const {
    currentUser,
    stats,
    attendance,
    strategicGoals,
    updateStrategicGoal,
    policyItems,
    updatePolicyItem,
    classroomObservations,
    inquiries,
    admissionExpectations,
    meetingAgenda,
    updateAgendaItem,
    issues,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<
    'principles' | 'goals' | 'policies' | 'observations' | 'inquiries' | 'agenda' | 'board-meetings'
  >('board-meetings');

  // Filter for policies
  const [policyFilter, setPolicyFilter] = useState<string>('All');
  const filteredPolicies = policyItems.filter((p) => {
    if (policyFilter === 'All') return true;
    if (policyFilter === 'Violations') return p.complianceStatus !== 'Compliant';
    return p.complianceStatus === policyFilter;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Top Header Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 rounded border border-indigo-200">
              Executive Director Strategic Control
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Vision → Strategy → Accountability</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Strategic School Governance, Policy SOPs & Meeting Agenda
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Translating retreat resolutions into measurable action plans, monitoring policy compliance, classroom observations, and management meeting agendas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg">
            Active ED: <strong>Oluwaseun Bamidele</strong>
          </span>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
        <button
          onClick={() => setActiveTab('principles')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'principles'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Core 5 Principles Control Lens
        </button>
        <button
          onClick={() => setActiveTab('goals')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'goals'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Strategic Goals & Retreat Targets ({strategicGoals.length})
        </button>
        <button
          onClick={() => setActiveTab('policies')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'policies'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Central Policy Register & SOP Compliance ({policyItems.length})
        </button>
        <button
          onClick={() => setActiveTab('observations')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'observations'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ED Classroom Observations ({classroomObservations.length})
        </button>
        <button
          onClick={() => setActiveTab('inquiries')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'inquiries'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Admissions Pipeline & Expectations ({inquiries.length})
        </button>
        <button
          onClick={() => setActiveTab('agenda')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === 'agenda'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Monthly Management Meeting Agenda ({meetingAgenda.length})
        </button>
        <button
          onClick={() => setActiveTab('board-meetings')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
            activeTab === 'board-meetings'
              ? 'bg-white text-indigo-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building className="w-3.5 h-3.5 text-indigo-600" />
          <span>Board Sittings, Attendance & Minutes</span>
        </button>
      </div>

      {/* TAB 1: Core 5 Principles Framework */}
      {activeTab === 'principles' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-700/60">
            <h2 className="text-lg font-bold text-white mb-1">
              The 5 Core Principles of Accountability (Master Prompt Section 2)
            </h2>
            <p className="text-xs text-slate-300">
              The system answers these 5 fundamental operational questions in real time, eliminating reliance on verbal memory or assumptions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded font-bold text-[10px] uppercase">
                A. Expected Standard
              </span>
              <h3 className="font-bold text-slate-900 text-sm">WHAT SHOULD BE HAPPENING?</h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Governed by policy SOPs, timetable schedules, job descriptions, curriculum benchmarks, and strategic retreat goals.
              </p>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded font-bold text-[10px] uppercase">
                B. Live Reality
              </span>
              <h3 className="font-bold text-slate-900 text-sm">WHAT IS ACTUALLY HAPPENING?</h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Grounded in daily attendance logs ({stats.totalStudents > 0 ? (attendance[0]?.studentPresent ?? 0) : 0} present of {stats.totalStudents} enrolled), {stats.reportsReceived} reports, vehicle GPS telemetry, and complaints.
              </p>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <span className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded font-bold text-[10px] uppercase">
                C. Gap Analysis
              </span>
              <h3 className="font-bold text-slate-900 text-sm">WHERE IS THERE A GAP?</h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Identifies variance: {stats.pendingIssuesCount} pending issues, {stats.criticalAlertsCount} critical escalations requiring executive clearance.
              </p>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <span className="px-2 py-0.5 bg-purple-50 text-purple-800 rounded font-bold text-[10px] uppercase">
                D. Ownership
              </span>
              <h3 className="font-bold text-slate-900 text-sm">WHO IS RESPONSIBLE?</h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Every single issue, task, and policy item has an assigned officer with clear designation and contact coordinates.
              </p>
            </div>

            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2">
              <span className="px-2 py-0.5 bg-rose-50 text-rose-800 rounded font-bold text-[10px] uppercase">
                E. Resolution Path
              </span>
              <h3 className="font-bold text-slate-900 text-sm">WHAT IS THE NEXT ACTION?</h3>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Deadlines, escalation triggers, required supporting resources, and verification sign-offs rolling forward into executive reports.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Strategic Goals Dashboard */}
      {activeTab === 'goals' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                School Strategic Goals & Performance Targets (Section 28 & 36)
              </h3>
              <p className="text-xs text-slate-500">
                Tracking retreat goals: Starting Position → Target → Current Position → Pace & Next Action.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {strategicGoals.map((goal) => (
              <div
                key={goal.id}
                className="p-4 bg-slate-50/60 rounded-xl border border-slate-200/90 text-xs space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white rounded border border-slate-200 text-slate-600">
                      {goal.category}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-1">{goal.objective}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap ${
                      goal.status === 'On Track'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : goal.status === 'At Risk'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {goal.status}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium text-slate-600">
                    <span>Progress: {goal.currentPosition}</span>
                    <span className="font-bold text-slate-900">{goal.percentageAchieved}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${goal.percentageAchieved}%` }}
                    />
                  </div>
                </div>

                <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1 text-[11px]">
                  <div>
                    <strong className="text-slate-700">Target Benchmark:</strong> {goal.target}
                  </div>
                  <div>
                    <strong className="text-slate-700">Responsible Owner:</strong> {goal.responsiblePerson}
                  </div>
                  <div>
                    <strong className="text-slate-700">Target Deadline:</strong> {goal.deadline}
                  </div>
                  {goal.obstacles && (
                    <div className="text-amber-800">
                      <strong>Identified Obstacle:</strong> {goal.obstacles}
                    </div>
                  )}
                  <div className="text-indigo-900 font-semibold pt-1 border-t border-slate-100">
                    <strong>Next Action:</strong> {goal.nextAction}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Policy Compliance Register */}
      {activeTab === 'policies' && (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Central Policy Register & SOP Compliance Tracker (Section 27)
              </h3>
              <p className="text-xs text-slate-500">
                Distinguishing accidental non-compliance, lack of knowledge, resource limitations, process failures, negligence, and deliberate bypassing.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={policyFilter}
                onChange={(e) => setPolicyFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none"
              >
                <option value="All">All Policies ({policyItems.length})</option>
                <option value="Compliant">Compliant Only</option>
                <option value="Violations">Violations & Under Review</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Policy Name & Purpose</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Responsible Officer</th>
                  <th className="py-3 px-4 font-semibold">Compliance Status</th>
                  <th className="py-3 px-4 font-semibold">Violation Classification</th>
                  <th className="py-3 px-4 font-semibold">Corrective Action & Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPolicies.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{p.policyName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{p.purpose}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.department}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{p.responsiblePerson}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          p.complianceStatus === 'Compliant'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : p.complianceStatus === 'Under Review'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {p.complianceStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {p.violationType ? (
                        <span className="font-mono text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          {p.violationType}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">
                      <div>{p.correctiveAction}</div>
                      {p.deadline && (
                        <span className="text-[10px] text-slate-400 mt-0.5 block">
                          Deadline: {p.deadline}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Classroom Observations (ED) */}
      {activeTab === 'observations' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Executive Director Classroom Observations & Teaching Quality (Section 26)
              </h3>
              <p className="text-xs text-slate-500">
                Minimum 3 observations per term with documented feedback on lesson objective, student engagement, classroom management, strengths, and agreed follow-up.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
              Target: ≥ 3 per term (3 Logged)
            </span>
          </div>

          <div className="space-y-4">
            {classroomObservations.map((obs) => (
              <div
                key={obs.id}
                className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 text-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {obs.teacherName} — {obs.subject} ({obs.className})
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Observed on {obs.date} by {obs.observer}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-bold text-[11px]">
                      Ratings: Prep {obs.preparationRating}/5 · Engagement {obs.engagementRating}/5 · Mgmt {obs.classroomManagementRating}/5
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded font-bold text-[10px] uppercase">
                      {obs.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 bg-white rounded-lg border border-slate-200">
                    <strong className="text-slate-800 block mb-1">Lesson Objective:</strong>
                    <p className="text-slate-600 text-[11px]">{obs.lessonObjective}</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200">
                    <strong className="text-emerald-800 block mb-1">Identified Strengths:</strong>
                    <p className="text-slate-600 text-[11px]">{obs.strengths}</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200">
                    <strong className="text-amber-800 block mb-1">Agreed Action & Follow-up:</strong>
                    <p className="text-slate-600 text-[11px]">{obs.agreedAction}</p>
                    <span className="text-[10px] text-slate-400 block mt-1">Due: {obs.followUpDate}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Admissions Pipeline & Expectations */}
      {activeTab === 'inquiries' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Admissions Inquiry Pipeline & Conversion Tracker (Section 17)
                </h3>
                <p className="text-xs text-slate-500">
                  Tracking prospect source, class requested, campus tour status, and conversion to enrolled learners.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md">
                Conversion Rate: 75%
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4 font-semibold">Prospect / Parent</th>
                    <th className="py-3 px-4 font-semibold">Contact Phone</th>
                    <th className="py-3 px-4 font-semibold">Source</th>
                    <th className="py-3 px-4 font-semibold">Target Cohort</th>
                    <th className="py-3 px-4 font-semibold">Inquiry Focus</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Conversion Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">{inq.parentName}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{inq.phone}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700 text-[10px] font-semibold">
                          {inq.source}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">{inq.classRequested}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">{inq.areaOfInquiry}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            inq.status.includes('Admitted')
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          {inq.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 text-[11px]">{inq.conversionNotes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Admission Expectation Form Records */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              Parent Admission Expectation Capture vs Actual Service Delivery (Section 24)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {admissionExpectations.map((exp) => (
                <div key={exp.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-900">
                      {exp.studentName} ({exp.admissionNo}) — {exp.className}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                      {exp.satisfactionStatus}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600 text-[11px]">
                    <div>
                      <strong className="text-slate-800">Parent:</strong> {exp.parentName}
                    </div>
                    <div>
                      <strong className="text-slate-800">Academic:</strong> {exp.academicExpectations}
                    </div>
                    <div>
                      <strong className="text-slate-800">Discipline & Culture:</strong> {exp.disciplineExpectations}
                    </div>
                    <div>
                      <strong className="text-slate-800">Communication & Transport:</strong> {exp.communicationExpectations} | {exp.transportExpectations}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Monthly Management Meeting Agenda Generator */}
      {activeTab === 'agenda' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Monthly Management Meeting 17-Point Agenda & Action Tracker (Section 47 & 48)
              </h3>
              <p className="text-xs text-slate-500">
                Auto-generated from live school issues, critical alerts, parent complaints, and operational requests.
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 self-start sm:self-auto"
            >
              Print Meeting Docket
            </button>
          </div>

          <div className="space-y-3">
            {meetingAgenda.map((item, idx) => (
              <div
                key={item.id}
                className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 text-xs space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-400">#{idx + 1}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        item.category === 'DECISION REQUIRED'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : item.category === 'ACTION REQUIRED'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : item.category === 'DISCUSSION'
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.category}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{item.topic}</h4>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Presenter: {item.presenter}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-1 text-[11px]">
                  <div>
                    <strong className="text-slate-700">Source Matter:</strong> {item.sourceMatter}
                  </div>
                  <div>
                    <strong className="text-slate-700">Background Notes:</strong> {item.notes}
                  </div>
                  {item.actionRequired && (
                    <div className="text-amber-900 font-medium">
                      <strong>Action Mandated:</strong> {item.actionRequired}
                    </div>
                  )}
                  {item.assignedOwner && (
                    <div className="flex justify-between items-center text-slate-600 pt-1 border-t border-slate-100">
                      <span>
                        <strong>Assigned Owner:</strong> {item.assignedOwner}
                      </span>
                      <span>
                        <strong>Deadline:</strong> {item.deadline}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: Board Meetings, Attendance Roll Call & Minutes Logging */}
      {activeTab === 'board-meetings' && (
        <BoardGovernanceMeetingsModule currentExecutiveUser={currentUser?.name} />
      )}
    </div>
  );
};
