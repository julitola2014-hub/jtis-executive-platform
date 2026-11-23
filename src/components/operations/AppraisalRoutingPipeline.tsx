import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { AppraisalRecord } from '../../types';
import { ClassroomObservationForm } from './ClassroomObservationForm';
import { MasterTeacherAppraisalView } from './MasterTeacherAppraisalView';
import {
  FileText,
  CheckCircle2,
  Clock,
  ChevronRight,
  Shield,
  Crown,
  UserCheck,
  Award,
  AlertCircle,
  Plus,
  Send,
  Printer,
  Search,
  Filter,
  Check,
  Lock,
  ArrowRight,
  Sparkles,
  DollarSign,
  Calendar,
  Layers,
} from 'lucide-react';

export const AppraisalRoutingPipeline: React.FC = () => {
  const {
    currentUser,
    appraisals,
    updateAppraisalTier,
    addAuditLog,
    academicSession,
    academicTerm,
  } = useSchool();

  const [selectedAppraisalId, setSelectedAppraisalId] = useState<string>(
    appraisals[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<'pipeline' | 'new-observation' | 'master-matrix'>('pipeline');
  const [filterDept, setFilterDept] = useState('All');
  const [filterTier, setFilterTier] = useState('All');

  // Active appraisal record
  const currentAppraisal = appraisals.find((a) => a.id === selectedAppraisalId) || appraisals[0];

  // Role checks for each tier
  const isHOD =
    currentUser.role === 'HOD' ||
    currentUser.id.startsWith('usr-hod-') ||
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Head of School' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  const isHOS =
    currentUser.role === 'Head of School' ||
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  const isED =
    currentUser.role === 'Executive Director' ||
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  const isBoard =
    currentUser.role === 'Chairman' ||
    currentUser.role === 'Proprietress';

  // Tier 1 Form states
  const [hodComplianceRating, setHodComplianceRating] = useState<number>(5);
  const [hodMarkingFreq, setHodMarkingFreq] = useState<'Weekly' | 'Bi-Weekly' | 'Monthly' | 'Behind Schedule'>('Weekly');
  const [hodMarkingRating, setHodMarkingRating] = useState<number>(5);
  const [hodExecutionReview, setHodExecutionReview] = useState('');
  const [hodNotes, setHodNotes] = useState('');

  // Tier 2 Form states
  const [hosPunctuality, setHosPunctuality] = useState<number>(5);
  const [hosConduct, setHosConduct] = useState<number>(5);
  const [hosAssembly, setHosAssembly] = useState<number>(5);
  const [hosParentCoord, setHosParentCoord] = useState<number>(5);
  const [hosRemarks, setHosRemarks] = useState('');

  // Tier 3 Form states
  const [edCaScore, setEdCaScore] = useState<number>(5);
  const [edCaStatus, setEdCaStatus] = useState<'Fully Compliant' | 'Substantially Compliant' | 'Needs Improvement'>('Fully Compliant');
  const [edRecommendation, setEdRecommendation] = useState<
    'Recommended with Merit Increment' | 'Recommended for Renewal (Status Quo)' | 'Conditional Probationary Renewal' | 'Non-Renewal'
  >('Recommended with Merit Increment');
  const [edTrainingNeeds, setEdTrainingNeeds] = useState('');
  const [edNotesText, setEdNotesText] = useState('');

  // Tier 4 Form states
  const [boardBonus, setBoardBonus] = useState<string>('150000');
  const [boardPromotion, setBoardPromotion] = useState('Promoted to Senior Subject Tutor II (Grade Step 4)');
  const [boardDirectives, setBoardDirectives] = useState('');

  const filteredAppraisals = appraisals.filter((a) => {
    const matchDept = filterDept === 'All' || a.department === filterDept;
    const matchTier = filterTier === 'All' || a.currentTier === filterTier;
    return matchDept && matchTier;
  });

  const handleHodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAppraisal) return;

    updateAppraisalTier(currentAppraisal.id, 'HOD', {
      hodEvaluation: {
        completedAt: new Date().toISOString(),
        hodName: `${currentUser.name} (${currentUser.title})`,
        curriculumComplianceRating: hodComplianceRating,
        markingFrequency: hodMarkingFreq,
        markingFrequencyRating: hodMarkingRating,
        tacticalClassroomExecution: hodExecutionReview || 'Curriculum delivery pacing is on track with weekly marked books.',
        notes: hodNotes || 'Recommended for HOS administrative review.',
      },
    });

    addAuditLog(
      `HOD Tier Appraisal Completed: ${currentAppraisal.teacherName}`,
      `Completed by ${currentUser.name}. Routed to HOS Quality Gate.`
    );
  };

  const handleHosSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAppraisal) return;

    updateAppraisalTier(currentAppraisal.id, 'HOS', {
      hosEvaluation: {
        completedAt: new Date().toISOString(),
        hosName: `${currentUser.name} (${currentUser.title})`,
        punctualityScore: hosPunctuality,
        dressingAndConductRating: hosConduct,
        assemblyParticipationScore: hosAssembly,
        parentCoordinationQuality: hosParentCoord,
        hosRemarks: hosRemarks || 'Punctual, professional demeanor, and reliable pastoral oversight.',
      },
    });

    addAuditLog(
      `HOS Tier Appraisal Completed: ${currentAppraisal.teacherName}`,
      `Completed by ${currentUser.name}. Routed to ED Directorate Review.`
    );
  };

  const handleEdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAppraisal) return;

    updateAppraisalTier(currentAppraisal.id, 'ED', {
      edEvaluation: {
        completedAt: new Date().toISOString(),
        edName: `${currentUser.name} (${currentUser.title})`,
        continuousAssessmentScore: edCaScore,
        continuousAssessmentStatus: edCaStatus,
        contractRenewalRecommendation: edRecommendation,
        trainingNeedsAnalysis: edTrainingNeeds || 'TRCN Continuous Professional Development & STEM Workshop in Lokoja.',
        edNotes: edNotesText || 'All Continuous Assessment scores reconciled on exam portal.',
      },
    });

    addAuditLog(
      `ED Tier Appraisal Completed: ${currentAppraisal.teacherName}`,
      `Completed by ${currentUser.name}. Routed to Chairman & Proprietress Board Panel.`
    );
  };

  const handleBoardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAppraisal) return;

    const bonusNum = parseFloat(boardBonus) || 0;

    updateAppraisalTier(currentAppraisal.id, 'Board', {
      boardEvaluation: {
        completedAt: new Date().toISOString(),
        performanceBonusNaira: bonusNum,
        promotionAdjustment: boardPromotion,
        finalBoardDirectives: boardDirectives || 'Approved by Board of Governors. Disburse performance bonus in next payroll cycle.',
        chairmanSignOff: true,
        proprietressSignOff: true,
        dualSignOffTimestamp: new Date().toISOString(),
      },
    });

    addAuditLog(
      `Board Appraisal Ratified & Bonus Authorized: ${currentAppraisal.teacherName}`,
      `Performance Bonus ₦${bonusNum.toLocaleString()} and promotion "${boardPromotion}" ratified by Apex Board.`
    );
  };

  return (
    <div className="space-y-6 text-left">
      {/* 1. Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-300">
                Multi-Tier Governance
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-slate-500">
                HOD → HOS → ED → Board of Governors
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Staff Appraisal Routing Pipeline & Governance Gates
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Standardized 4-tier educator evaluation workflow. Baseline classroom observations feed directly into HOD curriculum vetting, HOS conduct review, ED contract renewal, and final Board bonus sign-offs.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('pipeline')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'pipeline'
                  ? 'bg-purple-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Appraisal Pipeline ({appraisals.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new-observation')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'new-observation'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Double-Loop Observation</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('master-matrix')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'master-matrix'
                  ? 'bg-indigo-700 text-white shadow-sm'
                  : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Master Growth Matrix</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'new-observation' ? (
        <ClassroomObservationForm
          onSuccess={(newId) => {
            if (newId) setSelectedAppraisalId(newId);
            setActiveTab('pipeline');
          }}
        />
      ) : activeTab === 'master-matrix' ? (
        <MasterTeacherAppraisalView />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (4 cols): Roster of In-Flight Appraisals */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">Appraisal Dossiers</span>
                <span className="text-slate-400 font-mono text-[11px]">
                  {filteredAppraisals.length} Records
                </span>
              </div>

              {/* Department Filter */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={filterDept}
                  onChange={(e) => setFilterDept(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 outline-none"
                >
                  <option value="All">All Faculties</option>
                  <option value="Primary School">Primary</option>
                  <option value="Science Department">Science</option>
                  <option value="Business Studies">Business</option>
                  <option value="Humanities Department">Humanities</option>
                </select>

                <select
                  value={filterTier}
                  onChange={(e) => setFilterTier(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 outline-none"
                >
                  <option value="All">All Tiers</option>
                  <option value="HOD">HOD Tier</option>
                  <option value="HOS">HOS Tier</option>
                  <option value="ED">ED Tier</option>
                  <option value="Board">Board Tier</option>
                  <option value="Completed">Ratified</option>
                </select>
              </div>

              {/* List */}
              <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                {filteredAppraisals.map((appr) => {
                  const isSelected = appr.id === selectedAppraisalId;
                  const isDone = appr.currentTier === 'Completed';

                  return (
                    <div
                      key={appr.id}
                      onClick={() => setSelectedAppraisalId(appr.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer text-left space-y-1.5 ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/60 shadow-xs ring-1 ring-purple-600/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-slate-500">
                          #{appr.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                            isDone
                              ? 'bg-emerald-100 text-emerald-800'
                              : appr.currentTier === 'Board'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {appr.status}
                        </span>
                      </div>

                      <div className="font-bold text-slate-900 text-xs">
                        {appr.teacherName}
                      </div>

                      <div className="text-[11px] text-slate-500 line-clamp-1">
                        {appr.subject} · {appr.department}
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-slate-100">
                        <span>Active Gate: <strong>{appr.currentTier} Tier</strong></span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column (8 cols): Interactive Multi-Tier Dossier & Active Questionnaire */}
          <div className="lg:col-span-8 space-y-6">
            {currentAppraisal ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-6 text-left">
                {/* Dossier Header */}
                <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        #{currentAppraisal.id}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {currentAppraisal.session} · {currentAppraisal.term}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {currentAppraisal.teacherName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {currentAppraisal.subject} ({currentAppraisal.department})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase border ${
                        currentAppraisal.currentTier === 'Completed'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-purple-50 text-purple-800 border-purple-200'
                      }`}
                    >
                      Gate: {currentAppraisal.currentTier} Tier
                    </span>
                  </div>
                </div>

                {/* Visual 4-Stage Stepper */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  {/* Step 1: Baseline & HOD */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      currentAppraisal.hodEvaluation
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : currentAppraisal.currentTier === 'HOD'
                        ? 'bg-purple-50 text-purple-900 border-purple-300 font-bold ring-2 ring-purple-600/20'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider">
                      Tier 1
                    </div>
                    <div className="font-semibold text-xs mt-0.5">HOD Vetting</div>
                    <div className="text-[10px] mt-1">
                      {currentAppraisal.hodEvaluation ? '✓ Complete' : 'Pending HOD'}
                    </div>
                  </div>

                  {/* Step 2: HOS */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      currentAppraisal.hosEvaluation
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : currentAppraisal.currentTier === 'HOS'
                        ? 'bg-purple-50 text-purple-900 border-purple-300 font-bold ring-2 ring-purple-600/20'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider">
                      Tier 2
                    </div>
                    <div className="font-semibold text-xs mt-0.5">HOS Conduct</div>
                    <div className="text-[10px] mt-1">
                      {currentAppraisal.hosEvaluation ? '✓ Complete' : 'Pending HOS'}
                    </div>
                  </div>

                  {/* Step 3: ED */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      currentAppraisal.edEvaluation
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : currentAppraisal.currentTier === 'ED'
                        ? 'bg-purple-50 text-purple-900 border-purple-300 font-bold ring-2 ring-purple-600/20'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider">
                      Tier 3
                    </div>
                    <div className="font-semibold text-xs mt-0.5">ED Contract</div>
                    <div className="text-[10px] mt-1">
                      {currentAppraisal.edEvaluation ? '✓ Complete' : 'Pending ED'}
                    </div>
                  </div>

                  {/* Step 4: Board */}
                  <div
                    className={`p-2.5 rounded-xl border transition-all ${
                      currentAppraisal.boardEvaluation
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : currentAppraisal.currentTier === 'Board'
                        ? 'bg-purple-50 text-purple-900 border-purple-300 font-bold ring-2 ring-purple-600/20'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider">
                      Tier 4
                    </div>
                    <div className="font-semibold text-xs mt-0.5">Board Bonus</div>
                    <div className="text-[10px] mt-1">
                      {currentAppraisal.boardEvaluation ? '✓ Ratified' : 'Pending Board'}
                    </div>
                  </div>
                </div>

                {/* Section A: Baseline Classroom Observation Summary */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                      Baseline Classroom Observation Scores
                    </span>
                    <span className="text-slate-500 font-mono text-[10px]">
                      Date: {currentAppraisal.baselineObservation.date} · Evaluator: {currentAppraisal.baselineObservation.observerName}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">Objective Clarity</div>
                      <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {currentAppraisal.baselineObservation.lessonObjectiveClarity}/5
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">Student Engagement</div>
                      <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {currentAppraisal.baselineObservation.studentEngagement}/5
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">Subject Mastery</div>
                      <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {currentAppraisal.baselineObservation.masteryOfSubjectMatter}/5
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">Teaching Aids</div>
                      <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {currentAppraisal.baselineObservation.useOfTeachingAids}/5
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500 font-medium">Class Management</div>
                      <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                        {currentAppraisal.baselineObservation.classroomManagement}/5
                      </div>
                    </div>
                  </div>

                  {currentAppraisal.baselineObservation.strengths && (
                    <div className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                      <strong>Observation Notes:</strong> "{currentAppraisal.baselineObservation.strengths}"
                    </div>
                  )}
                </div>

                {/* Section B: Role-Specific Questionnaires by Active Tier */}
                {/* 1. HOD Tier Questionnaire */}
                {currentAppraisal.currentTier === 'HOD' && (
                  <div className="p-5 rounded-xl border border-purple-200 bg-purple-50/40 space-y-4">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-5 h-5 text-purple-700" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Tier 1 Questionnaire: HOD Curriculum & Book Marking Review
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      As Head of Department, evaluate syllabus delivery compliance, frequency of student notebook marking, and tactical classroom execution.
                    </p>

                    {isHOD ? (
                      <form onSubmit={handleHodSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Curriculum Compliance (1 to 5)
                            </label>
                            <select
                              value={hodComplianceRating}
                              onChange={(e) => setHodComplianceRating(Number(e.target.value))}
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value={5}>5 - Fully Aligned with National & JTOS Scheme</option>
                              <option value={4}>4 - Substantially Aligned (Minor pacing lag)</option>
                              <option value={3}>3 - Satisfactory Compliance</option>
                              <option value={2}>2 - Deviations Noted (Requires Guidance)</option>
                              <option value={1}>1 - Non-Compliant with Syllabus</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Marking Frequency of Student Books
                            </label>
                            <select
                              value={hodMarkingFreq}
                              onChange={(e) => setHodMarkingFreq(e.target.value as any)}
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value="Weekly">Weekly (Every Friday inspection)</option>
                              <option value="Bi-Weekly">Bi-Weekly (Every 2 weeks)</option>
                              <option value="Monthly">Monthly</option>
                              <option value="Behind Schedule">Behind Schedule</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Tactical Classroom Execution Reviews
                          </label>
                          <textarea
                            value={hodExecutionReview}
                            onChange={(e) => setHodExecutionReview(e.target.value)}
                            placeholder="Detailed review regarding lesson delivery, pupil response depth, laboratory/practical execution, and workbook corrections..."
                            rows={3}
                            className="w-full text-xs p-3 rounded-lg border border-slate-300 bg-white outline-none resize-none"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit HOD Evaluation & Route to Head of School</span>
                        </button>
                      </form>
                    ) : (
                      <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-400" />
                        <span>Awaiting input from the designated Head of Department.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. HOS Tier Questionnaire */}
                {currentAppraisal.currentTier === 'HOS' && (
                  <div className="p-5 rounded-xl border border-blue-200 bg-blue-50/40 space-y-4">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-blue-700" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Tier 2 Questionnaire: Head of School (HOS) Professional Quality Gate
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Input punctuality scores, dressing and professional conduct ratings, morning assembly participation, and parent coordination quality.
                    </p>

                    {isHOS ? (
                      <form onSubmit={handleHosSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Punctuality Score
                            </label>
                            <select
                              value={hosPunctuality}
                              onChange={(e) => setHosPunctuality(Number(e.target.value))}
                              className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value={5}>5 - Always On-Time (7:15 AM)</option>
                              <option value={4}>4 - Commendable (≤1 Late/Term)</option>
                              <option value={3}>3 - Acceptable Punctuality</option>
                              <option value={2}>2 - Occasional Tardiness</option>
                              <option value={1}>1 - Chronic Lateness</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Dressing & Conduct
                            </label>
                            <select
                              value={hosConduct}
                              onChange={(e) => setHosConduct(Number(e.target.value))}
                              className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value={5}>5 - Impeccable Professional Attire</option>
                              <option value={4}>4 - Neat & Compliant</option>
                              <option value={3}>3 - Satisfactory Conduct</option>
                              <option value={2}>2 - Dress Code Infraction Noted</option>
                              <option value={1}>1 - Unacceptable</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Assembly Moderation
                            </label>
                            <select
                              value={hosAssembly}
                              onChange={(e) => setHosAssembly(Number(e.target.value))}
                              className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value={5}>5 - Active & Enthusiastic Leader</option>
                              <option value={4}>4 - Consistent Presence</option>
                              <option value={3}>3 - Satisfactory Attendance</option>
                              <option value={2}>2 - Irregular Participation</option>
                              <option value={1}>1 - Absenteeism</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Parent Coordination
                            </label>
                            <select
                              value={hosParentCoord}
                              onChange={(e) => setHosParentCoord(Number(e.target.value))}
                              className="w-full text-xs px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value={5}>5 - Proactive, Courteous & Prompt</option>
                              <option value={4}>4 - Good Communication</option>
                              <option value={3}>3 - Standard Responses</option>
                              <option value={2}>2 - Delayed Feedback to Parents</option>
                              <option value={1}>1 - Parent Complaints Received</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Head of School (HOS) Overall Operational Remarks
                          </label>
                          <textarea
                            value={hosRemarks}
                            onChange={(e) => setHosRemarks(e.target.value)}
                            placeholder="Provide professional evaluation regarding overall institutional discipline, collegiality, and pupil care..."
                            rows={3}
                            className="w-full text-xs p-3 rounded-lg border border-slate-300 bg-white outline-none resize-none"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit HOS Review & Route to Executive Director (ED)</span>
                        </button>
                      </form>
                    ) : (
                      <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-400" />
                        <span>Awaiting evaluation by Head of School (ADEDAYO ADEWUNMI).</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. ED Tier Questionnaire */}
                {currentAppraisal.currentTier === 'ED' && (
                  <div className="p-5 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-4">
                    <div className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-indigo-700" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Tier 3 Questionnaire: Executive Director (ED) Administrative & Contract Vetting
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Verify administrative Continuous Assessment (CA) portal uploads, recommend contract renewal status, and determine training needs analysis.
                    </p>

                    {isED ? (
                      <form onSubmit={handleEdSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Continuous Assessment (CA) Logging Compliance
                            </label>
                            <select
                              value={edCaStatus}
                              onChange={(e) => setEdCaStatus(e.target.value as any)}
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                            >
                              <option value="Fully Compliant">Fully Compliant (100% on portal on time)</option>
                              <option value="Substantially Compliant">Substantially Compliant</option>
                              <option value="Needs Improvement">Needs Improvement</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Contract Renewal Recommendation
                            </label>
                            <select
                              value={edRecommendation}
                              onChange={(e) => setEdRecommendation(e.target.value as any)}
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none font-semibold text-slate-900"
                            >
                              <option value="Recommended with Merit Increment">
                                Recommended with Merit Increment
                              </option>
                              <option value="Recommended for Renewal (Status Quo)">
                                Recommended for Renewal (Status Quo)
                              </option>
                              <option value="Conditional Probationary Renewal">
                                Conditional Probationary Renewal
                              </option>
                              <option value="Non-Renewal">
                                Non-Renewal
                              </option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Training Needs Analysis (Identified Professional Gaps & Workshops)
                          </label>
                          <textarea
                            value={edTrainingNeeds}
                            onChange={(e) => setEdTrainingNeeds(e.target.value)}
                            placeholder="Specify required pedagogical training (e.g. TRCN refresher, Cambridge assessment workshop, Phonics mastery)..."
                            rows={2}
                            className="w-full text-xs p-3 rounded-lg border border-slate-300 bg-white outline-none resize-none"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit ED Endorsement & Route to Board of Governors Panel</span>
                        </button>
                      </form>
                    ) : (
                      <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-400" />
                        <span>Awaiting input from Executive Director (Oluwaseun Bamidele).</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Chairman & Proprietress Apex Tier Master Review Panel */}
                {currentAppraisal.currentTier === 'Board' && (
                  <div className="p-5 rounded-xl border border-amber-300 bg-amber-50/50 space-y-4">
                    <div className="flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-600" />
                      <h3 className="text-sm font-bold text-slate-900">
                        Tier 4 Apex Master Panel: Chairman & Proprietress Final Sign-Off
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600">
                      Apex board authority to allocate performance bonuses (₦), authorize promotion adjustments, and issue final board ratification directives.
                    </p>

                    {isBoard ? (
                      <form onSubmit={handleBoardSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Performance Bonus Allocation (₦)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">₦</span>
                              <input
                                type="number"
                                value={boardBonus}
                                onChange={(e) => setBoardBonus(e.target.value)}
                                placeholder="150000"
                                className="w-full text-xs pl-7 pr-3 py-2 border border-slate-300 rounded-lg bg-white font-mono font-bold text-slate-900 outline-none"
                                required
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Promotion & Step Adjustment
                            </label>
                            <input
                              type="text"
                              value={boardPromotion}
                              onChange={(e) => setBoardPromotion(e.target.value)}
                              placeholder="e.g. Promoted to Senior Subject Tutor II (Grade Step 4)"
                              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none font-medium"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Final Board Sign-Off Directives & Governance Minute
                          </label>
                          <textarea
                            value={boardDirectives}
                            onChange={(e) => setBoardDirectives(e.target.value)}
                            placeholder="Directives for bursary disbursement, commendation letter issuance, and personnel registry recording..."
                            rows={3}
                            className="w-full text-xs p-3 rounded-lg border border-slate-300 bg-white outline-none resize-none"
                            required
                          />
                        </div>

                        {/* Dual Sign-Off Badges */}
                        <div className="p-3 bg-white border border-amber-200 rounded-xl flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="font-semibold text-slate-800">
                              Dual Apex Authorization: Mr. Ajayi J. Bamidele (Chairman) & Mrs. Grace T. Bamidele (Proprietress)
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">
                            Session 2026/2027 Ratification
                          </span>
                        </div>

                        <button
                          type="submit"
                          className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                        >
                          <Crown className="w-4 h-4 text-amber-200" />
                          <span>Ratify Annual Appraisal & Authorize Performance Bonus</span>
                        </button>
                      </form>
                    ) : (
                      <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-400" />
                        <span>Restricted to Chairman (Mr. Ajayi J. Bamidele) and Proprietress (Mrs. Grace T. Bamidele).</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Completed / Ratified Dossier View */}
                {currentAppraisal.currentTier === 'Completed' && currentAppraisal.boardEvaluation && (
                  <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <h3 className="text-sm font-bold text-emerald-950">
                          Annual Appraisal Ratified & Archived
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                        Dual Board Stamps Affixed
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="p-3 bg-white rounded-lg border border-emerald-200">
                        <span className="text-slate-500 font-medium">Performance Bonus Authorized:</span>
                        <div className="font-mono font-extrabold text-emerald-700 text-lg mt-0.5">
                          ₦{currentAppraisal.boardEvaluation.performanceBonusNaira.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-emerald-200">
                        <span className="text-slate-500 font-medium">Promotion / Grade Step:</span>
                        <div className="font-bold text-slate-900 mt-0.5">
                          {currentAppraisal.boardEvaluation.promotionAdjustment}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-emerald-200 text-xs text-slate-700">
                      <strong>Board Directives:</strong> "{currentAppraisal.boardEvaluation.finalBoardDirectives}"
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
                Select an appraisal dossier from the left list to review its workflow progress.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
