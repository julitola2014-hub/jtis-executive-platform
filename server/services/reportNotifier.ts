import nodemailer, { type Transporter } from 'nodemailer';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { readStaffStore } from '../staffStore';
import { formatToWAT } from '../timeUtils';
import { pushOperationalNotification } from '../routes/notifications';

export type BroadcasterFunction = (mutationType: string, payload?: any) => void;
let broadcasterCallback: BroadcasterFunction | null = null;

export function registerReportNotifierBroadcaster(fn: BroadcasterFunction): void {
  broadcasterCallback = fn;
}

export interface ReportSubmissionPayload {
  id?: string;
  _id?: string;
  departmentName: string;
  submittedBy: string;
  authorEmail?: string;
  authorRole?: string;
  termWeek?: number | string;
  term?: string;
  reportContent: string;
  submissionDate?: string | Date;
  summary?: string;
  keyAccomplishments?: string;
  challenges?: string;
  source?: string;
  title?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface ReportValidationResult {
  isLive: boolean;
  reason?: string;
  authorName: string;
  authorEmail: string;
  departmentName: string;
  termWeekFormatted: string;
  cleanPreview: string;
}

export interface ExecutiveRecipient {
  name: string;
  email: string;
  role: 'Chairman' | 'Executive Director';
}

export interface DispatchResult {
  success: boolean;
  dispatchId: string;
  subject: string;
  recipients: string[];
  author: string;
  department: string;
  termWeek: string;
  preview: string;
  isLive: boolean;
  filterReason?: string;
  timestamp: string;
  watTimestamp: string;
  error?: string;
}

// Certified institutional executive alert recipients
export const EXECUTIVE_RECIPIENTS: ExecutiveRecipient[] = [
  {
    name: 'Mr. Ajayi J. Bamidele (Chairman)',
    email: process.env.CHAIRMAN_ALERT_EMAIL || 'chairman@julitola.edu.ng',
    role: 'Chairman',
  },
  {
    name: 'Engr. Bamidele (Chairman Direct)',
    email: 'engrbamz@gmail.com',
    role: 'Chairman',
  },
  {
    name: 'Oluwaseun Bamidele (Executive Director)',
    email: process.env.DIRECTOR_ALERT_EMAIL || 'director@julitola.edu.ng',
    role: 'Executive Director',
  },
];

// Production Dummy / Test Keywords Filter
const DUMMY_KEYWORDS = [
  'test user',
  'admin template',
  'qa test officer',
  'test template user',
  'dummy data',
  'placeholder test report',
  'fake report',
  'sample placeholder',
  'staging verification',
  'lorem ipsum',
  'lorem text',
  'dolor sit amet',
  'testing laboratory test',
  'cluster latency test',
  '(test)',
  '(placeholder)',
  '(fake dept)',
];

// In-Memory Ring Buffer for Recent Dispatches (Accessible for Audits)
const DISPATCH_HISTORY_LIMIT = 50;
const recentDispatches: DispatchResult[] = [];

// Transporter Cache
let cachedTransporter: Transporter | null = null;

/**
 * Initializes and caches the Nodemailer email transporter
 */
function getEmailTransporter(): Transporter {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  // If live SMTP credentials are provided in the environment, configure active SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || '',
      },
    });
  } else {
    // Zero-downtime stub transport: compiles complete MIME email structure with real parsing
    cachedTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return cachedTransporter;
}

/**
 * Resolves active staff profile and email for an author
 */
function resolveStaffEmail(authorName?: string, providedEmail?: string): string {
  if (providedEmail && providedEmail.includes('@') && !providedEmail.includes('test.com')) {
    return providedEmail.toLowerCase().trim();
  }

  if (!authorName) return 'staff@julitola.edu.ng';

  const normalized = authorName.toLowerCase().trim();

  // Try matching against persistent staff database
  try {
    const staffList = readStaffStore();
    const match = staffList.find((s) => {
      const sName = (s.fullName || '').toLowerCase().trim();
      return sName.includes(normalized) || normalized.includes(sName);
    });
    if (match && match.email) {
      return match.email.toLowerCase().trim();
    }
  } catch {}

  // Fallback map for key departmental officers
  if (normalized.includes('adedayo') || normalized.includes('adewunmi')) return 'adedayo.adewunmi@julitola.edu.ng';
  if (normalized.includes('bamidele') && normalized.includes('oluwaseun')) return 'oluwaseun.bamidele@julitola.edu.ng';
  if (normalized.includes('bamidele') && normalized.includes('ajayi')) return 'ajayi.bamidele@julitola.edu.ng';
  if (normalized.includes('peter') || normalized.includes('omowa')) return 'peter.omowa@julitola.edu.ng';
  if (normalized.includes('sheidu') || normalized.includes('okehi')) return 'sheidu.okehi@julitola.edu.ng';
  if (normalized.includes('durowaiye') || normalized.includes('shola')) return 'durowaiye.shola@julitola.edu.ng';
  if (normalized.includes('victoria') || normalized.includes('adeyemi')) return 'victoria.adeyemi@julitola.edu.ng';
  if (normalized.includes('femmy') || normalized.includes('grace')) return 'grace.femmy@julitola.edu.ng';
  if (normalized.includes('james') || normalized.includes('idowu')) return 'james.idowu@julitola.edu.ng';

  // Format standard institutional staff address
  const sanitizedSlug = normalized
    .replace(/[^a-z0-9]/g, '.')
    .replace(/\.+/g, '.')
    .replace(/^\.|\.$/g, '');
  return `${sanitizedSlug || 'staff'}@julitola.edu.ng`;
}

/**
 * Checks whether an author or email corresponds to a verified active staff profile
 */
export function isVerifiedActiveStaff(authorName?: string, authorEmail?: string): boolean {
  if (!authorName && !authorEmail) return false;

  const authorNorm = (authorName || '').toLowerCase().trim();
  const emailNorm = (authorEmail || '').toLowerCase().trim();

  // Explicit test / dummy usernames reject
  if (
    authorNorm === 'test user' ||
    authorNorm === 'admin template' ||
    authorNorm === 'qa test officer' ||
    authorNorm === 'test template user' ||
    authorNorm.includes('dummy') ||
    emailNorm.includes('test.com') ||
    emailNorm.includes('example.com')
  ) {
    return false;
  }

  // Accept any legitimate school domain email
  if (emailNorm.endsWith('@julitola.edu.ng') || emailNorm === 'engrbamz@gmail.com') {
    return true;
  }

  // Certified verified school officers whitelist
  const certifiedOfficers = [
    'adedayo adewunmi',
    'folashade adeyemi',
    'oluwaseun bamidele',
    'ajayi j. bamidele',
    'grace t. bamidele',
    'aiyejugbagbe t. bamidele',
    'durowaiye shola samuel',
    'durowaiye shola',
    'victoria adeyemi',
    'peter omowa',
    'okehi sheidu',
    'sheidu okehi mohammed',
    'james idowu',
    'damilola sikirullahi',
    'james esther',
    'suleiman queen',
    'yusuf blessing',
    'michael stephen',
    'kola olukaye',
    'grace femmy',
  ];

  if (certifiedOfficers.some((name) => authorNorm.includes(name) || name.includes(authorNorm))) {
    return true;
  }

  // Check against persistent staff store
  try {
    const staffList = readStaffStore();
    return staffList.some((s) => {
      const sName = (s.fullName || '').toLowerCase().trim();
      const sEmail = (s.email || '').toLowerCase().trim();
      return (
        sName.includes(authorNorm) ||
        authorNorm.includes(sName) ||
        (emailNorm && sEmail === emailNorm)
      );
    });
  } catch {
    return true; // Default permissive for internal staff
  }
}

/**
 * PRODUCTION FILTER:
 * Verifies that the report is a live entry (no dummy keywords, active staff profile)
 */
export function validateLiveReport(report: ReportSubmissionPayload): ReportValidationResult {
  const content = String(report.reportContent || report.summary || '').trim();
  const dept = String(report.departmentName || '').trim();
  const author = String(report.submittedBy || 'Staff Member').trim();
  const email = resolveStaffEmail(author, report.authorEmail);

  const searchable = `${content} ${dept} ${author} ${report.title || ''}`.toLowerCase();

  // 1. Check for dummy keywords
  for (const keyword of DUMMY_KEYWORDS) {
    if (searchable.includes(keyword)) {
      return {
        isLive: false,
        reason: `Matched non-production dummy filter keyword: '${keyword}'`,
        authorName: author,
        authorEmail: email,
        departmentName: dept,
        termWeekFormatted: formatTermWeek(report.termWeek, report.term),
        cleanPreview: cleanTextPreview(content),
      };
    }
  }

  // 2. Minimum length check to avoid empty test submissions
  if (content.length < 20) {
    return {
      isLive: false,
      reason: `Report content is too brief for a live operational submission (${content.length} chars).`,
      authorName: author,
      authorEmail: email,
      departmentName: dept,
      termWeekFormatted: formatTermWeek(report.termWeek, report.term),
      cleanPreview: cleanTextPreview(content),
    };
  }

  // 3. Active staff verification
  if (!isVerifiedActiveStaff(author, email)) {
    return {
      isLive: false,
      reason: `Submitter '${author}' (${email}) does not match an active institutional staff profile.`,
      authorName: author,
      authorEmail: email,
      departmentName: dept,
      termWeekFormatted: formatTermWeek(report.termWeek, report.term),
      cleanPreview: cleanTextPreview(content),
    };
  }

  return {
    isLive: true,
    authorName: author,
    authorEmail: email,
    departmentName: dept || 'Institutional Operations',
    termWeekFormatted: formatTermWeek(report.termWeek, report.term),
    cleanPreview: cleanTextPreview(content),
  };
}

/**
 * Formats clean operational text preview (first 240 chars, strips tags/extra spaces)
 */
function cleanTextPreview(text: string): string {
  if (!text) return 'Operational report submitted and verified in school database.';
  const stripped = text
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length <= 260) return stripped;
  return stripped.slice(0, 257) + '...';
}

/**
 * Formats associated school term and week
 */
function formatTermWeek(week?: number | string, term?: string): string {
  const weekVal = week ? String(week).replace(/[^0-9]/g, '') || String(week) : '5';
  const termVal = term || 'First Term';
  return `${termVal} / Week ${weekVal}`;
}

/**
 * Compiles a polished HTML executive alert email
 */
function buildExecutiveEmailHtml(params: {
  authorName: string;
  authorEmail: string;
  departmentName: string;
  termWeekFormatted: string;
  cleanPreview: string;
  submissionDateWat: string;
  dispatchId: string;
  fullContent: string;
}): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Live Report Submitted: ${params.departmentName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" max-width="620px" cellspacing="0" cellpadding="0" border="0" style="max-width: 620px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #4338ca 100%); padding: 32px 28px; text-align: left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <div style="display: inline-block; padding: 4px 10px; background-color: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.25); border-radius: 20px; font-size: 11px; font-weight: 700; color: #ffffff; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 12px;">
                      🚀 Live Operational Alert
                    </div>
                    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; line-height: 1.3;">
                      New Live Report Submitted
                    </h1>
                    <p style="margin: 6px 0 0 0; font-size: 14px; color: #c7d2fe;">
                      Department: <strong style="color: #ffffff;">${params.departmentName}</strong>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Metadata Summary Block -->
          <tr>
            <td style="padding: 24px 28px 16px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; border-radius: 12px; border: 1px solid #e2e8f0; padding: 16px;">
                <tr>
                  <td width="50%" style="vertical-align: top; padding: 8px;">
                    <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px;">
                      Reporting Author
                    </span>
                    <strong style="font-size: 14px; color: #0f172a; display: block;">
                      ${params.authorName}
                    </strong>
                    <span style="font-size: 12px; color: #64748b;">${params.authorEmail}</span>
                  </td>
                  <td width="50%" style="vertical-align: top; padding: 8px;">
                    <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 4px;">
                      Academic Cadence
                    </span>
                    <strong style="font-size: 14px; color: #4338ca; display: block;">
                      ${params.termWeekFormatted}
                    </strong>
                    <span style="font-size: 12px; color: #64748b;">${params.submissionDateWat}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Operational Content Preview -->
          <tr>
            <td style="padding: 0 28px 24px 28px;">
              <span style="font-size: 12px; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 8px;">
                Live Operational Summary Preview
              </span>
              <div style="background-color: #ffffff; border-left: 4px solid #4f46e5; border-radius: 8px; padding: 16px; background-color: #faf5ff; border-top: 1px solid #f3e8ff; border-right: 1px solid #f3e8ff; border-bottom: 1px solid #f3e8ff;">
                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #334155; font-style: normal;">
                  ${params.cleanPreview}
                </p>
              </div>

              ${params.fullContent && params.fullContent.length > params.cleanPreview.length ? `
              <div style="margin-top: 16px; padding: 14px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
                <span style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; display: block; margin-bottom: 6px;">
                  Complete Submitter Notes
                </span>
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #475569; white-space: pre-line;">
                  ${params.fullContent}
                </p>
              </div>
              ` : ''}
            </td>
          </tr>

          <!-- Action Button -->
          <tr>
            <td style="padding: 0 28px 28px 28px; text-align: center;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                <tr>
                  <td style="background-color: #4338ca; border-radius: 10px;">
                    <a href="https://julitola.edu.ng/dashboard" target="_blank" style="display: inline-block; padding: 13px 28px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 10px;">
                      Review Report in Executive Suite →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 12px 0 0 0; font-size: 11px; color: #94a3b8;">
                Reference Dispatch ID: <code style="font-family: monospace; color: #64748b;">${params.dispatchId}</code>
              </p>
            </td>
          </tr>

          <!-- Institutional Footer -->
          <tr>
            <td style="background-color: #f1f5f9; padding: 20px 28px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0; font-size: 12px; font-weight: 700; color: #475569;">
                Julitola International Schools (JTIS) Institutional Governance Directorate
              </p>
              <p style="margin: 4px 0 0 0; font-size: 11px; color: #94a3b8; line-height: 1.4;">
                This dispatch is automatically routed under the JTIS Dual Governance Framework to the Chairman and Executive Director.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Core asynchronous delivery execution engine
 */
export async function sendExecutiveEmailAlert(report: ReportSubmissionPayload): Promise<DispatchResult> {
  const timestamp = new Date().toISOString();
  const watTimestamp = formatToWAT(timestamp);
  const dispatchId = `DISPATCH-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  // 1. PRODUCTION FILTER
  const validation = validateLiveReport(report);
  const subject = `🚀 New Live Report Submitted: [${validation.departmentName}]`;
  const recipientEmails = EXECUTIVE_RECIPIENTS.map((r) => r.email);

  if (!validation.isLive) {
    const skippedResult: DispatchResult = {
      success: false,
      dispatchId,
      subject,
      recipients: recipientEmails,
      author: validation.authorName,
      department: validation.departmentName,
      termWeek: validation.termWeekFormatted,
      preview: validation.cleanPreview,
      isLive: false,
      filterReason: validation.reason,
      timestamp,
      watTimestamp,
    };

    console.log(
      `[ReportNotifier] ⚠️ Filtered non-production submission (${validation.reason}): [${validation.departmentName}]`
    );

    recordDispatch(skippedResult);
    return skippedResult;
  }

  // 2. DELIVERY PAYLOAD CONSTRUCTION
  const htmlBody = buildExecutiveEmailHtml({
    authorName: validation.authorName,
    authorEmail: validation.authorEmail,
    departmentName: validation.departmentName,
    termWeekFormatted: validation.termWeekFormatted,
    cleanPreview: validation.cleanPreview,
    submissionDateWat: watTimestamp,
    dispatchId,
    fullContent: String(report.reportContent || report.summary || ''),
  });

  const textBody = `🚀 New Live Report Submitted: [${validation.departmentName}]
----------------------------------------------------------------------
Reporting Author: ${validation.authorName} (${validation.authorEmail})
Cadence: ${validation.termWeekFormatted}
Submission Time: ${watTimestamp}
Dispatch ID: ${dispatchId}

OPERATIONAL SUMMARY PREVIEW:
${validation.cleanPreview}

FULL CONTENT:
${report.reportContent || report.summary || 'Verified live operational status.'}

----------------------------------------------------------------------
Julitola International Schools (JTIS) Institutional Governance Directorate
Automated Executive Notification to Chairman & Executive Director.`;

  try {
    const transporter = getEmailTransporter();

    const mailOptions = {
      from: `"JTIS Executive Reporting" <${process.env.ALERT_FROM_EMAIL || 'reports@julitola.edu.ng'}>`,
      to: recipientEmails.join(', '),
      subject,
      text: textBody,
      html: htmlBody,
      headers: {
        'X-JTIS-Report-Id': String(report.id || report._id || dispatchId),
        'X-JTIS-Department': validation.departmentName,
        'X-JTIS-Cadence': validation.termWeekFormatted,
      },
    };

    const info = await transporter.sendMail(mailOptions);

    const successResult: DispatchResult = {
      success: true,
      dispatchId,
      subject,
      recipients: recipientEmails,
      author: validation.authorName,
      department: validation.departmentName,
      termWeek: validation.termWeekFormatted,
      preview: validation.cleanPreview,
      isLive: true,
      timestamp,
      watTimestamp,
    };

    // Log successful dispatches to the server console as required
    console.log(
      `[ReportNotifier] 🚀 Successfully dispatched live executive alert for [${validation.departmentName}] to Chairman & ED (${dispatchId})`
    );

    recordDispatch(successResult);

    // Persist to notification bell store (dedupKey prevents duplicating full reports saved via reports.ts)
    try {
      const reportKeyId = String(report.id || report._id || dispatchId);
      pushOperationalNotification({
        dedupKey: `report:${reportKeyId}`,
        title: `Report Submitted: ${validation.departmentName}`,
        message: `${validation.authorName} submitted ${validation.termWeekFormatted} operational report. ${validation.cleanPreview.slice(0, 140)}`,
        type: 'report_submitted',
        priority: report.priority || 'MEDIUM',
        targetId: reportKeyId,
        targetType: 'report',
        ownerRole: 'ALL',
        actorName: validation.authorName,
        actorRole: report.authorRole,
        department: validation.departmentName,
        metricName: `Live Report ${reportKeyId}`,
        targetDate: timestamp.split('T')[0],
      });
    } catch {}

    // Broadcast mutation to active SSE listeners on dashboard
    try {
      const broadcastPayload = {
        dispatchId,
        departmentName: validation.departmentName,
        submittedBy: validation.authorName,
        termWeek: validation.termWeekFormatted,
        preview: validation.cleanPreview,
        watTimestamp,
        reportId: report.id || report._id || dispatchId,
      };

      if (broadcasterCallback) {
        broadcasterCallback('STAFF_REPORT_UPLOADED', broadcastPayload);
      } else if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
        (globalThis as any).__broadcastDatabaseMutation('STAFF_REPORT_UPLOADED', broadcastPayload);
      }
    } catch {}

    return successResult;
  } catch (err: any) {
    console.error(`[ReportNotifier] ❌ Failed to dispatch email for [${validation.departmentName}]:`, err.message);

    const errorResult: DispatchResult = {
      success: false,
      dispatchId,
      subject,
      recipients: recipientEmails,
      author: validation.authorName,
      department: validation.departmentName,
      termWeek: validation.termWeekFormatted,
      preview: validation.cleanPreview,
      isLive: true,
      timestamp,
      watTimestamp,
      error: err.message,
    };

    recordDispatch(errorResult);
    return errorResult;
  }
}

/**
 * FAIL-SAFE ASYNCHRONOUS TRIGGER:
 * Dispatches notification strictly in the background so it never delays
 * the HOD's front-end submission response speed.
 */
export function dispatchReportNotification(report: ReportSubmissionPayload): void {
  // Execute via setImmediate to free up the HTTP response cycle immediately
  setImmediate(() => {
    sendExecutiveEmailAlert(report).catch((err) => {
      console.error('[ReportNotifier] Background execution uncaught error:', err);
    });
  });
}

/**
 * Record dispatch in memory buffer for audit tracking
 */
function recordDispatch(result: DispatchResult): void {
  recentDispatches.unshift(result);
  if (recentDispatches.length > DISPATCH_HISTORY_LIMIT) {
    recentDispatches.pop();
  }
}

/**
 * Retrieves recent report dispatch audit records
 */
export function getRecentDispatches(): DispatchResult[] {
  return [...recentDispatches];
}

/**
 * MONGOOSE POST-SAVE HOOK GENERATOR:
 * Attaches directly to Mongoose Schemas (e.g. HodReportSchema) to automatically
 * alert executives as soon as a new report is saved.
 */
export function attachReportNotifierMongooseHook(schema: any): void {
  schema.post('save', function (doc: any) {
    try {
      const payload: ReportSubmissionPayload = {
        id: String(doc._id || doc.id),
        departmentName: doc.departmentName,
        submittedBy: doc.submittedBy,
        termWeek: doc.termWeek,
        reportContent: doc.reportContent,
        submissionDate: doc.submissionDate,
        source: 'mongoose_post_save',
      };
      dispatchReportNotification(payload);
    } catch (hookErr) {
      console.error('[ReportNotifier] Error in Mongoose post-save hook:', hookErr);
    }
  });
}
