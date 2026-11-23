import React, { useState, useRef } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  ParsedDocumentResult,
  DocumentSourceWorkflow,
  SupportedDocumentFormat,
  ExtractedAlertItem,
} from '../../types';
import { appFetch } from '../../utils/apiResolution';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  X,
  Search,
  Copy,
  Check,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Calendar,
  User,
  Building,
  TrendingUp,
  Award,
  Layers,
  Eye,
  Info,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface DocumentParserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentParserModal: React.FC<DocumentParserModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentUser,
    saveParsedDocumentData,
    setActiveTab,
    setSelectedReportId,
    setSelectedIssueId,
  } = useSchool();

  const [selectedWorkflow, setSelectedWorkflow] = useState<DocumentSourceWorkflow>('AUTO_DETECT');
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('Uploading file binary...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Verification stage
  const [parsedResult, setParsedResult] = useState<ParsedDocumentResult | null>(null);
  const [activeRightTab, setActiveRightTab] = useState<'report' | 'attendance' | 'alerts' | 'improvements' | 'structured'>('report');
  const [rawTextSearch, setRawTextSearch] = useState('');
  const [copiedRawText, setCopiedRawText] = useState(false);
  const [copiedStructuredJson, setCopiedStructuredJson] = useState(false);

  // Editable fields in verification view
  const [editableReport, setEditableReport] = useState<any>(null);
  const [editableAttendance, setEditableAttendance] = useState<any>(null);
  const [editableAlerts, setEditableAlerts] = useState<ExtractedAlertItem[]>([]);

  // Post-save state
  const [saveSuccess, setSaveSuccess] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleReset = () => {
    setParsedResult(null);
    setEditableReport(null);
    setEditableAttendance(null);
    setEditableAlerts([]);
    setErrorMessage(null);
    setSaveSuccess(null);
    setIsLoading(false);
  };

  const processFile = async (file: File) => {
    setErrorMessage(null);
    setSaveSuccess(null);

    const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';

    if (ext !== 'pdf' && ext !== 'docx' && ext !== 'xlsx') {
      setErrorMessage(`Unsupported format ".${ext}". Please upload a .pdf, .docx, or .xlsx file.`);
      return;
    }

    setIsLoading(true);
    setLoadingStep('Uploading and reading document binary...');

    try {
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
      });
      reader.readAsDataURL(file);
      const fileBase64 = await base64Promise;

      setLoadingStep('Extracting report details with Gemini AI engine...');

      const response = await appFetch('/api/reports/parse-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64,
          fileName: file.name,
          fileType: ext,
          sourceWorkflow: selectedWorkflow,
          uploaderName: currentUser.name,
          uploaderRole: currentUser.role,
          uploaderDepartment: currentUser.department,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      let data: any = null;
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          !response.ok
            ? `Server error (${response.status}): ${text.slice(0, 150)}`
            : 'Server returned unexpected non-JSON response.'
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to parse document.');
      }

      const result: ParsedDocumentResult = data.result;
      setParsedResult(result);
      setEditableReport(result.narrativeReport ? { ...result.narrativeReport } : null);
      setEditableAttendance(result.attendanceRecord ? { ...result.attendanceRecord } : null);
      setEditableAlerts(result.operationalAlerts ? [...result.operationalAlerts] : []);
    } catch (err: any) {
      console.error('Document parsing error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred during document parsing.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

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
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleLoadSample = async (type: 'hos-pdf' | 'primary-docx' | 'staff-xlsx') => {
    setErrorMessage(null);
    setSaveSuccess(null);
    setIsLoading(true);
    setLoadingStep(
      type === 'hos-pdf'
        ? 'Extracting HOS Weekly Governance Report (.PDF)...'
        : type === 'primary-docx'
        ? 'Extracting Head of Primary Academic Report (.DOCX)...'
        : 'Extracting Staff Operational Ledger & Logs (.XLSX)...'
    );

    try {
      const res = await appFetch(`/api/reports/sample-document/${type}`);
      const contentType = res.headers.get('content-type') || '';
      let data: any = null;
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(
          !res.ok
            ? `Server error (${res.status}): ${text.slice(0, 150)}`
            : 'Server returned unexpected non-JSON response.'
        );
      }
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load sample document.');
      }
      const result: ParsedDocumentResult = data.sample.result;
      setParsedResult(result);
      setEditableReport(result.narrativeReport ? { ...result.narrativeReport } : null);
      setEditableAttendance(result.attendanceRecord ? { ...result.attendanceRecord } : null);
      setEditableAlerts(result.operationalAlerts ? [...result.operationalAlerts] : []);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load realistic sample document.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyRawText = () => {
    if (parsedResult?.rawExtractedText) {
      navigator.clipboard.writeText(parsedResult.rawExtractedText);
      setCopiedRawText(true);
      setTimeout(() => setCopiedRawText(false), 2000);
    }
  };

  const handleFinalizeSave = () => {
    if (!parsedResult) return;

    const payloadToSave: ParsedDocumentResult = {
      ...parsedResult,
      narrativeReport: editableReport,
      attendanceRecord: editableAttendance,
      operationalAlerts: editableAlerts,
    };

    const res = saveParsedDocumentData(payloadToSave);
    setSaveSuccess(res.savedSummary);
  };

  const getWorkflowBadge = (wf: DocumentSourceWorkflow) => {
    switch (wf) {
      case 'HOS':
        return {
          label: 'Head of School (HOS) · Executive Governance',
          color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: ShieldCheck,
          ext: '.PDF',
        };
      case 'HEAD_PRIMARY':
        return {
          label: 'Head of Primary · Sectional & Academic',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: FileText,
          ext: '.DOCX',
        };
      case 'STAFF_SPREADSHEET':
        return {
          label: 'Staff Member · Tabular Logs & Register',
          color: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: FileSpreadsheet,
          ext: '.XLSX',
        };
      default:
        return {
          label: 'Auto-Detect Workflow',
          color: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: Sparkles,
          ext: '.PDF / .DOCX / .XLSX',
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-left">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white flex items-center justify-center shadow-sm shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Multi-Format Document Parser & Uploader
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 rounded">
                  Gemini AI Ingestion
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload official <strong>.pdf</strong>, <strong>.docx</strong>, or <strong>.xlsx</strong> operational files with automatic category mapping & live verification.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Modal"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Post-Save Success Celebration View */}
          {saveSuccess ? (
            <div className="py-8 px-6 text-center max-w-2xl mx-auto space-y-5 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs border-2 border-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Document Successfully Synchronized!
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  All extracted narrative summaries, verified attendance figures, and operational alerts from{' '}
                  <strong className="text-slate-900">{parsedResult?.fileName}</strong> have been finalized and committed to live platform records.
                </p>
              </div>

              {/* Sync Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left pt-2">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">Report Code</div>
                  <div className="text-sm font-bold text-slate-900 mt-1 truncate">
                    {saveSuccess.reportCode || 'Synced'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">Attendance</div>
                  <div className="text-sm font-bold text-emerald-600 mt-1">
                    {saveSuccess.attendanceUpdated ? 'Updated Live' : 'Recorded'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">Alerts Logged</div>
                  <div className="text-sm font-bold text-amber-600 mt-1">
                    {saveSuccess.alertsCount} Alert(s)
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">Improvements</div>
                  <div className="text-sm font-bold text-indigo-600 mt-1">
                    {saveSuccess.improvementsCount} Action(s)
                  </div>
                </div>
              </div>

              {/* Navigation Action Buttons */}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => {
                    onClose();
                    setActiveTab('hod-reports');
                    if (saveSuccess.reportCode) setSelectedReportId(`rep-${saveSuccess.reportCode}`);
                  }}
                  className="px-4 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4" />
                  <span>View in Reports Center</span>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    setActiveTab('issues');
                  }}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>View Operational Alerts</span>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    setActiveTab('attendance');
                  }}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span>View Attendance</span>
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                >
                  + Upload Another File
                </button>
              </div>
            </div>
          ) : isLoading ? (
            /* Loading State ("Extracting report details...") */
            <div className="py-16 px-6 text-center max-w-md mx-auto space-y-6">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-2xl bg-indigo-500/15 animate-ping" />
                <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg relative">
                  <Sparkles className="w-8 h-8 animate-pulse text-amber-300" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Extracting report details...
                </h3>
                <p className="text-xs text-indigo-700 font-semibold">{loadingStep}</p>
                <p className="text-xs text-slate-400">
                  Gemini is parsing document narratives, attendance records, metric updates, and operational alerts.
                </p>
              </div>
              <div className="w-48 h-1.5 bg-slate-100 rounded-full mx-auto overflow-hidden">
                <div className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-500 rounded-full animate-progress" />
              </div>
            </div>
          ) : !parsedResult ? (
            /* Upload Screen & Source Workflow Selection */
            <div className="space-y-6">
              {/* Error Alert */}
              {errorMessage && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Extraction Warning: </span>
                    {errorMessage}
                  </div>
                </div>
              )}

              {/* Source Workflow Picker */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Designated Handling Workflow:</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkflow('HOS')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedWorkflow === 'HOS'
                        ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 text-indigo-800 rounded">
                        .PDF
                      </span>
                      {selectedWorkflow === 'HOS' && <Check className="w-4 h-4 text-indigo-600" />}
                    </div>
                    <div className="font-bold text-xs text-slate-900 mt-2">Head of School (HOS)</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Executive governance, whole-school attendance (~301 students), Board alerts & voltage/borehole items.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedWorkflow('HEAD_PRIMARY')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedWorkflow === 'HEAD_PRIMARY'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                        .DOCX
                      </span>
                      {selectedWorkflow === 'HEAD_PRIMARY' && <Check className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <div className="font-bold text-xs text-slate-900 mt-2">Head of Primary</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Primary academic narrative, phonics drills, 109 pupils attendance, spelling bee milestones.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedWorkflow('STAFF_SPREADSHEET')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedWorkflow === 'STAFF_SPREADSHEET'
                        ? 'border-amber-600 bg-amber-50/60 ring-2 ring-amber-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded">
                        .XLSX
                      </span>
                      {selectedWorkflow === 'STAFF_SPREADSHEET' && <Check className="w-4 h-4 text-amber-600" />}
                    </div>
                    <div className="font-bold text-xs text-slate-900 mt-2">School Staff Members</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Tabular daily/weekly attendance counts, fleet vehicle fuel/mileage, science store requisitions.
                    </div>
                  </button>
                </div>
              </div>

              {/* Main Drag & Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all cursor-pointer ${
                  dragActive
                    ? 'border-indigo-600 bg-indigo-50/60 scale-[0.99]'
                    : 'border-slate-300 hover:border-indigo-400 bg-slate-50/40 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-white text-indigo-600 flex items-center justify-center mx-auto shadow-xs border border-slate-200 mb-4">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Drag and drop operational report here, or <span className="text-indigo-600 underline">browse computer</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
                  Accepts <strong>.pdf</strong> (HOS Executive Reports), <strong>.docx</strong> (Head of Primary), and <strong>.xlsx</strong> (Staff Logs) up to 20MB.
                </p>

                {/* Formats Strip */}
                <div className="flex items-center justify-center gap-3 mt-4">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    <FileText className="w-3.5 h-3.5" />
                    <span>.PDF (HOS)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    <FileText className="w-3.5 h-3.5" />
                    <span>.DOCX (Primary)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>.XLSX (Staff)</span>
                  </span>
                </div>
              </div>

              {/* Realistic Preset Samples for 1-Click Testing */}
              <div className="pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Instant Sample Reports (Test Ingestion Directly):</span>
                  </div>
                  <span className="text-[11px] text-slate-400">1-click test datasets</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleLoadSample('hos-pdf')}
                    className="p-3 rounded-xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 text-left transition-all group cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-indigo-600">
                      <span>1. HOS Executive Report</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-100 text-indigo-800 rounded">
                        .PDF
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      Adedayo Adewunmi: Whole-school executive governance, power conditioning & borehole pump.
                    </p>
                    <div className="mt-2 text-[10px] font-bold text-indigo-600 flex items-center gap-1">
                      <span>Load Sample PDF</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLoadSample('primary-docx')}
                    className="p-3 rounded-xl border border-slate-200 hover:border-emerald-400 bg-white hover:bg-emerald-50/30 text-left transition-all group cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-emerald-600">
                      <span>2. Head of Primary Report</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded">
                        .DOCX
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      Grace Femmy: Phonics speed tests, 109 primary pupils, 3 Spelling Bee state finalists.
                    </p>
                    <div className="mt-2 text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                      <span>Load Sample DOCX</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLoadSample('staff-xlsx')}
                    className="p-3 rounded-xl border border-slate-200 hover:border-amber-400 bg-white hover:bg-amber-50/30 text-left transition-all group cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-amber-600">
                      <span>3. Staff Operational Register</span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-100 text-amber-800 rounded">
                        .XLSX
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      Staff Register: 5 bus transit routes, fuel audit ledger, science Benedict reagent requisition.
                    </p>
                    <div className="mt-2 text-[10px] font-bold text-amber-600 flex items-center gap-1">
                      <span>Load Sample XLSX</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* SIDE-BY-SIDE VERIFICATION MODAL VIEW */
            <div className="space-y-4">
              {/* Top Banner showing document info */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className={`px-2 py-0.5 text-[11px] font-bold uppercase rounded border ${getWorkflowBadge(parsedResult.sourceWorkflow).color}`}>
                    {parsedResult.fileType.toUpperCase()} · {parsedResult.sourceWorkflow}
                  </span>
                  {parsedResult.document_type && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-blue-50 text-blue-700 border border-blue-200">
                      Type: {parsedResult.document_type}
                    </span>
                  )}
                  {parsedResult.metadata?.student_attendance_count !== undefined && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {parsedResult.metadata.student_attendance_count} Students
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-900">{parsedResult.fileName}</span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-500">
                    {(parsedResult.fileSize / 1024).toFixed(1)} KB
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-500">
                    Uploaded by: <strong>{parsedResult.parsedBy}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleReset}
                    className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Upload Different File</span>
                  </button>
                </div>
              </div>

              {/* Side-by-Side Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* LEFT PANE: Raw Extracted Document Text */}
                <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-200 bg-slate-900 text-slate-100 overflow-hidden shadow-2xs">
                  <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                        Raw Extracted Text
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">
                        {parsedResult.rawExtractedText.length} characters
                      </span>
                      <button
                        onClick={handleCopyRawText}
                        className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Copy raw extracted text"
                      >
                        {copiedRawText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Search inside raw text */}
                  <div className="p-2 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
                    <input
                      type="text"
                      placeholder="Search within raw document..."
                      value={rawTextSearch}
                      onChange={(e) => setRawTextSearch(e.target.value)}
                      className="bg-transparent text-xs text-slate-200 placeholder-slate-500 w-full outline-hidden"
                    />
                  </div>

                  {/* Text Viewer */}
                  <div className="p-4 overflow-y-auto max-h-[460px] font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap select-text">
                    {parsedResult.rawExtractedText}
                  </div>
                </div>

                {/* RIGHT PANE: Destined Dashboard Categories & Mapped Models */}
                <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                  {/* Category Destination Tabs */}
                  <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
                      Destined Category:
                    </span>
                    <button
                      onClick={() => setActiveRightTab('report')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeRightTab === 'report'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Governance Report</span>
                    </button>
                    <button
                      onClick={() => setActiveRightTab('attendance')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeRightTab === 'attendance'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Attendance Record</span>
                    </button>
                    <button
                      onClick={() => setActiveRightTab('alerts')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeRightTab === 'alerts'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Alerts ({editableAlerts.length})</span>
                    </button>
                    <button
                      onClick={() => setActiveRightTab('improvements')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeRightTab === 'improvements'
                          ? 'bg-purple-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Improvements</span>
                    </button>
                    <button
                      onClick={() => setActiveRightTab('structured')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeRightTab === 'structured'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Structured Output ({parsedResult.extracted_data?.length || 0})</span>
                    </button>
                  </div>

                  {/* Destination Content View */}
                  <div className="p-4 overflow-y-auto max-h-[490px] space-y-4">
                    {/* TAB 1: Narrative Governance & Department Report */}
                    {activeRightTab === 'report' && editableReport && (
                      <div className="space-y-4">
                        <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-indigo-900">Destination:</span>
                            <span className="text-[11px] text-indigo-700">
                              Reports Center & HOS Daily Operations Tracker
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-200/80 text-indigo-900 rounded">
                            {editableReport.code || 'REP-2026-AUTO'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                          <div className="sm:col-span-2">
                            <label className="text-[11px] font-bold text-slate-600 block mb-1">
                              Department:
                            </label>
                            <input
                              type="text"
                              value={editableReport.department}
                              onChange={(e) =>
                                setEditableReport({ ...editableReport, department: e.target.value })
                              }
                              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-600 block mb-1">
                              Reporting Officer:
                            </label>
                            <input
                              type="text"
                              value={editableReport.hodName}
                              onChange={(e) =>
                                setEditableReport({ ...editableReport, hodName: e.target.value })
                              }
                              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-indigo-700 block mb-1 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-indigo-600" />
                              <span>Report Date:</span>
                            </label>
                            <input
                              type="date"
                              value={editableReport.date || new Date().toISOString().split('T')[0]}
                              onChange={(e) =>
                                setEditableReport({ ...editableReport, date: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 bg-indigo-50/50 border border-indigo-300 rounded-lg font-semibold text-indigo-900"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600 block">
                            Academic & Operations Narrative:
                          </label>
                          <textarea
                            rows={3}
                            value={editableReport.academicActivities}
                            onChange={(e) =>
                              setEditableReport({
                                ...editableReport,
                                academicActivities: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs leading-relaxed text-slate-900 outline-hidden"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600 block">
                              Completed Milestones:
                            </label>
                            <textarea
                              rows={2}
                              value={editableReport.completedActivities}
                              onChange={(e) =>
                                setEditableReport({
                                  ...editableReport,
                                  completedActivities: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-hidden"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-600 block">
                              Pending Tasks / Actions:
                            </label>
                            <textarea
                              rows={2}
                              value={editableReport.pendingActivities}
                              onChange={(e) =>
                                setEditableReport({
                                  ...editableReport,
                                  pendingActivities: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-hidden"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600 block">
                            Recommendations / Directives:
                          </label>
                          <textarea
                            rows={2}
                            value={editableReport.recommendations}
                            onChange={(e) =>
                              setEditableReport({
                                ...editableReport,
                                recommendations: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 outline-hidden"
                          />
                        </div>
                      </div>
                    )}

                    {/* TAB 2: Attendance Records & Rates */}
                    {activeRightTab === 'attendance' && editableAttendance && (
                      <div className="space-y-4">
                        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-emerald-900">Destination:</span>
                            <span className="text-[11px] text-emerald-700">
                              Verified Attendance Register & Dashboard Stat Cards
                            </span>
                          </div>
                          <span className="text-xs font-bold text-emerald-900">
                            Date: {editableAttendance.date}
                          </span>
                        </div>

                        {/* Student Attendance Cards */}
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                            <span>Learner Attendance Metrics</span>
                            <span className="text-emerald-700 font-bold">
                              {(
                                (editableAttendance.studentPresent / editableAttendance.studentTotal) *
                                100
                              ).toFixed(1)}
                              % Rate
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-center text-xs">
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Present</div>
                              <input
                                type="number"
                                value={editableAttendance.studentPresent}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    studentPresent: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-emerald-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Absent</div>
                              <input
                                type="number"
                                value={editableAttendance.studentAbsent}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    studentAbsent: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-rose-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Late</div>
                              <input
                                type="number"
                                value={editableAttendance.studentLate}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    studentLate: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-amber-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Total Enrolled</div>
                              <input
                                type="number"
                                value={editableAttendance.studentTotal}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    studentTotal: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-slate-900 text-sm mt-1"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Staff Attendance Cards */}
                        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                          <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                            <span>Staff Duty Attendance Metrics</span>
                            <span className="text-indigo-700 font-bold">
                              {(
                                (editableAttendance.staffPresent / editableAttendance.staffTotal) *
                                100
                              ).toFixed(1)}
                              % Rate
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-2 text-center text-xs">
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">On Duty</div>
                              <input
                                type="number"
                                value={editableAttendance.staffPresent}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    staffPresent: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-indigo-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Absent</div>
                              <input
                                type="number"
                                value={editableAttendance.staffAbsent}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    staffAbsent: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-rose-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Late</div>
                              <input
                                type="number"
                                value={editableAttendance.staffLate}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    staffLate: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-amber-600 text-sm mt-1"
                              />
                            </div>
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                              <div className="text-[10px] text-slate-400 font-bold uppercase">Total Roster</div>
                              <input
                                type="number"
                                value={editableAttendance.staffTotal}
                                onChange={(e) =>
                                  setEditableAttendance({
                                    ...editableAttendance,
                                    staffTotal: parseInt(e.target.value) || 0,
                                  })
                                }
                                className="w-full text-center font-bold text-slate-900 text-sm mt-1"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: Operational Alerts & Issues */}
                    {activeRightTab === 'alerts' && (
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-amber-900">Destination:</span>
                            <span className="text-[11px] text-amber-800">
                              Central Issues & Accountability Registry
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-200/80 text-amber-900 rounded">
                            {editableAlerts.length} Item(s) Extracted
                          </span>
                        </div>

                        {editableAlerts.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-400">
                            No critical operational alerts extracted from this report.
                          </div>
                        ) : (
                          editableAlerts.map((alert, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 space-y-2 text-xs shadow-2xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                                      alert.priority === 'CRITICAL'
                                        ? 'bg-rose-100 text-rose-800'
                                        : alert.priority === 'HIGH'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-blue-100 text-blue-800'
                                    }`}
                                  >
                                    {alert.priority}
                                  </span>
                                  <span className="font-bold text-slate-900">{alert.title}</span>
                                </div>
                                {alert.costEstimate && (
                                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                    ₦{alert.costEstimate.toLocaleString()}
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-600 leading-relaxed text-[11px]">
                                {alert.description}
                              </p>
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                                <span>Dept: <strong>{alert.department}</strong></span>
                                {alert.requiresChairmanAttention && (
                                  <span className="font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                    ★ Requires Chairman Sign-off
                                  </span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* TAB 4: Improvements & Achievements */}
                    {activeRightTab === 'improvements' && (
                      <div className="space-y-4">
                        <div className="p-3 rounded-lg bg-purple-50/70 border border-purple-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-purple-900">Destination:</span>
                            <span className="text-[11px] text-purple-800">
                              Daily Improvements & School Achievements Modules
                            </span>
                          </div>
                        </div>

                        {/* Improvements list */}
                        {parsedResult.improvements && parsedResult.improvements.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-xs font-bold text-slate-900">Daily Improvements Log:</div>
                            {parsedResult.improvements.map((imp, idx) => (
                              <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs space-y-1.5">
                                <div className="font-bold text-slate-900">{imp.title}</div>
                                <div className="text-[11px] text-slate-600">
                                  <strong>Before:</strong> {imp.before}
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  <strong>Action:</strong> {imp.actionTaken}
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  <strong>After:</strong> {imp.after}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Achievements list */}
                        {parsedResult.achievements && parsedResult.achievements.length > 0 && (
                          <div className="space-y-2 pt-2">
                            <div className="text-xs font-bold text-slate-900">Recorded Achievements:</div>
                            {parsedResult.achievements.map((ach, idx) => (
                              <div key={idx} className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-900">{ach.title}</span>
                                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-200 text-amber-900 rounded">
                                    {ach.category}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-600">{ach.description}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 5: Strict Structured Output & Schema */}
                    {activeRightTab === 'structured' && (
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-200 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-600" />
                            <span className="text-xs font-bold text-blue-900">
                              Enforced Structured JSON Output
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-200/80 text-blue-900 rounded uppercase">
                            Gemini JSON Mode
                          </span>
                        </div>

                        {/* Document Type & Metadata Card */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              document_type (Enum)
                            </span>
                            <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-blue-500" />
                              <span>{parsedResult.document_type || 'Head of School'}</span>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-500">
                              student_attendance_count (Integer)
                            </span>
                            <div className="text-sm font-bold text-emerald-600">
                              {parsedResult.metadata?.student_attendance_count !== undefined
                                ? `${parsedResult.metadata.student_attendance_count} Students Present`
                                : 'Not specified'}
                            </div>
                          </div>
                        </div>

                        {parsedResult.metadata?.milestones_or_alerts && (
                          <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-1">
                            <span className="text-[10px] font-bold uppercase text-amber-800">
                              milestones_or_alerts (String)
                            </span>
                            <p className="text-xs text-amber-950 font-medium leading-relaxed">
                              {parsedResult.metadata.milestones_or_alerts}
                            </p>
                          </div>
                        )}

                        {/* Extracted Data Array */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">
                              extracted_data Items ({parsedResult.extracted_data?.length || 0}):
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const jsonPayload = JSON.stringify(
                                  {
                                    document_type: parsedResult.document_type,
                                    metadata: parsedResult.metadata,
                                    extracted_data: parsedResult.extracted_data,
                                  },
                                  null,
                                  2
                                );
                                navigator.clipboard.writeText(jsonPayload);
                                setCopiedStructuredJson(true);
                                setTimeout(() => setCopiedStructuredJson(false), 2000);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              {copiedStructuredJson ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700">Copied JSON</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy Raw JSON</span>
                                </>
                              )}
                            </button>
                          </div>

                          {(!parsedResult.extracted_data || parsedResult.extracted_data.length === 0) ? (
                            <div className="p-6 text-center text-xs text-slate-400 border border-dashed rounded-xl">
                              No structured topics extracted.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {parsedResult.extracted_data.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 text-xs space-y-1.5 shadow-2xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-900">
                                      {item.topic}
                                    </span>
                                    <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-600 rounded">
                                      #{idx + 1}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-wrap">
                                    {item.details}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-slate-900">Extraction verified: </span>
                  Ready to synchronize into <strong>Live School Records</strong> (
                  {editableReport ? '1 Governance Report, ' : ''}
                  {editableAttendance ? '1 Attendance Record, ' : ''}
                  {editableAlerts.length} Operational Alerts
                  ).
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Discard & Cancel
                  </button>
                  <button
                    onClick={handleFinalizeSave}
                    className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Finalize & Save to Live Dashboard</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
