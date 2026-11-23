import React, { useState, useRef } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  Sparkles,
  ArrowRight,
  Database,
  Check,
  RefreshCw,
  Eye,
  Layers,
  CheckCheck,
} from 'lucide-react';
import { StudentReportCard } from '../../types';
import { appFetch } from '../../utils/apiResolution';

interface BulkReportCardImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (importedCount: number) => void;
}

export const BulkReportCardImportModal: React.FC<BulkReportCardImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const { currentUser, canExecuteDataIngestion } = useSchool();
  const [dragActive, setDragActive] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [parsedData, setParsedData] = useState<{
    fileName: string;
    assessmentMode?: 'CA1_ONLY' | 'FULL_TERM';
    ca1MaxScore?: number;
    totalCardsSeparated: number;
    totalSubjectRowsParsed: number;
    matchedStudentsCount: number;
    unmatchedStudentsCount: number;
    matchedNamesPreview: Array<{ original: string; normalized: string; studentId?: string; className: string }>;
    reportCards: StudentReportCard[];
    quickAnalysis?: {
      schoolAverage: number;
      passRate: number;
      excellenceCount: number;
      atRiskCount: number;
      recommendations: string[];
      bottleneckSubjects: Array<{ subjectName: string; averageScore: number; lowFlyersPercentage: number }>;
    };
    warnings: string[];
    errors: string[];
  } | null>(null);

  const [assessmentMode, setAssessmentMode] = useState<'AUTO' | 'CA1_ONLY' | 'FULL_TERM'>('CA1_ONLY');
  const [ca1MaxScore, setCa1MaxScore] = useState<number>(20);
  const [selectedTerm, setSelectedTerm] = useState<string>('First Term');
  const [replaceBaselineCards, setReplaceBaselineCards] = useState<boolean>(true);
  const [selectedPreviewCardId, setSelectedPreviewCardId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen || !canExecuteDataIngestion) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    setIsParsing(true);
    setParsedData(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('session', '2026/2027');
      formData.append('term', selectedTerm);
      formData.append('assessmentMode', assessmentMode);
      formData.append('ca1MaxScore', String(ca1MaxScore));

      const res = await appFetch('/api/academic/parse-upload', {
        method: 'POST',
        headers: { 'x-user-role': currentUser.role },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.errors?.[0] || 'Failed to parse file.');
      }

      setParsedData(data);
      if (data.reportCards?.length > 0) {
        setSelectedPreviewCardId(data.reportCards[0].id);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'File parsing error occurred.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDownloadTemplate = () => {
    const link = document.createElement('a');
    link.href = '/api/academic/export-template';
    link.setAttribute('download', 'JTOS_Official_Report_Card_Template_2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 1-Click Load Sample Multi-Student Batch
  const handleLoadSampleBatch = async () => {
    setIsParsing(true);
    setParsedData(null);
    setErrorMessage(null);

    try {
      // Fetch official template which already has real multi-student cards including MOHAMMED .O. ZAYD & ABU-SAEED AHMAD ADVIZE
      const templateRes = await appFetch('/api/academic/export-template');
      const csvBlob = await templateRes.blob();
      const sampleFile = new File([csvBlob], 'Official_Multi_Student_Report_Cards_Sample.csv', {
        type: 'text/csv',
      });
      await handleFileUpload(sampleFile);
    } catch (err: any) {
      setErrorMessage('Error loading sample batch: ' + err.message);
      setIsParsing(false);
    }
  };

  const handleCommitImport = async () => {
    if (!parsedData || !parsedData.reportCards || parsedData.reportCards.length === 0) return;

    setIsCommitting(true);
    setErrorMessage(null);
    try {
      const res = await appFetch('/api/academic/import-cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
        },
        body: JSON.stringify({
          cards: parsedData.reportCards,
          replaceExisting: replaceBaselineCards,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to commit report cards to database.');
      }

      onImportSuccess(parsedData.reportCards.length);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving report cards.');
    } finally {
      setIsCommitting(false);
    }
  };

  const selectedCard = parsedData?.reportCards.find((c) => c.id === selectedPreviewCardId) || parsedData?.reportCards[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Official Report Card Importer
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                Multi-Student Batch Engine
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Bulk Spreadsheet Importer & Name Normalizer
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs font-semibold text-rose-800">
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
          {/* Official Anchors Guideline Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Supports 1st CA Broadsheets, Flat Row Tables & Full Term Cards:</span>
              </div>
              <p className="text-xs text-slate-600 font-mono text-[11px] leading-relaxed">
                Wide Broadsheet (NAME · CLASS · SUBJECT COLUMNS...) OR Flat Rows (NAME · CLASS · SUBJECTS · 1ST CA · 2ND CA · EXAM)
              </p>
              <p className="text-[11px] text-slate-500">
                1st CA scores are automatically normalized to 100% against your chosen max mark so tiering and subject bottleneck diagnostics stay accurate.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
                <span>Download CSV Template</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSampleBatch}
                disabled={isParsing}
                className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Load Sample Batch</span>
              </button>
            </div>
          </div>

          {/* 1st CA & Assessment Configuration Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-indigo-50/60 border border-indigo-200/80 rounded-xl p-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Assessment Mode</label>
              <select
                value={assessmentMode}
                onChange={(e) => setAssessmentMode(e.target.value as 'AUTO' | 'CA1_ONLY' | 'FULL_TERM')}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="CA1_ONLY">1st CA Only (Auto-Normalize to %)</option>
                <option value="AUTO">Auto-Detect (1st CA or Full Term)</option>
                <option value="FULL_TERM">Full Term (1st CA + 2nd CA + Exam)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">1st CA Max Score</label>
              <select
                value={ca1MaxScore}
                onChange={(e) => setCa1MaxScore(Number(e.target.value))}
                disabled={assessmentMode === 'FULL_TERM'}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 disabled:opacity-50"
              >
                <option value={20}>Out of 20 (Standard)</option>
                <option value={30}>Out of 30</option>
                <option value={40}>Out of 40</option>
                <option value={50}>Out of 50</option>
                <option value={100}>Out of 100 (Already %)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Academic Term</label>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="First Term">First Term (2026/2027)</option>
                <option value="Second Term">Second Term (2026/2027)</option>
                <option value="Third Term">Third Term (2026/2027)</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceBaselineCards}
                  onChange={(e) => setReplaceBaselineCards(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Replace sample cards on import</span>
              </label>
            </div>
          </div>

          {/* Upload Dropzone */}
          {!parsedData && (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
                dragActive
                  ? 'border-blue-500 bg-blue-50/50'
                  : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="max-w-md mx-auto space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shadow-2xs">
                  {isParsing ? (
                    <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                  ) : (
                    <UploadCloud className="w-7 h-7" />
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {isParsing ? 'Processing and Normalizing Cards...' : 'Upload Official Termly Report Cards Spreadsheet'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Drag and drop your Excel (.xlsx, .xls) or CSV file here, or click to browse.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-center gap-3 text-[11px] text-slate-400">
                  <span>Excel Workbooks</span>
                  <span>·</span>
                  <span>Multi-card CSV</span>
                  <span>·</span>
                  <span>Grid Text Exports</span>
                </div>
              </div>
            </div>
          )}

          {/* Parsed Results Overview */}
          {parsedData && (
            <div className="space-y-6">
              {/* Parse Stat Strips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Cards Separated
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {parsedData.totalCardsSeparated}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Individual student files
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Subject Rows
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-0.5">
                    {parsedData.totalSubjectRowsParsed}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Normalized scores extracted
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Roster Matched
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                    {parsedData.matchedStudentsCount}
                  </div>
                  <div className="text-[11px] text-emerald-600 mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Linked to 301 students</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    New / Unmatched
                  </div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-700 mt-0.5">
                    {parsedData.unmatchedStudentsCount}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Will register as intake
                  </div>
                </div>
              </div>

              {parsedData.quickAnalysis && (
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      Instant {parsedData.assessmentMode === 'CA1_ONLY' ? `1st CA (/${parsedData.ca1MaxScore})` : 'Term'} Analysis & Recommendations
                    </span>
                    <div className="flex items-center gap-3 text-xs font-bold">
                      <span className="text-slate-800">Avg: {parsedData.quickAnalysis.schoolAverage}%</span>
                      <span className="text-emerald-700">Pass: {parsedData.quickAnalysis.passRate}%</span>
                      <span className="text-rose-700">At-Risk: {parsedData.quickAnalysis.atRiskCount}</span>
                    </div>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                    {parsedData.quickAnalysis.recommendations.slice(0, 4).map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Name Normalization Preview */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Name Normalization & Roster Resolution Preview:
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {parsedData.matchedNamesPreview.length} sample entries mapped
                  </span>
                </div>
                <div className="divide-y divide-slate-100 text-xs max-h-36 overflow-y-auto">
                  {parsedData.matchedNamesPreview.map((item, idx) => (
                    <div key={idx} className="px-4 py-2 flex items-center justify-between hover:bg-slate-50">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-slate-500 text-[11px]">{idx + 1}.</span>
                        <div>
                          <span className="font-semibold text-slate-900">{item.original}</span>
                          <span className="text-[11px] text-slate-400 ml-2">({item.className})</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-slate-400 font-mono">→ Normalized:</span>
                        <span className="font-semibold text-emerald-700">{item.normalized}</span>
                        {item.studentId && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                            Linked
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Card Inspector */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-900">
                      Inspect Separated Student Cards:
                    </span>
                  </div>

                  {/* Horizontal Student Card Selector */}
                  <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
                    {parsedData.reportCards.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedPreviewCardId(c.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                          selectedCard?.id === c.id
                            ? 'bg-slate-900 text-white font-semibold'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {c.studentName.split(' ')[0]} ({c.className})
                      </button>
                    ))}
                  </div>
                </div>

                {selectedCard && (
                  <div className="p-4 space-y-4">
                    {/* Student Card Summary Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-200/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">
                            {selectedCard.studentName}
                          </h4>
                          <span className="text-xs font-mono text-slate-500">
                            {selectedCard.admissionNo}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {selectedCard.className} · {selectedCard.department} · {selectedCard.term} ({selectedCard.academicSession})
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="text-right">
                          <div className="text-[11px] text-slate-500 uppercase">Average Score</div>
                          <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                            {selectedCard.averageScore}%
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded text-xs font-bold ${
                            selectedCard.tier === 'RED'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : selectedCard.tier === 'GREEN'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : selectedCard.tier === 'BLUE'
                              ? 'bg-sky-100 text-sky-800 border border-sky-300'
                              : 'bg-slate-100 text-slate-800 border border-slate-300'
                          }`}
                        >
                          {selectedCard.tierBadge}
                        </span>
                      </div>
                    </div>

                    {/* Official Subjects Grid */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                            <th className="py-2 px-3">SUBJECT</th>
                            <th className="py-2 px-2 text-right">1ST CA</th>
                            <th className="py-2 px-2 text-right">2ND CA</th>
                            <th className="py-2 px-2 text-right">EXAM</th>
                            <th className="py-2 px-2 text-right">TERM TOTAL</th>
                            <th className="py-2 px-2 text-right">FINAL</th>
                            <th className="py-2 px-2 text-center">GRADE</th>
                            <th className="py-2 px-3">COMMENT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                          {selectedCard.subjects.map((s, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/80">
                              <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                                {s.subjectName}
                              </td>
                              <td className="py-2 px-2 text-right tabular-nums">{s.ca1}</td>
                              <td className="py-2 px-2 text-right tabular-nums">{s.ca2}</td>
                              <td className="py-2 px-2 text-right tabular-nums">{s.currentExam}</td>
                              <td className="py-2 px-2 text-right tabular-nums font-semibold">
                                {s.currentTermTotal}
                              </td>
                              <td
                                className={`py-2 px-2 text-right tabular-nums font-bold ${
                                  s.finalScore < 50
                                    ? 'text-rose-600'
                                    : s.finalScore >= 80
                                    ? 'text-emerald-700'
                                    : 'text-slate-900'
                                }`}
                              >
                                {s.finalScore}%
                              </td>
                              <td className="py-2 px-2 text-center">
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
                              <td className="py-2 px-3 font-sans text-slate-600 text-[11px] truncate max-w-xs">
                                {s.comment}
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
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/80">
          <div>
            {parsedData && (
              <button
                type="button"
                onClick={() => setParsedData(null)}
                className="text-xs text-slate-600 hover:text-slate-900 underline font-medium cursor-pointer"
              >
                Upload a different file
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {parsedData && (
              <button
                type="button"
                disabled={isCommitting}
                onClick={handleCommitImport}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isCommitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Committing to Database...</span>
                  </>
                ) : (
                  <>
                    <CheckCheck className="w-4 h-4 text-emerald-400" />
                    <span>Confirm & Import {parsedData.reportCards.length} Report Cards</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
