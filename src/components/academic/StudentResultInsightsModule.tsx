import React, { useState, useEffect, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  StudentReportCard,
  AcademicTierSummary,
  AcademicTier,
} from '../../types';
import {
  GraduationCap,
  Sparkles,
  UploadCloud,
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Award,
  Layers,
  ChevronRight,
  Printer,
  Edit2,
  Eye,
  RefreshCw,
  Users,
  ShieldCheck,
  BookOpen,
  ArrowUpDown,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';
import { canExecuteDataIngestion, isHODRole } from '../../utils/authVisibility';
import { BulkReportCardImportModal } from './BulkReportCardImportModal';
import { LearnerTraitsModal } from './LearnerTraitsModal';
import { StudentReportCardModal } from './StudentReportCardModal';
import { CohortAiSummaryModal } from './CohortAiSummaryModal';
import { SubjectChallengeHeatmapModule } from './SubjectChallengeHeatmapModule';
import { Flame } from 'lucide-react';

export const StudentResultInsightsModule: React.FC = () => {
  const { currentUser } = useSchool();
  const [activeViewTab, setActiveViewTab] = useState<'cards' | 'subject-heatmaps' | 'ca1-analysis'>('cards');
  const [quickAnalysis, setQuickAnalysis] = useState<any | null>(null);
  const [isPurgingBaseline, setIsPurgingBaseline] = useState(false);

  // Data states
  const [reportCards, setReportCards] = useState<StudentReportCard[]>([]);
  const [summary, setSummary] = useState<AcademicTierSummary>({
    totalEvaluated: 301,
    redCount: 0,
    redPercentage: 0,
    greenCount: 0,
    greenPercentage: 0,
    blueCount: 0,
    bluePercentage: 0,
    progressingCount: 0,
    progressingPercentage: 0,
    mathFailuresCount: 0,
    englishFailuresCount: 0,
    averageSchoolScore: 72,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [selectedTier, setSelectedTier] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'name' | 'average' | 'tier'>('average');
  const [sortAsc, setSortAsc] = useState(false);

  // Modals
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isTraitsModalOpen, setIsTraitsModalOpen] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [isCohortAiModalOpen, setIsCohortAiModalOpen] = useState(false);
  const [activeSelectedCard, setActiveSelectedCard] = useState<StudentReportCard | null>(null);

  // Role hierarchy detection
  const isExecutive = [
    'Chairman',
    'Proprietress',
    'Executive Director',
    'Director',
    'Head of School',
    'Admin Officer',
    'Administrator',
  ].some((r) => currentUser.role.includes(r));

  const canIngestData = canExecuteDataIngestion(currentUser.role);
  const isHOD = isHODRole(currentUser.role);
  const isTeacher = currentUser.role === 'Teacher';

  // Initialize department filter based on HOD context
  useEffect(() => {
    if (isHOD) {
      if (currentUser.department) {
        setSelectedDepartment(currentUser.department);
      }
    }
  }, [currentUser, isHOD]);

  // Load report cards, tier summary, and 1st CA quick analysis
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cardsRes, summaryRes, quickRes] = await Promise.all([
        appFetch(
          `/api/academic/report-cards?department=${encodeURIComponent(
            selectedDepartment
          )}&className=${encodeURIComponent(selectedClass)}`
        ),
        appFetch(
          `/api/academic/tier-summary?department=${encodeURIComponent(
            selectedDepartment
          )}&className=${encodeURIComponent(selectedClass)}`
        ),
        appFetch(
          `/api/academic/quick-analysis?department=${encodeURIComponent(
            selectedDepartment
          )}&className=${encodeURIComponent(selectedClass)}`
        ),
      ]);

      const cardsData = await cardsRes.json();
      const summaryData = await summaryRes.json();
      const quickData = await quickRes.json();

      if (cardsData.success && Array.isArray(cardsData.reportCards)) {
        setReportCards(cardsData.reportCards);
      }
      if (summaryData.success && summaryData.summary) {
        setSummary(summaryData.summary);
      }
      if (quickData.success && quickData.analysis) {
        setQuickAnalysis(quickData.analysis);
      }
    } catch (err) {
      console.error('Failed to load academic report cards:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearBaselineScorecards = async () => {
    setIsPurgingBaseline(true);
    try {
      const res = await appFetch('/api/academic/purge', {
        method: 'DELETE',
        headers: { 'x-user-role': currentUser.role },
      });
      if (res.ok) {
        await loadData();
      }
    } catch (err) {
      console.error('Failed to clear baseline scorecards:', err);
    } finally {
      setIsPurgingBaseline(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDepartment, selectedClass]);

  // Client-side filtering & sorting
  const filteredCards = useMemo(() => {
    let result = [...reportCards];

    if (selectedTier !== 'All') {
      result = result.filter((c) => c.tier === selectedTier);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          (c.studentName || '').toLowerCase().includes(q) ||
          (c.admissionNo || '').toLowerCase().includes(q) ||
          (c.className || '').toLowerCase().includes(q)
      );
    }

    // Role-specific filtering for Teachers (assigned classes)
    if (isTeacher) {
      // Teachers can only view assigned class, e.g. Year 8 or Primary
      if (currentUser.scopeOfWork?.includes('YEAR')) {
        const matchedClass = currentUser.scopeOfWork.match(/YEAR\s*\d+/i)?.[0];
        if (matchedClass) {
          result = result.filter((c) => c.className.toUpperCase().includes(matchedClass.toUpperCase()));
        }
      }
    }

    result.sort((a, b) => {
      if (sortField === 'average') {
        return sortAsc ? a.averageScore - b.averageScore : b.averageScore - a.averageScore;
      }
      if (sortField === 'name') {
        return sortAsc
          ? a.studentName.localeCompare(b.studentName)
          : b.studentName.localeCompare(a.studentName);
      }
      if (sortField === 'tier') {
        const order = { RED: 0, BLUE: 1, GREEN: 2, PROGRESSING: 3 };
        return sortAsc
          ? (order[a.tier] || 0) - (order[b.tier] || 0)
          : (order[b.tier] || 0) - (order[a.tier] || 0);
      }
      return 0;
    });

    return result;
  }, [reportCards, selectedTier, searchQuery, sortField, sortAsc, isTeacher, currentUser]);

  const handleCardUpdated = (updated: StudentReportCard) => {
    setReportCards((prev) =>
      prev.map((c) => (c.studentId === updated.studentId ? updated : c))
    );
    loadData();
  };

  const handleOpenTraits = (card: StudentReportCard) => {
    setActiveSelectedCard(card);
    setIsTraitsModalOpen(true);
  };

  const handleOpenCard = (card: StudentReportCard) => {
    setActiveSelectedCard(card);
    setIsCardModalOpen(true);
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Admission No',
      'Student Name',
      'Class',
      'Department',
      'Average Score',
      'Insight Tier',
      'Tier Badge',
      'Core Failed Subjects',
      'Participates Verbally',
      'Exam Friction',
      'Creative Thinker',
      'Inattentive',
    ];

    const rows = filteredCards.map((c) => [
      c.admissionNo,
      `"${c.studentName}"`,
      c.className,
      c.department,
      c.averageScore,
      c.tier,
      `"${c.tierBadge}"`,
      `"${c.coreSubjectsFailed.join('; ')}"`,
      c.learnerTraits.participatesVerbally ? 'Yes' : 'No',
      c.learnerTraits.strugglesWithExamExecution ? 'Yes' : 'No',
      c.learnerTraits.creativeThinker ? 'Yes' : 'No',
      c.learnerTraits.inattentive ? 'Yes' : 'No',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encoded = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute(
      'download',
      `JuliTola_Learner_Insights_${selectedDepartment}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintA4Summary = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-slate-800 text-left font-sans max-w-7xl mx-auto">
      {/* 1. Header & Actions Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Session 2026/2027 · First Term Comprehensive Assessment
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              301 Enrolled Pupils
            </span>
            {isHOD && (
              <span className="text-xs px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-200 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>HOD Scope: {currentUser.department}</span>
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1 flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-slate-900" />
            <span>Student Results & Learner Insights Module</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl">
            Official termly continuous assessment and examination analytics powered by our Bulk Spreadsheet Importer, automated 3-tier behavioral segmentation (Red, Green, Blue), and Gemini 3.8 Flash pedagogical diagnostics.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setIsCohortAiModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Cohort AI Briefing</span>
          </button>

          {/* Bulk Student Report Card Importer Box - Restricted entirely to Admin, ED, Chairman, Proprietress */}
          {canIngestData && (
            <button
              type="button"
              onClick={() => setIsImporterOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <UploadCloud className="w-4 h-4 text-emerald-700" />
              <span>Bulk Spreadsheet Importer</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrintA4Summary}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Executive Summary (A4)</span>
          </button>
        </div>
      </div>

      {/* View Switcher: Individual Learner Cards vs. Subject Challenge Heatmaps */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveViewTab('cards')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeViewTab === 'cards'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-purple-700" />
          <span>Learner Report Cards & 3-Tier Roster</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveViewTab('subject-heatmaps')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeViewTab === 'subject-heatmaps'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Flame className="w-4 h-4 text-rose-500 fill-rose-400" />
          <span>Subject Challenge Heatmaps & Performance Tiers</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveViewTab('ca1-analysis')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeViewTab === 'ca1-analysis'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <span>1st CA Quick Analysis & Recommendations</span>
        </button>
      </div>

      {/* Baseline vs Real 1st CA Banner */}
      {quickAnalysis?.isBaselineSeedOnly && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Sample Baseline Scorecards Currently Loaded</p>
              <p className="text-amber-800 mt-0.5">
                These {quickAnalysis.totalEvaluated} scorecards are initial template records. Upload your students&apos; real <strong>1st CA</strong> spreadsheet via <strong>Bulk Spreadsheet Importer</strong> (or clear the sample scores now).
              </p>
            </div>
          </div>
          {canIngestData && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearBaselineScorecards}
                disabled={isPurgingBaseline}
                className="px-3 py-1.5 text-xs font-bold text-rose-800 bg-white hover:bg-rose-50 border border-rose-300 rounded-lg cursor-pointer disabled:opacity-50"
              >
                {isPurgingBaseline ? 'Clearing...' : 'Clear Sample Scorecards'}
              </button>
              <button
                type="button"
                onClick={() => setIsImporterOpen(true)}
                className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                Upload 1st CA Scores
              </button>
            </div>
          )}
        </div>
      )}

      {activeViewTab === 'subject-heatmaps' ? (
        <SubjectChallengeHeatmapModule
          initialDepartment={selectedDepartment}
          classNameFilter={selectedClass}
        />
      ) : activeViewTab === 'ca1-analysis' ? (
        <div className="space-y-5">
          {quickAnalysis ? (
            <>
              {/* Quick KPI Overview */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Mode</div>
                  <div className="text-lg font-extrabold text-indigo-700 mt-1">
                    {quickAnalysis.assessmentMode === 'CA1_ONLY' ? `1st CA (/${quickAnalysis.ca1MaxScore})` : 'Term Total'}
                  </div>
                  <div className="text-[11px] text-slate-500">{quickAnalysis.totalEvaluated} learners</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">School Average</div>
                  <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{quickAnalysis.schoolAverage}%</div>
                  <div className="text-[11px] text-slate-500">Normalized to 100%</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Pass Rate (&gt;=50%)</div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">{quickAnalysis.passRate}%</div>
                  <div className="text-[11px] text-slate-500">Non-intervention cohort</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Excellence (&gt;=80%)</div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">{quickAnalysis.excellenceCount}</div>
                  <div className="text-[11px] text-slate-500">{quickAnalysis.excellenceRate}% of cohort</div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold uppercase text-slate-500">At-Risk (&lt;50%)</div>
                  <div className="text-2xl font-extrabold font-mono text-rose-700 mt-1">{quickAnalysis.atRiskCount}</div>
                  <div className="text-[11px] text-rose-600">{quickAnalysis.mathFailuresCount} Math · {quickAnalysis.englishFailuresCount} Eng</div>
                </div>
              </div>

              {/* Actionable Executive Recommendations */}
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-sm font-extrabold text-indigo-950 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    <span>Executive Academic Recommendations</span>
                  </h2>
                  {canIngestData && (
                    <button
                      type="button"
                      onClick={() => setIsImporterOpen(true)}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer flex items-center gap-1.5"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Upload New 1st CA Batch</span>
                    </button>
                  )}
                </div>
                <ul className="space-y-2 text-xs text-slate-800 list-disc pl-5">
                  {(quickAnalysis.recommendations || []).map((rec: string, i: number) => (
                    <li key={i} className="leading-relaxed">{rec}</li>
                  ))}
                </ul>
              </div>

              {/* Class Breakdown & Subject Bottlenecks */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Class Performance Ranking (Weakest First)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2">Class</th>
                          <th className="py-2 text-right">Learners</th>
                          <th className="py-2 text-right">Avg %</th>
                          <th className="py-2 text-right">Pass Rate</th>
                          <th className="py-2 text-right">At-Risk</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(quickAnalysis.classBreakdown || []).map((cls: any) => (
                          <tr key={cls.className}>
                            <td className="py-2 font-bold text-slate-900">{cls.className}</td>
                            <td className="py-2 text-right font-mono">{cls.totalStudents}</td>
                            <td className="py-2 text-right font-mono font-bold">{cls.averageScore}%</td>
                            <td className="py-2 text-right font-mono">{cls.passRate}%</td>
                            <td className="py-2 text-right font-mono text-rose-700 font-bold">{cls.atRiskCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Top Bottleneck Subjects (Highest Sub-50% Rate)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2">Subject</th>
                          <th className="py-2 text-right">Avg %</th>
                          <th className="py-2 text-right">Struggling</th>
                          <th className="py-2 text-right">Failure %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(quickAnalysis.bottleneckSubjects || []).map((subj: any) => (
                          <tr key={subj.subjectName}>
                            <td className="py-2 font-bold text-slate-900">{subj.subjectName}</td>
                            <td className="py-2 text-right font-mono">{subj.averageScore}%</td>
                            <td className="py-2 text-right font-mono">{subj.lowFlyersCount} / {subj.totalLearners}</td>
                            <td className="py-2 text-right font-mono text-rose-700 font-bold">{subj.lowFlyersPercentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Priority Remedial Students */}
              {Array.isArray(quickAnalysis.priorityInterventions) && quickAnalysis.priorityInterventions.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
                    Priority Students for Immediate 1st CA Remedial Follow-Up
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {quickAnalysis.priorityInterventions.map((st: any) => (
                      <div key={st.studentId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{st.studentName}</span>
                          <span className="text-slate-500 ml-2">({st.className} · {st.admissionNo})</span>
                          <div className="text-[11px] text-rose-700 mt-0.5">
                            Failed: {st.failedSubjects.join(', ') || st.tierReason}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 font-mono font-bold self-start sm:self-auto">
                          {st.averageScore}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Loading 1st CA diagnostics...
            </div>
          )}
        </div>
      ) : (
        <>
          {/* HOD Read-Only Department Notice */}
      {isHOD && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 flex items-start gap-3 shadow-2xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-amber-900">
              Department Read-Only Insights · {currentUser.department}
            </span>
            <p className="text-amber-800/90 leading-relaxed">
              HOD accounts maintain read-only access to their department's student rosters and AI performance insights. Bulk report card spreadsheet ingestion (.xlsx / .csv), cohort advancement routines, and master database modifications are restricted strictly to Executive Authority. All file synchronization requests must be routed through the <strong>Admin (Ms. Damilola Sikirullahi)</strong> or <strong>Executive Director (Oluwaseun Bamidele)</strong> accounts.
            </p>
          </div>
        </div>
      )}

      {/* 2. Automated Learning Insight Tiers (Stat Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tier 1: Red Tier (Weak Learners) */}
        <div
          onClick={() => setSelectedTier(selectedTier === 'RED' ? 'All' : 'RED')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            selectedTier === 'RED'
              ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-400/30'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
              Red Tier · Weak Learners
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
              Immediate Intervention
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-rose-900">
              {summary.redCount}
            </span>
            <span className="text-xs font-semibold text-rose-700 font-mono">
              ({summary.redPercentage}%)
            </span>
          </div>

          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Flagged if any subject 'FINAL SCORE' drops below 50, OR if they fail core tracking baseline subjects (MATHEMATICS or ENGLISH LANGUAGE), even with passing overall average.
          </p>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-rose-800 font-medium">
            <span>Core Maths Fails: {summary.mathFailuresCount}</span>
            <span>English Fails: {summary.englishFailuresCount}</span>
          </div>
        </div>

        {/* Tier 2: Green Tier (Strong Learners) */}
        <div
          onClick={() => setSelectedTier(selectedTier === 'GREEN' ? 'All' : 'GREEN')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            selectedTier === 'GREEN'
              ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/30'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Green Tier · Strong Learners
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Excellence Track
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-emerald-900">
              {summary.greenCount}
            </span>
            <span className="text-xs font-semibold text-emerald-700 font-mono">
              ({summary.greenPercentage}%)
            </span>
          </div>

          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Distinction baseline maintained at 80-100% average (A1 Tier) with zero failed subjects. Candidates for academic honors roll and national Olympiads.
          </p>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-800 font-medium">
            <span>Honors Baseline: 80%+</span>
            <span>Zero Failures</span>
          </div>
        </div>

        {/* Tier 3: Blue Tier (High-Potential / Idea Learners) */}
        <div
          onClick={() => setSelectedTier(selectedTier === 'BLUE' ? 'All' : 'BLUE')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            selectedTier === 'BLUE'
              ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-400/30'
              : 'bg-white border-slate-200 hover:border-sky-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Blue Tier · Idea Learners
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-800">
              High-Potential Track
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-sky-900">
              {summary.blueCount}
            </span>
            <span className="text-xs font-semibold text-sky-700 font-mono">
              ({summary.bluePercentage}%)
            </span>
          </div>

          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Strong scores/comments in creative/verbal subjects (Business Studies, Cultural Art) but exhibiting execution gaps or test anxiety in calculation modules.
          </p>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-sky-800 font-medium">
            <span>Oral/Art Strength</span>
            <span>Calculation Gap</span>
          </div>
        </div>

        {/* School-Wide Metric Overview */}
        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Institutional Baseline
            </span>
            <span className="text-xs font-mono text-slate-400">
              Total {summary.totalEvaluated}
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
              {summary.averageSchoolScore}%
            </span>
            <span className="text-xs text-slate-500 font-semibold">School Average</span>
          </div>

          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex mt-2">
            <div
              style={{ width: `${summary.greenPercentage}%` }}
              className="bg-emerald-500 h-full"
              title="Green Tier"
            />
            <div
              style={{ width: `${summary.bluePercentage}%` }}
              className="bg-sky-500 h-full"
              title="Blue Tier"
            />
            <div
              style={{ width: `${summary.progressingPercentage}%` }}
              className="bg-slate-400 h-full"
              title="Progressing"
            />
            <div
              style={{ width: `${summary.redPercentage}%` }}
              className="bg-rose-500 h-full"
              title="Red Tier"
            />
          </div>

          <div className="pt-2 flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Excellence</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" /> High Potential</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Intervention</span>
          </div>
        </div>
      </div>

      {/* 3. Filters & Department Scope Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search student name, admission number, or class..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-slate-900 focus:bg-white text-slate-900 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs"
              >
                Clear
              </button>
            )}
          </div>

          {/* Department & Class Selectors */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Department Dropdown */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Dept:</span>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                disabled={isHOD && currentUser.department !== undefined && selectedDepartment === currentUser.department && !isExecutive}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-1 focus:ring-slate-900 cursor-pointer disabled:opacity-75"
              >
                <option value="All">All Departments (Whole School)</option>
                <option value="Primary School">Primary School</option>
                <option value="Secondary School">Secondary School</option>
                <option value="Science Department">Science Department</option>
                <option value="Humanities Department">Humanities Department</option>
                <option value="Business Studies">Business Studies</option>
                <option value="Entrepreneurship & Tech">Entrepreneurship & Tech</option>
              </select>
            </div>

            {/* Class Dropdown */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Class:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium focus:ring-1 focus:ring-slate-900 cursor-pointer"
              >
                <option value="All">All Classes (Year 1 - Year 12)</option>
                <option value="PRE-NURSERY">PRE-NURSERY</option>
                <option value="NURSERY">NURSERY</option>
                <option value="PRE-SCHOOL">PRE-SCHOOL</option>
                <option value="YEAR 1">YEAR 1</option>
                <option value="YEAR 2">YEAR 2</option>
                <option value="YEAR 3">YEAR 3</option>
                <option value="YEAR 4">YEAR 4</option>
                <option value="YEAR 5">YEAR 5</option>
                <option value="YEAR 6">YEAR 6</option>
                <option value="YEAR 7">YEAR 7</option>
                <option value="YEAR 8">YEAR 8</option>
                <option value="YEAR 9">YEAR 9</option>
                <option value="YEAR 10">YEAR 10</option>
                <option value="YEAR 11">YEAR 11</option>
                <option value="YEAR 12">YEAR 12 (Graduating Cohort)</option>
              </select>
            </div>

            {/* Tier Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'RED', 'BLUE', 'GREEN'] as const).map((tier) => (
                <button
                  key={tier}
                  onClick={() => setSelectedTier(tier)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    selectedTier === tier
                      ? tier === 'RED'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : tier === 'BLUE'
                        ? 'bg-sky-600 text-white shadow-2xs'
                        : tier === 'GREEN'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier === 'All' ? 'All Tiers' : tier === 'RED' ? 'Red' : tier === 'BLUE' ? 'Blue' : 'Green'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. High-Density Master Results Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="font-bold text-slate-800">
            Showing {filteredCards.length} of {reportCards.length} Learner Insight Cards
          </div>
          <div className="flex items-center gap-3 text-slate-500">
            <span>Sort by:</span>
            <button
              onClick={() => {
                if (sortField === 'average') setSortAsc(!sortAsc);
                else { setSortField('average'); setSortAsc(false); }
              }}
              className={`hover:text-slate-900 font-medium cursor-pointer ${sortField === 'average' ? 'text-slate-900 font-bold' : ''}`}
            >
              Average {sortField === 'average' && (sortAsc ? '↑' : '↓')}
            </button>
            <button
              onClick={() => {
                if (sortField === 'tier') setSortAsc(!sortAsc);
                else { setSortField('tier'); setSortAsc(false); }
              }}
              className={`hover:text-slate-900 font-medium cursor-pointer ${sortField === 'tier' ? 'text-slate-900 font-bold' : ''}`}
            >
              Tier {sortField === 'tier' && (sortAsc ? '↑' : '↓')}
            </button>
            <button
              onClick={() => {
                if (sortField === 'name') setSortAsc(!sortAsc);
                else { setSortField('name'); setSortAsc(true); }
              }}
              className={`hover:text-slate-900 font-medium cursor-pointer ${sortField === 'name' ? 'text-slate-900 font-bold' : ''}`}
            >
              Name {sortField === 'name' && (sortAsc ? '↑' : '↓')}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-slate-400" />
            <div className="text-xs">Loading learner records and continuous assessments...</div>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
            <div className="text-sm font-bold text-slate-800">No matching learners found</div>
            <div className="text-xs text-slate-400">
              Try adjusting your search criteria, department filter, or import new report card spreadsheets.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-3 px-4">STUDENT & ADMISSION NO</th>
                  <th className="py-3 px-3">CLASS & DEPT</th>
                  <th className="py-3 px-3 text-right">AVG FINAL SCORE</th>
                  <th className="py-3 px-3">INSIGHT TIER & BADGE</th>
                  <th className="py-3 px-3">CORE BASELINE FLAGS</th>
                  <th className="py-3 px-3">BEHAVIORAL TRAITS (CHECKLIST)</th>
                  <th className="py-3 px-4 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCards.map((card) => (
                  <tr
                    key={card.id}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      card.tier === 'RED'
                        ? 'bg-rose-50/20'
                        : card.tier === 'BLUE'
                        ? 'bg-sky-50/20'
                        : ''
                    }`}
                  >
                    {/* Student Name */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {card.studentName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {card.admissionNo}
                      </div>
                    </td>

                    {/* Class & Department */}
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">
                        {card.className}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {card.department}
                      </div>
                    </td>

                    {/* Final Average */}
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={`text-sm font-bold ${
                          card.averageScore >= 80
                            ? 'text-emerald-700'
                            : card.averageScore < 50
                            ? 'text-rose-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {card.averageScore}%
                      </span>
                      <div className="text-[10px] text-slate-400 font-sans">
                        {card.subjects.length} subjects
                      </div>
                    </td>

                    {/* Insight Tier */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            card.tier === 'RED'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : card.tier === 'GREEN'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : card.tier === 'BLUE'
                              ? 'bg-sky-100 text-sky-800 border border-sky-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {card.tierBadge}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 mt-0.5 truncate max-w-xs" title={card.tierReason}>
                        {card.tierReason}
                      </div>
                    </td>

                    {/* Core Baseline Flags */}
                    <td className="py-3 px-3">
                      {card.coreSubjectsFailed.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {card.coreSubjectsFailed.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold"
                            >
                              ⚠ {s} &lt;50%
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-medium">
                          ✓ Core Baseline Passing
                        </span>
                      )}
                    </td>

                    {/* Behavioral Traits Summary */}
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        {card.learnerTraits.participatesVerbally && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                            Verbal
                          </span>
                        )}
                        {card.learnerTraits.strugglesWithExamExecution && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                            Exam Friction
                          </span>
                        )}
                        {card.learnerTraits.creativeThinker && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                            Creative
                          </span>
                        )}
                        {card.learnerTraits.inattentive && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                            Inattentive
                          </span>
                        )}
                        {!card.learnerTraits.participatesVerbally &&
                          !card.learnerTraits.strugglesWithExamExecution &&
                          !card.learnerTraits.creativeThinker &&
                          !card.learnerTraits.inattentive && (
                            <span className="text-slate-400 italic">None logged</span>
                          )}
                      </div>
                    </td>

                    {/* Action Buttons */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenTraits(card)}
                          title="Log Behavioral Traits (learner_traits)"
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenCard(card)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer shadow-2xs flex items-center gap-1"
                        >
                          <span>Report Card</span>
                          <ChevronRight className="w-3 h-3 text-slate-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </>
      )}

      {/* Shared Modals */}
      {canIngestData && (
        <BulkReportCardImportModal
          isOpen={isImporterOpen}
          onClose={() => setIsImporterOpen(false)}
          onImportSuccess={() => loadData()}
        />
      )}

      <LearnerTraitsModal
        isOpen={isTraitsModalOpen}
        onClose={() => setIsTraitsModalOpen(false)}
        reportCard={activeSelectedCard}
        onSaved={handleCardUpdated}
        currentUserRole={currentUser.role}
        currentUserName={currentUser.name}
      />

      <StudentReportCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        reportCard={activeSelectedCard}
        onCardUpdated={handleCardUpdated}
        canEditScores={isExecutive || isHOD || isTeacher}
      />

      <CohortAiSummaryModal
        isOpen={isCohortAiModalOpen}
        onClose={() => setIsCohortAiModalOpen(false)}
        summary={summary}
        selectedDepartment={selectedDepartment}
        selectedClass={selectedClass}
      />
    </div>
  );
};
