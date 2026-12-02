import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer, { Transporter } from 'nodemailer';
import { formatToWAT } from '../timeUtils.js';
import { readStaffStore } from '../staffStore.js';
import { pushOperationalNotification } from '../routes/notifications.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

// Persistence target file paths
const VOUCHERS_STORE_FILE = path.join(DATA_DIR, 'vouchers_store.json');
const BUDGET_VOUCHERS_FILE = path.join(DATA_DIR, 'budget_vouchers.json');
const HOD_REPORTS_FILE = path.join(DATA_DIR, 'hod_reports_store.json');
const FULL_REPORTS_FILE = path.join(DATA_DIR, 'full_reports_ledger.json');
const IMPROVEMENTS_FILE = path.join(DATA_DIR, 'continuous_improvements_store.json');
const WEBSITE_SUBMISSIONS_FILE = path.join(DATA_DIR, 'website_form_submissions.json');
const TASK_ASSIGNMENTS_FILE = path.join(DATA_DIR, 'task_assignments.json');

// Reusable Transporter Cache
let emailTransporter: Transporter | null = null;

function getEmailTransporter(): Transporter {
  if (emailTransporter) return emailTransporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || '',
      },
    });
  } else {
    // Zero-downtime stub / JSON transport
    emailTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }
  return emailTransporter;
}

/**
 * Resolves verified institutional email address for submitter
 */
export function resolveRecipientEmail(authorName: string, providedEmail?: string): string {
  if (providedEmail && providedEmail.includes('@') && !providedEmail.includes('example.com') && !providedEmail.includes('test.com')) {
    return providedEmail.toLowerCase().trim();
  }

  const normalized = (authorName || '').toLowerCase().trim();
  if (normalized.includes('business')) return 'business.hod@julitola.edu.ng';
  if (normalized.includes('sheidu') || normalized.includes('okehi')) return 'sheidu.okehi@julitola.edu.ng';
  if (normalized.includes('adedayo') || normalized.includes('adewunmi')) return 'adedayo.adewunmi@julitola.edu.ng';
  if (normalized.includes('victoria') || normalized.includes('adeyemi')) return 'victoria.adeyemi@julitola.edu.ng';
  if (normalized.includes('femmy') || normalized.includes('grace')) return 'grace.femmy@julitola.edu.ng';
  if (normalized.includes('durowaiye') || normalized.includes('shola')) return 'durowaiye.shola@julitola.edu.ng';

  // Check persistent staff store
  try {
    const staffList = readStaffStore();
    const match = staffList.find((s) => {
      const sName = (s.fullName || '').toLowerCase().trim();
      return sName.includes(normalized) || normalized.includes(sName);
    });
    if (match?.email) return match.email.toLowerCase().trim();
  } catch {}

  return providedEmail || 'business.hod@julitola.edu.ng';
}

/**
 * Dispatches an automated institutional resolution email asynchronously via Nodemailer
 */
export function dispatchOutboundResolutionEmail(params: {
  recipientEmail: string;
  submittedByName: string;
  formType: string;
  department: string;
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
  executiveFeedback: string;
  respondedBy: string;
  submissionId: string;
  metadata?: any;
}): void {
  // If reverted to pending, skip outbound resolution notification
  if (params.status === 'PENDING') return;
  // Use setImmediate to guarantee non-blocking, asynchronous execution
  setImmediate(async () => {
    try {
      const transporter = getEmailTransporter();
      const watTime = formatToWAT(new Date().toISOString());
      const isApproved = params.status === 'APPROVED';

      const subject = 'RE: [Institutional Resolution] Form Submission Status Update - Julitola International';

      const rawBody = `Dear ${params.submittedByName}, Your submission for ${params.formType} / ${params.department} has been marked as ${params.status} by the Executive Director/Chairman Office. Feedback Notes: ${params.executiveFeedback || 'Sign-off ratified under institutional governance.'}`;

      const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Institutional Resolution</title>
</head>
<body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b;">
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
    <!-- Header Banner -->
    <tr>
      <td style="background-color: ${isApproved ? '#065f46' : '#991b1b'}; padding: 24px 28px; text-align: left; color: #ffffff;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: ${isApproved ? '#a7f3d0' : '#fecaca'};">
          Julitola International Schools · Dual Governance Directorate
        </div>
        <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 800; color: #ffffff;">
          ${isApproved ? '✅ Executive Sign-Off Confirmed' : '❌ Submission Action Required'}
        </h1>
      </td>
    </tr>

    <!-- Body Content -->
    <tr>
      <td style="padding: 28px;">
        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #334155;">
          Dear <strong>${params.submittedByName}</strong>,
        </p>

        <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #334155;">
          Your submission for <strong>${params.formType} (${params.department})</strong> has been marked as 
          <span style="display: inline-block; padding: 3px 10px; font-weight: 800; font-size: 12px; border-radius: 6px; background-color: ${isApproved ? '#ecfdf5' : '#fef2f2'}; color: ${isApproved ? '#065f46' : '#991b1b'}; border: 1px solid ${isApproved ? '#a7f3d0' : '#fecaca'};">
            ${params.status}
          </span>
          by the Executive Director/Chairman Office.
        </p>

        <!-- Dynamic Feedback Box -->
        <div style="margin: 20px 0; padding: 18px; border-radius: 8px; background-color: #f8fafc; border-left: 4px solid ${isApproved ? '#10b981' : '#ef4444'}; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 6px;">
            Executive Directive Notes / Feedback Comments
          </div>
          <div style="font-size: 14px; line-height: 1.5; color: #1e293b; font-weight: 500;">
            ${params.executiveFeedback || (isApproved ? 'Single Sign-Off Confirmed by Executive Director Office. Approved for immediate departmental execution.' : 'Please revise submission parameters and resubmit to the Executive Desk.')}
          </div>
        </div>

        ${params.metadata?.voucherCode ? `
        <div style="margin: 16px 0; padding: 14px; border-radius: 8px; background-color: #f1f5f9; border: 1px solid #e2e8f0; font-size: 13px;">
          <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">Voucher Requisition Details:</div>
          <div><strong>Code:</strong> ${params.metadata.voucherCode}</div>
          ${params.metadata.amount ? `<div><strong>Amount:</strong> ₦${Number(params.metadata.amount).toLocaleString()}</div>` : ''}
          ${params.metadata.justification ? `<div><strong>Justification:</strong> ${params.metadata.justification}</div>` : ''}
        </div>
        ` : ''}

        <table style="width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; color: #64748b;">
          <tr>
            <td style="padding: 4px 0;"><strong>Ratified By:</strong> ${params.respondedBy}</td>
            <td style="padding: 4px 0; text-align: right;"><strong>Timestamp (WAT):</strong> ${watTime}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0;"><strong>Reference ID:</strong> <code>${params.submissionId}</code></td>
            <td style="padding: 4px 0; text-align: right;"><strong>Direct Recipient:</strong> ${params.recipientEmail}</td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background-color: #f1f5f9; padding: 18px 28px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
        Julitola International Schools (JTIS) Institutional Governance System · Confidential Automated Notification
      </td>
    </tr>
  </table>
</body>
</html>
      `;

      await transporter.sendMail({
        from: `"JTIS Executive Resolution Desk" <${process.env.ALERT_FROM_EMAIL || 'approvals@julitola.edu.ng'}>`,
        to: params.recipientEmail,
        subject,
        text: rawBody,
        html: htmlBody,
      });

      console.log(`[ExecutiveResponses] ✉️ Outbound resolution email successfully routed to ${params.recipientEmail} for submission ${params.submissionId}`);
    } catch (mailErr: any) {
      console.warn(`[ExecutiveResponses] ⚠️ Failed background email dispatch to ${params.recipientEmail}:`, mailErr.message);
    }
  });
}

/**
 * Core Executive Response Controller
 * Handles PUT / POST /api/executive/respond/:id
 */
export async function handleExecutiveResponse(req: Request, res: Response): Promise<Response> {
  try {
    const { id } = req.params;
    const body = req.body || {};

    const rawStatus = String(body.status || 'APPROVED').toUpperCase().trim();
    const status: 'APPROVED' | 'REJECTED' | 'PENDING' = rawStatus.includes('PENDING')
      ? 'PENDING'
      : rawStatus.includes('REJECT')
      ? 'REJECTED'
      : 'APPROVED';
    const feedback: string = (
      body.feedback ||
      body.feedbackNotes ||
      body.comments ||
      body.notes ||
      body.directive ||
      ''
    ).trim();

    const respondedBy: string =
      body.respondedBy ||
      (req.headers['x-user-name'] as string) ||
      'Executive Director / Chairman Office';

    const nowIso = new Date().toISOString();

    let targetDoc: any = null;
    let targetType: 'Voucher Requisition' | 'HOD Report' | 'Continuous Improvement' | 'WebsiteFormSubmission' = 'Voucher Requisition';
    let recipientEmail = '';
    let submittedByName = '';
    let department = '';
    let metadata: any = {};

    // 1. Check Vouchers Store
    try {
      if (fs.existsSync(VOUCHERS_STORE_FILE)) {
        const raw = fs.readFileSync(VOUCHERS_STORE_FILE, 'utf-8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const idx = list.findIndex((v: any) => v.id === id || v.code === id || v._id === id);
          if (idx >= 0) {
            list[idx].status = status;
            list[idx].executiveFeedback = feedback;
            list[idx].respondedAt = nowIso;
            list[idx].respondedBy = respondedBy;
            list[idx].executiveVetting = {
              status: status === 'APPROVED' ? 'Approved' : 'Rejected',
              approvedBy: respondedBy,
              approvedAt: nowIso,
              notes: feedback,
            };
            fs.writeFileSync(VOUCHERS_STORE_FILE, JSON.stringify(list, null, 2), 'utf-8');

            targetDoc = list[idx];
            targetType = 'Voucher Requisition';
            submittedByName = targetDoc.requestedBy || 'Staff Member';
            department = targetDoc.department || 'Vocational & Business Studies';
            recipientEmail = resolveRecipientEmail(submittedByName, targetDoc.contactEmail || 'business.hod@julitola.edu.ng');
            metadata = {
              voucherCode: targetDoc.code || id,
              amount: targetDoc.amount,
              justification: targetDoc.justification || targetDoc.item,
            };
          }
        }
      }
    } catch (e) {
      console.warn('[ExecutiveResponses] Voucher store search error:', e);
    }

    // Also check budget_vouchers.json
    try {
      if (fs.existsSync(BUDGET_VOUCHERS_FILE)) {
        const raw = fs.readFileSync(BUDGET_VOUCHERS_FILE, 'utf-8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const idx = list.findIndex((v: any) => v.id === id || v.code === id || v._id === id);
          if (idx >= 0) {
            list[idx].status = status;
            list[idx].executiveFeedback = feedback;
            list[idx].respondedAt = nowIso;
            list[idx].respondedBy = respondedBy;
            fs.writeFileSync(BUDGET_VOUCHERS_FILE, JSON.stringify(list, null, 2), 'utf-8');
          }
        }
      }
    } catch {}

    // 2. Check HOD Reports Store
    if (!targetDoc) {
      try {
        if (fs.existsSync(HOD_REPORTS_FILE)) {
          const raw = fs.readFileSync(HOD_REPORTS_FILE, 'utf-8');
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            const idx = list.findIndex((r: any) => r.id === id || r._id === id || r.code === id);
            if (idx >= 0) {
              list[idx].status = status;
              list[idx].executiveFeedback = feedback;
              list[idx].reviewComment = feedback;
              list[idx].reviewedBy = respondedBy;
              list[idx].reviewedAt = nowIso;
              list[idx].respondedAt = nowIso;
              list[idx].respondedBy = respondedBy;
              fs.writeFileSync(HOD_REPORTS_FILE, JSON.stringify(list, null, 2), 'utf-8');

              targetDoc = list[idx];
              targetType = 'HOD Report';
              submittedByName = targetDoc.submittedBy || targetDoc.hodName || 'HOD';
              department = targetDoc.departmentName || targetDoc.department || 'Academic Department';
              recipientEmail = resolveRecipientEmail(submittedByName, targetDoc.contactEmail || targetDoc.authorEmail);
              metadata = {
                termWeek: targetDoc.termWeek,
                priority: 'MEDIUM',
              };
            }
          }
        }
      } catch (e) {
        console.warn('[ExecutiveResponses] HOD reports store search error:', e);
      }
    }

    // 3. Check Continuous Improvements Store
    if (!targetDoc) {
      try {
        if (fs.existsSync(IMPROVEMENTS_FILE)) {
          const raw = fs.readFileSync(IMPROVEMENTS_FILE, 'utf-8');
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            const idx = list.findIndex((m: any) => m.id === id || m._id === id);
            if (idx >= 0) {
              list[idx].status = status;
              list[idx].executiveFeedback = feedback;
              list[idx].respondedAt = nowIso;
              list[idx].respondedBy = respondedBy;
              fs.writeFileSync(IMPROVEMENTS_FILE, JSON.stringify(list, null, 2), 'utf-8');

              targetDoc = list[idx];
              targetType = 'Continuous Improvement';
              submittedByName = targetDoc.submittedBy || 'Staff Member';
              department = targetDoc.department || 'Operations';
              recipientEmail = resolveRecipientEmail(submittedByName, targetDoc.contactEmail);
              metadata = {
                priority: targetDoc.priority || 'MEDIUM',
              };
            }
          }
        }
      } catch (e) {
        console.warn('[ExecutiveResponses] Improvements store search error:', e);
      }
    }

    // 4. Check Website Form Submissions Store
    if (!targetDoc) {
      try {
        if (fs.existsSync(WEBSITE_SUBMISSIONS_FILE)) {
          const raw = fs.readFileSync(WEBSITE_SUBMISSIONS_FILE, 'utf-8');
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            const idx = list.findIndex((w: any) => w.id === id || w._id === id);
            if (idx >= 0) {
              list[idx].status = status;
              list[idx].executiveFeedback = feedback;
              list[idx].respondedAt = nowIso;
              list[idx].respondedBy = respondedBy;
              fs.writeFileSync(WEBSITE_SUBMISSIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');

              targetDoc = list[idx];
              targetType = 'WebsiteFormSubmission';
              submittedByName = targetDoc.submittedBy || 'Public Inquirer';
              department = targetDoc.department || 'Administrative & Secretarial';
              recipientEmail = targetDoc.contactEmail || 'admissions@julitola.edu.ng';
              metadata = {
                priority: targetDoc.priority || 'NORMAL',
              };
            }
          }
        }
      } catch (e) {
        console.warn('[ExecutiveResponses] Website submissions search error:', e);
      }
    }

    // 5. Check Task Assignments
    try {
      if (fs.existsSync(TASK_ASSIGNMENTS_FILE)) {
        const raw = fs.readFileSync(TASK_ASSIGNMENTS_FILE, 'utf-8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const idx = list.findIndex((t: any) => t.id === id || t._id === id);
          if (idx >= 0) {
            list[idx].status = status === 'APPROVED' ? 'Approved' : 'Rejected';
            list[idx].executiveFeedback = feedback;
            list[idx].approvedBy = respondedBy;
            list[idx].approvedAt = nowIso;
            fs.writeFileSync(TASK_ASSIGNMENTS_FILE, JSON.stringify(list, null, 2), 'utf-8');
            if (!targetDoc) {
              targetDoc = list[idx];
              submittedByName = targetDoc.author;
              department = targetDoc.department;
              recipientEmail = resolveRecipientEmail(submittedByName, targetDoc.uploaderEmail || targetDoc.departmentHeadEmail);
            }
          }
        }
      }
    } catch {}

    // Fallback if record was dynamically created in memory
    if (!targetDoc) {
      targetDoc = {
        id,
        status,
        executiveFeedback: feedback,
        respondedAt: nowIso,
        respondedBy,
      };
      submittedByName = body.submittedBy || 'Staff Member';
      department = body.department || 'Business Studies';
      recipientEmail = resolveRecipientEmail(submittedByName, body.contactEmail || 'business.hod@julitola.edu.ng');
    }

    // Step 2 & 3: Asynchronous Outbound Institutional Resolution Email Relay
    dispatchOutboundResolutionEmail({
      recipientEmail,
      submittedByName,
      formType: targetType,
      department,
      status,
      executiveFeedback: feedback,
      respondedBy,
      submissionId: id,
      metadata,
    });

    // Step 4: Push persistent Bell notification + broadcast SSE mutation
    try {
      pushOperationalNotification({
        title: `${targetType} ${status}: ${submittedByName}`,
        message: `${respondedBy} marked ${submittedByName}'s ${targetType.toLowerCase()} (${department}) as ${status}.${feedback ? ` Feedback: ${feedback.slice(0, 130)}` : ''}`,
        type: status === 'APPROVED' ? 'approval_granted' : 'approval_rejected',
        priority: status === 'REJECTED' ? 'HIGH' : 'LOW',
        targetId: id,
        targetType: 'approval',
        ownerRole: 'ALL',
        actorName: respondedBy,
        department,
        metricName: `Executive Resolution ${id} ${status}`,
        targetDate: nowIso.split('T')[0],
      });
    } catch {}

    try {
      if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
        (globalThis as any).__broadcastDatabaseMutation('SUBMISSION_RESOLVED', {
          id,
          status,
          executiveFeedback: feedback,
          respondedBy,
          respondedAt: nowIso,
        });
      }
    } catch {}

    return res.json({
      success: true,
      message: `Submission ${id} marked as ${status} with executive sign-off directives. Outbound staff notification dispatched.`,
      status,
      id,
      executiveFeedback: feedback,
      respondedBy,
      respondedAt: nowIso,
      targetDoc,
    });
  } catch (err: any) {
    console.error('[ExecutiveResponses] Resolution processing error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Failed to persist executive resolution.',
    });
  }
}
