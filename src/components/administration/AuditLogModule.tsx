import React, { useState, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  History,
  Search,
  Shield,
  Filter,
  ArrowRight,
  Database,
  FileSpreadsheet,
  Download,
  Lock,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  Copy,
  Check,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import {
  getComplianceLogs,
  executeManualSystemRecoveryCheckpoint,
  ComplianceLogRecord,
  COMPLIANCE_BUCKET_NAME,
  COMPLIANCE_MAX_FILE_SIZE_BYTES,
  COMPLIANCE_ALLOWED_EXTENSIONS,
} from '../../services/complianceStorage';
import { downloadAuthenticatedFile } from '../../utils/apiResolution';

export const AuditLogModule: React.FC = () => {
  const { auditLogs } = useSchool();
  const [activeTab, setActiveTab] = useState<'audit' | 'compliance'>('audit');
  const [search, setSearch] = useState('');
  const [complianceLogs, setComplianceLogs] = useState<ComplianceLogRecord[]>([]);
  const [isLoadingCompliance, setIsLoadingCompliance] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [isExecutingBackup, setIsExecutingBackup] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleRunManualBackup = async () => {
    setIsExecutingBackup(true);
    setBackupNotice(null);
    try {
      const res = await executeManualSystemRecoveryCheckpoint('usr-admin');
      if (res.success) {
        setBackupNotice({
          type: 'success',
          text: `Recovery Checkpoint Saved: ${res.checkpoint?.fileName || 'system_recovery_checkpoint_20261010.json'} directly to root of "roster-compliance-archives" bucket. Stamped 2026-10-10.`,
        });
        await loadComplianceData();
      } else {
        setBackupNotice({
          type: 'error',
          text: res.message || 'Manual backup execution encountered an issue.',
        });
      }
    } catch (err: any) {
      setBackupNotice({
        type: 'error',
        text: err?.message || 'Failed to execute system recovery backup routine.',
      });
    } finally {
      setIsExecutingBackup(false);
    }
  };

  const loadComplianceData = async () => {
    setIsLoadingCompliance(true);
    try {
      const logs = await getComplianceLogs();
      setComplianceLogs(logs);
    } catch (err) {
      console.warn('Failed to load compliance logs:', err);
    } finally {
      setIsLoadingCompliance(false);
    }
  };

  useEffect(() => {
    loadComplianceData();
  }, []);

  const filteredAudit = auditLogs.filter(
    (log) =>
      log.user.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.record.toLowerCase().includes(search.toLowerCase()) ||
      log.role.toLowerCase().includes(search.toLowerCase())
  );

  const filteredCompliance = complianceLogs.filter(
    (log) =>
      log.file_path.toLowerCase().includes(search.toLowerCase()) ||
      log.admin_user_id.toLowerCase().includes(search.toLowerCase()) ||
      (log.import_type || '').toLowerCase().includes(search.toLowerCase()) ||
      (log.notes || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(text);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top Banner and Tabs */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              System Audit & Compliance Ledger
            </h1>
            <div className="flex items-center gap-1.5 ml-2">
              <button
                onClick={() => setActiveTab('audit')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  activeTab === 'audit'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                System Actions ({auditLogs.length})
              </button>
              <button
                onClick={() => {
                  setActiveTab('compliance');
                  loadComplianceData();
                }}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'compliance'
                    ? 'bg-indigo-700 text-white shadow-xs'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>compliance_logs ({complianceLogs.length})</span>
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {activeTab === 'audit'
              ? 'Chronological accountability tracking of user actions, approvals, and system state transitions.'
              : 'Supabase Storage Bucket "roster-compliance-archives" (50MB, .csv/.xls/.xlsx) audit trail stored in table "compliance_logs".'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeTab === 'compliance' && (
            <>
              <button
                onClick={handleRunManualBackup}
                disabled={isExecutingBackup}
                className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                title="Execute immediate manual backup routine for student registries and compliance log tables"
              >
                <Database className={`w-3.5 h-3.5 ${isExecutingBackup ? 'animate-bounce' : ''}`} />
                <span>{isExecutingBackup ? 'Exporting Checkpoint...' : 'Manual Recovery Checkpoint'}</span>
              </button>

              <button
                onClick={loadComplianceData}
                disabled={isLoadingCompliance}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-1 cursor-pointer"
                title="Refresh compliance logs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCompliance ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={activeTab === 'audit' ? 'Search user, action...' : 'Search file, admin user ID...'}
              className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-64"
            />
          </div>
        </div>
      </div>

      {/* Manual Backup Feedback Notification */}
      {backupNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-xs ${
            backupNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{backupNotice.text}</span>
          </div>
          <button
            onClick={() => setBackupNotice(null)}
            className="text-slate-400 hover:text-slate-600 font-bold px-2 py-0.5 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Compliance Storage Info Card (when on compliance tab) */}
      {activeTab === 'compliance' && (
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-xl p-5 text-white shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Private Supabase Bucket
                </span>
                <span className="text-xs text-indigo-300 font-mono">
                  bucket: <strong>{COMPLIANCE_BUCKET_NAME}</strong>
                </span>
                <span className="text-xs text-indigo-400">·</span>
                <span className="text-xs text-indigo-200 font-mono">
                  audit table: <strong>compliance_logs</strong>
                </span>
              </div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-indigo-400" />
                <span>Roster Compliance Archives Policy & Registry</span>
              </h2>
              <p className="text-xs text-indigo-200 max-w-2xl leading-relaxed">
                Every processed bulk register (students or staff) is timestamp-suffixed (e.g., <code className="bg-black/30 px-1 py-0.5 rounded text-amber-300 font-mono">school_register_20261009_125300.csv</code>), stored into the private 50MB storage bucket, and recorded with its <code className="bg-black/30 px-1 py-0.5 rounded font-mono">file_path</code>, <code className="bg-black/30 px-1 py-0.5 rounded font-mono">upload_date</code>, and <code className="bg-black/30 px-1 py-0.5 rounded font-mono">admin_user_id</code>.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 shrink-0">
              <div className="p-2.5 rounded-lg bg-white/10 backdrop-blur-xs border border-white/10 text-center">
                <div className="text-[10px] uppercase font-bold text-indigo-300">File Size Limit</div>
                <div className="text-sm font-bold text-white mt-0.5">50 MB</div>
                <div className="text-[9px] text-indigo-300 font-mono">52,428,800 B</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/10 backdrop-blur-xs border border-white/10 text-center">
                <div className="text-[10px] uppercase font-bold text-indigo-300">Allowed Types</div>
                <div className="text-sm font-bold text-amber-300 mt-0.5">Strict 3</div>
                <div className="text-[9px] text-indigo-300 font-mono">.csv, .xls, .xlsx</div>
              </div>
              <div className="p-2.5 rounded-lg bg-white/10 backdrop-blur-xs border border-white/10 text-center">
                <div className="text-[10px] uppercase font-bold text-indigo-300">Total Archives</div>
                <div className="text-sm font-bold text-emerald-400 mt-0.5">{complianceLogs.length}</div>
                <div className="text-[9px] text-indigo-300">Logged Records</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table Section */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {activeTab === 'audit' ? (
          /* General System Audit Log Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Authorized User</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Action Performed</th>
                  <th className="py-3 px-4 font-semibold">Target Record</th>
                  <th className="py-3 px-4 font-semibold">Previous Value</th>
                  <th className="py-3 px-4 font-semibold">New Value</th>
                  <th className="py-3 px-4 font-semibold text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudit.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {log.user}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-slate-100 border border-slate-200 text-slate-700">
                        {log.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{log.action}</span>
                        {(log.action.includes('Session Rollover') ||
                          log.action.includes('Session Transition') ||
                          log.action.includes('Metrics Snapshot')) && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-extrabold uppercase font-mono">
                            SessionManager
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {log.record}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                      {log.previousValue || '—'}
                    </td>
                    <td className="py-3 px-4 text-emerald-800 font-medium font-mono text-[11px]">
                      {log.newValue || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-right text-[11px]">
                      {log.ipAddress || '192.168.10.15'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Compliance Logs Table (Stored in compliance_logs table) */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Archived File Path (with Timestamp)</th>
                  <th className="py-3 px-4 font-semibold">Upload Date</th>
                  <th className="py-3 px-4 font-semibold">Admin User ID</th>
                  <th className="py-3 px-4 font-semibold">Bucket Name</th>
                  <th className="py-3 px-4 font-semibold">Import Type</th>
                  <th className="py-3 px-4 font-semibold">File Size</th>
                  <th className="py-3 px-4 font-semibold">MIME Type</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompliance.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500">
                      No compliance logs found matching your filter.
                    </td>
                  </tr>
                ) : (
                  filteredCompliance.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-indigo-900 font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{log.file_path}</span>
                          <button
                            onClick={() => handleCopy(log.file_path)}
                            className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                            title="Copy file path"
                          >
                            {copiedPath === log.file_path ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {new Date(log.upload_date).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {log.admin_user_id}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {log.bucket_name}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                            log.import_type === 'student'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {log.import_type || 'student'} Roster
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                        {formatFileSize(log.file_size)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 text-[10px] whitespace-nowrap">
                        {log.mime_type || 'text/csv'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 w-fit">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {log.status || 'ARCHIVED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            downloadAuthenticatedFile(`/api/compliance/download/${encodeURIComponent(log.file_path)}`, log.file_path).catch((e) => window.alert(e?.message || 'Download failed.'));
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
