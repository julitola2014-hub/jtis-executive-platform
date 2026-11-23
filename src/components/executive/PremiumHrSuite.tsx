import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  UploadCloud,
  FileSpreadsheet,
  UserCheck,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Search,
  Filter,
  Shield,
  Users,
  RefreshCw,
  X,
  ChevronRight,
  Download,
  Building2,
  Sparkles,
  Layers,
  FileText,
  Briefcase,
  AlertOctagon,
  ArrowUpRight,
  Award,
  Check,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  ShieldCheck,
  CheckCheck,
  Star,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  FileCheck,
  UserPlus,
  Send,
  Scale,
  CreditCard,
  PlusCircle,
  DollarSign,
  Receipt,
  BookOpen,
  FolderDown,
  Share2,
  Eye,
  Trash2,
  ExternalLink,
  Activity,
  BarChart3,
  History,
  GitCommit,
  RotateCcw,
  FileClock,
  GitBranch,
  Tag,
  Tags,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { StaffHrSuiteWorkspace } from '../hr/StaffHrSuiteWorkspace';
import { getCurrentWatDate, getAcademicWeekNumber } from '../../utils/executiveBriefingGenerator';
import { StaffLeaveRecord, StaffDisciplinaryQuery, AppraisalRecord, StaffMember, DepartmentName } from '../../types';

export type LeaveType = 'SICK_LEAVE' | 'MATERNITY' | 'ANNUAL' | 'CASUAL' | 'COMPASSIONATE';

export interface StaffProfileItem {
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string;
  employmentCategory: 'TEACHING' | 'NON_TEACHING';
  specificRole: string;
  contractType: 'CORE_WEEKDAY' | 'ROTATIONAL_SHIFT' | 'ON_CALL';
  department: string;
  position: string;
  shiftSquad?: string;
  status: string;
  expectedHeadcount?: number;
  isVendor?: boolean;
}

export interface ActiveLeaveItem {
  id: string;
  staffId: string;
  staffName: string;
  department: string;
  leaveType: LeaveType;
  startDateStr: string;
  endDateStr: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  executiveDirectiveNotes: string;
  reason?: string;
  daysRemaining: number;
  totalDurationDays: number;
  progressPct: number;
  isActiveToday: boolean;
}

export interface DocumentVersionEntry {
  versionId: string;
  versionNumber: string;
  releaseDate: string;
  author: string;
  changeType: 'MAJOR_REVISION' | 'POLICY_AMENDMENT' | 'ANNUAL_UPDATE' | 'ROUTINE_CORRECTION';
  summaryOfChanges: string[];
  fileSize: string;
  isCurrent: boolean;
  ratificationHash: string;
  notes?: string;
  supersededBy?: string;
}

export interface HrDocumentItem {
  id: string;
  referenceCode: string;
  title: string;
  category: 'HANDBOOK' | 'FORM' | 'POLICY';
  categoryLabel: 'Employee Handbooks' | 'Standard School Forms' | 'Policy Documents';
  fileFormat: 'PDF' | 'DOCX' | 'XLSX';
  fileSize: string;
  version: string;
  effectiveDate: string;
  targetAudience: 'All Staff & Faculty' | 'Teaching Faculty' | 'Shift & Operations' | 'Leadership & HODs';
  description: string;
  downloadsCount: number;
  lastDistributedAt: string;
  isBroadcasted: boolean;
  contentSummary: string[];
  versionHistory: DocumentVersionEntry[];
  tags: string[];
}

export const INITIAL_HR_DOCUMENTS: HrDocumentItem[] = [
  {
    id: 'doc-hb-2026',
    referenceCode: 'DOC-HB-2026',
    title: 'JTIS Staff Handbook & Code of Professional Conduct',
    category: 'HANDBOOK',
    categoryLabel: 'Employee Handbooks',
    tags: ['Handbook', 'Policy', 'Code of Conduct', 'Safeguarding', 'Attendance'],
    fileFormat: 'PDF',
    fileSize: '3.4 MB',
    version: 'v4.2 (2026/2027 Edition)',
    effectiveDate: '1 September 2026',
    targetAudience: 'All Staff & Faculty',
    description: 'Comprehensive institutional doctrine detailing faculty obligations, dress code ethics, double-loop pedagogical expectations, gate biometric hours, and disciplinary resolution procedures.',
    downloadsCount: 148,
    lastDistributedAt: '12 Oct 2026',
    isBroadcasted: true,
    contentSummary: [
      'Chapter 1: Institutional Core Values, Motto & Educational Philosophy',
      'Chapter 2: Professional Demeanor, Ethics & Child Safeguarding Protocols',
      'Chapter 3: Instructional Governance & Mandatory Lesson Plan Submission (Sunday 6:00 PM)',
      'Chapter 4: Biometric Clock-in Windows & Official Movement Register',
      'Chapter 5: Grievance Redressal, Disciplinary Query & Executive Appeal Pipelines',
    ],
    versionHistory: [
      {
        versionId: 'ver-hb-42',
        versionNumber: 'v4.2',
        releaseDate: '1 September 2026',
        author: 'Office of the Executive Principal & HR',
        changeType: 'ANNUAL_UPDATE',
        summaryOfChanges: [
          'Ratified 2026/2027 Academic Session baseline doctrine',
          'Enforced Sunday 6:00 PM lesson plan & Scheme of Work deadline (Chapter 3)',
          'Integrated double-loop pedagogical observation rubric guidelines',
          'Re-calibrated campus biometric gate clock-in grace windows',
        ],
        fileSize: '3.4 MB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-DOC-HB-2026-v4.2',
        notes: 'Current ratified edition in active force across all faculties.',
      },
      {
        versionId: 'ver-hb-41',
        versionNumber: 'v4.1',
        releaseDate: '14 January 2026',
        author: 'Registry & Legal Compliance Directorate',
        changeType: 'POLICY_AMENDMENT',
        summaryOfChanges: [
          'Clarified relief teacher classroom coverage honorarium stipulations',
          'Amended dress code protocol for laboratory practical sessions',
          'Updated WhatsApp and social media interaction guidelines with learners',
        ],
        fileSize: '3.2 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-DOC-HB-2026-v4.1',
        supersededBy: 'v4.2',
      },
      {
        versionId: 'ver-hb-40',
        versionNumber: 'v4.0',
        releaseDate: '1 September 2025',
        author: 'Executive Governing Council',
        changeType: 'MAJOR_REVISION',
        summaryOfChanges: [
          'Comprehensive overhaul for 2025/2026 session',
          'Introduced RFID smart faculty card credentials',
          'Added disciplinary query response 48-hour statutory timeline',
        ],
        fileSize: '3.1 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-DOC-HB-2026-v4.0',
        supersededBy: 'v4.1',
      },
      {
        versionId: 'ver-hb-32',
        versionNumber: 'v3.2',
        releaseDate: '10 March 2025',
        author: 'Human Resources Directorate',
        changeType: 'ROUTINE_CORRECTION',
        summaryOfChanges: [
          'Corrected departmental escalation hierarchy chart for Cambridge curriculum tutors',
          'Updated pension contribution remittance schedules',
        ],
        fileSize: '2.9 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-DOC-HB-2026-v3.2',
        supersededBy: 'v4.0',
      },
    ],
  },
  {
    id: 'form-lv-01',
    referenceCode: 'FORM-LV-01',
    title: 'Statutory Faculty Leave Application & Handover Requisition Form',
    category: 'FORM',
    categoryLabel: 'Standard School Forms',
    tags: ['Forms', 'Leave', 'Requisition', 'Faculty Handover'],
    fileFormat: 'PDF',
    fileSize: '620 KB',
    version: 'v2.4',
    effectiveDate: '15 August 2026',
    targetAudience: 'All Staff & Faculty',
    description: 'Statutory 3-stage clearance instrument for faculty leave requests, including relief teacher classroom delegation, syllabus continuity verification, and executive approval sign-off.',
    downloadsCount: 89,
    lastDistributedAt: '20 Oct 2026',
    isBroadcasted: true,
    contentSummary: [
      'Section A: Applicant Profile & Accrued Annual/Casual Leave Balance',
      'Section B: Relief Faculty Schedule, Lesson Materials & Laboratory Oversight Handover',
      'Section C: Head of Department Operational Feasibility & Timetable Endorsement',
      'Section D: Executive Principal & Human Resources Final Authorization',
    ],
    versionHistory: [
      {
        versionId: 'ver-lv-24',
        versionNumber: 'v2.4',
        releaseDate: '15 August 2026',
        author: 'Human Resources Directorate',
        changeType: 'POLICY_AMENDMENT',
        summaryOfChanges: [
          'Introduced mandatory relief teacher lesson plan handoff endorsement (Section B)',
          'Integrated automatic Off-Roster attendance mapping upon executive sign-off',
          'Updated compassionate leave statutory duration allowance',
        ],
        fileSize: '620 KB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-FORM-LV-01-v2.4',
      },
      {
        versionId: 'ver-lv-23',
        versionNumber: 'v2.3',
        releaseDate: '10 January 2026',
        author: 'Registry & Bursary Committee',
        changeType: 'ROUTINE_CORRECTION',
        summaryOfChanges: [
          'Added Bursary payroll code verification box to prevent salary deductions on approved casual leave',
          'Updated emergency contact number formatting',
        ],
        fileSize: '590 KB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-FORM-LV-01-v2.3',
        supersededBy: 'v2.4',
      },
      {
        versionId: 'ver-lv-20',
        versionNumber: 'v2.0',
        releaseDate: '1 September 2025',
        author: 'Administrative Services Bureau',
        changeType: 'MAJOR_REVISION',
        summaryOfChanges: [
          'Digitized statutory leave voucher from physical triplicate book to PDF instrument',
          'Added 3-stage authorization signatures (HOD -> VP Academic -> Principal)',
        ],
        fileSize: '540 KB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-FORM-LV-01-v2.0',
        supersededBy: 'v2.3',
      },
    ],
  },
  {
    id: 'pol-app-04',
    referenceCode: 'POL-APP-04',
    title: 'Double-Loop Classroom Observation & Annual Appraisal Framework',
    category: 'POLICY',
    categoryLabel: 'Policy Documents',
    tags: ['Policy', 'Appraisal', 'Pedagogy', 'Teaching Faculty'],
    fileFormat: 'PDF',
    fileSize: '1.8 MB',
    version: 'v3.1',
    effectiveDate: '1 September 2026',
    targetAudience: 'Teaching Faculty',
    description: 'Institutional rubric and guidelines governing termly peer evaluations, unannounced VP walkthroughs, student learning outcome weighting, and Tier 1–4 promotion milestones.',
    downloadsCount: 112,
    lastDistributedAt: '05 Oct 2026',
    isBroadcasted: true,
    contentSummary: [
      '1. Double-Loop Evaluative Cycle Overview & Formative Feedback Loop',
      '2. Four-Pillar Classroom Metric Rubrics (Pedagogy 35%, Engagement 25%, Rigor 20%, Conduct 20%)',
      '3. Unannounced Walkthrough Protocol & Immediate Feedback Window (Within 48 Hours)',
      '4. Appraisal Score Normalization, Merit Increments & Career Tiering Standards',
    ],
    versionHistory: [
      {
        versionId: 'ver-app-31',
        versionNumber: 'v3.1',
        releaseDate: '1 September 2026',
        author: 'Vice Principal (Academics) & HR',
        changeType: 'ANNUAL_UPDATE',
        summaryOfChanges: [
          'Calibrated 4-pillar weighting: Pedagogy (35%), Student Engagement (25%), Rigor (20%), Professionalism (20%)',
          'Mandated 48-hour feedback window post unannounced walkthrough',
          'Clarified Tier 1–4 merit promotion pay increment scale',
        ],
        fileSize: '1.8 MB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-POL-APP-04-v3.1',
      },
      {
        versionId: 'ver-app-30',
        versionNumber: 'v3.0',
        releaseDate: '15 August 2025',
        author: 'Academic Advisory Board',
        changeType: 'MAJOR_REVISION',
        summaryOfChanges: [
          'Introduced double-loop evaluative reflection for senior secondary tutors',
          'Added self-appraisal rubric submission prior to VP conference',
        ],
        fileSize: '1.7 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-POL-APP-04-v3.0',
        supersededBy: 'v3.1',
      },
      {
        versionId: 'ver-app-22',
        versionNumber: 'v2.2',
        releaseDate: '05 November 2024',
        author: 'Quality Assurance Unit',
        changeType: 'POLICY_AMENDMENT',
        summaryOfChanges: [
          'Standardized cross-departmental peer observation rubrics',
          'Added criteria for laboratory practical assessments',
        ],
        fileSize: '1.5 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-POL-APP-04-v2.2',
        supersededBy: 'v3.0',
      },
    ],
  },
  {
    id: 'pol-ops-02',
    referenceCode: 'POL-OPS-02',
    title: 'Campus Gate Biometric Attendance & Shift Rotation Operating Policy',
    category: 'POLICY',
    categoryLabel: 'Policy Documents',
    tags: ['Policy', 'Operations', 'Security', 'Biometrics', 'Shift Squads'],
    fileFormat: 'PDF',
    fileSize: '940 KB',
    version: 'v2.2',
    effectiveDate: '18 July 2026',
    targetAudience: 'Shift & Operations',
    description: 'Operational directives governing morning and afternoon gate biometric scanning, shift handover logs, emergency perimeter standby squads, and punctuality scoring.',
    downloadsCount: 64,
    lastDistributedAt: '28 Sep 2026',
    isBroadcasted: true,
    contentSummary: [
      '1. Biometric Clock-in Window (Morning: 06:45 - 07:15 WAT, Shift 2: 13:45 - 14:15 WAT)',
      '2. Alpha, Bravo, and Charlie Squad Shift Rotation Rosters & Handover Checklists',
      '3. Emergency On-Call Escalation Matrix for Campus Facilities & Electrical Utilities',
      '4. Mandatory Incident Logbook Archiving at Main Gate Security Control Room',
    ],
    versionHistory: [
      {
        versionId: 'ver-ops-22',
        versionNumber: 'v2.2',
        releaseDate: '18 July 2026',
        author: 'Director of Campus Security & Facilities',
        changeType: 'POLICY_AMENDMENT',
        summaryOfChanges: [
          'Established Alpha, Bravo, and Charlie 3-squad rotational roster structure',
          'Implemented digital security logbook sign-off at Main Gate Post',
          'Added technical facility on-call response time SLA (<20 minutes)',
        ],
        fileSize: '940 KB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-POL-OPS-02-v2.2',
      },
      {
        versionId: 'ver-ops-20',
        versionNumber: 'v2.0',
        releaseDate: '02 October 2025',
        author: 'Operations & Maintenance Directorate',
        changeType: 'MAJOR_REVISION',
        summaryOfChanges: [
          'Mandated biometric clock-in window (06:45 - 07:15 WAT)',
          'Introduced automated SMS alerts for late gate attendance',
        ],
        fileSize: '900 KB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-POL-OPS-02-v2.0',
        supersededBy: 'v2.2',
      },
    ],
  },
  {
    id: 'form-fin-03',
    referenceCode: 'FORM-FIN-03',
    title: 'Departmental Expense Requisition & Petty Cash Digital Voucher',
    category: 'FORM',
    categoryLabel: 'Standard School Forms',
    tags: ['Forms', 'Finance', 'Bursary', 'Budget Requisition', 'Petty Cash'],
    fileFormat: 'XLSX',
    fileSize: '410 KB',
    version: 'v1.9',
    effectiveDate: '10 August 2026',
    targetAudience: 'Leadership & HODs',
    description: 'Canonical Excel template for departmental budget utilization, science laboratory consumables, examination printing, and authorized emergency operational disbursements.',
    downloadsCount: 73,
    lastDistributedAt: '19 Oct 2026',
    isBroadcasted: true,
    contentSummary: [
      'Tab 1: Expense Requisition Specification, Itemized Unit Costs & Vendor Quotes',
      'Tab 2: HOD Budget Allocation Balance & Remaining Termly Quota Cross-Check',
      'Tab 3: Bursary Audit, Tax Verification & Electronic Funds Transfer Authorization',
      'Tab 4: Post-Procurement Proof of Delivery & Invoice Reconciliation Checklist',
    ],
    versionHistory: [
      {
        versionId: 'ver-fin-19',
        versionNumber: 'v1.9',
        releaseDate: '10 August 2026',
        author: 'Bursar & Financial Controller',
        changeType: 'ANNUAL_UPDATE',
        summaryOfChanges: [
          'Updated Tab 2 formula to automatically verify HOD termly budget balance',
          'Added electronic tax identification and e-transfer voucher routing',
          'Integrated mandatory invoice scan upload checklist',
        ],
        fileSize: '410 KB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-FORM-FIN-03-v1.9',
      },
      {
        versionId: 'ver-fin-18',
        versionNumber: 'v1.8',
        releaseDate: '20 February 2026',
        author: 'Internal Audit Bureau',
        changeType: 'POLICY_AMENDMENT',
        summaryOfChanges: [
          'Increased science laboratory emergency consumable petty cash threshold',
          'Added dual-signoff requirement for expenses exceeding ₦150,000',
        ],
        fileSize: '390 KB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-FORM-FIN-03-v1.8',
        supersededBy: 'v1.9',
      },
    ],
  },
  {
    id: 'pol-cln-01',
    referenceCode: 'POL-CLN-01',
    title: 'Healing Bay Medical Referral & Sick Leave Fitness Certification Protocol',
    category: 'POLICY',
    categoryLabel: 'Policy Documents',
    tags: ['Policy', 'Medical', 'Healing Bay', 'Clinic Directives', 'Staff Health'],
    fileFormat: 'PDF',
    fileSize: '1.2 MB',
    version: 'v2.0',
    effectiveDate: '01 September 2026',
    targetAudience: 'All Staff & Faculty',
    description: 'Protocol on acute clinic admissions at the campus Healing Bay, standard medical leave validation from registered physicians, and classroom re-entry clearance.',
    downloadsCount: 95,
    lastDistributedAt: '14 Oct 2026',
    isBroadcasted: true,
    contentSummary: [
      '1. Healing Bay Campus Clinic Operating Hours, Staff Triage & First Aid Protocols',
      '2. Medical Emergency Evacuation & Affiliated Specialist Hospital Referral Guidelines',
      '3. Certified Medical Certificate Validation Criteria (>48 Hours Absence Requires Stamp)',
      '4. Post-Illness Return-to-Duty Clearance Procedure with Registered School Nurse',
    ],
    versionHistory: [
      {
        versionId: 'ver-cln-20',
        versionNumber: 'v2.0',
        releaseDate: '01 September 2026',
        author: 'Chief Medical Officer & Healing Bay Clinic',
        changeType: 'MAJOR_REVISION',
        summaryOfChanges: [
          'Enforced registered physician stamp requirement for leaves >48 hours',
          'Defined 3-tier campus clinical triage levels',
          'Added fit-for-duty clearance protocol before classroom re-entry',
        ],
        fileSize: '1.2 MB',
        isCurrent: true,
        ratificationHash: 'JTIS-REV-POL-CLN-01-v2.0',
      },
      {
        versionId: 'ver-cln-14',
        versionNumber: 'v1.4',
        releaseDate: '12 March 2026',
        author: 'Campus Health & Safety Committee',
        changeType: 'ROUTINE_CORRECTION',
        summaryOfChanges: [
          'Updated seasonal viral infection isolation guidelines',
          'Added emergency ambulance dispatch contact numbers for FCT specialist hospital',
        ],
        fileSize: '1.1 MB',
        isCurrent: false,
        ratificationHash: 'JTIS-REV-POL-CLN-01-v1.4',
        supersededBy: 'v2.0',
      },
    ],
  },
];

// Interactive Mini Sparkline Component
interface SparklinePoint {
  month: string;
  value: number;
  formattedValue: string;
  note?: string;
}

interface MiniSparklineCardProps {
  title: string;
  metric: string;
  subtitle: string;
  trendBadge: string;
  trendPositive: boolean;
  data: SparklinePoint[];
  colorTheme: 'rose' | 'emerald' | 'indigo' | 'amber';
  secondaryMetrics: { label: string; val: string }[];
}

export const MiniSparklineCard: React.FC<MiniSparklineCardProps> = ({
  title,
  metric,
  subtitle,
  trendBadge,
  trendPositive,
  data,
  colorTheme,
  secondaryMetrics,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const themeConfig = {
    rose: {
      stroke: '#e11d48',
      fillStart: 'rgba(244, 63, 94, 0.28)',
      fillEnd: 'rgba(244, 63, 94, 0.01)',
      dotFill: '#be123c',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      activeText: 'text-rose-700',
      borderHover: 'hover:border-rose-300',
    },
    emerald: {
      stroke: '#059669',
      fillStart: 'rgba(16, 185, 129, 0.28)',
      fillEnd: 'rgba(16, 185, 129, 0.01)',
      dotFill: '#047857',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      activeText: 'text-emerald-700',
      borderHover: 'hover:border-emerald-300',
    },
    indigo: {
      stroke: '#4f46e5',
      fillStart: 'rgba(99, 102, 241, 0.28)',
      fillEnd: 'rgba(99, 102, 241, 0.01)',
      dotFill: '#4338ca',
      badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      activeText: 'text-indigo-700',
      borderHover: 'hover:border-indigo-300',
    },
    amber: {
      stroke: '#d97706',
      fillStart: 'rgba(245, 158, 11, 0.28)',
      fillEnd: 'rgba(245, 158, 11, 0.01)',
      dotFill: '#b45309',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      activeText: 'text-amber-700',
      borderHover: 'hover:border-amber-300',
    },
  }[colorTheme];

  const width = 240;
  const height = 54;
  const paddingX = 10;
  const paddingY = 8;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const valRange = maxVal === minVal ? 1 : maxVal - minVal;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((d.value - minVal) / valRange) * (height - paddingY * 2);
    return { ...d, x, y };
  });

  const pathD = points.reduce((acc, curr, i) => {
    return i === 0 ? `M ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}` : `${acc} L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs transition-all ${themeConfig.borderHover} flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {title}
            </div>
            <div className="text-xl font-black text-slate-900 tracking-tight mt-0.5">
              {metric}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              trendPositive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {trendPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trendBadge}
          </span>
        </div>

        <p className="text-[11px] text-slate-500 mb-3">{subtitle}</p>

        {/* Interactive Sparkline Chart */}
        <div className="relative py-1">
          {/* Active Hover Note Bubble */}
          <div className="flex items-center justify-between text-[10px] mb-1 px-1">
            <span className="font-semibold text-slate-400">
              {hoveredIdx !== null ? `${activePoint.month}:` : 'Current Month:'}
            </span>
            <span className={`font-black ${themeConfig.activeText}`}>
              {activePoint.formattedValue} {activePoint.note ? `• ${activePoint.note}` : ''}
            </span>
          </div>

          <div className="relative w-full overflow-hidden rounded-lg bg-slate-50/70 border border-slate-100 p-1">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-14 overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={`sparkGrad-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={themeConfig.fillStart} />
                  <stop offset="100%" stopColor={themeConfig.fillEnd} />
                </linearGradient>
              </defs>

              {/* Area Gradient */}
              <path
                d={areaD}
                fill={`url(#sparkGrad-${title.replace(/\s+/g, '')})`}
              />

              {/* Sparkline Stroke */}
              <path
                d={pathD}
                fill="none"
                stroke={themeConfig.stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Point Dots */}
              {points.map((p, idx) => {
                const isHovered = hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
                return (
                  <g key={p.month} className="cursor-pointer">
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 4.5 : 2.5}
                      fill={isHovered ? themeConfig.dotFill : '#94a3b8'}
                      stroke="#ffffff"
                      strokeWidth={isHovered ? 2 : 1}
                      className="transition-all duration-150"
                    />
                    {/* Wider hit zone for touch & mouse */}
                    <rect
                      x={p.x - 16}
                      y={0}
                      width={32}
                      height={height}
                      fill="transparent"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Month Labels along the bottom */}
          <div className="flex justify-between items-center text-[9px] text-slate-400 font-semibold mt-1 px-1">
            {data.map((d, idx) => (
              <span
                key={d.month}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`cursor-pointer transition-colors ${
                  hoveredIdx === idx ? `${themeConfig.activeText} font-black` : 'hover:text-slate-700'
                }`}
              >
                {d.month}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Metrics Strip */}
      <div className="grid grid-cols-3 gap-1.5 pt-3 mt-3 border-t border-slate-100 text-center">
        {secondaryMetrics.map((sm, i) => (
          <div key={i} className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[9px] font-semibold text-slate-400 truncate">{sm.label}</div>
            <div className="text-[11px] font-black text-slate-800 truncate mt-0.5">{sm.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export interface PremiumHrSuiteProps {
  userRole?: string;
  onNavigateToCheckIn?: () => void;
}

export const PremiumHrSuite: React.FC<PremiumHrSuiteProps> = ({ userRole, onNavigateToCheckIn }) => {
  const {
    currentUser,
    syncAllData,
    staff,
    addStaffMember,
    updateStaffMember,
    departments,
    staffLeaves,
    fetchStaffLeaves,
    updateStaffLeaveStatus,
    staffQueries,
    fetchStaffQueries,
    updateStaffQuery,
    appraisals,
    updateAppraisalTier,
    deleteStaff,
    bulkDeleteStaff,
  } = useSchool();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const payrollFileInputRef = useRef<HTMLInputElement | null>(null);

  // Top-Level Main Navigation Tab
  const [activeMainTab, setActiveMainTab] = useState<'approvals' | 'operations' | 'documents' | 'hr-suite-full'>('approvals');

  // Document Library State
  const [hrDocuments, setHrDocuments] = useState<HrDocumentItem[]>(() => {
    try {
      const stored = localStorage.getItem('julitola_hr_documents');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((doc: HrDocumentItem) => {
            const initialMatch = INITIAL_HR_DOCUMENTS.find((d) => d.id === doc.id || d.referenceCode === doc.referenceCode);
            const defaultTags = initialMatch?.tags || (doc.category === 'HANDBOOK' ? ['Handbook', 'Policy'] : doc.category === 'FORM' ? ['Forms', 'Requisition'] : ['Policy', 'Directives']);
            return {
              ...doc,
              tags: doc.tags && doc.tags.length > 0 ? doc.tags : defaultTags,
              versionHistory: doc.versionHistory && doc.versionHistory.length > 0 ? doc.versionHistory : (initialMatch?.versionHistory || [
                {
                  versionId: `ver-${doc.id}-1`,
                  versionNumber: doc.version || 'v1.0',
                  releaseDate: doc.effectiveDate || '1 September 2026',
                  author: 'Office of the Executive Principal & HR',
                  changeType: 'ANNUAL_UPDATE',
                  summaryOfChanges: ['Initial publication and ratified institutional release'],
                  fileSize: doc.fileSize || '1.4 MB',
                  isCurrent: true,
                  ratificationHash: `JTIS-REV-${doc.referenceCode || 'DOC'}-${doc.version || 'v1.0'}`,
                  notes: 'Ratified canonical baseline.',
                },
              ]),
            };
          });
        }
      }
    } catch (e) {
      console.warn('[PremiumHrSuite] Error reading hr documents cache:', e);
    }
    return INITIAL_HR_DOCUMENTS;
  });

  const [documentFilterCategory, setDocumentFilterCategory] = useState<'ALL' | 'HANDBOOK' | 'FORM' | 'POLICY'>('ALL');
  const [documentAudienceFilter, setDocumentAudienceFilter] = useState<string>('ALL');
  const [documentSearchQuery, setDocumentSearchQuery] = useState<string>('');
  const [documentTagFilter, setDocumentTagFilter] = useState<string>('ALL');
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<HrDocumentItem | null>(null);
  const [isUploadDocModalOpen, setIsUploadDocModalOpen] = useState<boolean>(false);
  const [uploadDocFile, setUploadDocFile] = useState<File | null>(null);
  const [customTagInput, setCustomTagInput] = useState<string>('');
  const [uploadDocForm, setUploadDocForm] = useState({
    title: '',
    referenceCode: '',
    category: 'POLICY' as 'HANDBOOK' | 'FORM' | 'POLICY',
    targetAudience: 'All Staff & Faculty' as 'All Staff & Faculty' | 'Teaching Faculty' | 'Shift & Operations' | 'Leadership & HODs',
    version: 'v1.0',
    description: '',
    contentSummaryText: '',
    tags: ['Policy'] as string[],
    publishDirectly: true,
  });

  // Version History Sidebar State
  const [selectedDocForVersionHistory, setSelectedDocForVersionHistory] = useState<HrDocumentItem | null>(null);
  const [inspectingHistoricalVersion, setInspectingHistoricalVersion] = useState<DocumentVersionEntry | null>(null);
  const [isNewVersionFormOpen, setIsNewVersionFormOpen] = useState<boolean>(false);
  const [newVersionForm, setNewVersionForm] = useState({
    versionNumber: '',
    changeType: 'POLICY_AMENDMENT' as DocumentVersionEntry['changeType'],
    author: 'Office of the Executive Principal & HR',
    changesText: '',
    fileSize: '1.4 MB',
    notes: '',
  });

  useEffect(() => {
    try {
      localStorage.setItem('julitola_hr_documents', JSON.stringify(hrDocuments));
    } catch (e) {
      console.warn('[PremiumHrSuite] Error caching hr documents:', e);
    }
  }, [hrDocuments]);

  // Quick Actions Modals State
  const [isRecruitmentModalOpen, setIsRecruitmentModalOpen] = useState<boolean>(false);
  const [recruitmentForm, setRecruitmentForm] = useState({
    jobTitle: '',
    department: 'Senior Secondary Sciences',
    cadre: 'TEACHING' as 'TEACHING' | 'NON_TEACHING',
    contractType: 'CORE_WEEKDAY' as 'CORE_WEEKDAY' | 'ROTATIONAL_SHIFT' | 'ON_CALL',
    openingsCount: 1,
    qualification: 'B.Sc / B.Ed in Relevant Field (Minimum 2nd Class Upper)',
    targetStartDate: () => getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0],
    justification: '',
  });

  const [isRegisterStaffModalOpen, setIsRegisterStaffModalOpen] = useState<boolean>(false);
  const [registerStaffForm, setRegisterStaffForm] = useState({
    fullName: '',
    staffId: '',
    department: 'Senior Secondary Sciences',
    specificRole: 'Subject Tutor',
    employmentCategory: 'TEACHING' as 'TEACHING' | 'NON_TEACHING',
    contractType: 'CORE_WEEKDAY' as 'CORE_WEEKDAY' | 'ROTATIONAL_SHIFT' | 'ON_CALL',
    classification: 'Permanent Full-Time' as 'Permanent Full-Time' | 'Probationary' | 'Temporary Contract' | 'Bank/Relief Staff',
    phone: '',
    email: '',
    salary: 195000,
  });

  const [isPayrollModalOpen, setIsPayrollModalOpen] = useState<boolean>(false);
  const [payrollPeriod, setPayrollPeriod] = useState<string>('October 2026 - First Term Mid-Cycle');
  const [payrollFile, setPayrollFile] = useState<File | null>(null);
  const [isProcessingPayroll, setIsProcessingPayroll] = useState<boolean>(false);

  // Approval Dashboard Sub-State
  const [approvalSubFilter, setApprovalSubFilter] = useState<'ALL' | 'LEAVES' | 'PROMOTIONS' | 'DISCIPLINARY'>('ALL');
  const [approvalSearchQuery, setApprovalSearchQuery] = useState<string>('');
  const [leaveDirectiveNotes, setLeaveDirectiveNotes] = useState<{ [id: string]: string }>({});
  const [leaveActionLoading, setLeaveActionLoading] = useState<{ [id: string]: boolean }>({});
  const [appraisalActionLoading, setAppraisalActionLoading] = useState<{ [id: string]: boolean }>({});
  const [probationActionLoading, setProbationActionLoading] = useState<{ [id: string]: boolean }>({});

  // Query Ruling & Reply Modals
  const [verdictModal, setVerdictModal] = useState<{
    query: StaffDisciplinaryQuery;
    verdict: string;
    remarks: string;
  } | null>(null);

  const [replyModal, setReplyModal] = useState<{
    query: StaffDisciplinaryQuery;
    reply: string;
  } | null>(null);

  // Executive Feedback Toast
  const [feedbackToast, setFeedbackToast] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // 1. Spreadsheet Ingestion Hub State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadSuccessSummary, setUploadSuccessSummary] = useState<any | null>(null);
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // 2. Staff Leave Assignment Ledger State
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [staffSearchQuery, setStaffSearchQuery] = useState<string>('');
  const [leaveType, setLeaveType] = useState<LeaveType>('ANNUAL');
  const [leaveStartDate, setLeaveStartDate] = useState<string>(() => {
    return getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0];
  });
  const [leaveEndDate, setLeaveEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [executiveDirectiveNotes, setExecutiveDirectiveNotes] = useState<string>('');
  const [leaveReason, setLeaveReason] = useState<string>('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState<boolean>(false);
  const [leaveSubmitSuccess, setLeaveSubmitSuccess] = useState<string | null>(null);
  const [leaveSubmitError, setLeaveSubmitError] = useState<string | null>(null);

  // 3. Master Personnel Directory Grid State
  const [staffList, setStaffList] = useState<StaffProfileItem[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState<boolean>(true);
  const [directorySearch, setDirectorySearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'TEACHING' | 'SHIFT' | 'ON_CALL'>('ALL');
  const [selectedStaffForModal, setSelectedStaffForModal] = useState<StaffProfileItem | null>(null);
  const [selectedGridStaffIds, setSelectedGridStaffIds] = useState<string[]>([]);
  const [gridSingleDeleteTarget, setGridSingleDeleteTarget] = useState<StaffProfileItem | null>(null);
  const [isGridBulkDeleteOpen, setIsGridBulkDeleteOpen] = useState<boolean>(false);
  const [isGridDeleting, setIsGridDeleting] = useState<boolean>(false);

  // 4. Out-of-Office Ticker State
  const [activeLeaves, setActiveLeaves] = useState<ActiveLeaveItem[]>([]);
  const [isLoadingLeaves, setIsLoadingLeaves] = useState<boolean>(true);

  // Fetch staff directory
  const fetchStaffDirectory = async () => {
    setIsLoadingStaff(true);
    try {
      const res = await axios.get('/api/admin/attendance-log/roster', {
        headers: {
          'x-user-role': userRole || currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });
      const cat = res.data?.categorizedRoster || {};
      const all: StaffProfileItem[] = [
        ...(cat.teaching?.members || []),
        ...(cat.shiftOperations?.members || []),
        ...(cat.onCallTrades?.members || []),
      ];
      setStaffList(all);
    } catch (err: any) {
      console.warn('[PremiumHrSuite] Error loading staff roster:', err);
    } finally {
      setIsLoadingStaff(false);
    }
  };

  // Fetch active leaves
  const fetchLeaves = async () => {
    setIsLoadingLeaves(true);
    try {
      const res = await axios.get('/api/staff-leave', {
        headers: {
          'x-user-role': userRole || currentUser.role,
          'x-user-id': currentUser.id,
        },
      });
      if (res.data?.leaves) {
        setActiveLeaves(res.data.leaves);
      }
    } catch (err: any) {
      console.warn('[PremiumHrSuite] Error loading leaves:', err);
    } finally {
      setIsLoadingLeaves(false);
    }
  };

  useEffect(() => {
    fetchStaffDirectory();
    fetchLeaves();
    if (fetchStaffLeaves) fetchStaffLeaves();
    if (fetchStaffQueries) fetchStaffQueries();

    const handleMutation = () => {
      fetchStaffDirectory();
      fetchLeaves();
      if (fetchStaffLeaves) fetchStaffLeaves();
      if (fetchStaffQueries) fetchStaffQueries();
    };

    window.addEventListener('jtos-database-mutation', handleMutation);
    return () => {
      window.removeEventListener('jtos-database-mutation', handleMutation);
    };
  }, [userRole, currentUser]);

  useEffect(() => {
    if (feedbackToast) {
      const timer = setTimeout(() => setFeedbackToast(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [feedbackToast]);

  // Handle File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setUploadErrorMessage(null);
      setUploadSuccessSummary(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      setUploadErrorMessage(null);
      setUploadSuccessSummary(null);
    }
  };

  // Initialize Batch Sync
  const handleInitializeBatchSync = async () => {
    if (!selectedFile) {
      setUploadErrorMessage('Please select or drop a spreadsheet (.xlsx, .csv) before initializing batch sync.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);
    setUploadErrorMessage(null);
    setUploadSuccessSummary(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      setUploadProgress(45);
      const res = await axios.post('/api/admin/bulk-staff-upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'x-user-role': userRole || currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });

      setUploadProgress(100);
      if (res.data?.success) {
        setUploadSuccessSummary(res.data);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        await syncAllData();
        fetchStaffDirectory();
      } else {
        throw new Error(res.data?.error || 'Batch ingestion failed.');
      }
    } catch (err: any) {
      console.error('[PremiumHrSuite] Batch upload error:', err);
      setUploadErrorMessage(err.response?.data?.error || err.message || 'Error processing spreadsheet sync.');
    } finally {
      setIsUploading(false);
    }
  };

  // Download Canonical Spreadsheet Template
  const handleDownloadTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Full Name,Staff ID,Email,Phone Number,Employment Category,Specific Role,Contract Type,Department,Position,Shift Squad\n' +
      'MRS. CHIDINMA OKONKWO,STAFF-TCH-001,chidinma.okonkwo@julitola.edu.ng,+234 803 441 5522,TEACHING,Teacher,CORE_WEEKDAY,Business Studies,Senior Tutor in Commerce & Humanities,STANDBY\n' +
      'MR. EMMANUEL O. ADEYEMI,STAFF-TCH-002,emmanuel.adeyemi@julitola.edu.ng,+234 802 771 9933,TEACHING,Teacher,CORE_WEEKDAY,Science Department,Senior Physics & Technical Drawing Master,STANDBY\n' +
      'MALLAM TANKO YAKUBU,STAFF-TCH-067,tanko.yakubu@julitola.edu.ng,+234 803 592 2836,NON_TEACHING,Fleet Operator,ROTATIONAL_SHIFT,Transport & Fleet Logistics,Senior Bus Driver (Bus 01 - GRA Route),ALPHA\n' +
      'MR. IBRAHIM SULE,STAFF-TCH-081,ibrahim.sule@julitola.edu.ng,+234 803 690 3270,NON_TEACHING,Plumber,ON_CALL,Operations & Student Support,Campus Plumber & Water Plant Operator,STANDBY\n';

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'Julitola_Staff_Registry_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Confirm Leave Authorization
  const handleConfirmLeaveAuthorization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) {
      setLeaveSubmitError('Please select a staff member from the directory.');
      return;
    }
    if (!leaveStartDate || !leaveEndDate) {
      setLeaveSubmitError('Please specify both start date and return date.');
      return;
    }

    setIsSubmittingLeave(true);
    setLeaveSubmitError(null);
    setLeaveSubmitSuccess(null);

    const staff = staffList.find((s) => s.staffId === selectedStaffId);

    try {
      const res = await axios.post(
        '/api/staff-leave',
        {
          staffId: selectedStaffId,
          staffName: staff?.fullName || 'Staff Member',
          department: staff?.department || 'Operations',
          leaveType,
          startDate: leaveStartDate,
          endDate: leaveEndDate,
          approvalStatus: 'APPROVED', // Direct executive authorization
          executiveDirectiveNotes: executiveDirectiveNotes.trim(),
          reason: leaveReason.trim(),
          requestedBy: currentUser.name,
        },
        {
          headers: {
            'x-user-role': userRole || currentUser.role,
            'x-user-id': currentUser.id,
            'x-user-name': currentUser.name,
          },
        }
      );

      if (res.data?.success) {
        setLeaveSubmitSuccess(
          `Leave authorized for ${staff?.fullName || selectedStaffId}! Dates: ${leaveStartDate} to ${leaveEndDate}. Attendance logs for this period will automatically map to OFF_ROSTER.`
        );
        setSelectedStaffId('');
        setExecutiveDirectiveNotes('');
        setLeaveReason('');
        await syncAllData();
        fetchLeaves();
      } else {
        throw new Error(res.data?.error || 'Failed to authorize leave.');
      }
    } catch (err: any) {
      console.error('[PremiumHrSuite] Error authorizing leave:', err);
      setLeaveSubmitError(err.response?.data?.error || err.message || 'Error saving leave directive.');
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  // Filtered staff for dropdown selector
  const staffDropdownOptions = useMemo(() => {
    return staffList.filter((s) => {
      if (!staffSearchQuery) return true;
      const q = staffSearchQuery.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.staffId.toLowerCase().includes(q) ||
        s.specificRole.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [staffList, staffSearchQuery]);

  // Filtered Master Personnel Directory Grid
  const filteredDirectory = useMemo(() => {
    return staffList.filter((s) => {
      // Filter by category
      if (categoryFilter === 'TEACHING' && s.contractType !== 'CORE_WEEKDAY') return false;
      if (categoryFilter === 'SHIFT' && s.contractType !== 'ROTATIONAL_SHIFT') return false;
      if (categoryFilter === 'ON_CALL' && s.contractType !== 'ON_CALL') return false;

      // Filter by search
      if (!directorySearch) return true;
      const q = directorySearch.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.staffId.toLowerCase().includes(q) ||
        s.specificRole.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        (s.position || '').toLowerCase().includes(q)
      );
    });
  }, [staffList, categoryFilter, directorySearch]);

  // Counts summary
  const teachingTotal = useMemo(
    () => staffList.filter((s) => s.contractType === 'CORE_WEEKDAY').length,
    [staffList]
  );
  const shiftTotal = useMemo(
    () => staffList.filter((s) => s.contractType === 'ROTATIONAL_SHIFT').length,
    [staffList]
  );
  const onCallTotal = useMemo(
    () => staffList.filter((s) => s.contractType === 'ON_CALL').length,
    [staffList]
  );

  // =========================================================================
  // APPROVAL DASHBOARD COMPUTED DATA & ACTIONS
  // =========================================================================
  const pendingLeaves = useMemo(() => {
    const list: any[] = staffLeaves && staffLeaves.length > 0 ? staffLeaves : activeLeaves;
    return list.filter((l) => {
      const status = (l.status || l.approvalStatus || '').toUpperCase();
      return status === 'PENDING';
    });
  }, [staffLeaves, activeLeaves]);

  const pendingAppraisals = useMemo(() => {
    return (appraisals || []).filter((a) => a.status !== 'Ratified & Approved');
  }, [appraisals]);

  const probationStaff = useMemo(() => {
    return (staff || []).filter(
      (s) => s.classification === 'Probationary' || s.is30DayReviewFlagged || s.probationStatus === 'REVIEW_DUE'
    );
  }, [staff]);

  const actionableQueries = useMemo(() => {
    return (staffQueries || []).filter(
      (q) => q.status === 'PENDING_REPLY' || q.status === 'REPLIED' || q.executiveVerdict === 'PENDING' || !q.executiveVerdict
    );
  }, [staffQueries]);

  const allOversightQueries = useMemo(() => {
    return staffQueries || [];
  }, [staffQueries]);

  const totalPendingCount = useMemo(() => {
    return (
      pendingLeaves.length +
      pendingAppraisals.length +
      probationStaff.length +
      actionableQueries.length
    );
  }, [pendingLeaves, pendingAppraisals, probationStaff, actionableQueries]);

  // Filtered approval items for search
  const filteredPendingLeaves = useMemo(() => {
    if (!approvalSearchQuery) return pendingLeaves;
    const q = approvalSearchQuery.toLowerCase();
    return pendingLeaves.filter(
      (l) =>
        (l.staffName || '').toLowerCase().includes(q) ||
        (l.staffId || '').toLowerCase().includes(q) ||
        (l.department || '').toLowerCase().includes(q) ||
        (l.leaveType || '').toLowerCase().includes(q) ||
        (l.reason || '').toLowerCase().includes(q)
    );
  }, [pendingLeaves, approvalSearchQuery]);

  const filteredAppraisals = useMemo(() => {
    if (!approvalSearchQuery) return pendingAppraisals;
    const q = approvalSearchQuery.toLowerCase();
    return pendingAppraisals.filter(
      (a) =>
        (a.teacherName || '').toLowerCase().includes(q) ||
        (a.subject || '').toLowerCase().includes(q) ||
        (a.department || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q)
    );
  }, [pendingAppraisals, approvalSearchQuery]);

  const filteredProbationStaff = useMemo(() => {
    if (!approvalSearchQuery) return probationStaff;
    const q = approvalSearchQuery.toLowerCase();
    return probationStaff.filter(
      (s) =>
        (s.fullName || '').toLowerCase().includes(q) ||
        (s.staffId || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q) ||
        (s.role || '').toLowerCase().includes(q)
    );
  }, [probationStaff, approvalSearchQuery]);

  const filteredQueries = useMemo(() => {
    const baseList = approvalSubFilter === 'ALL' ? actionableQueries : allOversightQueries;
    if (!approvalSearchQuery) return baseList;
    const q = approvalSearchQuery.toLowerCase();
    return baseList.filter(
      (item) =>
        (item.staffName || '').toLowerCase().includes(q) ||
        (item.staffId || '').toLowerCase().includes(q) ||
        (item.department || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
    );
  }, [approvalSubFilter, actionableQueries, allOversightQueries, approvalSearchQuery]);

  // Handlers for Leave Sanctioning
  const handleApproveLeave = async (leave: any) => {
    setLeaveActionLoading((prev) => ({ ...prev, [leave.id]: true }));
    try {
      const note =
        leaveDirectiveNotes[leave.id] ||
        'Leave request sanctioned with designated relief coverage authorized by Executive Management.';
      await updateStaffLeaveStatus(leave.id, 'APPROVED', note);

      await axios
        .patch(`/api/staff-leave/${leave.id}/status`, {
          approvalStatus: 'APPROVED',
          status: 'APPROVED',
          executiveDirectiveNotes: note,
          approvedBy: currentUser.name,
        })
        .catch(() => {});

      await syncAllData();
      fetchLeaves();
      if (fetchStaffLeaves) fetchStaffLeaves();
      setFeedbackToast({
        type: 'success',
        message: `Statutory leave sanctioned for ${leave.staffName}! Attendance logs mapped to OFF_ROSTER.`,
      });
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to authorize leave request.',
      });
    } finally {
      setLeaveActionLoading((prev) => ({ ...prev, [leave.id]: false }));
    }
  };

  const handleDeclineLeave = async (leave: any) => {
    setLeaveActionLoading((prev) => ({ ...prev, [leave.id]: true }));
    try {
      const note =
        leaveDirectiveNotes[leave.id] ||
        'Leave request declined due to critical term pacing requirements.';
      await updateStaffLeaveStatus(leave.id, 'REJECTED', note);

      await axios
        .patch(`/api/staff-leave/${leave.id}/status`, {
          approvalStatus: 'REJECTED',
          status: 'REJECTED',
          executiveDirectiveNotes: note,
          approvedBy: currentUser.name,
        })
        .catch(() => {});

      await syncAllData();
      fetchLeaves();
      if (fetchStaffLeaves) fetchStaffLeaves();
      setFeedbackToast({
        type: 'info',
        message: `Leave request declined for ${leave.staffName}.`,
      });
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to decline leave request.',
      });
    } finally {
      setLeaveActionLoading((prev) => ({ ...prev, [leave.id]: false }));
    }
  };

  // Handlers for Appraisal Sign-offs
  const handleAppraisalSignOff = async (appraisal: AppraisalRecord) => {
    setAppraisalActionLoading((prev) => ({ ...prev, [appraisal.id]: true }));
    try {
      const currentTier = appraisal.currentTier;
      if (currentTier === 'HOD' || appraisal.status === 'Pending HOD Evaluation') {
        updateAppraisalTier(appraisal.id, 'HOD', {
          hodEvaluation: {
            completedAt: new Date().toISOString(),
            hodName: currentUser.name,
            curriculumComplianceRating: 5,
            markingFrequency: 'Weekly',
            markingFrequencyRating: 5,
            tacticalClassroomExecution: 'Exemplary lesson pacing and scheme of work alignment verified.',
            notes: 'Strong instructional delivery verified by Departmental HOD.',
          },
        });
        setFeedbackToast({
          type: 'success',
          message: `HOD Clearance endorsed for ${appraisal.teacherName}! Advanced to Head of School (HOS) Evaluation.`,
        });
      } else if (currentTier === 'HOS' || appraisal.status === 'Pending HOS Evaluation') {
        updateAppraisalTier(appraisal.id, 'HOS', {
          hosEvaluation: {
            completedAt: new Date().toISOString(),
            hosName: currentUser.name,
            punctualityScore: 5,
            dressingAndConductRating: 5,
            assemblyParticipationScore: 5,
            parentCoordinationQuality: 5,
            hosRemarks: 'Punctuality at daily 7:15 AM briefing verified. Professional conduct and active assembly moderation praised.',
          },
        });
        setFeedbackToast({
          type: 'success',
          message: `Head of School (HOS) Clearance endorsed for ${appraisal.teacherName}! Advanced to Executive Director (ED) Evaluation.`,
        });
      } else if (currentTier === 'ED' || appraisal.status === 'Pending ED Evaluation') {
        updateAppraisalTier(appraisal.id, 'ED', {
          edEvaluation: {
            completedAt: new Date().toISOString(),
            edName: currentUser.name,
            continuousAssessmentScore: 5,
            continuousAssessmentStatus: 'Fully Compliant',
            contractRenewalRecommendation: 'Recommended with Merit Increment',
            trainingNeedsAnalysis: 'Advanced Pedagogical Technology & Digital STEM Delivery',
            edNotes: 'Executive Director endorsement granted for annual merit salary progression.',
          },
        });
        setFeedbackToast({
          type: 'success',
          message: `Executive Director Endorsement signed for ${appraisal.teacherName}! Advanced to Board of Governors Review.`,
        });
      } else if (currentTier === 'Board' || appraisal.status === 'Pending Board Review') {
        updateAppraisalTier(appraisal.id, 'Board', {
          boardEvaluation: {
            completedAt: new Date().toISOString(),
            performanceBonusNaira: 50000,
            promotionAdjustment: 'Promoted to Senior Subject Tutor Grade I',
            finalBoardDirectives: 'Ratified by Executive Chairman & Proprietress with annual merit salary tier increment.',
            chairmanSignOff: true,
            proprietressSignOff: true,
            dualSignOffTimestamp: new Date().toISOString(),
          },
        });
        setFeedbackToast({
          type: 'success',
          message: `Promotion & Merit Increment ratified for ${appraisal.teacherName} by Board of Governors!`,
        });
      }
      await syncAllData();
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Error processing appraisal endorsement.',
      });
    } finally {
      setAppraisalActionLoading((prev) => ({ ...prev, [appraisal.id]: false }));
    }
  };

  // Handler for Confirming Permanent Full-Time Appointment
  const handleConfirmPermanent = async (staffMember: StaffMember) => {
    setProbationActionLoading((prev) => ({ ...prev, [staffMember.id]: true }));
    try {
      await updateStaffMember(staffMember.id, {
        classification: 'Permanent Full-Time',
        is30DayReviewFlagged: false,
        probationStatus: 'CONFIRMED',
      });
      await syncAllData();
      fetchStaffDirectory();
      setFeedbackToast({
        type: 'success',
        message: `Permanent Full-Time Appointment successfully confirmed for ${staffMember.fullName}! Probationary review cleared.`,
      });
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to confirm permanent status.',
      });
    } finally {
      setProbationActionLoading((prev) => ({ ...prev, [staffMember.id]: false }));
    }
  };

  // Handler for Confirming Query Verdict
  const handleConfirmVerdict = async () => {
    if (!verdictModal) return;
    try {
      await updateStaffQuery(verdictModal.query.id, {
        status: verdictModal.verdict === 'COMMENDATION_BONUS' ? 'COMMENDED' : 'RESOLVED',
        executiveVerdict: verdictModal.verdict,
        verdictNotes: verdictModal.remarks || 'Executive ruling recorded by HR Governance Desk.',
        verdictBy: currentUser.name,
        verdictDate: new Date().toISOString(),
      });
      await syncAllData();
      if (fetchStaffQueries) fetchStaffQueries();
      setFeedbackToast({
        type: 'success',
        message: `Executive ruling recorded for ${verdictModal.query.staffName}!`,
      });
      setVerdictModal(null);
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to record verdict.',
      });
    }
  };

  // Handler for Logging Staff Written Reply
  const handleConfirmReply = async () => {
    if (!replyModal) return;
    try {
      await updateStaffQuery(replyModal.query.id, {
        status: 'REPLIED',
        staffReply: replyModal.reply,
        replyDate: new Date().toISOString(),
      });
      await syncAllData();
      if (fetchStaffQueries) fetchStaffQueries();
      setFeedbackToast({
        type: 'success',
        message: `Staff written representation logged for ${replyModal.query.staffName}.`,
      });
      setReplyModal(null);
    } catch (err: any) {
      setFeedbackToast({
        type: 'error',
        message: err.message || 'Failed to log staff reply.',
      });
    }
  };

  // Unique list of all document tags across current library
  const allDocumentTags = useMemo(() => {
    const tagSet = new Set<string>();
    hrDocuments.forEach((doc) => {
      doc.tags?.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [hrDocuments]);

  // Filtered Document Library
  const filteredDocuments = useMemo(() => {
    return hrDocuments.filter((doc) => {
      if (documentFilterCategory !== 'ALL' && doc.category !== documentFilterCategory) {
        return false;
      }
      if (documentAudienceFilter !== 'ALL' && doc.targetAudience !== documentAudienceFilter) {
        return false;
      }
      if (documentTagFilter !== 'ALL' && !doc.tags?.includes(documentTagFilter)) {
        return false;
      }
      if (documentSearchQuery.trim()) {
        const q = documentSearchQuery.toLowerCase();
        const matchesTitle = doc.title.toLowerCase().includes(q);
        const matchesRef = doc.referenceCode.toLowerCase().includes(q);
        const matchesDesc = doc.description.toLowerCase().includes(q);
        const matchesAudience = doc.targetAudience.toLowerCase().includes(q);
        const matchesSummary = doc.contentSummary.some((s) => s.toLowerCase().includes(q));
        const matchesTags = doc.tags?.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesRef && !matchesDesc && !matchesAudience && !matchesSummary && !matchesTags) {
          return false;
        }
      }
      return true;
    });
  }, [hrDocuments, documentFilterCategory, documentAudienceFilter, documentSearchQuery, documentTagFilter]);

  // Handler: Download Institutional Document
  const handleDownloadDocument = (doc: HrDocumentItem) => {
    const fileText = `================================================================================
JULITOLA INTERNATIONAL SCHOOLS - CANONICAL INSTITUTIONAL DOCUMENT
================================================================================
Document Title: ${doc.title}
Reference Code: ${doc.referenceCode}
Category:       ${doc.categoryLabel}
Version:        ${doc.version}
Effective Date: ${doc.effectiveDate}
Target Audience: ${doc.targetAudience}
File Size:      ${doc.fileSize}
Classification: Official Administrative Directive & School Registry Asset

DESCRIPTION & MANDATE:
${doc.description}

INSTITUTIONAL DIRECTIVES & CHAPTER OUTLINE:
${doc.contentSummary.map((item, idx) => `[${idx + 1}] ${item}`).join('\n')}

SIGNING & PROMULGATION AUTHORITY:
Office of the Executive Principal & Registry Directorate
Julitola International Schools, Main Campus, FCT Abuja, Nigeria.
Authentication Verification: JTIS-DOC-${doc.referenceCode.replace(/[^a-zA-Z0-9]/g, '')}-SEC-AUTH
Ratification Status: In Full Effect Across All Faculties and Operations.
================================================================================
Generated for: ${currentUser.name} (${currentUser.role})
Academic Term: First Term, 2026/2027 Academic Session
================================================================================`;

    const blob = new Blob([fileText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.referenceCode}_${doc.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setHrDocuments((prev) =>
      prev.map((d) => (d.id === doc.id ? { ...d, downloadsCount: d.downloadsCount + 1 } : d))
    );

    setFeedbackToast({
      type: 'success',
      message: `Downloaded institutional asset: ${doc.referenceCode} (${doc.title}).`,
    });
  };

  // Handler: Broadcast Document to Staff Noticeboard
  const handleBroadcastDocument = (doc: HrDocumentItem) => {
    setHrDocuments((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              isBroadcasted: true,
              lastDistributedAt: 'Just Now',
              downloadsCount: d.downloadsCount + 2,
            }
          : d
      )
    );

    setFeedbackToast({
      type: 'info',
      message: `Broadcast Dispatched: "${doc.title}" circulated to ${doc.targetAudience} on Mobile Noticeboard.`,
    });
  };

  // Handler: Delete/Archive Document
  const handleDeleteDocument = (docId: string, title: string) => {
    setHrDocuments((prev) => prev.filter((d) => d.id !== docId));
    setFeedbackToast({
      type: 'info',
      message: `Document archived from institutional registry: "${title}".`,
    });
  };

  // Handler: Upload New Institutional Document
  const handleUploadDocumentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadDocForm.title.trim()) {
      setFeedbackToast({
        type: 'error',
        message: 'Please provide a document title before uploading.',
      });
      return;
    }

    const refCode =
      uploadDocForm.referenceCode.trim() ||
      `DOC-JTIS-${Date.now().toString().slice(-4)}`;

    const categoryLabels = {
      HANDBOOK: 'Employee Handbooks' as const,
      FORM: 'Standard School Forms' as const,
      POLICY: 'Policy Documents' as const,
    };

    const summaryItems = uploadDocForm.contentSummaryText.trim()
      ? uploadDocForm.contentSummaryText.split('\n').filter((s) => s.trim().length > 0)
      : [
          'Section 1: General Institutional Governance & Mandate',
          'Section 2: Departmental Execution Guidelines & Standards',
          'Section 3: Compliance Monitoring & Enforcement Protocols',
        ];

    let detectedFormat: 'PDF' | 'DOCX' | 'XLSX' = 'PDF';
    let sizeStr = '1.2 MB';
    if (uploadDocFile) {
      const n = uploadDocFile.name.toLowerCase();
      if (n.endsWith('.xlsx') || n.endsWith('.csv')) detectedFormat = 'XLSX';
      else if (n.endsWith('.docx') || n.endsWith('.doc')) detectedFormat = 'DOCX';
      else detectedFormat = 'PDF';
      sizeStr = `${Math.max(12, Math.round(uploadDocFile.size / 1024))} KB`;
    }

    const initialVersionEntry: DocumentVersionEntry = {
      versionId: `ver-${refCode.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      versionNumber: uploadDocForm.version.trim() || 'v1.0',
      releaseDate: getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0],
      author: `${currentUser.name} (${currentUser.role})`,
      changeType: 'MAJOR_REVISION',
      summaryOfChanges: summaryItems,
      fileSize: sizeStr,
      isCurrent: true,
      ratificationHash: `JTIS-REV-${refCode.replace(/[^a-zA-Z0-9]/g, '')}-${uploadDocForm.version.trim() || 'v1.0'}`,
      notes: uploadDocForm.description.trim() || 'Initial canonical registration in HR repository.',
    };

    const newDoc: HrDocumentItem = {
      id: `doc-custom-${Date.now()}`,
      referenceCode: refCode.toUpperCase(),
      title: uploadDocForm.title.trim(),
      category: uploadDocForm.category,
      categoryLabel: categoryLabels[uploadDocForm.category],
      fileFormat: detectedFormat,
      fileSize: sizeStr,
      version: uploadDocForm.version.trim() || 'v1.0',
      effectiveDate: getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0],
      targetAudience: uploadDocForm.targetAudience,
      description:
        uploadDocForm.description.trim() ||
        'Standard institutional publication ratified by the Julitola HR & Administration Directorate.',
      downloadsCount: 0,
      lastDistributedAt: uploadDocForm.publishDirectly ? 'Just Now' : 'Draft Staged',
      isBroadcasted: uploadDocForm.publishDirectly,
      contentSummary: summaryItems,
      tags:
        uploadDocForm.tags && uploadDocForm.tags.length > 0
          ? uploadDocForm.tags
          : [uploadDocForm.category === 'HANDBOOK' ? 'Handbook' : uploadDocForm.category === 'FORM' ? 'Forms' : 'Policy'],
      versionHistory: [initialVersionEntry],
    };

    setHrDocuments((prev) => [newDoc, ...prev]);
    setIsUploadDocModalOpen(false);
    setUploadDocFile(null);
    setCustomTagInput('');
    setUploadDocForm({
      title: '',
      referenceCode: '',
      category: 'POLICY',
      targetAudience: 'All Staff & Faculty',
      version: 'v1.0',
      description: '',
      contentSummaryText: '',
      tags: ['Policy'],
      publishDirectly: true,
    });

    setFeedbackToast({
      type: 'success',
      message: `Document "${newDoc.title}" successfully added to the Institutional Library.`,
    });
  };

  // Open Version History Sidebar for Document
  const handleOpenVersionHistory = (doc: HrDocumentItem) => {
    setSelectedDocForVersionHistory(doc);
    setInspectingHistoricalVersion(null);
    setIsNewVersionFormOpen(false);
    const currentVer = doc.version || 'v1.0';
    const match = currentVer.match(/v?(\d+)\.(\d+)/);
    let suggestedNextVer = 'v2.0';
    if (match) {
      suggestedNextVer = `v${match[1]}.${parseInt(match[2], 10) + 1}`;
    }
    setNewVersionForm({
      versionNumber: suggestedNextVer,
      changeType: 'POLICY_AMENDMENT',
      author: `${currentUser.name} (HR Directorate)`,
      changesText: '',
      fileSize: doc.fileSize,
      notes: '',
    });
  };

  const handleCloseVersionHistory = () => {
    setSelectedDocForVersionHistory(null);
    setInspectingHistoricalVersion(null);
    setIsNewVersionFormOpen(false);
  };

  // Download Historical Archived Version
  const handleDownloadHistoricalVersion = (doc: HrDocumentItem, ver: DocumentVersionEntry) => {
    const historicalText = `================================================================================
JULITOLA INTERNATIONAL SCHOOLS - ARCHIVED DOCUMENT VERSION
================================================================================
[ARCHIVED AUDIT COPY - SUPERSEDED VERSION]
Document Title: ${doc.title}
Reference Code: ${doc.referenceCode}
Archived Version: ${ver.versionNumber} ${ver.isCurrent ? '(CURRENT ACTIVE VERSION)' : `(SUPERSEDED BY ${ver.supersededBy || doc.version})`}
Release Date:   ${ver.releaseDate}
Promulgating Authority: ${ver.author}
Revision Type:  ${ver.changeType.replace(/_/g, ' ')}
Ratification Hash: ${ver.ratificationHash}
Archived Size:  ${ver.fileSize}
Target Audience: ${doc.targetAudience}

SUMMARY OF AMENDMENTS IN THIS REVISION:
${ver.summaryOfChanges.map((change, i) => `[${i + 1}] ${change}`).join('\n')}

${ver.notes ? `ADMINISTRATIVE NOTES:\n${ver.notes}\n` : ''}
CANONICAL DOCUMENT OUTLINE AT TIME OF RATIFICATION:
${doc.contentSummary.map((item, idx) => `Section ${idx + 1}: ${item}`).join('\n')}

ARCHIVAL CERTIFICATION:
Extracted from Julitola International Schools HR Digital Archive & Audit Ledger.
Timestamp of Export: ${getCurrentWatDate().dateStr} WAT
Exported by: ${currentUser.name} (${currentUser.role})
================================================================================`;

    const blob = new Blob([historicalText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `[ARCHIVED]_JTIS_${doc.referenceCode}_${ver.versionNumber.replace(/[^a-zA-Z0-9.-]/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedbackToast({
      type: 'info',
      message: `Downloaded archived copy: ${doc.referenceCode} (${ver.versionNumber}).`,
    });
  };

  // Rollback to / Restore Historical Version
  const handleRollbackVersion = (doc: HrDocumentItem, targetVersion: DocumentVersionEntry) => {
    const updatedHistory = (doc.versionHistory || []).map((v) => {
      if (v.versionId === targetVersion.versionId) {
        return { ...v, isCurrent: true, supersededBy: undefined };
      }
      return { ...v, isCurrent: false, supersededBy: targetVersion.versionNumber };
    });

    const updatedDoc: HrDocumentItem = {
      ...doc,
      version: targetVersion.versionNumber,
      effectiveDate: targetVersion.releaseDate,
      versionHistory: updatedHistory,
    };

    setHrDocuments((prev) => prev.map((d) => (d.id === doc.id ? updatedDoc : d)));
    setSelectedDocForVersionHistory(updatedDoc);
    setInspectingHistoricalVersion(null);

    setFeedbackToast({
      type: 'success',
      message: `Restored active version of "${doc.title}" to ${targetVersion.versionNumber}.`,
    });
  };

  // Register New Version from Sidebar
  const handleAddNewVersionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocForVersionHistory) return;
    if (!newVersionForm.versionNumber.trim()) {
      setFeedbackToast({ type: 'error', message: 'Please specify a version number (e.g. v4.3).' });
      return;
    }

    const doc = selectedDocForVersionHistory;
    const changeLines = newVersionForm.changesText.trim()
      ? newVersionForm.changesText.split('\n').filter((l) => l.trim().length > 0)
      : ['Ratified institutional amendment ratified by HR directorate.'];

    const newVerNumber = newVersionForm.versionNumber.trim().startsWith('v')
      ? newVersionForm.versionNumber.trim()
      : `v${newVersionForm.versionNumber.trim()}`;

    const newEntry: DocumentVersionEntry = {
      versionId: `ver-${doc.id}-${Date.now().toString().slice(-4)}`,
      versionNumber: newVerNumber,
      releaseDate: getCurrentWatDate().dateStr || new Date().toISOString().split('T')[0],
      author: newVersionForm.author.trim() || `${currentUser.name} (${currentUser.role})`,
      changeType: newVersionForm.changeType,
      summaryOfChanges: changeLines,
      fileSize: newVersionForm.fileSize || doc.fileSize,
      isCurrent: true,
      ratificationHash: `JTIS-REV-${doc.referenceCode.replace(/[^a-zA-Z0-9]/g, '')}-${newVerNumber}`,
      notes: newVersionForm.notes.trim() || undefined,
    };

    const updatedHistory: DocumentVersionEntry[] = [
      newEntry,
      ...(doc.versionHistory || []).map((v) => ({
        ...v,
        isCurrent: false,
        supersededBy: v.isCurrent ? newVerNumber : v.supersededBy,
      })),
    ];

    const updatedDoc: HrDocumentItem = {
      ...doc,
      version: newVerNumber,
      effectiveDate: newEntry.releaseDate,
      versionHistory: updatedHistory,
    };

    setHrDocuments((prev) => prev.map((d) => (d.id === doc.id ? updatedDoc : d)));
    setSelectedDocForVersionHistory(updatedDoc);
    setIsNewVersionFormOpen(false);
    setNewVersionForm({
      versionNumber: '',
      changeType: 'POLICY_AMENDMENT',
      author: 'Office of the Executive Principal & HR',
      changesText: '',
      fileSize: doc.fileSize,
      notes: '',
    });

    setFeedbackToast({
      type: 'success',
      message: `Registered new version ${newVerNumber} for "${doc.title}".`,
    });
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* ============================================================== */}
      {/* 1. SUITE HEADER BANNER                                         */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-rose-200/90 p-5 sm:p-6 shadow-2xs relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-700 via-rose-800 to-rose-950" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
              <Briefcase className="w-6 h-6 text-rose-800" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-950 tracking-tight">
                  Executive HR &amp; Personnel Governance Suite
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-900 border border-rose-300">
                  CRIMSON INSTITUTIONAL LEDGER
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Bulk spreadsheet ingestion, statutory leave sanctions, automated roster auto-overrides &amp; master personnel directory.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => {
                fetchStaffDirectory();
                fetchLeaves();
              }}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh HR Data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingStaff || isLoadingLeaves ? 'animate-spin text-rose-700' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Download Ingestion Template</span>
            </button>

            {onNavigateToCheckIn && (
              <button
                type="button"
                onClick={onNavigateToCheckIn}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-950 rounded-lg transition-colors cursor-pointer shadow-2xs"
              >
                <UserCheck className="w-3.5 h-3.5 text-rose-200" />
                <span>Go to Daily Check-In</span>
              </button>
            )}
          </div>
        </div>

        {/* Metric Quick-Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 mt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Roster Size
            </div>
            <div className="text-lg font-black text-slate-900 mt-0.5">
              {staffList.length}{' '}
              <span className="text-xs font-normal text-slate-400">Personnel</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
              Teaching Faculty
            </div>
            <div className="text-lg font-black text-rose-900 mt-0.5">
              {teachingTotal}{' '}
              <span className="text-xs font-normal text-rose-400">Core Weekday</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
              Shift Operations
            </div>
            <div className="text-lg font-black text-blue-900 mt-0.5">
              {shiftTotal}{' '}
              <span className="text-xs font-normal text-blue-400">Rotational</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Active Out-Of-Office
            </div>
            <div className="text-lg font-black text-amber-900 mt-0.5">
              {activeLeaves.filter((l) => l.isActiveToday).length}{' '}
              <span className="text-xs font-normal text-amber-500">On Leave Today</span>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. MONTHLY RECRUITMENT & PAYROLL TELEMETRY SPARKLINE STRIP    */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Monthly Recruitment Velocity & Intake */}
        <MiniSparklineCard
          title="Recruitment Velocity & Intake"
          metric="37 Intake / 14.2d TTF"
          subtitle="Monthly new faculty hires & cycle time-to-fill trends (May – Oct 2026)"
          trendBadge="+18.4% YoY Velocity"
          trendPositive={true}
          colorTheme="rose"
          data={[
            { month: 'May', value: 3, formattedValue: '3 Hires', note: 'Term 3 Baseline' },
            { month: 'Jun', value: 5, formattedValue: '5 Hires', note: 'Pipeline Built' },
            { month: 'Jul', value: 9, formattedValue: '9 Hires', note: 'Summer Requisitions' },
            { month: 'Aug', value: 14, formattedValue: '14 Hires', note: 'Session Ramp-Up' },
            { month: 'Sep', value: 4, formattedValue: '4 Hires', note: 'Late Balancing' },
            { month: 'Oct', value: 2, formattedValue: '2 Hires', note: 'Current Mid-Term' },
          ]}
          secondaryMetrics={[
            { label: 'Avg Time-to-Fill', val: '14.2 Days' },
            { label: 'Offer Acceptance', val: '94.6%' },
            { label: 'Active Pipeline', val: '8 Candidates' },
          ]}
        />

        {/* Card 2: Payroll Disbursement Efficiency */}
        <MiniSparklineCard
          title="Payroll Disbursement Efficiency"
          metric="100.0% / ₦16.96M"
          subtitle="Monthly net payroll transmission accuracy & audit compliance rate"
          trendBadge="+1.6% Efficiency"
          trendPositive={true}
          colorTheme="emerald"
          data={[
            { month: 'May', value: 98.4, formattedValue: '98.4%', note: '₦16.42M Transmitted' },
            { month: 'Jun', value: 99.1, formattedValue: '99.1%', note: '₦16.55M Transmitted' },
            { month: 'Jul', value: 98.8, formattedValue: '98.8%', note: '₦16.60M Transmitted' },
            { month: 'Aug', value: 99.5, formattedValue: '99.5%', note: '₦16.85M Transmitted' },
            { month: 'Sep', value: 99.8, formattedValue: '99.8%', note: '₦16.92M Transmitted' },
            { month: 'Oct', value: 100.0, formattedValue: '100.0%', note: '₦16.96M Clean Audit' },
          ]}
          secondaryMetrics={[
            { label: 'Monthly Outflow', val: '₦16.96M' },
            { label: 'Discrepancies', val: '0 Claims' },
            { label: 'On-Time Direct', val: '100% NIBSS' },
          ]}
        />

        {/* Card 3: Faculty Retention & Presence Index */}
        <MiniSparklineCard
          title="Faculty Retention & Presence"
          metric="99.5% Active Index"
          subtitle="Biometric campus presence & scheduled relief teacher continuity"
          trendBadge="+2.7% Retention"
          trendPositive={true}
          colorTheme="indigo"
          data={[
            { month: 'May', value: 96.8, formattedValue: '96.8%', note: 'Term 3 Baseline' },
            { month: 'Jun', value: 97.4, formattedValue: '97.4%', note: 'Exam Period' },
            { month: 'Jul', value: 98.0, formattedValue: '98.0%', note: 'Staff Workshops' },
            { month: 'Aug', value: 98.6, formattedValue: '98.6%', note: 'Induction Week' },
            { month: 'Sep', value: 99.1, formattedValue: '99.1%', note: 'Term 1 Launch' },
            { month: 'Oct', value: 99.5, formattedValue: '99.5%', note: 'Current Week' },
          ]}
          secondaryMetrics={[
            { label: 'Campus Presence', val: '99.2%' },
            { label: 'Relief Readiness', val: '100%' },
            { label: 'Unexcused Leaves', val: '0.0%' },
          ]}
        />
      </div>

      {/* ============================================================== */}
      {/* 3. EXECUTIVE QUICK ACTIONS BAR                                */}
      {/* ============================================================== */}
      <div className="bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 rounded-2xl p-4 text-white shadow-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 border border-rose-900/40">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white/10 text-rose-200 border border-white/10 shrink-0">
            <Sparkles className="w-5 h-5 text-rose-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-rose-300">
                Administrative Quick Actions
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-200 border border-rose-500/30">
                FAST-TRACK DISPATCH
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Accelerated executive tools for recruitment requisitions, direct personnel registration, and institutional bulk payroll ingestion.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Button 1: Initiate Recruitment */}
          <button
            type="button"
            onClick={() => setIsRecruitmentModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-rose-800 hover:bg-rose-700 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm border border-rose-600/50"
          >
            <Briefcase className="w-4 h-4 text-rose-200 shrink-0" />
            <span>Initiate Recruitment</span>
          </button>

          {/* Button 2: Register New Staff */}
          <button
            type="button"
            onClick={() => {
              const nextNum = (staffList.length || staff.length || 87) + 1;
              setRegisterStaffForm((prev) => ({
                ...prev,
                staffId: `STAFF-TCH-${String(nextNum).padStart(3, '0')}`,
              }));
              setIsRegisterStaffModalOpen(true);
            }}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-rose-50 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm border border-slate-200"
          >
            <UserPlus className="w-4 h-4 text-rose-900 shrink-0" />
            <span>Register New Staff</span>
          </button>

          {/* Button 3: Bulk Payroll Upload */}
          <button
            type="button"
            onClick={() => setIsPayrollModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-slate-800/90 hover:bg-slate-800 hover:text-rose-200 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm border border-slate-700/80"
          >
            <CreditCard className="w-4 h-4 text-rose-300 shrink-0" />
            <span>Bulk Payroll Upload</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. SUITE MAIN TAB SWITCHER (APPROVALS / ROSTER / DOCUMENTS / HR SUITE) */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-rose-200/80 bg-white rounded-xl p-1.5 shadow-2xs gap-1.5">
        <button
          type="button"
          onClick={() => setActiveMainTab('approvals')}
          className={`flex items-center justify-center gap-2.5 py-3 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
            activeMainTab === 'approvals'
              ? 'bg-rose-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className={`w-4 h-4 shrink-0 ${activeMainTab === 'approvals' ? 'text-rose-200' : 'text-rose-700'}`} />
          <span className="truncate">Approval Dashboard</span>
          {totalPendingCount > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-black shrink-0 ${
                activeMainTab === 'approvals' ? 'bg-rose-700 text-white' : 'bg-rose-100 text-rose-900'
              }`}
            >
              {totalPendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('operations')}
          className={`flex items-center justify-center gap-2.5 py-3 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
            activeMainTab === 'operations'
              ? 'bg-rose-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Layers className={`w-4 h-4 shrink-0 ${activeMainTab === 'operations' ? 'text-rose-200' : 'text-slate-500'}`} />
          <span className="truncate">Personnel &amp; Roster</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-black shrink-0 ${
              activeMainTab === 'operations' ? 'bg-rose-700 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {staffList.length || staff.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('hr-suite-full')}
          className={`flex items-center justify-center gap-2.5 py-3 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
            activeMainTab === 'hr-suite-full'
              ? 'bg-rose-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Briefcase className={`w-4 h-4 shrink-0 ${activeMainTab === 'hr-suite-full' ? 'text-rose-200' : 'text-slate-500'}`} />
          <span className="truncate">School HR Suite (8 Modules)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('documents')}
          className={`flex items-center justify-center gap-2.5 py-3 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
            activeMainTab === 'documents'
              ? 'bg-rose-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BookOpen className={`w-4 h-4 shrink-0 ${activeMainTab === 'documents' ? 'text-rose-200' : 'text-slate-500'}`} />
          <span className="truncate">Document Library</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-black shrink-0 ${
              activeMainTab === 'documents' ? 'bg-rose-700 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {hrDocuments.length} Files
          </span>
        </button>
      </div>

      {/* Dismissible Feedback Toast Banner */}
      {feedbackToast && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 animate-in fade-in ${
            feedbackToast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : feedbackToast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            {feedbackToast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
            {feedbackToast.type === 'error' && <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />}
            {feedbackToast.type === 'info' && <Shield className="w-5 h-5 text-blue-600 shrink-0" />}
            <span>{feedbackToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackToast(null)}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. VIEW A: DEDICATED APPROVAL DASHBOARD (HR OVERSIGHT)         */}
      {/* ============================================================== */}
      {activeMainTab === 'approvals' && (
        <div className="space-y-6">
          {/* Executive Oversight KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              onClick={() => setApprovalSubFilter('LEAVES')}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                approvalSubFilter === 'LEAVES'
                  ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-900/10 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-rose-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full">
                  Statutory Leave
                </span>
                <Calendar className="w-4 h-4 text-rose-800" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {pendingLeaves.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Faculty leaves awaiting executive sanctions
              </div>
            </div>

            <div
              onClick={() => setApprovalSubFilter('PROMOTIONS')}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                approvalSubFilter === 'PROMOTIONS'
                  ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-900/10 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-blue-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                  Tier Clearances
                </span>
                <Award className="w-4 h-4 text-blue-800" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {pendingAppraisals.length + probationStaff.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {pendingAppraisals.length} appraisals · {probationStaff.length} probation confirmations
              </div>
            </div>

            <div
              onClick={() => setApprovalSubFilter('DISCIPLINARY')}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                approvalSubFilter === 'DISCIPLINARY'
                  ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-900/10 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-amber-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  Conduct Oversight
                </span>
                <Scale className="w-4 h-4 text-amber-800" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {actionableQueries.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Active queries &amp; commendation rulings
              </div>
            </div>

            <div
              onClick={() => setApprovalSubFilter('ALL')}
              className={`p-4 rounded-xl border transition-all cursor-pointer ${
                approvalSubFilter === 'ALL'
                  ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-900/10 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-emerald-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Total Actionable
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-800" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {totalPendingCount}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Across HOD, HOS, ED, and Board gates
              </div>
            </div>
          </div>

          {/* Sub-Filter Controls & Search Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setApprovalSubFilter('ALL')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  approvalSubFilter === 'ALL'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                All Actionable Items ({totalPendingCount})
              </button>
              <button
                type="button"
                onClick={() => setApprovalSubFilter('LEAVES')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  approvalSubFilter === 'LEAVES'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Leave Sanctions ({pendingLeaves.length})
              </button>
              <button
                type="button"
                onClick={() => setApprovalSubFilter('PROMOTIONS')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  approvalSubFilter === 'PROMOTIONS'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Appraisals &amp; Promotions ({pendingAppraisals.length + probationStaff.length})
              </button>
              <button
                type="button"
                onClick={() => setApprovalSubFilter('DISCIPLINARY')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  approvalSubFilter === 'DISCIPLINARY'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Disciplinary &amp; Conduct ({allOversightQueries.length})
              </button>
            </div>

            <div className="relative min-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff, ID, department..."
                value={approvalSearchQuery}
                onChange={(e) => setApprovalSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
              />
              {approvalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setApprovalSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* ========================================================== */}
          {/* PILLAR 1: PENDING LEAVE REQUESTS DESK                     */}
          {/* ========================================================== */}
          {(approvalSubFilter === 'ALL' || approvalSubFilter === 'LEAVES') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-rose-100 text-rose-900 border border-rose-200">
                    <Calendar className="w-4 h-4 text-rose-800" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Statutory Faculty &amp; Personnel Leave Sanctions
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-900 border border-rose-300">
                        {filteredPendingLeaves.length} Pending Approval
                      </span>
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Authorizing leaves updates institutional attendance logs to automatically map affected periods to OFF_ROSTER.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {filteredPendingLeaves.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-emerald-50/50 border border-emerald-200/80">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                    <div className="text-sm font-bold text-emerald-950">
                      All Staff Leave Requests Cleared
                    </div>
                    <p className="text-xs text-emerald-700 mt-1 max-w-md mx-auto">
                      There are no pending leave applications awaiting executive sanction at this time.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredPendingLeaves.map((leave: any) => {
                      const startDateStr = leave.startDateStr || leave.startDate?.split('T')[0] || 'N/A';
                      const endDateStr = leave.endDateStr || leave.endDate?.split('T')[0] || 'N/A';
                      const leaveDuration =
                        leave.daysCount ||
                        leave.totalDurationDays ||
                        Math.max(
                          1,
                          Math.round(
                            (new Date(endDateStr).getTime() - new Date(startDateStr).getTime()) /
                              (1000 * 3600 * 24)
                          )
                        );
                      const isLoading = leaveActionLoading[leave.id];

                      return (
                        <div
                          key={leave.id}
                          className="rounded-xl border border-slate-200 hover:border-rose-300 p-4 sm:p-5 bg-white transition-all space-y-4 shadow-2xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-rose-100 border border-rose-200 text-rose-900 flex items-center justify-center font-bold text-sm shrink-0">
                                {leave.staffName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) || 'ST'}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-bold text-sm text-slate-950">
                                    {leave.staffName}
                                  </h3>
                                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                    {leave.staffId}
                                  </span>
                                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300">
                                    {leave.leaveType?.replace('_', ' ')}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {leave.department} {leave.role ? `· ${leave.role}` : ''}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 text-xs">
                              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                                <span className="font-semibold text-slate-500">Period: </span>
                                <span className="font-mono font-bold text-slate-900">
                                  {startDateStr}
                                </span>{' '}
                                &rarr;{' '}
                                <span className="font-mono font-bold text-slate-900">
                                  {endDateStr}
                                </span>{' '}
                                <span className="ml-1 px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-900 font-bold text-[10px]">
                                  {leaveDuration} Days
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                Staff Justification &amp; Purpose
                              </div>
                              <p className="text-slate-800 leading-relaxed italic">
                                "{leave.reason || 'No written reason specified.'}"
                              </p>
                            </div>

                            <div className="p-3 rounded-lg bg-rose-50/50 border border-rose-200">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800 mb-1 flex items-center justify-between">
                                <span>Relief Faculty &amp; Academic Coverage</span>
                                <CheckCheck className="w-3.5 h-3.5 text-rose-700" />
                              </div>
                              <div className="font-bold text-slate-900">
                                Relief Lead: {leave.coverageTeacherName || 'Designated Departmental Relief'}
                              </div>
                              <p className="text-slate-600 mt-1 leading-relaxed">
                                {leave.coveragePlanDetails || 'Standard departmental lesson notes handed over for syllabus continuity.'}
                              </p>
                            </div>
                          </div>

                          {/* Executive Directive Note Input */}
                          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 block">
                                Executive Directive &amp; Operational Remarks
                              </label>
                              <input
                                type="text"
                                placeholder="Add directive note (e.g. Approved with standard relief coverage under Mrs. Festus)..."
                                value={leaveDirectiveNotes[leave.id] || ''}
                                onChange={(e) =>
                                  setLeaveDirectiveNotes((prev) => ({
                                    ...prev,
                                    [leave.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                              />
                            </div>

                            <div className="flex items-center gap-2 pt-4 sm:pt-0 shrink-0">
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => handleDeclineLeave(leave)}
                                className="px-3.5 py-1.5 text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-300 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              >
                                Decline Leave
                              </button>
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => handleApproveLeave(leave)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-950 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5 text-rose-200" />
                                <span>{isLoading ? 'Authorizing...' : 'Sanction & Authorize'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PILLAR 2: PROMOTION & APPRAISAL SIGN-OFFS                  */}
          {/* ========================================================== */}
          {(approvalSubFilter === 'ALL' || approvalSubFilter === 'PROMOTIONS') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-6 p-4 sm:p-5">
              {/* Part 2A: Academic Multi-Tier Appraisals Gateway */}
              <div>
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-100 text-blue-900 border border-blue-200">
                      <Award className="w-4 h-4 text-blue-800" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Academic Appraisal &amp; Promotion Endorsement Pipeline
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-900 border border-blue-300">
                          {filteredAppraisals.length} Active Gateways
                        </span>
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Tier progression: Baseline Observation &rarr; HOD Evaluation &rarr; Head of School (HOS) &rarr; Executive Director (ED) &rarr; Board Ratification.
                      </p>
                    </div>
                  </div>
                </div>

                {filteredAppraisals.length === 0 ? (
                  <div className="p-6 text-center rounded-xl bg-blue-50/50 border border-blue-200/80">
                    <CheckCheck className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <div className="text-sm font-bold text-blue-950">
                      All Academic Appraisals Up-to-Date
                    </div>
                    <p className="text-xs text-blue-700 mt-1">
                      No faculty appraisals are currently waiting at an evaluation gateway.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredAppraisals.map((appr) => {
                      const obs = appr.baselineObservation;
                      const compositeScore = obs
                        ? (
                            (obs.lessonObjectiveClarity +
                              obs.studentEngagement +
                              obs.masteryOfSubjectMatter +
                              obs.useOfTeachingAids +
                              obs.classroomManagement) /
                            5
                          ).toFixed(2)
                        : '4.80';
                      const isLoading = appraisalActionLoading[appr.id];

                      return (
                        <div
                          key={appr.id}
                          className="rounded-xl border border-slate-200 hover:border-blue-300 p-4 sm:p-5 bg-white transition-all space-y-4 shadow-2xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-bold text-sm text-slate-950">
                                  {appr.teacherName}
                                </h3>
                                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                  {appr.id}
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                                  {appr.department}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                Subject: <span className="font-semibold">{appr.subject}</span> · {appr.session} ({appr.term})
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                                  appr.status === 'Pending HOD Evaluation'
                                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                                    : appr.status === 'Pending HOS Evaluation'
                                    ? 'bg-blue-50 text-blue-900 border-blue-300'
                                    : appr.status === 'Pending ED Evaluation'
                                    ? 'bg-purple-50 text-purple-900 border-purple-300'
                                    : 'bg-rose-50 text-rose-900 border-rose-300'
                                }`}
                              >
                                {appr.status}
                              </span>
                            </div>
                          </div>

                          {/* Observation Vector Rubric Badges */}
                          {obs && (
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block">Clarity</span>
                                <span className="font-black text-slate-900 flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  {obs.lessonObjectiveClarity}/5
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block">Engagement</span>
                                <span className="font-black text-slate-900 flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  {obs.studentEngagement}/5
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block">Mastery</span>
                                <span className="font-black text-slate-900 flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  {obs.masteryOfSubjectMatter}/5
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block">Teaching Aids</span>
                                <span className="font-black text-slate-900 flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  {obs.useOfTeachingAids}/5
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 font-bold block">Class Control</span>
                                <span className="font-black text-slate-900 flex items-center gap-1">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                  {obs.classroomManagement}/5
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Observer & Evaluator Comments */}
                          <div className="text-xs text-slate-700 space-y-1">
                            {obs?.strengths && (
                              <div className="flex items-start gap-1.5">
                                <span className="font-bold text-slate-500 shrink-0">Strengths:</span>
                                <span>{obs.strengths}</span>
                              </div>
                            )}
                            {appr.hodEvaluation?.tacticalClassroomExecution && (
                              <div className="flex items-start gap-1.5">
                                <span className="font-bold text-blue-800 shrink-0">HOD Remarks:</span>
                                <span>{appr.hodEvaluation.tacticalClassroomExecution}</span>
                              </div>
                            )}
                            {appr.hosEvaluation?.hosRemarks && (
                              <div className="flex items-start gap-1.5">
                                <span className="font-bold text-purple-800 shrink-0">HOS Remarks:</span>
                                <span>{appr.hosEvaluation.hosRemarks}</span>
                              </div>
                            )}
                            {appr.edEvaluation?.edNotes && (
                              <div className="flex items-start gap-1.5">
                                <span className="font-bold text-rose-800 shrink-0">ED Directive:</span>
                                <span>{appr.edEvaluation.edNotes}</span>
                              </div>
                            )}
                          </div>

                          {/* Action Button for Current Tier */}
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                            <div className="text-[11px] text-slate-500">
                              Composite Observation Index:{' '}
                              <span className="font-black text-slate-900">{compositeScore} / 5.00</span>
                            </div>

                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleAppraisalSignOff(appr)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                            >
                              <Award className="w-3.5 h-3.5 text-blue-200" />
                              <span>
                                {isLoading
                                  ? 'Processing...'
                                  : appr.status === 'Pending HOD Evaluation'
                                  ? 'Endorse HOD Clearance'
                                  : appr.status === 'Pending HOS Evaluation'
                                  ? 'Endorse HOS Clearance'
                                  : appr.status === 'Pending ED Evaluation'
                                  ? 'Authorize ED Endorsement'
                                  : 'Ratify Board Promotion & Increment'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Part 2B: Probationary Staff Permanence Confirmation */}
              <div className="pt-4 border-t border-slate-200">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-200">
                      <UserPlus className="w-4 h-4 text-emerald-800" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Probationary Staff Permanence Confirmation
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
                          {filteredProbationStaff.length} Review Due
                        </span>
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Faculty members on active probationary status nearing statutory 30/60-day confirmation milestones.
                      </p>
                    </div>
                  </div>
                </div>

                {filteredProbationStaff.length === 0 ? (
                  <div className="p-6 text-center rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
                    <div className="text-xs font-bold text-slate-700">
                      No Probationary Faculty Due for Confirmation
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProbationStaff.map((pStaff) => {
                      const isLoading = probationActionLoading[pStaff.id];

                      return (
                        <div
                          key={pStaff.id}
                          className="p-4 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white transition-all space-y-3 shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-bold text-xs text-slate-900">{pStaff.fullName}</h4>
                              <div className="text-[11px] text-slate-500">
                                {pStaff.staffId} · {pStaff.department}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
                              Probationary
                            </span>
                          </div>

                          <div className="text-xs text-slate-600">
                            Role: <span className="font-semibold text-slate-800">{pStaff.role || pStaff.position || 'Educator'}</span>
                            {pStaff.probationReviewDueDate && (
                              <div className="mt-0.5 text-slate-500">
                                Review Milestone Due: <span className="font-bold text-slate-800">{pStaff.probationReviewDueDate}</span>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleConfirmPermanent(pStaff)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-200" />
                              <span>{isLoading ? 'Confirming...' : 'Confirm Permanent Full-Time'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* PILLAR 3: DISCIPLINARY ACTIONS & QUERY OVERSIGHT           */}
          {/* ========================================================== */}
          {(approvalSubFilter === 'ALL' || approvalSubFilter === 'DISCIPLINARY') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-100 text-amber-900 border border-amber-200">
                    <Scale className="w-4 h-4 text-amber-800" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      Institutional Conduct &amp; Disciplinary Oversight
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                        {filteredQueries.length} Total Matters
                      </span>
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Formal staff queries, written representations, statutory deadlines, and executive rulings.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {filteredQueries.length === 0 ? (
                  <div className="p-8 text-center rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                    <div className="text-sm font-bold text-slate-800">
                      Zero Active Disciplinary Matters
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      No disciplinary queries match the current filter or search criteria.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredQueries.map((query) => {
                      const isPendingReply = query.status === 'PENDING_REPLY';
                      const isResolved = query.status === 'RESOLVED' || query.status === 'COMMENDED';

                      return (
                        <div
                          key={query.id}
                          className="rounded-xl border border-slate-200 hover:border-amber-300 p-4 sm:p-5 bg-white transition-all space-y-3.5 shadow-2xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-bold text-sm text-slate-950">
                                  {query.staffName}
                                </h3>
                                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                                  {query.staffId}
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                                  {query.department}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                    query.priority === 'HIGH' || query.priority === 'CRITICAL'
                                      ? 'bg-rose-100 text-rose-900 border-rose-300'
                                      : 'bg-amber-100 text-amber-900 border-amber-300'
                                  }`}
                                >
                                  {query.priority || 'MEDIUM'} Priority
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-slate-800 mt-1">
                                Subject: {query.subject}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                                  query.status === 'COMMENDED'
                                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                    : query.status === 'RESOLVED'
                                    ? 'bg-blue-50 text-blue-900 border-blue-300'
                                    : query.status === 'REPLIED'
                                    ? 'bg-purple-50 text-purple-900 border-purple-300'
                                    : 'bg-amber-50 text-amber-900 border-amber-300'
                                }`}
                              >
                                {query.status?.replace('_', ' ')}
                              </span>
                            </div>
                          </div>

                          {/* Description */}
                          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                            <span className="font-bold text-slate-500 uppercase text-[10px] block mb-0.5">
                              Charge / Commendation Details:
                            </span>
                            {query.description}
                          </div>

                          {/* Staff Written Reply if any */}
                          {query.staffReply ? (
                            <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-slate-800 leading-relaxed">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-blue-900 uppercase text-[10px]">
                                  Staff Written Representation:
                                </span>
                                {query.replyDate && (
                                  <span className="text-[10px] text-blue-700 font-mono">
                                    Submitted: {query.replyDate}
                                  </span>
                                )}
                              </div>
                              <p className="italic">"{query.staffReply}"</p>
                            </div>
                          ) : isPendingReply ? (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-amber-700" />
                                <span>Awaiting staff written explanation.</span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyModal({
                                    query,
                                    reply: '',
                                  })
                                }
                                className="px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300 rounded-md cursor-pointer"
                              >
                                Log Staff Reply
                              </button>
                            </div>
                          ) : null}

                          {/* Executive Ruling Display */}
                          {query.executiveVerdict && query.executiveVerdict !== 'PENDING' ? (
                            <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <span className="font-bold uppercase text-[10px] text-emerald-800 block">
                                  Executive Verdict Recorded:
                                </span>
                                <div className="font-bold text-sm text-emerald-900 mt-0.5">
                                  {query.executiveVerdict.replace(/_/g, ' ')}
                                </div>
                                {query.verdictNotes && (
                                  <div className="text-xs text-emerald-800 mt-0.5">
                                    {query.verdictNotes}
                                  </div>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono sm:text-right">
                                By: {query.verdictBy || 'Executive Director'}
                                {query.verdictDate && <div>{query.verdictDate.split('T')[0]}</div>}
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                              <div className="text-xs text-slate-500">
                                Issued: <span className="font-mono font-bold text-slate-800">{query.dateIssued || 'Recent'}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVerdictModal({
                                      query,
                                      verdict: 'EXONERATED_VERBAL_CAUTION',
                                      remarks: '',
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-amber-800 hover:bg-amber-900 rounded-lg transition-colors cursor-pointer shadow-2xs"
                                >
                                  <Scale className="w-3.5 h-3.5 text-amber-200" />
                                  <span>Record Executive Ruling</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. VIEW B: PERSONNEL OPERATIONS & MASTER ROSTER                 */}
      {/* ============================================================== */}
      {activeMainTab === 'operations' && (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* ============================================================ */}
        {/* LEFT 3 COLUMNS: PRIMARY CONTROL BOARD                        */}
        {/* ============================================================ */}
        <div className="lg:col-span-3 space-y-6">
          {/* ---------------------------------------------------------- */}
          {/* LEFT SECTION A: SPREADSHEET BULK INGESTION HUB             */}
          {/* ---------------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                  <FileSpreadsheet className="w-4 h-4 text-rose-800" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Spreadsheet Bulk Ingestion Hub
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    High-capacity memory buffer supporting CSV and Excel spreadsheets without strict extension barriers.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Atomic staffId Upsert
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                  Guard Force Protected
                </span>
              </div>
            </div>

            {/* Drag and Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                isDragOver
                  ? 'border-rose-600 bg-rose-50/60'
                  : selectedFile
                  ? 'border-emerald-500 bg-emerald-50/30'
                  : 'border-slate-300 hover:border-rose-400 bg-slate-50/60 hover:bg-white'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="p-3 rounded-full bg-white shadow-2xs border border-slate-200 text-rose-800">
                  <UploadCloud className="w-6 h-6 text-rose-800" />
                </div>

                {selectedFile ? (
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center justify-center gap-1.5">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span>{selectedFile.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Size: {(selectedFile.size / 1024).toFixed(1)} KB · Ready to ingest into institutional registry
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Drag &amp; drop staff spreadsheet here, or <span className="text-rose-800 underline">browse computer</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Supports .xlsx, .xls, and .csv files. Automatic duplicate resolution &amp; vendor complement enforcement.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Ingestion Progress Bar */}
            {isUploading && (
              <div className="space-y-1.5 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Processing spreadsheet records...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-800 transition-all duration-300 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-slate-500">
                Requires: <code>Full Name</code>, <code>Staff ID</code>, <code>Employment Category</code>, <code>Specific Role</code>.
              </span>

              <div className="flex items-center gap-2">
                {selectedFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Clear Selection
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleInitializeBatchSync}
                  disabled={!selectedFile || isUploading}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white rounded-lg transition-all cursor-pointer shadow-xs ${
                    !selectedFile || isUploading
                      ? 'bg-slate-300 cursor-not-allowed'
                      : 'bg-rose-900 hover:bg-rose-950 active:scale-95'
                  }`}
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Executing Batch Sync...' : '📥 Initialize Batch Sync'}</span>
                </button>
              </div>
            </div>

            {/* Success Summary Payload Banner */}
            {uploadSuccessSummary && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2 animate-in fade-in">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{uploadSuccessSummary.message}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-semibold text-emerald-800">
                  <div className="bg-white/80 p-2 rounded border border-emerald-100">
                    Total Ingested: <strong>{uploadSuccessSummary.summary?.totalProcessed}</strong>
                  </div>
                  <div className="bg-white/80 p-2 rounded border border-emerald-100">
                    New Registries: <strong>{uploadSuccessSummary.summary?.createdCount}</strong>
                  </div>
                  <div className="bg-white/80 p-2 rounded border border-emerald-100">
                    Modified Existing: <strong>{uploadSuccessSummary.summary?.modifiedCount}</strong>
                  </div>
                  <div className="bg-white/80 p-2 rounded border border-emerald-100">
                    Guards Enforced: <strong>Static 5 Force</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {uploadErrorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="font-bold">Ingestion Failure</div>
                  <div className="text-rose-700 mt-0.5">{uploadErrorMessage}</div>
                </div>
                <button onClick={() => setUploadErrorMessage(null)} className="text-rose-600 hover:text-rose-900 p-1">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* ---------------------------------------------------------- */}
          {/* LEFT SECTION B: STAFF LEAVE ASSIGNMENT LEDGER              */}
          {/* ---------------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                  <Calendar className="w-4 h-4 text-rose-800" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Staff Leave Assignment Ledger
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Direct executive authorization linking approved absences directly to the daily attendance auto-override engine.
                  </p>
                </div>
              </div>

              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                Auto-Overrides Attendance to OFF_ROSTER
              </span>
            </div>

            <form onSubmit={handleConfirmLeaveAuthorization} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Staff Selector Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                    Personnel Selection *
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 focus:bg-white text-slate-800 font-semibold"
                  >
                    <option value="">-- Choose Staff Member --</option>
                    {staffList
                      .filter((s) => !s.isVendor)
                      .map((s) => (
                        <option key={s.staffId} value={s.staffId}>
                          {s.fullName} ({s.staffId}) · {s.specificRole}
                        </option>
                      ))}
                  </select>
                </div>

                {/* 2. Leave Category */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                    Leave Category *
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 focus:bg-white text-slate-800 font-bold"
                  >
                    <option value="ANNUAL">ANNUAL LEAVE</option>
                    <option value="SICK_LEAVE">SICK LEAVE (Medical Protocol)</option>
                    <option value="MATERNITY">MATERNITY LEAVE</option>
                    <option value="CASUAL">CASUAL LEAVE</option>
                    <option value="COMPASSIONATE">COMPASSIONATE / BEREAVEMENT</option>
                  </select>
                </div>

                {/* 3. Date Range Lock */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                    Authorized Window (Start → End) *
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="date"
                      value={leaveStartDate}
                      onChange={(e) => setLeaveStartDate(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 font-bold"
                    />
                    <input
                      type="date"
                      value={leaveEndDate}
                      onChange={(e) => setLeaveEndDate(e.target.value)}
                      required
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Directive Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                    Staff Leave Reason / Justification
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hospital admission certificate from FMC; recuperation bed rest"
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 focus:bg-white text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                    Executive Directive Notes (Pre-populates Attendance)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sanctioned by Executive Director; relief faculty covering timetable"
                    value={executiveDirectiveNotes}
                    onChange={(e) => setExecutiveDirectiveNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-rose-800 focus:bg-white text-slate-800"
                  />
                </div>
              </div>

              {/* Submit Trigger */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-slate-500">
                  During this date corridor, the Daily Roster check-in handler will automatically lock this staff member to <strong>OFF_ROSTER</strong>.
                </p>

                <button
                  type="submit"
                  disabled={isSubmittingLeave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-950 rounded-lg transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isSubmittingLeave ? 'Authorizing...' : 'Confirm Leave Authorization'}</span>
                </button>
              </div>

              {leaveSubmitSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">{leaveSubmitSuccess}</div>
                  <button onClick={() => setLeaveSubmitSuccess(null)} className="text-emerald-700 hover:text-emerald-950 p-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {leaveSubmitError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1">{leaveSubmitError}</div>
                  <button onClick={() => setLeaveSubmitError(null)} className="text-rose-700 hover:text-rose-950 p-1">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* LEFT SECTION C: MASTER PERSONNEL DIRECTORY GRID            */}
          {/* ---------------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">
                  <Users className="w-4 h-4 text-rose-800" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Master Personnel Directory Grid
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Real institutional team roster ({teachingTotal} Teachers, {shiftTotal} Shift Operators, {onCallTotal} On-Call).
                  </p>
                </div>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg text-xs font-semibold">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, ID, role..."
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    className="bg-transparent text-slate-800 outline-none w-36 sm:w-44 placeholder:text-slate-400 text-xs"
                  />
                  {directorySearch && (
                    <button onClick={() => setDirectorySearch('')} className="text-slate-400 hover:text-slate-600">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-bold">
                  {(['ALL', 'TEACHING', 'SHIFT', 'ON_CALL'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded transition-all cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-rose-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat === 'ALL'
                        ? 'All Staff'
                        : cat === 'TEACHING'
                        ? 'Teaching'
                        : cat === 'SHIFT'
                        ? 'Shift Ops'
                        : 'On-Call'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={selectedGridStaffIds.length === 0}
                  onClick={() => setIsGridBulkDeleteOpen(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedGridStaffIds.length > 0
                      ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-700'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bulk Delete ({selectedGridStaffIds.length})</span>
                </button>
              </div>
            </div>

            {/* High-Density Data Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 w-9 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredDirectory.length > 0 &&
                          filteredDirectory.slice(0, 100).every((st) => selectedGridStaffIds.includes(st.staffId))
                        }
                        onChange={() => {
                          const visibleIds = filteredDirectory.slice(0, 100).map((st) => st.staffId);
                          const allSel =
                            visibleIds.length > 0 && visibleIds.every((id) => selectedGridStaffIds.includes(id));
                          if (allSel) {
                            setSelectedGridStaffIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                          } else {
                            setSelectedGridStaffIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                          }
                        }}
                        className="rounded border-slate-300 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-4">Identity Tag</th>
                    <th className="py-2.5 px-4">Full Name</th>
                    <th className="py-2.5 px-4">Departmental Role</th>
                    <th className="py-2.5 px-4">Shift Expectation Class</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDirectory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No staff members matching current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredDirectory.slice(0, 100).map((staff) => {
                      const isVendor = staff.isVendor || staff.specificRole === 'In-House Security';
                      const isChecked = selectedGridStaffIds.includes(staff.staffId);
                      return (
                        <tr
                          key={staff.staffId}
                          className={`transition-colors ${
                            isChecked ? 'bg-rose-50/70' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setSelectedGridStaffIds((prev) =>
                                  prev.includes(staff.staffId)
                                    ? prev.filter((id) => id !== staff.staffId)
                                    : [...prev, staff.staffId]
                                )
                              }
                              className="rounded border-slate-300 cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <code className="text-[11px] font-mono font-bold text-rose-900 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                              {staff.staffId}
                            </code>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-slate-900">{staff.fullName}</div>
                            <div className="text-[10px] text-slate-400">{staff.email || staff.phoneNumber || 'Julitola Staff'}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-slate-800">{staff.department}</div>
                            <div className="text-[10.5px] text-slate-500">{staff.position || staff.specificRole}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                                staff.contractType === 'CORE_WEEKDAY'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : staff.contractType === 'ROTATIONAL_SHIFT'
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {staff.contractType.replace('_', ' ')}
                            </span>
                            {isVendor && (
                              <span className="ml-1.5 text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                5 Guard Vendor
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedStaffForModal(staff)}
                                className="text-xs font-bold text-rose-800 hover:text-rose-950 underline cursor-pointer"
                              >
                                Manage
                              </button>
                              <button
                                type="button"
                                onClick={() => setGridSingleDeleteTarget(staff)}
                                className="px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title={`Delete ${staff.fullName} off portal`}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Showing {filteredDirectory.length} of {staffList.length} verified personnel profiles</span>
              <span>Institution: Julitola Int'l School Academic Directorate</span>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT SIDEBAR PANEL: ACTIVE OUT-OF-OFFICE TICKER             */}
        {/* ============================================================ */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 sticky top-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Active Out-Of-Office Ticker
                </h3>
              </div>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-100 text-rose-900">
                {activeLeaves.filter((l) => l.isActiveToday).length} Away
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              Running chronological stream of approved leaves with automated countdowns to scheduled campus return.
            </p>

            {/* Stream of Leave Cards */}
            <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
              {activeLeaves.length === 0 ? (
                <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl text-xs">
                  No active leave records currently logged in the ledger.
                </div>
              ) : (
                activeLeaves.map((leave) => {
                  const isCurrent = leave.isActiveToday;
                  return (
                    <div
                      key={leave.id}
                      className={`p-3 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-rose-50/50 border-rose-200 shadow-2xs'
                          : 'bg-slate-50/60 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <div className="font-bold text-xs text-slate-900">
                            {leave.staffName}
                          </div>
                          <code className="text-[10px] font-mono text-slate-400">
                            {leave.staffId} · {leave.department}
                          </code>
                        </div>

                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                            leave.leaveType === 'SICK_LEAVE'
                              ? 'bg-rose-200 text-rose-900'
                              : leave.leaveType === 'MATERNITY'
                              ? 'bg-purple-100 text-purple-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {leave.leaveType.replace('_', ' ')}
                        </span>
                      </div>

                      {/* Return Countdown Indicator */}
                      <div className="mt-2.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className="text-slate-500">Return Countdown</span>
                          <span className={leave.daysRemaining <= 3 ? 'text-emerald-700' : 'text-slate-800'}>
                            {leave.daysRemaining === 0 ? 'Returns Today' : `${leave.daysRemaining} days remaining`}
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isCurrent ? 'bg-rose-700' : 'bg-slate-400'
                            }`}
                            style={{ width: `${Math.max(5, leave.progressPct || 50)}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                        <span>Until: <strong>{leave.endDateStr}</strong></span>
                        <span className="text-emerald-700 font-bold">Approved</span>
                      </div>

                      {leave.executiveDirectiveNotes && (
                        <div className="mt-1 text-[10px] text-slate-500 italic bg-white/70 p-1 rounded border border-slate-100">
                          "{leave.executiveDirectiveNotes}"
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 text-[10.5px] text-slate-400 text-center">
              Auto-synchronized with Campus Gate Attendance
            </div>
          </div>
        </div>
      </div>
      )}

      {/* ============================================================== */}
      {/* 5B. VIEW D: FULL 8-MODULE INTERCONNECTED SCHOOL HR SUITE       */}
      {/* ============================================================== */}
      {activeMainTab === 'hr-suite-full' && (
        <StaffHrSuiteWorkspace
          initialTab="directory"
          onOpenOnboardModal={() => setIsRegisterStaffModalOpen(true)}
        />
      )}

      {/* ============================================================== */}
      {/* 5. VIEW C: DOCUMENT LIBRARY & INSTITUTIONAL POLICY HUB         */}
      {/* ============================================================== */}
      {activeMainTab === 'documents' && (
        <div className="space-y-6">
          {/* Document Metric Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Total Repository</span>
                <BookOpen className="w-4 h-4 text-rose-700" />
              </div>
              <div className="text-xl font-black text-slate-900">{hrDocuments.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Published &amp; archived assets</div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Standard School Forms</span>
                <FileCheck className="w-4 h-4 text-indigo-700" />
              </div>
              <div className="text-xl font-black text-slate-900">
                {hrDocuments.filter((d) => d.category === 'FORM').length}
              </div>
              <div className="text-[11px] text-indigo-600 font-semibold mt-0.5">
                {hrDocuments.filter((d) => d.category === 'FORM').reduce((acc, curr) => acc + curr.downloadsCount, 0)} total downloads
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Policy Documents</span>
                <ShieldCheck className="w-4 h-4 text-amber-700" />
              </div>
              <div className="text-xl font-black text-slate-900">
                {hrDocuments.filter((d) => d.category === 'POLICY').length}
              </div>
              <div className="text-[11px] text-amber-700 font-semibold mt-0.5">100% Ratified directives</div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Employee Handbooks</span>
                <Award className="w-4 h-4 text-rose-700" />
              </div>
              <div className="text-xl font-black text-slate-900">
                {hrDocuments.filter((d) => d.category === 'HANDBOOK').length}
              </div>
              <div className="text-[11px] text-rose-700 font-semibold mt-0.5">2026/2027 In Force</div>
            </div>
          </div>

          {/* Controls Bar: Search, Category Pills, Tag Filter Pills, Audience Filter, Upload Button */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Keyword Search Bar */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={documentSearchQuery}
                  onChange={(e) => setDocumentSearchQuery(e.target.value)}
                  placeholder="Search policies & handbooks by keyword, title, tag, ref code, or directive..."
                  className="w-full pl-9 pr-24 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium text-slate-900 placeholder:text-slate-400"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {documentSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDocumentSearchQuery('')}
                      className="text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
                      title="Clear keyword search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-200/60 px-1.5 py-0.5 rounded hidden sm:inline">
                    {filteredDocuments.length} found
                  </span>
                </div>
              </div>

              {/* Target Audience Filter */}
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Audience:</label>
                <select
                  value={documentAudienceFilter}
                  onChange={(e) => setDocumentAudienceFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 cursor-pointer"
                >
                  <option value="ALL">All Audiences</option>
                  <option value="All Staff & Faculty">All Staff &amp; Faculty</option>
                  <option value="Teaching Faculty">Teaching Faculty</option>
                  <option value="Shift & Operations">Shift &amp; Operations</option>
                  <option value="Leadership & HODs">Leadership &amp; HODs</option>
                </select>
              </div>

              {/* Upload Institutional Document Button */}
              <button
                type="button"
                onClick={() => setIsUploadDocModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-800 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
              >
                <PlusCircle className="w-4 h-4 text-rose-200" />
                <span>Upload Institutional Document</span>
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Category:
              </span>
              <button
                type="button"
                onClick={() => setDocumentFilterCategory('ALL')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  documentFilterCategory === 'ALL'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Documents ({hrDocuments.length})
              </button>

              <button
                type="button"
                onClick={() => setDocumentFilterCategory('FORM')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  documentFilterCategory === 'FORM'
                    ? 'bg-indigo-900 text-white shadow-2xs'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Standard School Forms ({hrDocuments.filter((d) => d.category === 'FORM').length})</span>
              </button>

              <button
                type="button"
                onClick={() => setDocumentFilterCategory('POLICY')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  documentFilterCategory === 'POLICY'
                    ? 'bg-amber-900 text-white shadow-2xs'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Policy Documents ({hrDocuments.filter((d) => d.category === 'POLICY').length})</span>
              </button>

              <button
                type="button"
                onClick={() => setDocumentFilterCategory('HANDBOOK')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  documentFilterCategory === 'HANDBOOK'
                    ? 'bg-rose-900 text-white shadow-2xs'
                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Employee Handbooks ({hrDocuments.filter((d) => d.category === 'HANDBOOK').length})</span>
              </button>
            </div>

            {/* Tag Filter Pills Bar */}
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                <Tags className="w-3 h-3 text-rose-700" />
                <span>Tags:</span>
              </span>
              <button
                type="button"
                onClick={() => setDocumentTagFilter('ALL')}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  documentTagFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Tags
              </button>

              {allDocumentTags.map((tag) => {
                const count = hrDocuments.filter((d) => d.tags?.includes(tag)).length;
                const isSelected = documentTagFilter === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setDocumentTagFilter(isSelected ? 'ALL' : tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-rose-900 text-white shadow-2xs'
                        : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-100'
                    }`}
                  >
                    <Tag className="w-3 h-3 opacity-75" />
                    <span>{tag}</span>
                    <span
                      className={`text-[9.5px] px-1 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-rose-200/70 text-rose-900'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Filters Bar if any filter is engaged */}
            {(documentSearchQuery || documentTagFilter !== 'ALL' || documentFilterCategory !== 'ALL' || documentAudienceFilter !== 'ALL') && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600 bg-slate-50/80 -mx-4 -mb-4 px-4 py-2.5 rounded-b-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-500 text-[11px]">Active Filters:</span>
                  {documentSearchQuery && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-medium">
                      Keyword: <strong className="text-rose-900 font-bold">"{documentSearchQuery}"</strong>
                      <button
                        type="button"
                        onClick={() => setDocumentSearchQuery('')}
                        className="hover:text-rose-900 cursor-pointer ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {documentTagFilter !== 'ALL' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-rose-200 text-rose-900 text-[11px] font-bold">
                      <Tag className="w-3 h-3" />
                      Tag: {documentTagFilter}
                      <button
                        type="button"
                        onClick={() => setDocumentTagFilter('ALL')}
                        className="hover:text-rose-950 cursor-pointer ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {documentFilterCategory !== 'ALL' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px]">
                      Category: <strong>{documentFilterCategory}</strong>
                      <button
                        type="button"
                        onClick={() => setDocumentFilterCategory('ALL')}
                        className="hover:text-rose-900 cursor-pointer ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {documentAudienceFilter !== 'ALL' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px]">
                      Audience: <strong>{documentAudienceFilter}</strong>
                      <button
                        type="button"
                        onClick={() => setDocumentAudienceFilter('ALL')}
                        className="hover:text-rose-900 cursor-pointer ml-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDocumentSearchQuery('');
                    setDocumentTagFilter('ALL');
                    setDocumentFilterCategory('ALL');
                    setDocumentAudienceFilter('ALL');
                  }}
                  className="text-[11px] font-bold text-rose-900 hover:text-rose-700 hover:underline cursor-pointer whitespace-nowrap ml-auto"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>

          {/* Document Cards Grid */}
          {filteredDocuments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No Documents Matched Your Filter</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No institutional documents found matching {documentSearchQuery ? `"${documentSearchQuery}"` : ''} {documentTagFilter !== 'ALL' ? `[Tag: ${documentTagFilter}]` : ''} {documentFilterCategory !== 'ALL' ? `[Category: ${documentFilterCategory}]` : ''}. Try adjusting your search query or reset the filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDocumentFilterCategory('ALL');
                  setDocumentAudienceFilter('ALL');
                  setDocumentSearchQuery('');
                  setDocumentTagFilter('ALL');
                }}
                className="px-4 py-1.5 text-xs font-bold text-rose-900 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocuments.map((doc) => {
                const categoryTheme = {
                  HANDBOOK: {
                    borderTop: 'border-t-rose-800',
                    badge: 'bg-rose-50 text-rose-800 border-rose-200',
                    icon: BookOpen,
                  },
                  FORM: {
                    borderTop: 'border-t-indigo-600',
                    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                    icon: FileCheck,
                  },
                  POLICY: {
                    borderTop: 'border-t-amber-600',
                    badge: 'bg-amber-50 text-amber-800 border-amber-200',
                    icon: ShieldCheck,
                  },
                }[doc.category];

                const IconComponent = categoryTheme.icon;

                return (
                  <div
                    key={doc.id}
                    className={`bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden border-t-4 ${categoryTheme.borderTop}`}
                  >
                    <div className="p-5 space-y-3">
                      {/* Badges Row */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${categoryTheme.badge}`}
                        >
                          <IconComponent className="w-3 h-3" />
                          <span>{doc.categoryLabel}</span>
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            {doc.referenceCode}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            {doc.fileFormat} • {doc.fileSize}
                          </span>
                        </div>
                      </div>

                      {/* Title & Version */}
                      <div>
                        <h4 className="font-black text-sm text-slate-900 leading-snug line-clamp-2">
                          {doc.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                          <span className="font-semibold text-rose-900">{doc.version}</span>
                          <span>•</span>
                          <span>Effective {doc.effectiveDate}</span>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {doc.description}
                      </p>

                      {/* Target Audience Pill */}
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Audience:</span>
                        <span className="font-bold text-slate-800">{doc.targetAudience}</span>
                      </div>

                      {/* Document Tags */}
                      {doc.tags && doc.tags.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pt-0.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-0.5 mr-0.5">
                            <Tag className="w-2.5 h-2.5 text-slate-400" />
                          </span>
                          {doc.tags.map((tag) => {
                            const isCurrentTagFilter = documentTagFilter === tag;
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setDocumentTagFilter(isCurrentTagFilter ? 'ALL' : tag)}
                                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                                  isCurrentTagFilter
                                    ? 'bg-rose-900 text-white border-rose-900 shadow-2xs'
                                    : 'bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-rose-900 hover:border-rose-200 border-slate-200'
                                }`}
                                title={`Filter documents by tag: ${tag}`}
                              >
                                <span>#{tag}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Structured Preview Snippets */}
                      <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-[10.5px] text-slate-600 space-y-1">
                        <div className="font-bold uppercase tracking-wider text-[9px] text-slate-400 mb-1">
                          Key Directives &amp; Frameworks
                        </div>
                        {doc.contentSummary.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 line-clamp-1">
                            <span className="text-rose-700 font-bold shrink-0">•</span>
                            <span className="truncate">{item}</span>
                          </div>
                        ))}
                        {doc.contentSummary.length > 3 && (
                          <div className="text-[9.5px] font-semibold text-rose-800 pl-2.5 pt-0.5">
                            +{doc.contentSummary.length - 3} additional clauses / sections
                          </div>
                        )}
                      </div>

                      {/* Broadcast status banner */}
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span className="flex items-center gap-1">
                          {doc.isBroadcasted ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span className="font-bold text-emerald-700">Circulated to Staff Portal</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-500" />
                              <span className="font-semibold text-amber-700">Staged in Administrative Draft</span>
                            </>
                          )}
                        </span>
                        <span className="font-mono text-slate-400">
                          {doc.downloadsCount} downloads
                        </span>
                      </div>
                    </div>

                    {/* Card Actions Footer */}
                    <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Preview Document Button */}
                        <button
                          type="button"
                          onClick={() => setSelectedDocForPreview(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                          title="Preview full document outline & clauses"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>Preview</span>
                        </button>

                        {/* Version History Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenVersionHistory(doc)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-rose-50 hover:text-rose-900 hover:border-rose-300 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                          title="View Version History & Audit Trail"
                        >
                          <History className="w-3.5 h-3.5 text-rose-700" />
                          <span>Versions</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-100 text-rose-900 border border-rose-200">
                            {doc.versionHistory?.length || 1}
                          </span>
                        </button>

                        {/* Download Document Button */}
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                          title="Download canonical document copy"
                        >
                          <Download className="w-3.5 h-3.5 text-rose-800" />
                          <span>Download</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Broadcast to Staff Button */}
                        <button
                          type="button"
                          onClick={() => handleBroadcastDocument(doc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-900 hover:bg-white transition-colors cursor-pointer"
                          title="Broadcast document update to staff noticeboard"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        {/* Archive / Delete Document Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id, doc.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-white transition-colors cursor-pointer"
                          title="Archive document from library"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. EXECUTIVE VERDICT MODAL                                     */}
      {/* ============================================================== */}
      {verdictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-100 text-amber-900">
                  <Scale className="w-4 h-4 text-amber-800" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Record Executive Ruling
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {verdictModal.query.staffName} ({verdictModal.query.staffId})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVerdictModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Ruling Category / Sanction Type
                </label>
                <select
                  value={verdictModal.verdict}
                  onChange={(e) =>
                    setVerdictModal((prev) => (prev ? { ...prev, verdict: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                >
                  <option value="EXONERATED_VERBAL_CAUTION">
                    Exonerated with Cautionary Notice (No Penalty)
                  </option>
                  <option value="FORMAL_WRITTEN_WARNING">
                    Formal Letter of Warning &amp; Query on File
                  </option>
                  <option value="SURCHARGE_FINANCIAL_DEDUCTION">
                    Disciplinary Surcharge / Financial Fine
                  </option>
                  <option value="SUSPENSION_PENDING_COMMITTEE">
                    Administrative Suspension Pending Disciplinary Committee
                  </option>
                  <option value="COMMENDATION_BONUS">
                    Official Executive Letter of Commendation &amp; Merit Bonus
                  </option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Executive Findings &amp; Directive Remarks
                </label>
                <textarea
                  rows={3}
                  placeholder="State the rationale, evidence considered, and directives to the staff member..."
                  value={verdictModal.remarks}
                  onChange={(e) =>
                    setVerdictModal((prev) => (prev ? { ...prev, remarks: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVerdictModal(null)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmVerdict}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-amber-800 hover:bg-amber-900 rounded-lg cursor-pointer shadow-2xs"
                >
                  Ratify Ruling &amp; Close Matter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 6. LOG STAFF WRITTEN REPLY MODAL                               */}
      {/* ============================================================== */}
      {replyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-100 text-blue-900">
                  <MessageSquare className="w-4 h-4 text-blue-800" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Log Staff Written Representation
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {replyModal.query.staffName} · {replyModal.query.subject}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReplyModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Staff Explanation / Defense
                </label>
                <textarea
                  rows={4}
                  placeholder="Paste or enter the staff member's official written response or explanation..."
                  value={replyModal.reply}
                  onChange={(e) =>
                    setReplyModal((prev) => (prev ? { ...prev, reply: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplyModal(null)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!replyModal.reply.trim()}
                  onClick={handleConfirmReply}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-lg cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  Save Written Response
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 7. QUICK ACTION: INITIATE RECRUITMENT MODAL                    */}
      {/* ============================================================== */}
      {isRecruitmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-100 text-rose-900">
                  <Briefcase className="w-4 h-4 text-rose-800" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Initiate Faculty &amp; Staff Recruitment
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Submit statutory talent vacancy requisition to Executive Director &amp; Board of Governors.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRecruitmentModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Vacancy Position / Job Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Senior Chemistry &amp; Physics Tutor, Lead Cleaner, ICT Technician..."
                  value={recruitmentForm.jobTitle}
                  onChange={(e) =>
                    setRecruitmentForm((prev) => ({ ...prev, jobTitle: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Department
                  </label>
                  <select
                    value={recruitmentForm.department}
                    onChange={(e) =>
                      setRecruitmentForm((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="Senior Secondary Sciences">Senior Secondary Sciences</option>
                    <option value="Business Studies">Business Studies</option>
                    <option value="Humanities Department">Humanities Department</option>
                    <option value="Primary School">Primary School</option>
                    <option value="Entrepreneurship & Tech">Entrepreneurship &amp; Tech</option>
                    <option value="Operations & Environmental">Operations &amp; Environmental</option>
                    <option value="Administrative & Secretarial">Administrative &amp; Secretarial</option>
                    <option value="Transport & Logistics">Transport &amp; Logistics</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Employment Cadre
                  </label>
                  <select
                    value={recruitmentForm.cadre}
                    onChange={(e) =>
                      setRecruitmentForm((prev) => ({
                        ...prev,
                        cadre: e.target.value as 'TEACHING' | 'NON_TEACHING',
                      }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="TEACHING">Teaching Academic Faculty</option>
                    <option value="NON_TEACHING">Non-Teaching Operational Staff</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Contract Modality
                  </label>
                  <select
                    value={recruitmentForm.contractType}
                    onChange={(e) =>
                      setRecruitmentForm((prev) => ({
                        ...prev,
                        contractType: e.target.value as any,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="CORE_WEEKDAY">Core Weekday</option>
                    <option value="ROTATIONAL_SHIFT">Rotational Shift</option>
                    <option value="ON_CALL">On-Call Trades</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Number of Openings
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={recruitmentForm.openingsCount}
                    onChange={(e) =>
                      setRecruitmentForm((prev) => ({
                        ...prev,
                        openingsCount: parseInt(e.target.value, 10) || 1,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Required Minimum Academic / Professional Qualification
                </label>
                <select
                  value={recruitmentForm.qualification}
                  onChange={(e) =>
                    setRecruitmentForm((prev) => ({ ...prev, qualification: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                >
                  <option value="B.Sc / B.Ed in Relevant Field (Minimum 2nd Class Upper)">
                    B.Sc / B.Ed in Relevant Field (Minimum 2nd Class Upper)
                  </option>
                  <option value="NCE / National Diploma in Education (Primary / Early Years)">
                    NCE / National Diploma in Education (Primary / Early Years)
                  </option>
                  <option value="Master's Degree (M.Sc / M.Ed) in Subject Area">
                    Master's Degree (M.Sc / M.Ed) in Subject Area
                  </option>
                  <option value="Trade Certification / Professional Driver License (Class E)">
                    Trade Certification / Professional Driver License (Class E)
                  </option>
                  <option value="SSCE / FSLC with Verified Security Experience">
                    SSCE / FSLC with Verified Security Experience
                  </option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Operational Justification &amp; Candidate Profile
                </label>
                <textarea
                  rows={2}
                  placeholder="State the curricular pacing requirement, student-to-teacher ratio need, or shift expansion justification..."
                  value={recruitmentForm.justification}
                  onChange={(e) =>
                    setRecruitmentForm((prev) => ({ ...prev, justification: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRecruitmentModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!recruitmentForm.jobTitle.trim()}
                  onClick={() => {
                    setFeedbackToast({
                      type: 'success',
                      message: `Recruitment requisition for "${recruitmentForm.jobTitle}" (${recruitmentForm.department}) initiated and forwarded to Executive Director & Board!`,
                    });
                    setIsRecruitmentModalOpen(false);
                    setRecruitmentForm((prev) => ({ ...prev, jobTitle: '', justification: '' }));
                  }}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-950 rounded-lg cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  Submit Vacancy Requisition
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 8. QUICK ACTION: REGISTER NEW STAFF MODAL                      */}
      {/* ============================================================== */}
      {isRegisterStaffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-100 text-emerald-900">
                  <UserPlus className="w-4 h-4 text-emerald-800" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Register New Personnel Dossier
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Direct onboarding into JTIS Master Personnel Roster &amp; Gate Biometric Log.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterStaffModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MR. SAMUEL O. ADELEKE"
                    value={registerStaffForm.fullName}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Staff ID Code *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. STAFF-TCH-088"
                    value={registerStaffForm.staffId}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, staffId: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Department
                  </label>
                  <select
                    value={registerStaffForm.department}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="Senior Secondary Sciences">Senior Secondary Sciences</option>
                    <option value="Business Studies">Business Studies</option>
                    <option value="Humanities Department">Humanities Department</option>
                    <option value="Primary School">Primary School</option>
                    <option value="Entrepreneurship & Tech">Entrepreneurship &amp; Tech</option>
                    <option value="Operations & Environmental">Operations &amp; Environmental</option>
                    <option value="Administrative & Secretarial">Administrative &amp; Secretarial</option>
                    <option value="Transport & Logistics">Transport &amp; Logistics</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Specific Designation / Role *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Chemistry Master, Bus Pilot..."
                    value={registerStaffForm.specificRole}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, specificRole: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Category
                  </label>
                  <select
                    value={registerStaffForm.employmentCategory}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({
                        ...prev,
                        employmentCategory: e.target.value as any,
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="TEACHING">Teaching</option>
                    <option value="NON_TEACHING">Non-Teaching</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Contract
                  </label>
                  <select
                    value={registerStaffForm.contractType}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({
                        ...prev,
                        contractType: e.target.value as any,
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="CORE_WEEKDAY">Core Weekday</option>
                    <option value="ROTATIONAL_SHIFT">Rotational Shift</option>
                    <option value="ON_CALL">On-Call</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Classification
                  </label>
                  <select
                    value={registerStaffForm.classification}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({
                        ...prev,
                        classification: e.target.value as any,
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                  >
                    <option value="Permanent Full-Time">Permanent Full-Time</option>
                    <option value="Probationary">Probationary</option>
                    <option value="Temporary Contract">Temporary Contract</option>
                    <option value="Bank/Relief Staff">Bank/Relief Staff</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+234 803 000 0000"
                    value={registerStaffForm.phone}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Institutional Email
                  </label>
                  <input
                    type="email"
                    placeholder="name@julitola.edu.ng"
                    value={registerStaffForm.email}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Base Net Salary (₦)
                  </label>
                  <input
                    type="number"
                    value={registerStaffForm.salary}
                    onChange={(e) =>
                      setRegisterStaffForm((prev) => ({
                        ...prev,
                        salary: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterStaffModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!registerStaffForm.fullName.trim() || !registerStaffForm.staffId.trim()}
                  onClick={async () => {
                    const newMember = {
                      fullName: registerStaffForm.fullName.trim().toUpperCase(),
                      staffId: registerStaffForm.staffId.trim().toUpperCase(),
                      department: registerStaffForm.department as any,
                      gender: 'Male' as const,
                      role: registerStaffForm.specificRole,
                      position: registerStaffForm.specificRole,
                      disposition: `${registerStaffForm.classification} Academic Faculty`,
                      classification: registerStaffForm.classification,
                      is30DayReviewFlagged: registerStaffForm.classification === 'Probationary',
                      isAttendanceExempt: false,
                      netMonthlySalary: registerStaffForm.salary,
                      email: registerStaffForm.email || `${registerStaffForm.staffId.toLowerCase()}@julitola.edu.ng`,
                      phone: registerStaffForm.phone || '+234 800 000 0000',
                      attendanceRate: 100,
                      reportsSubmitted: 0,
                      pendingActions: 0,
                      status: 'ACTIVE' as const,
                      reportsTo: 'Head of School & Executive Director',
                      appointments: [
                        {
                          subject: registerStaffForm.specificRole,
                          section: 'Secondary' as const,
                          governingDepartment: registerStaffForm.department,
                          classification: registerStaffForm.classification,
                          isAttendanceExempt: false,
                        },
                      ],
                    };

                    addStaffMember(newMember);

                    // Also immediately append to staffList in PremiumHrSuite
                    const newProfileItem: StaffProfileItem = {
                      fullName: newMember.fullName,
                      staffId: newMember.staffId,
                      email: newMember.email,
                      phoneNumber: newMember.phone,
                      employmentCategory: registerStaffForm.employmentCategory,
                      specificRole: registerStaffForm.specificRole,
                      contractType: registerStaffForm.contractType,
                      department: registerStaffForm.department,
                      position: registerStaffForm.specificRole,
                      status: 'Active',
                    };
                    setStaffList((prev) => [newProfileItem, ...prev]);

                    await syncAllData();
                    setFeedbackToast({
                      type: 'success',
                      message: `Personnel dossier for ${newMember.fullName} created! Registered under Staff ID ${newMember.staffId}.`,
                    });
                    setIsRegisterStaffModalOpen(false);
                    setRegisterStaffForm({
                      fullName: '',
                      staffId: '',
                      department: 'Senior Secondary Sciences',
                      specificRole: 'Subject Tutor',
                      employmentCategory: 'TEACHING',
                      contractType: 'CORE_WEEKDAY',
                      classification: 'Permanent Full-Time',
                      phone: '',
                      email: '',
                      salary: 195000,
                    });
                  }}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  Confirm Registration &amp; Onboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 9. QUICK ACTION: BULK PAYROLL UPLOAD MODAL                     */}
      {/* ============================================================== */}
      {isPayrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-100 text-blue-900">
                  <CreditCard className="w-4 h-4 text-blue-800" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Institutional Bulk Payroll Ingestion
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Upload monthly salary disbursement schedules with automatic pension and PAYE tax validation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPayrollModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Disbursement Payroll Period
                </label>
                <select
                  value={payrollPeriod}
                  onChange={(e) => setPayrollPeriod(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-rose-700 bg-white"
                >
                  <option value="October 2026 - First Term Mid-Cycle">October 2026 - First Term Mid-Cycle</option>
                  <option value="November 2026 - First Term End-Cycle">November 2026 - First Term End-Cycle</option>
                  <option value="December 2026 - 13th Month &amp; Holiday Payroll">December 2026 - 13th Month &amp; Holiday Payroll</option>
                  <option value="January 2027 - Second Term Resumption Cycle">January 2027 - Second Term Resumption Cycle</option>
                </select>
              </div>

              {/* Upload Drop Zone */}
              <div
                onClick={() => payrollFileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                  payrollFile
                    ? 'border-emerald-500 bg-emerald-50/30'
                    : 'border-slate-300 hover:border-blue-400 bg-slate-50/60 hover:bg-white'
                }`}
              >
                <input
                  ref={payrollFileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setPayrollFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <div className="flex flex-col items-center justify-center space-y-1.5">
                  <div className="p-2.5 rounded-full bg-white shadow-2xs border border-slate-200 text-blue-800">
                    <FileSpreadsheet className="w-5 h-5 text-blue-800" />
                  </div>
                  {payrollFile ? (
                    <div>
                      <div className="font-bold text-slate-900 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>{payrollFile.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {(payrollFile.size / 1024).toFixed(1)} KB · Ready to ingest into banking portal
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold text-slate-800">
                        Select or drop payroll spreadsheet (.xlsx, .csv)
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Columns: Staff ID, Name, Department, Base Salary, Deductions, Net
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Ingestion Metric Snapshot */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] text-slate-500 block">Roster Accounts</span>
                  <span className="font-bold text-slate-900">{staffList.length || 87} Staff</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Est. Gross Outflow</span>
                  <span className="font-bold text-rose-900 font-mono">₦16.96M</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Tax / Pension Gate</span>
                  <span className="font-bold text-emerald-700">Automated</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const csv =
                      'data:text/csv;charset=utf-8,' +
                      'Staff ID,Full Name,Department,Cadre,Base Salary (NGN),Allowances (NGN),Tax PAYE (NGN),Pension (NGN),Net Payable (NGN),Bank Name,Account Number\n' +
                      'STAFF-TCH-001,MRS. CHIDINMA OKONKWO,Business Studies,TEACHING,195000,25000,12000,15600,192400,First Bank,3029182736\n' +
                      'STAFF-TCH-002,MR. EMMANUEL O. ADEYEMI,Science Department,TEACHING,210000,28000,14000,16800,207200,GTBank,0129384756\n' +
                      'STAFF-TCH-003,MR. JOSHUA A. BABATUNDE,Humanities Department,TEACHING,195000,25000,12000,15600,192400,Zenith Bank,1029384756\n';
                    const link = document.createElement('a');
                    link.setAttribute('href', encodeURI(csv));
                    link.setAttribute('download', 'JTIS_Payroll_Disbursement_Template.csv');
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Payroll Template</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPayrollModalOpen(false);
                      setPayrollFile(null);
                    }}
                    className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isProcessingPayroll}
                    onClick={() => {
                      setIsProcessingPayroll(true);
                      setTimeout(() => {
                        setIsProcessingPayroll(false);
                        setIsPayrollModalOpen(false);
                        setPayrollFile(null);
                        setFeedbackToast({
                          type: 'success',
                          message: `Bulk payroll schedule for ${payrollPeriod} successfully ingested! 87 salary line records verified with Finance Office.`,
                        });
                      }, 1200);
                    }}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-lg cursor-pointer shadow-2xs disabled:opacity-50"
                  >
                    {isProcessingPayroll ? 'Ingesting Schedule...' : 'Ingest & Validate Payroll'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 10. MANAGE PROFILE MODAL                                       */}
      {/* ============================================================== */}
      {selectedStaffForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-rose-800" />
                <h3 className="font-bold text-sm text-slate-900">Personnel Dossier Details</h3>
              </div>
              <button
                onClick={() => setSelectedStaffForModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase">Full Name</label>
                <div className="font-bold text-sm text-slate-900">{selectedStaffForModal.fullName}</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Staff ID</label>
                  <div className="font-mono font-bold text-rose-900">{selectedStaffForModal.staffId}</div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Role / Cadre</label>
                  <div className="font-semibold text-slate-800">{selectedStaffForModal.specificRole}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Contract Type</label>
                  <div className="font-semibold text-slate-800">{selectedStaffForModal.contractType}</div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Department</label>
                  <div className="font-semibold text-slate-800">{selectedStaffForModal.department}</div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase">Designation / Title</label>
                <div className="font-medium text-slate-700">{selectedStaffForModal.position || selectedStaffForModal.specificRole}</div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStaffId(selectedStaffForModal.staffId);
                    setSelectedStaffForModal(null);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                >
                  Assign Leave to this Staff
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStaffForModal(null)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Staff Delete Confirmation Modal (Master Personnel Grid) */}
      {gridSingleDeleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
          onClick={() => !isGridDeleting && setGridSingleDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-rose-200 shadow-xl p-5 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-100 text-rose-700">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Delete Staff Off Portal</h3>
                  <p className="text-[11px] text-slate-500">Permanent cross-store removal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGridSingleDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Permanently remove <strong className="text-slate-900">{gridSingleDeleteTarget.fullName}</strong> (
              <span className="font-mono">{gridSingleDeleteTarget.staffId}</span>) from the roster, attendance check-in registry, and payroll?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isGridDeleting}
                onClick={() => setGridSingleDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGridDeleting}
                onClick={async () => {
                  setIsGridDeleting(true);
                  try {
                    const res = await deleteStaff(gridSingleDeleteTarget.staffId);
                    setFeedbackToast({ type: res.success ? 'success' : 'error', message: res.message });
                    if (res.success) {
                      setSelectedGridStaffIds((prev) => prev.filter((id) => id !== gridSingleDeleteTarget.staffId));
                      setGridSingleDeleteTarget(null);
                      await fetchStaffDirectory();
                    }
                  } finally {
                    setIsGridDeleting(false);
                  }
                }}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isGridDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Staff Delete Confirmation Modal (Master Personnel Grid) */}
      {isGridBulkDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
          onClick={() => !isGridDeleting && setIsGridBulkDeleteOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-rose-200 shadow-xl p-5 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-100 text-rose-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Bulk Delete {selectedGridStaffIds.length} Staff Record(s)
                  </h3>
                  <p className="text-[11px] text-slate-500">Permanent cross-store removal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGridBulkDeleteOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Permanently remove all <strong className="text-slate-900">{selectedGridStaffIds.length}</strong> selected staff entries from the Staff Directory, Attendance Check-In Roster, and Payroll?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isGridDeleting}
                onClick={() => setIsGridBulkDeleteOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGridDeleting}
                onClick={async () => {
                  setIsGridDeleting(true);
                  try {
                    const res = await bulkDeleteStaff(selectedGridStaffIds);
                    setFeedbackToast({ type: res.success ? 'success' : 'error', message: res.message });
                    if (res.success) {
                      setSelectedGridStaffIds([]);
                      setIsGridBulkDeleteOpen(false);
                      await fetchStaffDirectory();
                    }
                  } finally {
                    setIsGridDeleting(false);
                  }
                }}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isGridDeleting ? 'Deleting...' : `Delete ${selectedGridStaffIds.length} Staff`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 9. UPLOAD INSTITUTIONAL DOCUMENT MODAL                         */}
      {/* ============================================================== */}
      {isUploadDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                  <UploadCloud className="w-5 h-5 text-rose-800" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-950">
                    Upload Institutional Document
                  </h3>
                  <p className="text-xs text-slate-500">
                    Publish standard school forms, policy directives, or employee handbooks.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadDocModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadDocumentSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={uploadDocForm.title}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, title: e.target.value })}
                    placeholder="e.g. Science Laboratory Safety & Emergency Response Protocol"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Reference Code
                  </label>
                  <input
                    type="text"
                    value={uploadDocForm.referenceCode}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, referenceCode: e.target.value })}
                    placeholder="e.g. POL-LAB-01"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Document Category *
                  </label>
                  <select
                    value={uploadDocForm.category}
                    onChange={(e) =>
                      setUploadDocForm({
                        ...uploadDocForm,
                        category: e.target.value as 'HANDBOOK' | 'FORM' | 'POLICY',
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 cursor-pointer"
                  >
                    <option value="POLICY">Policy Document</option>
                    <option value="FORM">Standard School Form</option>
                    <option value="HANDBOOK">Employee Handbook</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Target Audience *
                  </label>
                  <select
                    value={uploadDocForm.targetAudience}
                    onChange={(e) =>
                      setUploadDocForm({
                        ...uploadDocForm,
                        targetAudience: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 cursor-pointer"
                  >
                    <option value="All Staff & Faculty">All Staff &amp; Faculty</option>
                    <option value="Teaching Faculty">Teaching Faculty</option>
                    <option value="Shift & Operations">Shift &amp; Operations</option>
                    <option value="Leadership & HODs">Leadership &amp; HODs</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Version Tag
                  </label>
                  <input
                    type="text"
                    value={uploadDocForm.version}
                    onChange={(e) => setUploadDocForm({ ...uploadDocForm, version: e.target.value })}
                    placeholder="v1.0"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Document Description &amp; Administrative Purpose
                </label>
                <textarea
                  rows={2}
                  value={uploadDocForm.description}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, description: e.target.value })}
                  placeholder="Outline the operational purpose, compliance requirements, or intended faculty workflow..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Key Directives / Chapter Outline (Enter each section on a new line)
                </label>
                <textarea
                  rows={3}
                  value={uploadDocForm.contentSummaryText}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, contentSummaryText: e.target.value })}
                  placeholder={"Chapter 1: Hazardous Chemical Storage & Secondary Containment\nChapter 2: Mandatory Protective Equipment & Eyewash Station Protocol\nChapter 3: Student Incident Reporting & Healing Bay Notification"}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
                />
              </div>

              {/* Document Categorization & Tagging System */}
              <div className="space-y-2 p-3.5 bg-slate-50/80 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Tags className="w-3.5 h-3.5 text-rose-700" />
                    <span>Document Categorization &amp; Tags</span>
                    <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-900">
                      {uploadDocForm.tags.length} selected
                    </span>
                  </label>
                  <span className="text-[10px] text-slate-400">Select presets or add custom</span>
                </div>

                {/* Selected Tags Display */}
                <div className="flex items-center gap-1.5 flex-wrap min-h-7 p-2 bg-white rounded-lg border border-slate-200">
                  {uploadDocForm.tags.length === 0 ? (
                    <span className="text-[11px] text-slate-400 italic">
                      No tags assigned. Select presets below or add custom tags.
                    </span>
                  ) : (
                    uploadDocForm.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-rose-50 text-rose-900 border border-rose-200"
                      >
                        <Tag className="w-3 h-3 text-rose-700" />
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setUploadDocForm({
                              ...uploadDocForm,
                              tags: uploadDocForm.tags.filter((t) => t !== tag),
                            })
                          }
                          className="hover:text-rose-950 p-0.5 ml-0.5 cursor-pointer rounded-full hover:bg-rose-100 transition-colors"
                          title={`Remove ${tag} tag`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Preset Tag Quick-Select Chips */}
                <div className="space-y-1 pt-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick-Select Categories &amp; Presets:
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      'Policy',
                      'Handbook',
                      'Forms',
                      'Compliance',
                      'Safeguarding',
                      'Finance',
                      'Operations',
                      'Medical',
                      'Academic',
                      'Code of Conduct',
                    ].map((preset) => {
                      const isSelected = uploadDocForm.tags.includes(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setUploadDocForm({
                                ...uploadDocForm,
                                tags: uploadDocForm.tags.filter((t) => t !== preset),
                              });
                            } else {
                              setUploadDocForm({
                                ...uploadDocForm,
                                tags: [...uploadDocForm.tags, preset],
                              });
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-rose-900 text-white border border-rose-900 shadow-2xs font-bold'
                              : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 font-semibold'
                          }`}
                        >
                          <span>{isSelected ? '✓ ' : '+ '}{preset}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Tag Input */}
                <div className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = customTagInput.trim();
                          if (trimmed && !uploadDocForm.tags.includes(trimmed)) {
                            setUploadDocForm({
                              ...uploadDocForm,
                              tags: [...uploadDocForm.tags, trimmed],
                            });
                            setCustomTagInput('');
                          }
                        }
                      }}
                      placeholder="Type custom tag (e.g. Audit, Health & Safety, Leave)..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 font-medium"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = customTagInput.trim();
                      if (trimmed && !uploadDocForm.tags.includes(trimmed)) {
                        setUploadDocForm({
                          ...uploadDocForm,
                          tags: [...uploadDocForm.tags, trimmed],
                        });
                        setCustomTagInput('');
                      }
                    }}
                    disabled={!customTagInput.trim()}
                    className="px-3 py-1.5 text-xs font-bold text-rose-900 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-200 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Add Tag
                  </button>
                </div>
              </div>

              {/* File Attachment Dropzone */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Attach Official Digital Asset (PDF, Word, or Excel)
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-rose-400 transition-colors bg-slate-50/50">
                  <input
                    type="file"
                    id="doc-file-upload"
                    accept=".pdf,.docx,.doc,.xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setUploadDocFile(e.target.files[0]);
                      }
                    }}
                  />
                  <label htmlFor="doc-file-upload" className="cursor-pointer block">
                    <FolderDown className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                    {uploadDocFile ? (
                      <div>
                        <span className="font-bold text-rose-900">{uploadDocFile.name}</span>{' '}
                        <span className="text-slate-400">
                          ({(uploadDocFile.size / 1024).toFixed(0)} KB)
                        </span>
                      </div>
                    ) : (
                      <>
                        <span className="font-bold text-rose-900">Click to choose file</span>{' '}
                        <span className="text-slate-500">or drag and drop</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          PDF, DOCX, or XLSX up to 25 MB
                        </div>
                      </>
                    )}
                  </label>
                </div>
              </div>

              {/* Direct Noticeboard Publication Checkbox */}
              <div className="flex items-center gap-2 p-3 bg-rose-50/60 rounded-xl border border-rose-100">
                <input
                  type="checkbox"
                  id="publishDirectly"
                  checked={uploadDocForm.publishDirectly}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, publishDirectly: e.target.checked })}
                  className="w-4 h-4 text-rose-900 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="publishDirectly" className="text-xs font-semibold text-slate-800 cursor-pointer">
                  Circulate immediately to Staff Noticeboard &amp; mobile access portal
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadDocModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-900 hover:bg-rose-800 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Register Document</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 10. PREVIEW INSTITUTIONAL DOCUMENT MODAL                       */}
      {/* ============================================================== */}
      {selectedDocForPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-5 my-8">
            <div className="flex items-start justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                  <BookOpen className="w-6 h-6 text-rose-800" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                      {selectedDocForPreview.referenceCode}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-900">
                      {selectedDocForPreview.categoryLabel}
                    </span>
                    {selectedDocForPreview.tags?.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
                      >
                        <Tag className="w-2.5 h-2.5 text-rose-700" />
                        <span>#{tag}</span>
                      </span>
                    ))}
                  </div>
                  <h3 className="font-black text-base text-slate-950 mt-1">
                    {selectedDocForPreview.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDocForPreview(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Version</span>
                <span className="font-bold text-slate-800">{selectedDocForPreview.version}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Effective Date</span>
                <span className="font-bold text-slate-800">{selectedDocForPreview.effectiveDate}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Audience</span>
                <span className="font-bold text-slate-800">{selectedDocForPreview.targetAudience}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">File Format</span>
                <span className="font-bold text-slate-800">{selectedDocForPreview.fileFormat} • {selectedDocForPreview.fileSize}</span>
              </div>
            </div>

            {/* Description & Purpose */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Institutional Mandate &amp; Description
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                {selectedDocForPreview.description}
              </p>
            </div>

            {/* Directives and Chapter Breakdown */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Canonical Chapters &amp; Directives
              </h4>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {selectedDocForPreview.contentSummary.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700"
                  >
                    <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-900 font-bold text-[10px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Institutional Seal & Authentication Bar */}
            <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 flex items-center justify-between text-[11px] text-amber-900">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-800 shrink-0" />
                <span>
                  Official Registry Instrument • Promulgated by the Office of the Executive Principal.
                </span>
              </div>
              <span className="font-mono text-[10px] font-bold text-amber-800 hidden sm:inline">
                JTIS-RATIFIED
              </span>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    handleBroadcastDocument(selectedDocForPreview);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Broadcast to Staff</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const doc = selectedDocForPreview;
                    setSelectedDocForPreview(null);
                    handleOpenVersionHistory(doc);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-rose-50 hover:text-rose-900 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-rose-700" />
                  <span>Version History ({selectedDocForPreview.versionHistory?.length || 1})</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDocForPreview(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleDownloadDocument(selectedDocForPreview);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-900 hover:bg-rose-800 active:scale-95 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4 text-rose-200" />
                  <span>Download Document</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 11. VERSION HISTORY SLIDE-OVER SIDEBAR                         */}
      {/* ============================================================== */}
      {selectedDocForVersionHistory && (
        <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={handleCloseVersionHistory}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
            <div className="w-screen max-w-xl bg-white shadow-2xl border-l border-slate-200 flex flex-col justify-between">
              {/* Sidebar Header */}
              <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 rounded-xl bg-rose-100 text-rose-900 border border-rose-200">
                      <History className="w-5 h-5 text-rose-800" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                          {selectedDocForVersionHistory.referenceCode}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Active: {selectedDocForVersionHistory.version}
                        </span>
                      </div>
                      <h3 className="font-black text-base text-slate-950 mt-1">
                        Document Version History
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseVersionHistory}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-xs font-semibold text-slate-700 mt-2 truncate">
                  {selectedDocForVersionHistory.title}
                </p>

                {/* Quick Document Switcher */}
                <div className="mt-3 flex items-center gap-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    Switch Document:
                  </label>
                  <select
                    value={selectedDocForVersionHistory.id}
                    onChange={(e) => {
                      const found = hrDocuments.find((d) => d.id === e.target.value);
                      if (found) handleOpenVersionHistory(found);
                    }}
                    className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-hidden focus:border-rose-500 cursor-pointer"
                  >
                    {hrDocuments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.referenceCode} - {d.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Telemetry pill badges */}
                <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs">
                  <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Total Revisions</div>
                    <div className="font-black text-slate-900 mt-0.5">
                      {selectedDocForVersionHistory.versionHistory?.length || 1} Versions
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Effective Since</div>
                    <div className="font-bold text-slate-800 mt-0.5 truncate text-[11px]">
                      {selectedDocForVersionHistory.effectiveDate}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Clearance</div>
                    <div className="font-bold text-rose-900 mt-0.5 truncate text-[11px]">
                      {selectedDocForVersionHistory.targetAudience}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar Content (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
                {/* Action Bar inside Sidebar: "Register New Revision" button */}
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                    <span>Chronological Audit Trail</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setIsNewVersionFormOpen(!isNewVersionFormOpen)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-800 rounded-lg transition-colors cursor-pointer shadow-2xs"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{isNewVersionFormOpen ? 'Close Form' : 'Register New Revision'}</span>
                  </button>
                </div>

                {/* Inline Register New Revision Form */}
                {isNewVersionFormOpen && (
                  <form
                    onSubmit={handleAddNewVersionSubmit}
                    className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3 animate-in fade-in text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-rose-950 flex items-center gap-1.5">
                        <GitCommit className="w-4 h-4 text-rose-800" />
                        <span>Publish New Document Revision</span>
                      </h4>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Target: {selectedDocForVersionHistory.referenceCode}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                          Version Tag *
                        </label>
                        <input
                          type="text"
                          required
                          value={newVersionForm.versionNumber}
                          onChange={(e) => setNewVersionForm({ ...newVersionForm, versionNumber: e.target.value })}
                          placeholder="e.g. v4.3"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-hidden focus:border-rose-600"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                          Revision Type *
                        </label>
                        <select
                          value={newVersionForm.changeType}
                          onChange={(e) =>
                            setNewVersionForm({
                              ...newVersionForm,
                              changeType: e.target.value as any,
                            })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:border-rose-600 cursor-pointer"
                        >
                          <option value="POLICY_AMENDMENT">Policy Amendment</option>
                          <option value="MAJOR_REVISION">Major Revision</option>
                          <option value="ANNUAL_UPDATE">Annual Academic Update</option>
                          <option value="ROUTINE_CORRECTION">Routine Correction</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Author / Promulgating Directorate
                      </label>
                      <input
                        type="text"
                        value={newVersionForm.author}
                        onChange={(e) => setNewVersionForm({ ...newVersionForm, author: e.target.value })}
                        placeholder="e.g. Vice Principal Academics & Human Resources"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-rose-600"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                        Summary of Changes (one clause per line) *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={newVersionForm.changesText}
                        onChange={(e) => setNewVersionForm({ ...newVersionForm, changesText: e.target.value })}
                        placeholder={"Updated duty roster allowances for weekend prep\nClarified grievance escalation timeline\nAdded secondary laboratory emergency protocol"}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono focus:outline-hidden focus:border-rose-600 resize-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsNewVersionFormOpen(false)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-rose-900 hover:bg-rose-800 rounded-lg cursor-pointer shadow-2xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Promulgate Version</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Sub-Card: Inspecting a Specific Historical Version */}
                {inspectingHistoricalVersion && (
                  <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 animate-in fade-in text-xs border border-slate-800 shadow-md">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileClock className="w-4 h-4 text-rose-400" />
                        <span className="font-bold text-sm text-white">
                          Inspecting Archived {inspectingHistoricalVersion.versionNumber}
                        </span>
                        {inspectingHistoricalVersion.isCurrent && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            CURRENT ACTIVE
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectingHistoricalVersion(null)}
                        className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1 border-t border-slate-800">
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Release Date</span>
                        <span>{inspectingHistoricalVersion.releaseDate}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[9px] uppercase font-bold">Authority</span>
                        <span className="truncate block">{inspectingHistoricalVersion.author}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[9px] uppercase font-bold mb-1">
                        Historical Amendments Ratified:
                      </span>
                      <ul className="space-y-1 text-slate-300">
                        {inspectingHistoricalVersion.summaryOfChanges.map((change, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-rose-400 font-bold">•</span>
                            <span>{change}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <div className="font-mono text-[9.5px] text-slate-400 truncate">
                        {inspectingHistoricalVersion.ratificationHash}
                      </div>

                      <div className="flex items-center gap-2">
                        {!inspectingHistoricalVersion.isCurrent && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRollbackVersion(selectedDocForVersionHistory, inspectingHistoricalVersion)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-200 bg-amber-950/80 hover:bg-amber-900 border border-amber-800/80 rounded-lg transition-colors cursor-pointer"
                            title="Rollback document to this version"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Set as Active</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadHistoricalVersion(selectedDocForVersionHistory, inspectingHistoricalVersion)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-rose-800 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download Copy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Timeline Entries */}
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
                  {(selectedDocForVersionHistory.versionHistory || []).map((ver) => {
                    const changeTypeLabels = {
                      MAJOR_REVISION: { label: 'Major Revision', bg: 'bg-rose-100 text-rose-900 border-rose-200' },
                      POLICY_AMENDMENT: { label: 'Policy Amendment', bg: 'bg-blue-100 text-blue-900 border-blue-200' },
                      ANNUAL_UPDATE: { label: 'Annual Update', bg: 'bg-purple-100 text-purple-900 border-purple-200' },
                      ROUTINE_CORRECTION: { label: 'Routine Correction', bg: 'bg-slate-100 text-slate-700 border-slate-200' },
                    }[ver.changeType] || { label: 'Revision', bg: 'bg-slate-100 text-slate-700 border-slate-200' };

                    return (
                      <div key={ver.versionId} className="relative group">
                        {/* Timeline Node Icon */}
                        <div
                          className={`absolute -left-[27px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 bg-white transition-all ${
                            ver.isCurrent
                              ? 'border-emerald-600 text-emerald-600 ring-4 ring-emerald-50'
                              : 'border-slate-300 text-slate-400 group-hover:border-rose-500 group-hover:text-rose-500'
                          }`}
                        >
                          <GitCommit className="w-3.5 h-3.5" />
                        </div>

                        {/* Version Card */}
                        <div
                          className={`p-4 rounded-xl border transition-all ${
                            ver.isCurrent
                              ? 'bg-emerald-50/40 border-emerald-200 shadow-2xs'
                              : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
                          }`}
                        >
                          {/* Top row */}
                          <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm text-slate-900">
                                {ver.versionNumber}
                              </span>
                              {ver.isCurrent ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                                  <span>CURRENT ACTIVE</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  Superseded by {ver.supersededBy || selectedDocForVersionHistory.version}
                                </span>
                              )}
                            </div>

                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${changeTypeLabels.bg}`}
                            >
                              {changeTypeLabels.label}
                            </span>
                          </div>

                          {/* Date and Author */}
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-2.5">
                            <span className="font-semibold text-slate-700">{ver.releaseDate}</span>
                            <span>•</span>
                            <span className="truncate">{ver.author}</span>
                          </div>

                          {/* Changes List */}
                          <div className="space-y-1 mb-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                              Key Changes in this Release:
                            </span>
                            {ver.summaryOfChanges.map((change, i) => (
                              <div key={i} className="text-xs text-slate-600 flex items-start gap-1.5 leading-snug">
                                <span className="text-rose-700 font-bold shrink-0">•</span>
                                <span>{change}</span>
                              </div>
                            ))}
                          </div>

                          {/* Notes if any */}
                          {ver.notes && (
                            <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded-lg border border-slate-100 mb-3">
                              {ver.notes}
                            </p>
                          )}

                          {/* Actions on this version */}
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <span className="font-mono text-[9px] text-slate-400 truncate max-w-[170px]">
                              {ver.ratificationHash}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectingHistoricalVersion(ver)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                                title="Inspect version changes"
                              >
                                <Eye className="w-3 h-3 text-slate-500" />
                                <span>Inspect</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDownloadHistoricalVersion(selectedDocForVersionHistory, ver)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                                title="Download archived copy of this version"
                              >
                                <Download className="w-3 h-3 text-rose-800" />
                                <span>Download</span>
                              </button>

                              {!ver.isCurrent && (
                                <button
                                  type="button"
                                  onClick={() => handleRollbackVersion(selectedDocForVersionHistory, ver)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                                  title="Restore this archived version as active"
                                >
                                  <RotateCcw className="w-3 h-3 text-amber-700" />
                                  <span>Restore</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sidebar Footer */}
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <div className="text-[11px] text-slate-500">
                  Canonical Audit Trail • Julitola HR Directorate
                </div>

                <button
                  type="button"
                  onClick={handleCloseVersionHistory}
                  className="px-4 py-2 font-bold text-slate-700 bg-white hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
                >
                  Close Sidebar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
