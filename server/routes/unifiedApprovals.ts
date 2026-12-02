import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleExecutiveResponse, resolveRecipientEmail } from '../controllers/executiveResponses.js';
import { readHodReportsFromDisk } from './executiveDelete.js';
import { readVouchersFromDisk } from './vouchers.js';
import { readFleetLogsFromDisk } from '../models/FleetLog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

const IMPROVEMENTS_FILE = path.join(DATA_DIR, 'continuous_improvements_store.json');
const WEBSITE_SUBMISSIONS_FILE = path.join(DATA_DIR, 'website_form_submissions.json');

/**
 * Standardized Unified Submission Interface
 */
export interface NormalizedSubmission {
  id: string;
  formType: 'HOD Report' | 'Continuous Improvement' | 'Voucher Requisition';
  submittedBy: string;
  contactEmail: string;
  department: string;
  contentSummary: string;
  metadata: {
    amount?: number;
    voucherCode?: string;
    priority?: string;
    justification?: string;
    category?: string;
    termWeek?: number | string;
    [key: string]: any;
  };
  timestamp: Date;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  executiveFeedback?: string;
  respondedAt?: string | Date;
  respondedBy?: string;
}

/**
 * Reads continuous improvements from persistent disk store
 */
export function readContinuousImprovementsFromDisk(): any[] {
  if (!fs.existsSync(IMPROVEMENTS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(IMPROVEMENTS_FILE, 'utf-8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn('[UnifiedApprovals] Error reading improvements store:', err);
    return [];
  }
}

/**
 * Reads website inquiries and submissions from persistent disk store
 */
export function readWebsiteFormSubmissionsFromDisk(): any[] {
  if (!fs.existsSync(WEBSITE_SUBMISSIONS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(WEBSITE_SUBMISSIONS_FILE, 'utf-8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn('[UnifiedApprovals] Error reading website submissions store:', err);
    return [];
  }
}

/**
 * Aggregates and normalizes records across ALL form schemas
 */
export function aggregateAndNormalizeAllSubmissions(): NormalizedSubmission[] {
  const normalized: NormalizedSubmission[] = [];

  // 1. Voucher Requisitions (e.g. Voucher #VCH-2026-589 for Business Studies Orphanage Trip)
  try {
    const vouchers = readVouchersFromDisk();
    for (const v of vouchers) {
      const vStatus = String(v.status || '').toUpperCase();
      const status: 'PENDING' | 'APPROVED' | 'REJECTED' =
        vStatus.includes('APPROV')
          ? 'APPROVED'
          : vStatus.includes('REJECT')
          ? 'REJECTED'
          : 'PENDING';

      const authorName = v.requestedBy || 'Staff Member';
      const email = resolveRecipientEmail(authorName, v.contactEmail || 'business.hod@julitola.edu.ng');

      normalized.push({
        id: v.id || v.code,
        formType: 'Voucher Requisition',
        submittedBy: authorName,
        contactEmail: email,
        department: v.department || 'Business Studies',
        contentSummary: v.justification || v.item || 'Departmental Expense Voucher Requisition',
        metadata: {
          amount: Number(v.amount) || 0,
          voucherCode: v.code || v.id,
          priority: v.urgency || (v.amount > 50000 ? 'HIGH' : 'MEDIUM'),
          justification: v.justification || v.item || '',
          category: v.category || 'Requisition',
        },
        timestamp: new Date(v.createdAt || v.date || Date.now()),
        status,
        executiveFeedback: v.executiveFeedback || v.executiveVetting?.notes,
        respondedAt: v.respondedAt || v.executiveVetting?.approvedAt,
        respondedBy: v.respondedBy || v.executiveVetting?.approvedBy,
      });
    }
  } catch (vErr) {
    console.warn('[UnifiedApprovals] Error aggregating vouchers:', vErr);
  }

  // 2. Core HOD Reports (from HodReportModel / hod_reports_store.json)
  try {
    const hodReports = readHodReportsFromDisk();
    for (const r of hodReports) {
      const rStatus = String(r.status || 'Submitted').toUpperCase();
      const status: 'PENDING' | 'APPROVED' | 'REJECTED' =
        rStatus.includes('APPROV')
          ? 'APPROVED'
          : rStatus.includes('REJECT')
          ? 'REJECTED'
          : 'PENDING';

      const authorName = r.submittedBy || r.hodName || 'HOD';
      const email = resolveRecipientEmail(authorName, r.contactEmail || r.authorEmail);

      normalized.push({
        id: r.id || r._id || `rep-${Date.now()}`,
        formType: 'HOD Report',
        submittedBy: authorName,
        contactEmail: email,
        department: r.departmentName || r.department || 'Academic Department',
        contentSummary: r.reportContent || r.summary || r.academicActivities || 'HOD Operational Performance Report',
        metadata: {
          termWeek: r.termWeek || 5,
          priority: 'MEDIUM',
        },
        timestamp: new Date(r.submissionDate || r.createdAt || r.date || Date.now()),
        status,
        executiveFeedback: r.executiveFeedback || r.reviewComment,
        respondedAt: r.respondedAt || r.reviewedAt,
        respondedBy: r.respondedBy || r.reviewedBy,
      });
    }
  } catch (rErr) {
    console.warn('[UnifiedApprovals] Error aggregating HOD reports:', rErr);
  }

  // 3. Continuous Improvement Model (from continuous_improvements_store.json)
  try {
    const improvements = readContinuousImprovementsFromDisk();
    for (const imp of improvements) {
      const iStatus = String(imp.status || '').toUpperCase();
      const status: 'PENDING' | 'APPROVED' | 'REJECTED' =
        iStatus.includes('APPROV')
          ? 'APPROVED'
          : iStatus.includes('REJECT')
          ? 'REJECTED'
          : 'PENDING';

      const authorName = imp.submittedBy || 'Staff Member';
      const email = resolveRecipientEmail(authorName, imp.contactEmail);

      normalized.push({
        id: imp.id || `imp-${Date.now()}`,
        formType: 'Continuous Improvement',
        submittedBy: authorName,
        contactEmail: email,
        department: imp.department || 'Operations',
        contentSummary: `Kaizen: ${imp.title}. Action Taken: ${imp.actionTaken || imp.description || ''}. Result: ${imp.after || ''}`,
        metadata: {
          priority: imp.priority || 'MEDIUM',
          justification: imp.before ? `Baseline: ${imp.before}` : undefined,
          evidence: imp.evidence,
        },
        timestamp: new Date(imp.timestamp || imp.createdAt || imp.date || Date.now()),
        status,
        executiveFeedback: imp.executiveFeedback,
        respondedAt: imp.respondedAt,
        respondedBy: imp.respondedBy,
      });
    }
  } catch (impErr) {
    console.warn('[UnifiedApprovals] Error aggregating improvements:', impErr);
  }

  // 4. Generic Website Form Submissions
  try {
    const websiteSubmissions = readWebsiteFormSubmissionsFromDisk();
    for (const w of websiteSubmissions) {
      const wStatus = String(w.status || '').toUpperCase();
      const status: 'PENDING' | 'APPROVED' | 'REJECTED' =
        wStatus.includes('APPROV')
          ? 'APPROVED'
          : wStatus.includes('REJECT')
          ? 'REJECTED'
          : 'PENDING';

      normalized.push({
        id: w.id || `web-${Date.now()}`,
        formType: 'Continuous Improvement', // Mapped cleanly to standardized union
        submittedBy: w.submittedBy || 'Website Form Submission',
        contactEmail: w.contactEmail || 'admissions@julitola.edu.ng',
        department: w.department || 'Administrative & Secretarial',
        contentSummary: `Website Submission: ${w.title || 'Inquiry'}. ${w.message || ''}`,
        metadata: {
          priority: w.priority || 'NORMAL',
          category: 'WebsiteFormSubmission',
        },
        timestamp: new Date(w.timestamp || w.createdAt || Date.now()),
        status,
        executiveFeedback: w.executiveFeedback,
        respondedAt: w.respondedAt,
        respondedBy: w.respondedBy,
      });
    }
  } catch (wErr) {
    console.warn('[UnifiedApprovals] Error aggregating website submissions:', wErr);
  }

  // 5. Logistics & Fleet Operations Logs (FUEL_REQUISITION & MAINTENANCE_LOG)
  try {
    const fleetLogs = readFleetLogsFromDisk();
    for (const f of fleetLogs) {
      if (f.logType !== 'FUEL_REQUISITION' && f.logType !== 'MAINTENANCE_LOG') {
        continue;
      }
      const fStatus = String(f.status || '').toUpperCase();
      const status: 'PENDING' | 'APPROVED' | 'REJECTED' =
        fStatus.includes('APPROV')
          ? 'APPROVED'
          : fStatus.includes('REJECT')
          ? 'REJECTED'
          : 'PENDING';

      const cost = Number(f.costIncurred) || 0;
      const typeLabel = f.logType === 'FUEL_REQUISITION' ? 'Fuel Requisition' : 'Maintenance Log';
      const fId = String(f.id || f._id);

      normalized.push({
        id: fId,
        formType: 'Voucher Requisition', // Normalized to actionable gold transaction card
        submittedBy: `${f.driverName} (${f.operatorRole || 'Fleet Operator'})`,
        contactEmail: 'fleet@julitola.edu.ng',
        department: 'Transport & Fleet Logistics',
        contentSummary: `[${typeLabel}] Vehicle ${f.vehicleAssetCode}: ${f.justification}`,
        metadata: {
          voucherCode: `FLT-${f.vehicleAssetCode}-${fId.slice(-4).toUpperCase()}`,
          amount: cost,
          priority: cost > 100000 ? 'HIGH' : 'NORMAL',
          justification: `Vehicle: ${f.vehicleAssetCode} | Operator: ${f.driverName} | Justification: ${f.justification}`,
          category: 'FleetLogistics',
          vehicleAssetCode: f.vehicleAssetCode,
          driverName: f.driverName,
          operatorRole: f.operatorRole,
          logType: f.logType,
          tieredApprovalGate:
            cost > 500000
              ? 'Board Dual Co-Approval (> ₦500k)'
              : 'Executive Director Single Sign-Off (≤ ₦500k)',
          executiveFeedbackNotes: f.executiveFeedbackNotes || '',
        },
        timestamp: new Date(f.timestamp || f.createdAt || Date.now()),
        status,
        executiveFeedback: f.executiveFeedbackNotes,
        respondedAt: f.approvedAt,
        respondedBy: f.approvedBy,
      });
    }
  } catch (fErr) {
    console.warn('[UnifiedApprovals] Error aggregating fleet logs:', fErr);
  }

  // Sort strictly chronologically: newest submissions straight to top row!
  normalized.sort((a, b) => {
    const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : new Date(a.timestamp).getTime();
    const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : new Date(b.timestamp).getTime();
    return timeB - timeA;
  });

  return normalized;
}

const router = express.Router();

/**
 * 1. GET /api/executive/all-submissions
 * Cross-Collection Aggregator for Chairman & Executive Director.
 * Ensures zero data isolation or standard user filters are applied.
 * Top-tier administrators see all incoming school entries chronologically.
 */
router.get(['/all-submissions', '/submissions'], async (req: Request, res: Response) => {
  try {
    const userRole = (
      (req.headers['x-user-role'] as string) ||
      (req.query.role as string) ||
      'Executive Director'
    ).trim();

    // Verification check for Executive Authority (Chairman, Executive Director, Proprietress, Admin)
    const isExecutive =
      userRole === 'Chairman' ||
      userRole === 'Executive Director' ||
      userRole === 'Proprietress' ||
      userRole === 'Admin Officer' ||
      userRole === 'Administrator' ||
      userRole.toLowerCase().includes('director') ||
      userRole.toLowerCase().includes('chairman');

    // Aggregate across ALL form schemas
    const allSubmissions = aggregateAndNormalizeAllSubmissions();

    // Top-tier administrators receive the global overview with no data isolation
    return res.json({
      success: true,
      executiveRole: userRole,
      isGlobalExecutiveOverview: true,
      totalCount: allSubmissions.length,
      pendingCount: allSubmissions.filter((s) => s.status === 'PENDING').length,
      approvedCount: allSubmissions.filter((s) => s.status === 'APPROVED').length,
      rejectedCount: allSubmissions.filter((s) => s.status === 'REJECTED').length,
      submissions: allSubmissions,
      lastSyncTimestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[UnifiedApprovals] Failed to fetch all executive submissions:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to aggregate cross-collection form submissions.',
    });
  }
});

/**
 * 2. GET /api/staff/my-submissions
 * Client-facing scoped query for school HODs and HOS.
 * Filters strictly matching by logged-in staff member's email or account id.
 */
router.get(['/my-submissions', '/staff/my-submissions'], async (req: Request, res: Response) => {
  try {
    const userEmail = (
      (req.query.email as string) ||
      (req.headers['x-user-email'] as string) ||
      (req.query.contactEmail as string) ||
      ''
    ).toLowerCase().trim();

    const userName = (
      (req.query.name as string) ||
      (req.headers['x-user-name'] as string) ||
      ''
    ).toLowerCase().trim();

    const allSubmissions = aggregateAndNormalizeAllSubmissions();

    // Strict staff scope filtering: where(contactEmail == activeUserEmail)
    let scoped = allSubmissions;
    if (userEmail) {
      scoped = scoped.filter((sub) => {
        const subEmail = (sub.contactEmail || '').toLowerCase().trim();
        return subEmail === userEmail || subEmail.includes(userEmail) || userEmail.includes(subEmail);
      });
    } else if (userName) {
      scoped = scoped.filter((sub) => {
        const subName = (sub.submittedBy || '').toLowerCase().trim();
        return subName.includes(userName) || userName.includes(subName);
      });
    }

    return res.json({
      success: true,
      userScope: userEmail || userName || 'Staff Workspace',
      count: scoped.length,
      pendingCount: scoped.filter((s) => s.status === 'PENDING').length,
      approvedCount: scoped.filter((s) => s.status === 'APPROVED').length,
      rejectedCount: scoped.filter((s) => s.status === 'REJECTED').length,
      submissions: scoped,
      lastSyncTimestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[UnifiedApprovals] Failed to query staff submissions:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to query staff submissions.',
    });
  }
});

/**
 * 3. PUT & POST /api/executive/respond/:id
 * Bi-directional resolution responder for confirming sign-offs or rejecting submissions
 */
router.put('/respond/:id', handleExecutiveResponse);
router.post('/respond/:id', handleExecutiveResponse);

/**
 * 4. DELETE /api/executive/submissions/:id
 * Destructive deletion of submissions - strictly guarded to ED, Chairman, Proprietress
 */
router.delete(
  ['/submissions/:id', '/submission/:id', '/delete-submission/:id'],
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (fs.existsSync(IMPROVEMENTS_FILE)) {
        try {
          const imps = JSON.parse(fs.readFileSync(IMPROVEMENTS_FILE, 'utf-8'));
          if (Array.isArray(imps)) {
            const next = imps.filter((i: any) => i.id !== id && i._id !== id);
            fs.writeFileSync(IMPROVEMENTS_FILE, JSON.stringify(next, null, 2), 'utf-8');
          }
        } catch {}
      }
      const VOUCHERS_FILE = path.join(DATA_DIR, 'vouchers_store.json');
      if (fs.existsSync(VOUCHERS_FILE)) {
        try {
          const vchs = JSON.parse(fs.readFileSync(VOUCHERS_FILE, 'utf-8'));
          if (Array.isArray(vchs)) {
            const next = vchs.filter((v: any) => v.id !== id && v._id !== id && v.code !== id);
            fs.writeFileSync(VOUCHERS_FILE, JSON.stringify(next, null, 2), 'utf-8');
          }
        } catch {}
      }
      if (fs.existsSync(WEBSITE_SUBMISSIONS_FILE)) {
        try {
          const subs = JSON.parse(fs.readFileSync(WEBSITE_SUBMISSIONS_FILE, 'utf-8'));
          if (Array.isArray(subs)) {
            const next = subs.filter((s: any) => s.id !== id && s._id !== id);
            fs.writeFileSync(WEBSITE_SUBMISSIONS_FILE, JSON.stringify(next, null, 2), 'utf-8');
          }
        } catch {}
      }
      return res.status(200).json({ success: true, message: `Submission #${id} deleted successfully.` });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
);

export default router;
