import fs from 'fs';
import path from 'path';
import { formatToWAT } from './timeUtils.js';
import { resolveDepartmentHead } from './stakeholderDirectory.js';
import { pushOperationalNotification } from './routes/notifications.js';

export interface TaskAssignment {
  id: string;
  title: string;
  department: string;
  author: string;
  authorRole: string;
  submissionDate: string;
  timestamp: string; // Immutable metadata signature: new Date().toISOString()
  watTimestamp: string; // West Africa Time (WAT, UTC+1)
  uploaderEmail?: string;
  departmentHead?: string;
  departmentHeadEmail?: string;
  departmentHeadPhone?: string;
  status: 'Pending Review' | 'Pending Executive Review' | 'Approved';
  reportType: string;
  fileName?: string;
  summary: string;
  operationalWarningCleared?: boolean;
  kpiMultiplier?: number;
  approvedBy?: string;
  approvedAt?: string;
  approvedAtWAT?: string;
  evaluationScore?: number;
  remedialDirectives?: string[];
  priority?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  source?: string;
  verifiedSealHash?: string;
  exceptionCode?: string;
  rawPayloadSnippet?: string;
  followUpStatus?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  followUpNotes?: Array<{
    id: string;
    note: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
    actorName: string;
    actorRole: string;
    timestamp: string;
    watTimestamp: string;
  }>;
}

const DATA_DIR = path.resolve('server/data');
const TASKS_FILE = path.join(DATA_DIR, 'task_assignments.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

const INITIAL_TASK_ASSIGNMENTS: TaskAssignment[] = [
  {
    id: 'TASK-2026-001',
    title: 'Whole-School Executive Operational Report Audit',
    department: 'Academic Quality & Records',
    author: 'Adedayo Adewunmi',
    authorRole: 'Head of School',
    submissionDate: '2026-10-12',
    timestamp: '2026-10-12T08:30:00.000Z',
    watTimestamp: formatToWAT('2026-10-12T08:30:00.000Z'),
    uploaderEmail: 'adedayo.adewunmi@julitola.edu.ng',
    departmentHead: 'Adedayo Adewunmi',
    departmentHeadEmail: 'adedayo.adewunmi@julitola.edu.ng',
    departmentHeadPhone: '+234 802 345 6789',
    status: 'Pending Review',
    reportType: 'Head of School',
    fileName: 'HOS_Executive_Governance_Report_Week5.pdf',
    summary: 'Executive whole-school operational report detailing curriculum pacing, duty registers, and campus utilities.',
    operationalWarningCleared: false,
    kpiMultiplier: 0.95,
  },
  {
    id: 'TASK-2026-002',
    title: 'Primary School Literacy & Phonics Assessment Register',
    department: 'Primary School',
    author: 'Grace Femmy',
    authorRole: 'Head of Primary',
    submissionDate: '2026-10-12',
    timestamp: '2026-10-12T09:15:00.000Z',
    watTimestamp: formatToWAT('2026-10-12T09:15:00.000Z'),
    uploaderEmail: 'grace.femmy@julitola.edu.ng',
    departmentHead: 'Grace Femmy',
    departmentHeadEmail: 'grace.femmy@julitola.edu.ng',
    departmentHeadPhone: '+234 803 890 1234',
    status: 'Pending Review',
    reportType: 'Head of Primary',
    fileName: 'HOP_Phonics_Reading_Audit_Term1.docx',
    summary: 'Cambridge Primary phonics speed assessment scores and reading fluency logs across Grades 1–6.',
    operationalWarningCleared: false,
    kpiMultiplier: 0.96,
  },
  {
    id: 'TASK-2026-003',
    title: 'Fleet Logistics & Bus Transit Fuel Reconciliation Ledger',
    department: 'Transport & Fleet Logistics',
    author: 'Victoria Adeyemi',
    authorRole: 'Fleet Operations Coordinator',
    submissionDate: '2026-10-12',
    timestamp: '2026-10-12T10:45:00.000Z',
    watTimestamp: formatToWAT('2026-10-12T10:45:00.000Z'),
    uploaderEmail: 'victoria.adeyemi@julitola.edu.ng',
    departmentHead: 'Victoria Adeyemi',
    departmentHeadEmail: 'victoria.adeyemi@julitola.edu.ng',
    departmentHeadPhone: '+234 803 789 0123',
    status: 'Pending Review',
    reportType: 'School Staff Members',
    fileName: 'Fleet_Transit_Fuel_Log_W3.xlsx',
    summary: '5 school bus route manifests, morning pickup logs, and generator fuel burn audit ledger.',
    operationalWarningCleared: false,
    kpiMultiplier: 0.94,
  },
  {
    id: 'TASK-2026-004',
    title: 'Senior Science Practical Laboratory Safety Audit',
    department: 'Science Department',
    author: 'Okehi Sheidu',
    authorRole: 'HOD Science',
    submissionDate: '2026-10-11',
    timestamp: '2026-10-11T14:10:00.000Z',
    watTimestamp: formatToWAT('2026-10-11T14:10:00.000Z'),
    uploaderEmail: 'sheidu.okehi@julitola.edu.ng',
    departmentHead: 'Sheidu Okehi Mohammed',
    departmentHeadEmail: 'sheidu.okehi@julitola.edu.ng',
    departmentHeadPhone: '+234 803 456 7890',
    status: 'Approved',
    reportType: 'Departmental HOD Report',
    fileName: 'Science_Lab_Safety_Inventory.xlsx',
    summary: 'Chemistry and physics laboratory inventory check and safety protocol certification.',
    operationalWarningCleared: true,
    kpiMultiplier: 1.0,
    approvedBy: 'Mr. Ajayi J. Bamidele (Chairman)',
    approvedAt: '2026-10-11T16:20:00.000Z',
    approvedAtWAT: formatToWAT('2026-10-11T16:20:00.000Z'),
    evaluationScore: 100,
  },
];

export function readTaskAssignments(): TaskAssignment[] {
  ensureDataDir();
  if (!fs.existsSync(TASKS_FILE)) {
    if (fs.existsSync(path.join(DATA_DIR, '.pure_production_mode'))) {
      writeTaskAssignments([]);
      return [];
    }
    writeTaskAssignments(INITIAL_TASK_ASSIGNMENTS);
    return INITIAL_TASK_ASSIGNMENTS;
  }
  try {
    const raw = fs.readFileSync(TASKS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Ensure existing records have timestamp & watTimestamp
      return parsed.map((t: TaskAssignment) => ({
        ...t,
        timestamp: t.timestamp || `${t.submissionDate || '2026-10-14'}T08:00:00.000Z`,
        watTimestamp: t.watTimestamp || formatToWAT(t.timestamp || `${t.submissionDate || '2026-10-14'}T08:00:00.000Z`),
        departmentHead: t.departmentHead || resolveDepartmentHead(t.department).name,
        departmentHeadEmail: t.departmentHeadEmail || resolveDepartmentHead(t.department).email,
        departmentHeadPhone: t.departmentHeadPhone || resolveDepartmentHead(t.department).phone,
      }));
    }
  } catch (e) {
    console.error('Error reading task assignments ledger:', e);
  }
  return INITIAL_TASK_ASSIGNMENTS;
}

export function writeTaskAssignments(tasks: TaskAssignment[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error writing task assignments ledger:', e);
  }
}

export function createTaskAssignment(params: {
  title: string;
  department: string;
  author: string;
  authorRole?: string;
  reportType?: string;
  fileName?: string;
  summary?: string;
  priority?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status?: 'Pending Review' | 'Pending Executive Review' | 'Approved';
  kpiMultiplier?: number;
  evaluationScore?: number;
  remedialDirectives?: string[];
  source?: string;
  verifiedSealHash?: string;
  exceptionCode?: string;
  rawPayloadSnippet?: string;
  timestamp?: string;
  watTimestamp?: string;
  uploaderEmail?: string;
  skipNotification?: boolean;
}): TaskAssignment {
  const tasks = readTaskAssignments();
  const now = new Date();
  const timestamp = params.timestamp || now.toISOString();
  const watTimestamp = params.watTimestamp || formatToWAT(timestamp);
  const deptHead = resolveDepartmentHead(params.department);

  const newTask: TaskAssignment = {
    id: `TASK-2026-${String(tasks.length + 1).padStart(3, '0')}`,
    title: params.title || 'Operational Document Ingestion',
    department: params.department || 'Operations & Student Support',
    author: params.author || 'Staff Member',
    authorRole: params.authorRole || 'Staff',
    submissionDate: timestamp.split('T')[0],
    timestamp,
    watTimestamp,
    uploaderEmail: params.uploaderEmail,
    departmentHead: deptHead.name,
    departmentHeadEmail: deptHead.email,
    departmentHeadPhone: deptHead.phone,
    status: params.status || 'Pending Review',
    reportType: params.reportType || 'Operational Report',
    fileName: params.fileName,
    summary: params.summary || 'Operational document uploaded and awaiting executive review and evaluation.',
    operationalWarningCleared: params.status === 'Approved',
    kpiMultiplier: params.kpiMultiplier ?? 0.95,
    evaluationScore: params.evaluationScore,
    remedialDirectives: params.remedialDirectives,
    priority: params.priority || 'MEDIUM',
    source: params.source || 'web_portal',
    verifiedSealHash: params.verifiedSealHash,
    exceptionCode: params.exceptionCode,
    rawPayloadSnippet: params.rawPayloadSnippet,
  };

  tasks.unshift(newTask);
  writeTaskAssignments(tasks);

  if (!params.skipNotification) {
    pushOperationalNotification({
      dedupKey: `task:${newTask.id}`,
      title: `Staff Work Uploaded: ${newTask.title}`,
      message: `${newTask.author} (${newTask.department}) · ${newTask.status}. ${newTask.summary.slice(0, 150)}`,
      type: 'task_submitted',
      priority: newTask.priority || 'MEDIUM',
      targetId: newTask.id,
      targetType: 'task',
      ownerRole: 'ALL',
      actorName: newTask.author,
      actorRole: newTask.authorRole,
      department: newTask.department,
      metricName: `Task ${newTask.id}`,
      targetDate: newTask.submissionDate,
    });
  }

  return newTask;
}

export function approveTaskAssignment(
  taskId: string,
  approvedBy: string,
  evaluationScore?: number,
  kpiMultiplier?: number
): TaskAssignment | null {
  const tasks = readTaskAssignments();
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return null;

  const now = new Date();
  task.status = 'Approved';
  task.approvedBy = approvedBy || 'Executive Leadership';
  task.approvedAt = now.toISOString();
  task.approvedAtWAT = formatToWAT(now);
  task.operationalWarningCleared = true;
  task.evaluationScore = evaluationScore ?? 100;
  task.kpiMultiplier = kpiMultiplier ?? 1.0;

  writeTaskAssignments(tasks);

  pushOperationalNotification({
    title: `Task Approved: ${task.title}`,
    message: `${task.approvedBy} approved ${task.author}'s submission (${task.department}) with ${task.evaluationScore}% evaluation.`,
    type: 'task_approved',
    priority: 'LOW',
    targetId: task.id,
    targetType: 'task',
    ownerRole: 'ALL',
    actorName: task.approvedBy,
    department: task.department,
    metricName: `Task Approved ${task.id}`,
    targetDate: now.toISOString().split('T')[0],
  });

  return task;
}

export function addTaskFollowUp(
  taskId: string,
  params: {
    note: string;
    status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
    actorName: string;
    actorRole: string;
    markApproved?: boolean;
  }
): TaskAssignment | null {
  const tasks = readTaskAssignments();
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return null;

  const now = new Date();
  const ts = now.toISOString();
  const resolvedStatus = params.status || (params.markApproved ? 'RESOLVED' : 'IN_PROGRESS');

  if (!Array.isArray(task.followUpNotes)) {
    task.followUpNotes = [];
  }
  task.followUpNotes.unshift({
    id: `FU-${Date.now()}`,
    note: params.note,
    status: resolvedStatus,
    actorName: params.actorName || 'Executive Leadership',
    actorRole: params.actorRole || 'Chairman',
    timestamp: ts,
    watTimestamp: formatToWAT(now),
  });
  task.followUpStatus = resolvedStatus;

  if (params.markApproved || resolvedStatus === 'RESOLVED') {
    task.status = 'Approved';
    task.operationalWarningCleared = true;
    task.approvedBy = task.approvedBy || `${params.actorName} (${params.actorRole})`;
    task.approvedAt = task.approvedAt || ts;
    task.approvedAtWAT = task.approvedAtWAT || formatToWAT(now);
  }

  writeTaskAssignments(tasks);

  pushOperationalNotification({
    dedupKey: `followup:${task.id}:${Date.now()}`,
    title: `Executive Follow-Up (${resolvedStatus}): ${task.title}`,
    message: `${params.actorName}: ${params.note.slice(0, 180)}`,
    type: 'task_approved',
    priority: resolvedStatus === 'ESCALATED' ? 'HIGH' : 'MEDIUM',
    targetId: task.id,
    targetType: 'task',
    ownerRole: 'ALL',
    actorName: params.actorName,
    actorRole: params.actorRole,
    department: task.department,
    metricName: `Follow-Up ${task.id}`,
    targetDate: ts.split('T')[0],
  });

  return task;
}
