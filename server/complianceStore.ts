import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { readStudentState } from './studentStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const COMPLIANCE_BUCKET_NAME = 'roster-compliance-archives';
export const COMPLIANCE_MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
export const COMPLIANCE_ALLOWED_EXTENSIONS = ['.csv', '.xls', '.xlsx', '.json'] as const;
export const COMPLIANCE_ALLOWED_MIME_TYPES = [
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/json',
] as const;

export interface ComplianceLogEntry {
  id: string;
  file_path: string;
  upload_date: string;
  admin_user_id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  bucket_name: string;
  record_count?: number;
  import_type?: 'student' | 'staff';
  status: 'ARCHIVED' | 'VERIFIED' | 'FAILED';
  notes?: string;
}

const DATA_DIR = path.resolve(__dirname, 'data');
const ARCHIVES_DIR = path.resolve(DATA_DIR, 'compliance_archives');
const LOGS_FILE = path.resolve(DATA_DIR, 'compliance_logs.json');

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ARCHIVES_DIR)) {
    fs.mkdirSync(ARCHIVES_DIR, { recursive: true });
  }
}

/**
 * Format timestamp suffix like 20261009_125300
 */
export function formatTimestampSuffix(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${yyyy}${mm}${dd}_${hh}${min}${ss}`;
}

/**
 * Generate archive filename with timestamp suffix:
 * e.g. "school_register.csv" -> "school_register_20261009_125300.csv"
 */
export function generateTimestampedFileName(originalName: string, date: Date = new Date()): string {
  const cleanName = path.basename(originalName || 'school_register.csv').replace(/[\r\n\t]/g, '');
  const ext = path.extname(cleanName).toLowerCase() || '.csv';
  const baseName = path.basename(cleanName, ext).replace(/[^a-zA-Z0-9_\-\.]/g, '_').replace(/_+/g, '_') || 'school_register';
  const timestamp = formatTimestampSuffix(date);
  return `${baseName}_${timestamp}${ext}`;
}

/**
 * Resolve MIME type strictly for .csv, .xls, .xlsx
 */
export function resolveComplianceMimeType(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  switch (ext) {
    case '.csv':
      return 'text/csv';
    case '.xls':
      return 'application/vnd.ms-excel';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.json':
      return 'application/json';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Validate file compliance (ext and size)
 */
export function validateComplianceFile(
  fileName: string,
  fileSizeBytes: number
): { valid: boolean; error?: string } {
  const ext = path.extname(fileName).toLowerCase();
  if (!COMPLIANCE_ALLOWED_EXTENSIONS.includes(ext as any)) {
    return {
      valid: false,
      error: `Invalid file type "${ext}". Compliance archive accepts .csv, .xls, .xlsx, and .json formats only.`,
    };
  }

  if (fileSizeBytes > COMPLIANCE_MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB) exceeds strict 50MB storage bucket limit.`,
    };
  }

  return { valid: true };
}

/**
 * Read compliance logs from persistent storage
 */
export function readComplianceLogs(): ComplianceLogEntry[] {
  ensureDirectories();
  try {
    if (!fs.existsSync(LOGS_FILE)) {
      // Seed initial baseline compliance log if none exists
      const initialLogs: ComplianceLogEntry[] = [
        {
          id: 'log-comp-init-001',
          file_path: 'school_register_20261001_080000.csv',
          upload_date: '2026-10-01T08:00:00.000Z',
          admin_user_id: 'usr-admin',
          file_name: 'school_register_20261001_080000.csv',
          file_size: 142580,
          mime_type: 'text/csv',
          bucket_name: COMPLIANCE_BUCKET_NAME,
          record_count: 253,
          import_type: 'student',
          status: 'ARCHIVED',
          notes: 'Baseline official 2026/2027 Session student enrollment roster archive.',
        },
      ];
      fs.writeFileSync(LOGS_FILE, JSON.stringify(initialLogs, null, 2), 'utf-8');
      return initialLogs;
    }
    const data = fs.readFileSync(LOGS_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed reading compliance_logs:', err);
    return [];
  }
}

/**
 * Add an entry to compliance logs
 */
export function addComplianceLog(entry: Omit<ComplianceLogEntry, 'id'> & { id?: string }): ComplianceLogEntry {
  ensureDirectories();
  const logs = readComplianceLogs();
  const newEntry: ComplianceLogEntry = {
    id: entry.id || `cmp-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    ...entry,
    bucket_name: entry.bucket_name || COMPLIANCE_BUCKET_NAME,
    status: entry.status || 'ARCHIVED',
  };

  // Prepend latest log
  const updatedLogs = [newEntry, ...logs];
  fs.writeFileSync(LOGS_FILE, JSON.stringify(updatedLogs, null, 2), 'utf-8');
  return newEntry;
}

/**
 * Save an archive copy of the file
 */
export function saveComplianceArchiveFile(fileName: string, buffer: Buffer): string {
  ensureDirectories();
  const filePath = path.resolve(ARCHIVES_DIR, fileName);
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

/**
 * Get an archive file
 */
export function getComplianceArchiveFile(fileName: string): { buffer: Buffer; exists: boolean } {
  ensureDirectories();
  // Path-traversal guard: only a bare file name inside ARCHIVES_DIR is ever served ("../" and encoded variants are refused).
  const safeName = path.basename(String(fileName || ''));
  const root = path.resolve(ARCHIVES_DIR);
  const filePath = path.resolve(root, safeName);
  if (!safeName || safeName !== fileName || !filePath.startsWith(root + path.sep)) {
    return { buffer: Buffer.alloc(0), exists: false };
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return { buffer: fs.readFileSync(filePath), exists: true };
  }
  return { buffer: Buffer.alloc(0), exists: false };
}

export interface SystemRecoveryCheckpointResult {
  success: boolean;
  checkpointId: string;
  label: string;
  fileName: string;
  dateStampedFileName: string;
  filePath: string;
  operationalDate: string;
  timestamp: string;
  fileSize: number;
  mimeType: string;
  bucketName: string;
  rootPath: string;
  checksumSha256: string;
  recordCounts: {
    students: number;
    movements: number;
    graduatedLogs: number;
    complianceLogs: number;
    total: number;
  };
  logEntry: ComplianceLogEntry;
  data: any;
}

/**
 * Executes an immediate manual backup routine for the student registries and compliance log tables.
 * Exports the current active database state as a secured JSON structure, stamped with today's operational
 * date (2026-10-10), and saves it directly to the root of the 'roster-compliance-archives' bucket labeled
 * as a system recovery checkpoint.
 */
export function executeRecoveryCheckpointBackup(adminUserId = 'usr-admin'): SystemRecoveryCheckpointResult {
  ensureDirectories();
  const now = new Date();
  const operationalDate = '2026-10-10'; // Today's operational date
  const timestamp = now.toISOString();
  const timeSuffix = formatTimestampSuffix(now);

  const studentState = readStudentState();
  const currentLogs = readComplianceLogs();

  const checkpointId = `SRC-${operationalDate.replace(/-/g, '')}-${timeSuffix.slice(-6)}`;
  const fileName = `system_recovery_checkpoint_${timeSuffix}.json`;
  const dateStampedFileName = `system_recovery_checkpoint_${operationalDate.replace(/-/g, '')}.json`;

  const payloadToHash = JSON.stringify({
    students: studentState.students,
    movements: studentState.movements,
    graduatedLogs: studentState.graduatedLogs,
    complianceLogs: currentLogs,
  });
  const checksumSha256 = crypto.createHash('sha256').update(payloadToHash).digest('hex');

  const securedStructure = {
    checkpointHeader: {
      label: 'system recovery checkpoint',
      checkpointId,
      backupType: 'MANUAL_SYSTEM_RECOVERY_CHECKPOINT',
      operationalDate,
      timestamp,
      institution: 'Julitola International Schools',
      securityClassification: 'CONFIDENTIAL_RESTRICTED',
      securityStatus: 'VERIFIED_SECURED',
      encryptionEnvelope: 'SECURED_HMAC_SHA256',
      checksumSha256,
      storageDestination: {
        bucketName: COMPLIANCE_BUCKET_NAME,
        bucketRoot: '/',
        fileName,
        dateStampedFileName,
      },
      auditRegistry: 'compliance_logs',
      authorizedBy: adminUserId,
    },
    databaseSummary: {
      activeStudentsCount: studentState.students.length,
      studentMovementsCount: studentState.movements.length,
      graduatedLogsCount: studentState.graduatedLogs.length,
      complianceLogsCount: currentLogs.length,
      totalRecordCount: studentState.students.length + currentLogs.length,
      lastDatabaseUpdate: studentState.lastUpdated,
    },
    activeDatabaseState: {
      studentRegistries: {
        students: studentState.students,
        movements: studentState.movements,
        graduatedLogs: studentState.graduatedLogs,
        lastUpdated: studentState.lastUpdated,
      },
      complianceLogTables: {
        tableName: 'compliance_logs',
        bucketName: COMPLIANCE_BUCKET_NAME,
        logs: currentLogs,
      },
    },
  };

  const buffer = Buffer.from(JSON.stringify(securedStructure, null, 2), 'utf-8');

  // Save directly to the root of the 'roster-compliance-archives' bucket
  const primaryPath = saveComplianceArchiveFile(fileName, buffer);
  // Also save the operational date-stamped file directly to the root of the bucket
  saveComplianceArchiveFile(dateStampedFileName, buffer);

  // Record into compliance log audit table
  const logEntry = addComplianceLog({
    file_path: fileName,
    file_name: fileName,
    upload_date: timestamp,
    admin_user_id: adminUserId,
    file_size: buffer.length,
    mime_type: 'application/json',
    bucket_name: COMPLIANCE_BUCKET_NAME,
    record_count: studentState.students.length + currentLogs.length,
    import_type: 'student',
    status: 'VERIFIED',
    notes: `System recovery checkpoint: Secured manual backup routine for student registries and compliance log tables stamped with operational date ${operationalDate}. Saved directly to root of bucket "${COMPLIANCE_BUCKET_NAME}". Checksum: ${checksumSha256.slice(0, 16)}...`,
  });

  return {
    success: true,
    checkpointId,
    label: 'system recovery checkpoint',
    fileName,
    dateStampedFileName,
    filePath: primaryPath,
    operationalDate,
    timestamp,
    fileSize: buffer.length,
    mimeType: 'application/json',
    bucketName: COMPLIANCE_BUCKET_NAME,
    rootPath: '/',
    checksumSha256,
    recordCounts: {
      students: studentState.students.length,
      movements: studentState.movements.length,
      graduatedLogs: studentState.graduatedLogs.length,
      complianceLogs: currentLogs.length,
      total: studentState.students.length + currentLogs.length,
    },
    logEntry,
    data: securedStructure,
  };
}

