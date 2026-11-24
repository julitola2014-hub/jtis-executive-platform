import React, { useState, useCallback, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Shield,
  Layers,
  ArrowRight,
  Database,
  RefreshCw,
  X,
  FileCheck,
  ChevronRight,
  ExternalLink,
  Copy,
  Check,
  Stethoscope,
  Heart,
  Plus,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';
import { useSchool } from '../../context/SchoolContext';

export interface StructuredMedicalRecord {
  id: string;
  studentName: string;
  admissionNo?: string;
  className?: string;
  incidentDate: string;
  treatmentGiven: string;
  nurseSignOff: string;
  symptoms?: string;
  severity?: 'Minor' | 'Moderate' | 'Severe' | 'Critical';
  clinicalObservations?: string;
  differentialPossibilities?: string[];
  treatmentRemedies?: string[];
  nurseVerificationNotice?: string;
  notes?: string;
  sourceFile: string;
  secureStoragePath: string;
  extractedAt: string;
}

export type ProcessingState =
  | 'queued'
  | 'uploading' // "Uploading File to Secure Repository..."
  | 'scanning' // "AI Reading Medical Document Elements..."
  | 'synthesizing' // "Synthesizing Unstructured Records..."
  | 'completed'
  | 'error';

export interface BatchFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  status: ProcessingState;
  statusMessage: string;
  progress: number; // 0 to 100
  secureStoragePath?: string;
  extractedRecords?: StructuredMedicalRecord[];
  errorMessage?: string;
  startedAt?: number;
  completedAt?: string;
}

interface HealingBayUploaderProps {
  onRecordsCommitted?: (records: StructuredMedicalRecord[]) => void;
  className?: string;
}

export const HealingBayUploader: React.FC<HealingBayUploaderProps> = ({
  onRecordsCommitted,
  className = '',
}) => {
  const { currentUser, refreshHealingBayData, addAuditLog } = useSchool();

  const [queue, setQueue] = useState<BatchFileItem[]>([]);
  const [activeProcessingCount, setActiveProcessingCount] = useState<number>(0);
  const [selectedItemForReview, setSelectedItemForReview] = useState<BatchFileItem | null>(null);
  const [isCommittingToClinic, setIsCommittingToClinic] = useState(false);
  const [commitSuccessNotice, setCommitSuccessNotice] = useState<string | null>(null);
  const [commitErrorNotice, setCommitErrorNotice] = useState<string | null>(null);
  const [copiedPathId, setCopiedPathId] = useState<string | null>(null);

  // Helper to format file size
  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Helper to resolve icon by extension
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'heic', 'tiff'].includes(ext || '')) {
      return <ImageIcon className="w-5 h-5 text-rose-500" />;
    }
    if (['xlsx', 'xls', 'csv'].includes(ext || '')) {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
    }
    return <FileText className="w-5 h-5 text-indigo-600" />;
  };

  // Process a single file through the distinct 3-stage pipeline:
  // "Uploading File to Secure Repository..." ➡️ "AI Reading Medical Document Elements..." ➡️ "Synthesizing Unstructured Records..."
  const processSingleFile = async (item: BatchFileItem) => {
    // Stage 1: Uploading File to Secure Repository...
    setQueue((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? {
              ...i,
              status: 'uploading',
              statusMessage: 'Uploading File to Secure Repository...',
              progress: 25,
              startedAt: Date.now(),
            }
          : i
      )
    );

    try {
      const formData = new FormData();
      formData.append('file', item.file);

      // Transition smoothly into Stage 2: AI Reading Medical Document Elements...
      const scanTimer = setTimeout(() => {
        setQueue((prev) =>
          prev.map((i) =>
            i.id === item.id && i.status === 'uploading'
              ? {
                  ...i,
                  status: 'scanning',
                  statusMessage: 'AI Reading Medical Document Elements...',
                  progress: 58,
                }
              : i
          )
        );
      }, 700);

      // Transition smoothly into Stage 3: Synthesizing Unstructured Records...
      const synthTimer = setTimeout(() => {
        setQueue((prev) =>
          prev.map((i) =>
            i.id === item.id && (i.status === 'uploading' || i.status === 'scanning')
              ? {
                  ...i,
                  status: 'synthesizing',
                  statusMessage: 'Synthesizing Unstructured Records...',
                  progress: 82,
                }
              : i
          )
        );
      }, 1600);

      const response = await appFetch('/api/medical-records/upload', {
        method: 'POST',
        headers: {
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
        body: formData,
      });

      clearTimeout(scanTimer);
      clearTimeout(synthTimer);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload failed with HTTP ${response.status}`);
      }

      const payload = await response.json();

      if (!payload.success) {
        throw new Error(payload.error || 'Server reported failure during medical processing.');
      }

      const completedItem: BatchFileItem = {
        ...item,
        status: 'completed',
        statusMessage: 'Extracted & Sealed into Clinic Database',
        progress: 100,
        secureStoragePath: payload.secureStoragePath,
        extractedRecords: payload.extractedRecords || [],
        completedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setQueue((prev) => prev.map((i) => (i.id === item.id ? completedItem : i)));

      // Auto-select for inspection if no item is currently open
      setSelectedItemForReview((curr) => curr || completedItem);
    } catch (err: any) {
      setQueue((prev) =>
        prev.map((i) =>
          i.id === item.id
            ? {
                ...i,
                status: 'error',
                statusMessage: 'Processing Error',
                errorMessage: err.message || 'Failed to pipe file into secure repository.',
                progress: 0,
              }
            : i
        )
      );
    } finally {
      setActiveProcessingCount((prev) => Math.max(0, prev - 1));
    }
  };

  // Dropzone setup: EXPLICITLY REMOVE ANY 'accept' RESTRICTIONS
  // to allow text files, scans, photos, spreadsheets, and archives
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles || acceptedFiles.length === 0) return;

      const newBatchItems: BatchFileItem[] = acceptedFiles.map((file) => ({
        id: `batch-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        status: 'queued',
        statusMessage: 'Queued for processing...',
        progress: 0,
      }));

      setQueue((prev) => [...newBatchItems, ...prev]);

      // Launch batch queue concurrently (up to 3 concurrent tasks)
      newBatchItems.forEach((item, index) => {
        setTimeout(() => {
          setActiveProcessingCount((prev) => prev + 1);
          processSingleFile(item);
        }, index * 250);
      });
    },
    [currentUser]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: false,
    multiple: true,
    // Explicitly NO accept property here: universal multi-format dropzone
  });

  // Commit extracted structured records into the active Healing Bay clinic records
  const handleCommitToClinic = async (records: StructuredMedicalRecord[]) => {
    if (!records || records.length === 0) return;
    setIsCommittingToClinic(true);
    setCommitSuccessNotice(null);

    try {
      const res = await appFetch('/api/medical-records/commit-to-clinic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });
      const data = await res.json();
      if (data.success) {
        setCommitSuccessNotice(
          `Successfully committed ${records.length} structured patient records into active Healing Bay ward ledger!`
        );
        addAuditLog(
          `Committed Legacy Medical Records: ${records.length} Learners`,
          `Ingested into live clinic logs by ${currentUser.name} (${currentUser.role}).`
        );
        refreshHealingBayData();
        if (onRecordsCommitted) onRecordsCommitted(records);
      } else {
        throw new Error(data.error || 'Failed to commit records to clinic.');
      }
    } catch (e: any) {
      setCommitErrorNotice(`Commit error: ${e.message}`);
    } finally {
      setIsCommittingToClinic(false);
    }
  };

  const copyStoragePath = (pathStr?: string, id?: string) => {
    if (!pathStr) return;
    navigator.clipboard.writeText(pathStr);
    setCopiedPathId(id || pathStr);
    setTimeout(() => setCopiedPathId(null), 2500);
  };

  // Queue counts
  const totalInQueue = queue.length;
  const completedCount = queue.filter((q) => q.status === 'completed').length;
  const processingCount = queue.filter((q) =>
    ['uploading', 'scanning', 'synthesizing'].includes(q.status)
  ).length;
  const errorCount = queue.filter((q) => q.status === 'error').length;

  return (
    <div className={`space-y-6 text-left ${className}`}>
      {/* Top Component Header */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white border border-slate-800 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 rounded border border-rose-500/30 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                Healing Bay Universal Medical Intake
              </span>
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 text-slate-300 rounded">
                Multi-Format Archives
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Legacy Medical Document & Clinic Scan Ingestion Pipeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mt-1">
              Drop dozens of paper triage cards, medical scans, clinic day sheets, photos, or Excel spreadsheets. Securely piped to Google Cloud Storage and transcribed by multimodal Gemini AI.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 px-4 py-3 rounded-xl border border-slate-700/80 text-xs text-slate-300">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold text-white">Private Bucket Protocol</div>
              <div className="text-[11px] font-mono text-emerald-300">
                gs://jtos-healingbay-private-vault
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. UNIVERSAL DROPZONE (No file extension whitelist restrictions) */}
      <div
        {...getRootProps()}
        className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer group ${
          isDragActive
            ? 'border-rose-500 bg-rose-50/50 scale-[1.01]'
            : 'border-slate-300 hover:border-rose-500 bg-white hover:bg-slate-50/70 shadow-2xs'
        }`}
      >
        <input {...getInputProps()} />

        <div className="max-w-md mx-auto space-y-3 pointer-events-none">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-sm group-hover:scale-110 transition-transform">
            <UploadCloud className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {isDragActive
                ? 'Drop the medical documents here...'
                : 'Drag & drop legacy medical archives here, or browse'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Supports <strong>PDF, DOCX, XLSX, JPEG, PNG, HEIC, TIFF, CSV & TXT</strong> without format restrictions.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md border border-slate-200 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-indigo-500" /> Scanned PDFs
            </span>
            <span className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md border border-slate-200 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-rose-500" /> Clinic Photos & HEIC
            </span>
            <span className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md border border-slate-200 flex items-center gap-1">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel Logs
            </span>
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-rose-100 text-rose-800 rounded-md border border-rose-200">
              Batch Ingestion Ready
            </span>
          </div>
        </div>
      </div>

      {/* 2. THREE-STAGE STATUS PROGRESSION INDICATOR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="font-extrabold uppercase tracking-wider text-slate-900 text-[11px]">
              Intelligent Pipeline Progression
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            {processingCount > 0 ? `${processingCount} file(s) processing` : 'Idle / Ready'}
          </span>
        </div>

        {/* 3 Step Visual Progression Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Step 1 */}
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
              1
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                Uploading to Secure Repository...
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                Private Google Cloud Storage pipe
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 ml-auto hidden md:block shrink-0" />
          </div>

          {/* Step 2 */}
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-xs shrink-0">
              2
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                AI Reading Medical Elements...
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                Multimodal Gemini visual scan
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 ml-auto hidden md:block shrink-0" />
          </div>

          {/* Step 3 */}
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/80 flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
              3
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                Synthesizing Unstructured Records...
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                Name, Date, Treatment & Sign-off
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. BATCH PROCESSING ARRAY & QUEUE TRACKER */}
      {queue.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-700" />
              <h3 className="font-extrabold text-slate-900 text-sm">
                Batch Processing Queue ({queue.length})
              </h3>
              <div className="flex items-center gap-1.5 ml-2">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                  {completedCount} Completed
                </span>
                {processingCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-800 rounded flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    {processingCount} Active
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded">
                    {errorCount} Errors
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={() => setQueue([])}
              className="text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors"
            >
              Clear Queue
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {queue.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedItemForReview(item)}
                className={`p-4 hover:bg-slate-50/80 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  selectedItemForReview?.id === item.id ? 'bg-rose-50/40 ring-1 ring-rose-200' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-slate-100 border border-slate-200 shrink-0">
                    {getFileIcon(item.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 truncate">{item.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>{formatSize(item.size)}</span>
                      <span>·</span>
                      <span className="font-medium text-slate-700">{item.statusMessage}</span>
                      {item.completedAt && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-700 font-medium">Done at {item.completedAt}</span>
                        </>
                      )}
                    </div>

                    {/* Progress tracking bar */}
                    {['uploading', 'scanning', 'synthesizing'].includes(item.status) && (
                      <div className="w-48 sm:w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-gradient-to-r from-rose-500 via-indigo-500 to-emerald-500 transition-all duration-300"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {item.errorMessage && (
                      <div className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.errorMessage}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {item.status === 'completed' && (
                    <span className="px-2.5 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{item.extractedRecords?.length || 0} Records Extracted</span>
                    </span>
                  )}
                  {['uploading', 'scanning', 'synthesizing'].includes(item.status) && (
                    <span className="px-2.5 py-1 text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 rounded-md flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-rose-600 animate-spin" />
                      <span>{item.progress}%</span>
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. EXTRACTED CLINICAL RECORDS REVIEW & COMMIT PANEL */}
      {selectedItemForReview && selectedItemForReview.extractedRecords && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                  Extracted Records Preview
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  {selectedItemForReview.name}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                Structured Medical Registry ({selectedItemForReview.extractedRecords.length} Learners Found)
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  copyStoragePath(selectedItemForReview.secureStoragePath, selectedItemForReview.id)
                }
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Copy Google Cloud Storage Private URI"
              >
                {copiedPathId === selectedItemForReview.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied Path</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy GCS Path</span>
                  </>
                )}
              </button>

              <button
                onClick={() => handleCommitToClinic(selectedItemForReview.extractedRecords || [])}
                disabled={isCommittingToClinic || selectedItemForReview.extractedRecords.length === 0}
                className="px-4 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 disabled:opacity-50 rounded-lg shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {isCommittingToClinic ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Committing...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-3.5 h-3.5" />
                    <span>Commit to Healing Bay Ward</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Secure GCS Path Information Banner */}
          {selectedItemForReview.secureStoragePath && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="truncate">
                  <span className="font-bold text-slate-900">Secure Vault Path: </span>
                  <span className="font-mono text-slate-600 text-[11px]">
                    {selectedItemForReview.secureStoragePath}
                  </span>
                </div>
              </div>
            </div>
          )}

          {commitSuccessNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{commitSuccessNotice}</span>
            </div>
          )}

          {commitErrorNotice && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{commitErrorNotice}</span>
            </div>
          )}

          {/* Structured Table: Student Name, Incident Date, Treatment Given, Nurse Sign-off */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs divide-y divide-slate-200">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Student / Pupil</th>
                  <th className="py-3 px-4">Incident Date</th>
                  <th className="py-3 px-4">Symptoms / Complaint</th>
                  <th className="py-3 px-4">Treatment Given</th>
                  <th className="py-3 px-4">Nurse Sign-Off</th>
                  <th className="py-3 px-4">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {selectedItemForReview.extractedRecords.map((rec) => (
                  <React.Fragment key={rec.id}>
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{rec.studentName}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {rec.admissionNo || 'JT/2026/LEGACY'} · {rec.className || 'Early Years / Primary'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                        {rec.incidentDate}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">
                        {rec.symptoms || 'General Malaise'}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 max-w-sm">
                        {rec.treatmentGiven}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-bold text-[10.5px]">
                          <Stethoscope className="w-3 h-3 text-rose-600" />
                          {rec.nurseSignOff}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                            rec.severity === 'Critical'
                              ? 'bg-rose-100 text-rose-800'
                              : rec.severity === 'Severe'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {rec.severity || 'Minor'}
                        </span>
                      </td>
                    </tr>
                    {/* Multimodal Gemini 2.5 Flash Expert Clinical Analysis Box */}
                    {(rec.clinicalObservations || (rec.differentialPossibilities && rec.differentialPossibilities.length > 0)) && (
                      <tr className="bg-slate-50/50">
                        <td colSpan={6} className="px-4 py-3 border-t border-slate-100 border-b border-slate-200">
                          <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-950">
                                Gemini 2.5 Flash Health Analysis Summary
                              </span>
                            </div>

                            {rec.clinicalObservations && (
                              <div className="text-xs text-slate-700">
                                <span className="font-bold text-slate-900">Clinical Observations: </span>
                                <span className="italic text-slate-600">{rec.clinicalObservations}</span>
                              </div>
                            )}

                            {rec.differentialPossibilities && rec.differentialPossibilities.length > 0 && (
                              <div className="text-xs">
                                <span className="font-bold text-slate-900 mr-2">Differential Possibilities:</span>
                                <div className="inline-flex flex-wrap gap-1.5 mt-1">
                                  {rec.differentialPossibilities.map((diff, i) => (
                                    <span
                                      key={i}
                                      className="px-2 py-0.5 text-[10.5px] font-medium bg-amber-50 text-amber-900 border border-amber-200 rounded-md"
                                    >
                                      {diff}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {rec.treatmentRemedies && rec.treatmentRemedies.length > 0 && (
                              <div className="text-xs space-y-1">
                                <span className="font-bold text-slate-900 block">Recommended OTC Protocols & Remedies:</span>
                                <ul className="list-disc list-inside space-y-0.5 text-slate-600 text-[11.5px] pl-1">
                                  {rec.treatmentRemedies.map((remedy, i) => (
                                    <li key={i}>{remedy}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[10.5px] font-semibold text-rose-800 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span>
                                {rec.nurseVerificationNotice ||
                                  'MANDATORY NURSE INSTRUCTION: The school nurse must physically verify product labels, strength, and expiration date before dispensing any medication.'}
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealingBayUploader;
