import React, { useState } from 'react';
import {
  X,
  Printer,
  Sparkles,
  Edit2,
  Save,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Award,
  Layers,
  ChevronRight,
  BookOpen,
  Calendar,
  User,
  ShieldAlert,
  GraduationCap,
  RefreshCw,
} from 'lucide-react';
import { StudentReportCard, SubjectScore } from '../../types';
import { SCHOOL_INFO } from '../../data/mockData';
import { JuliTolaLogo } from '../common/JuliTolaLogo';
import { appFetch } from '../../utils/apiResolution';

interface StudentReportCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportCard: StudentReportCard | null;
  onCardUpdated: (card: StudentReportCard) => void;
  canEditScores?: boolean;
}

export const StudentReportCardModal: React.FC<StudentReportCardModalProps> = ({
  isOpen,
  onClose,
  reportCard,
  onCardUpdated,
  canEditScores = true,
}) => {
  if (!isOpen || !reportCard) return null;

  const [activeTab, setActiveTab] = useState<'report' | 'ai-insights' | 'edit-scores'>('report');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiInsight, setAiInsight] = useState(reportCard.aiInsight || null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Score edit state
  const [editableSubjects, setEditableSubjects] = useState<SubjectScore[]>(reportCard.subjects);
  const [isSavingScores, setIsSavingScores] = useState(false);

  // Sync when card changes
  React.useEffect(() => {
    if (reportCard) {
      setEditableSubjects(reportCard.subjects);
      setAiInsight(reportCard.aiInsight || null);
      setErrorMessage(null);
    }
  }, [reportCard]);

  const handleGenerateAiInsight = async () => {
    setIsGeneratingAi(true);
    setErrorMessage(null);
    try {
      const res = await appFetch('/api/academic/ai-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: reportCard.studentId,
          studentName: reportCard.studentName,
          className: reportCard.className,
          tier: reportCard.tier,
          subjects: reportCard.subjects,
          learnerTraits: reportCard.learnerTraits,
          coreSubjectsFailed: reportCard.coreSubjectsFailed,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate AI insights.');
      }

      setAiInsight(data.insight);
      onCardUpdated({
        ...reportCard,
        aiInsight: data.insight,
      });
      setActiveTab('ai-insights');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error generating insights.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleScoreChange = (index: number, field: keyof SubjectScore, val: any) => {
    const updated = [...editableSubjects];
    const item = { ...updated[index] };

    if (field === 'ca1' || field === 'ca2' || field === 'currentExam' || field === 'secondTermScore') {
      const num = Number(val) || 0;
      (item as any)[field] = num;
      item.currentTermTotal = item.ca1 + item.ca2 + item.currentExam;
      item.finalScore = item.currentTermTotal;

      // Recalculate Grade
      const s = item.finalScore;
      if (s >= 80) item.grade = 'A1';
      else if (s >= 70) item.grade = 'B2';
      else if (s >= 65) item.grade = 'B3';
      else if (s >= 60) item.grade = 'C4';
      else if (s >= 55) item.grade = 'C5';
      else if (s >= 50) item.grade = 'C6';
      else if (s >= 45) item.grade = 'D7';
      else if (s >= 40) item.grade = 'E8';
      else item.grade = 'F9';
    } else {
      (item as any)[field] = val;
    }

    updated[index] = item;
    setEditableSubjects(updated);
  };

  const handleSaveScores = async () => {
    setIsSavingScores(true);
    setErrorMessage(null);
    try {
      const res = await appFetch(`/api/academic/scores/${reportCard.studentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects: editableSubjects }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save subject scores.');
      }

      onCardUpdated(data.reportCard);
      setActiveTab('report');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving scores.');
    } finally {
      setIsSavingScores(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Top Control Bar (Hidden on print) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50/80 no-print">
          {/* Segmented Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              onClick={() => setActiveTab('report')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'report'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Report Card View
            </button>

            <button
              onClick={() => setActiveTab('ai-insights')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'ai-insights'
                  ? 'bg-white text-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Gemini 3.8 Flash Diagnostic</span>
            </button>

            {canEditScores && (
              <button
                onClick={() => setActiveTab('edit-scores')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'edit-scores'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-600" />
                <span>Score Entry & Edit</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print A4 Dossier</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs font-semibold text-rose-800 no-print">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-rose-600 hover:text-rose-900 cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>
          )}
          {/* TAB 1: OFFICIAL REPORT CARD VIEW */}
          {activeTab === 'report' && (
            <div className="space-y-6">
              {/* Official Document Lockup Header */}
              <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-1.5 rounded-xl border border-slate-200 bg-white shadow-2xs">
                    <JuliTolaLogo size={52} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black tracking-tight text-slate-950 uppercase font-serif">
                      {SCHOOL_INFO.name}
                    </h3>
                    <p className="text-xs text-slate-600 italic">
                      "{SCHOOL_INFO.motto}" · {SCHOOL_INFO.address}
                    </p>
                    <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider mt-1">
                      Official Termly Continuous Assessment & Examination Report Card
                    </div>
                  </div>
                </div>

                <div className="text-right text-xs space-y-0.5">
                  <div className="font-extrabold text-slate-900 uppercase">
                    Session {reportCard.academicSession}
                  </div>
                  <div className="text-slate-600 font-semibold">{reportCard.term}</div>
                  <div className="text-slate-500 font-mono text-[11px]">
                    Adm Ref: {reportCard.admissionNo}
                  </div>
                </div>
              </div>

              {/* Student Metadata & Tier Banner */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Learner Profile
                  </span>
                  <div className="text-sm font-bold text-slate-900">
                    {reportCard.studentName}
                  </div>
                  <div className="text-xs text-slate-600">
                    Class: <strong className="text-slate-800">{reportCard.className}</strong> · {reportCard.department}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Academic Summary
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-950">
                      {reportCard.averageScore}%
                    </span>
                    <span className="text-xs text-slate-500">Overall Average</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {reportCard.subjects.length} registered examination modules
                  </div>
                </div>

                <div
                  className={`p-3.5 rounded-xl border space-y-1 ${
                    reportCard.tier === 'RED'
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : reportCard.tier === 'GREEN'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : reportCard.tier === 'BLUE'
                      ? 'bg-sky-50 border-sky-200 text-sky-950'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                    Automated Insight Tier
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        reportCard.tier === 'RED'
                          ? 'bg-rose-600 text-white'
                          : reportCard.tier === 'GREEN'
                          ? 'bg-emerald-600 text-white'
                          : reportCard.tier === 'BLUE'
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {reportCard.tierBadge}
                    </span>
                  </div>
                  <div className="text-[11px] leading-tight opacity-90 truncate">
                    {reportCard.tierReason}
                  </div>
                </div>
              </div>

              {/* Official 11-Anchor Table Layout */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/90 text-slate-800 font-bold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3">SUBJECTS</th>
                        <th className="py-2.5 px-2 text-right">1ST CA<br /><span className="text-[9px] font-normal text-slate-500">(20)</span></th>
                        <th className="py-2.5 px-2 text-right">2ND CA<br /><span className="text-[9px] font-normal text-slate-500">(20)</span></th>
                        <th className="py-2.5 px-2 text-right">CURRENT EXAM<br /><span className="text-[9px] font-normal text-slate-500">(60)</span></th>
                        <th className="py-2.5 px-2 text-right">CURRENT TERM TOTAL<br /><span className="text-[9px] font-normal text-slate-500">(100)</span></th>
                        <th className="py-2.5 px-2 text-right">2ND TERM SCORE<br /><span className="text-[9px] font-normal text-slate-500">(Prev)</span></th>
                        <th className="py-2.5 px-2 text-right">FINAL SCORE<br /><span className="text-[9px] font-normal text-slate-500">(Overall)</span></th>
                        <th className="py-2.5 px-2 text-center">GRADE</th>
                        <th className="py-2.5 px-3">COMMENT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                      {reportCard.subjects.map((s, idx) => (
                        <tr
                          key={idx}
                          className={`hover:bg-slate-50/80 ${
                            s.finalScore < 50 ? 'bg-rose-50/30' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                            {s.subjectName}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{s.ca1}</td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{s.ca2}</td>
                          <td className="py-2.5 px-2 text-right tabular-nums">{s.currentExam}</td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                            {s.currentTermTotal}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-slate-500">
                            {s.secondTermScore !== undefined ? s.secondTermScore : '-'}
                          </td>
                          <td
                            className={`py-2.5 px-2 text-right tabular-nums font-bold ${
                              s.finalScore < 50
                                ? 'text-rose-600'
                                : s.finalScore >= 80
                                ? 'text-emerald-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {s.finalScore}%
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                s.grade === 'A1'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : s.grade === 'F9' || s.grade === 'E8'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {s.grade}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-sans text-slate-600 text-[11px]">
                            {s.comment}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Behavioral Checklist & Remarks Footer */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                    Learner Behavioral Indicators (learner_traits):
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${reportCard.learnerTraits.participatesVerbally ? 'bg-blue-600' : 'bg-slate-300'}`} />
                      <span className="text-slate-700">Participates Verbally: <strong>{reportCard.learnerTraits.participatesVerbally ? 'Yes' : 'No'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${reportCard.learnerTraits.strugglesWithExamExecution ? 'bg-amber-600' : 'bg-slate-300'}`} />
                      <span className="text-slate-700">Exam Friction: <strong>{reportCard.learnerTraits.strugglesWithExamExecution ? 'Yes' : 'No'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${reportCard.learnerTraits.creativeThinker ? 'bg-purple-600' : 'bg-slate-300'}`} />
                      <span className="text-slate-700">Creative Thinker: <strong>{reportCard.learnerTraits.creativeThinker ? 'Yes' : 'No'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${reportCard.learnerTraits.inattentive ? 'bg-rose-600' : 'bg-slate-300'}`} />
                      <span className="text-slate-700">Inattentive: <strong>{reportCard.learnerTraits.inattentive ? 'Yes' : 'No'}</strong></span>
                    </div>
                  </div>
                  {reportCard.learnerTraits.teacherNotes && (
                    <div className="pt-2 text-[11px] text-slate-500 italic border-t border-slate-200">
                      "{reportCard.learnerTraits.teacherNotes}"
                    </div>
                  )}
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                      Institutional Sign-Off & Attestation
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Certified authentic academic report for Julitola International Schools. Continuous assessment marks validated by Head of Department and Head of School.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
                    <div>
                      HOD / Head of Primary
                    </div>
                    <div>
                      Head of School / Executive Director
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GEMINI 3.8 FLASH DIAGNOSTIC */}
          {activeTab === 'ai-insights' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-blue-50/70 border border-blue-200 rounded-xl">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-bold text-blue-950">
                      Automated Cognitive Learning Diagnostic
                    </h4>
                  </div>
                  <p className="text-xs text-blue-800 mt-0.5">
                    Powered by Gemini 3.8 Flash model synthesizing subject marks, continuous assessment spread, and behavioral trait indicators.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingAi}
                  onClick={handleGenerateAiInsight}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {isGeneratingAi ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Synthesizing Cognitive Model...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{aiInsight ? 'Regenerate Diagnostic' : 'Run Gemini 3.8 Flash Diagnostic'}</span>
                    </>
                  )}
                </button>
              </div>

              {aiInsight ? (
                <div className="space-y-5">
                  {/* Executive Cognitive Summary */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      Cognitive Profile & Root Cause Synthesis
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed font-sans">
                      {aiInsight.summary}
                    </p>
                  </div>

                  {/* 2-Column: Strengths vs Interventions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths */}
                    <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                        <Award className="w-4 h-4 text-emerald-700" />
                        <span>Identified Intellectual & Behavioral Strengths:</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-emerald-900">
                        {aiInsight.strengths.map((str, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-bold text-emerald-700">✓</span>
                            <span>{str}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Pedagogical Interventions */}
                    <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                        <Lightbulb className="w-4 h-4 text-amber-700" />
                        <span>Targeted Pedagogical Interventions (Classroom & Clinics):</span>
                      </div>
                      <ul className="space-y-1.5 text-xs text-amber-900">
                        {aiInsight.interventions.map((inv, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-bold text-amber-700">→</span>
                            <span>{inv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* HOD Directive & Exam Strategy */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900 text-white rounded-xl space-y-1.5">
                      <div className="text-[11px] font-bold text-blue-300 uppercase tracking-wide">
                        Head of Department (HOD) Directive
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        {aiInsight.hodRecommendation}
                      </p>
                    </div>

                    <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-1.5">
                      <div className="text-[11px] font-bold text-blue-900 uppercase tracking-wide">
                        Targeted Examination Execution Strategy
                      </div>
                      <p className="text-xs text-blue-950 leading-relaxed">
                        {aiInsight.examStrategy || 'Focus on untimed mock quizzes to build pacing stamina.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 border border-dashed border-slate-300 rounded-xl space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      No Cognitive Diagnostic Run Yet
                    </h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Click the button above to run Gemini 3.8 Flash educational analysis across {reportCard.studentName}'s term continuous assessments and behavioral indicators.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SCORE ENTRY & EDIT */}
          {activeTab === 'edit-scores' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Subject Continuous Assessment & Exam Input
                  </h4>
                  <p className="text-xs text-slate-500">
                    Authorized for subject teachers and HODs. Auto-calculates Term Total, Final Score, and WAEC Grade.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSavingScores}
                  onClick={handleSaveScores}
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSavingScores ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Scores...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3">SUBJECT</th>
                      <th className="py-2.5 px-2 text-right">1ST CA (20)</th>
                      <th className="py-2.5 px-2 text-right">2ND CA (20)</th>
                      <th className="py-2.5 px-2 text-right">EXAM (60)</th>
                      <th className="py-2.5 px-2 text-right">TOTAL</th>
                      <th className="py-2.5 px-2 text-center">GRADE</th>
                      <th className="py-2.5 px-3">COMMENT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {editableSubjects.map((s, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {s.subjectName}
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={s.ca1}
                            onChange={(e) => handleScoreChange(idx, 'ca1', e.target.value)}
                            className="w-14 p-1 text-right text-xs font-mono border border-slate-200 rounded focus:ring-1 focus:ring-slate-900"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            max="20"
                            value={s.ca2}
                            onChange={(e) => handleScoreChange(idx, 'ca2', e.target.value)}
                            className="w-14 p-1 text-right text-xs font-mono border border-slate-200 rounded focus:ring-1 focus:ring-slate-900"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            min="0"
                            max="60"
                            value={s.currentExam}
                            onChange={(e) => handleScoreChange(idx, 'currentExam', e.target.value)}
                            className="w-14 p-1 text-right text-xs font-mono border border-slate-200 rounded focus:ring-1 focus:ring-slate-900"
                          />
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-bold tabular-nums">
                          {s.currentTermTotal}
                        </td>
                        <td className="py-2 px-2 text-center font-bold font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] ${
                              s.grade === 'A1'
                                ? 'bg-emerald-100 text-emerald-800'
                                : s.grade === 'F9' || s.grade === 'E8'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {s.grade}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={s.comment}
                            onChange={(e) => handleScoreChange(idx, 'comment', e.target.value)}
                            className="w-full p-1 text-xs border border-slate-200 rounded focus:ring-1 focus:ring-slate-900"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
