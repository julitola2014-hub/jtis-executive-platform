import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  HodReportModel,
  readHodReportsFromDisk,
  writeHodReportsToDisk,
} from '../routes/executiveDelete';
import { readStaffStore } from '../staffStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const HOD_REPORTS_FILE = path.join(DATA_DIR, 'hod_reports_store.json');

// Official Institutional Go-Live Launch Date (Start of 2026/2027 Session)
export const OFFICIAL_GO_LIVE_DATE = new Date('2026-09-01T00:00:00.000Z');

export interface ScrubbedReportRecord {
  id: string;
  departmentName: string;
  submittedBy: string;
  termWeek: number;
  submissionDate: string;
  preview: string;
  scrubReason?: string;
  preservationReason?: string;
}

export interface SafeScrubHODSummary {
  success: boolean;
  operation: 'SAFE_HOD_SCRUB_MIGRATION';
  executionMode: string;
  dummyReportsRemoved: number;
  verifiedReportsPreserved: number;
  totalReportsEvaluated: number;
  removedRecords: ScrubbedReportRecord[];
  preservedRecords: ScrubbedReportRecord[];
  transactionSupported: boolean;
  officialGoLiveDate: string;
  timestamp: string;
}

/**
 * Checks whether an author matches verified institutional staff records
 */
export function isVerifiedStaffMember(authorName?: string): boolean {
  if (!authorName) return false;
  const normalized = authorName.toLowerCase().trim();

  // Explicit dummy keywords override
  if (
    normalized === 'test user' ||
    normalized === 'admin template' ||
    normalized === 'qa test officer' ||
    normalized === 'test template user' ||
    normalized.includes('placeholder')
  ) {
    return false;
  }

  // Check against active institutional staff store
  try {
    const staffList = readStaffStore();
    const found = staffList.some((s) => {
      const staffName = (s.fullName || '').toLowerCase().trim();
      return (
        staffName.includes(normalized) ||
        normalized.includes(staffName) ||
        (s.staffId && normalized.includes(s.staffId.toLowerCase()))
      );
    });
    if (found) return true;
  } catch {}

  // Certified institutional staff names whitelist
  const certifiedStaff = [
    'adedayo adewunmi',
    'folashade adeyemi',
    'oluwaseun bamidele',
    'ajayi j. bamidele',
    'grace t. bamidele',
    'aiyejugbagbe t. bamidele',
    'durowaiye shola samuel',
    'victoria adeyemi',
    'peter omowa',
    'okehi sheidu',
    'damilola sikirullahi',
    'james esther',
    'suleiman queen',
    'yusuf blessing',
    'michael stephen',
    'kola olukaye',
  ];

  return certifiedStaff.some((name) => normalized.includes(name) || name.includes(normalized));
}

/**
 * Targeted Deletion Signature Detector:
 * Identifies synthetic placeholder texts, lorem ipsum, and test artifacts
 */
export function matchesDummySignature(report: any): { isDummy: boolean; reason?: string } {
  const content = String(report.reportContent || '').toLowerCase();
  const author = String(report.submittedBy || '').toLowerCase();
  const dept = String(report.departmentName || '').toLowerCase();

  if (
    author === 'test user' ||
    author === 'admin template' ||
    author === 'qa test officer' ||
    author === 'test template user' ||
    author.includes('test')
  ) {
    return { isDummy: true, reason: `Author matches dummy template signature: '${report.submittedBy}'` };
  }

  if (content.includes('lorem ipsum') || content.includes('lorem text') || (content.includes('lorem') && content.includes('dolor'))) {
    return { isDummy: true, reason: 'Report contains generic lorem ipsum generator text' };
  }

  if (content.includes('placeholder test report') || content.includes('dummy data') || content.includes('fake report') || content.includes('sample test placeholder')) {
    return { isDummy: true, reason: 'Report contains explicit dummy/placeholder markers' };
  }

  if (dept.includes('(test)') || dept.includes('(placeholder)') || dept.includes('(fake dept)')) {
    return { isDummy: true, reason: `Department name indicates testing environment: '${report.departmentName}'` };
  }

  return { isDummy: false };
}

/**
 * Preservation Guarantee Checker:
 * Explicitly guards real staff submissions and post-launch records
 */
export function evaluatePreservationGuarantee(report: any): {
  isPreserved: boolean;
  reason?: string;
} {
  const author = report.submittedBy || '';
  const dateVal = report.submissionDate ? new Date(report.submissionDate) : null;
  const isPostGoLive = dateVal && !isNaN(dateVal.getTime()) && dateVal >= OFFICIAL_GO_LIVE_DATE;
  const isRealStaff = isVerifiedStaffMember(author);

  if (isRealStaff && isPostGoLive) {
    return {
      isPreserved: true,
      reason: `Absolute Preservation Guarantee: Verified staff '${author}' on post-launch date (${dateVal?.toISOString().split('T')[0]}).`,
    };
  }

  if (isRealStaff) {
    return {
      isPreserved: true,
      reason: `Staff Integrity Guarantee: Author '${author}' matches authenticated school staff roster.`,
    };
  }

  if (isPostGoLive) {
    // If post-launch, verify it's not an overt test user
    const signature = matchesDummySignature(report);
    if (!signature.isDummy) {
      return {
        isPreserved: true,
        reason: `Timeline Guarantee: Official operational record submitted after go-live date (${dateVal?.toISOString().split('T')[0]}).`,
      };
    }
  }

  return { isPreserved: false };
}

/**
 * Main Database Scrubbing Migration
 * Separates real staff submissions from dummy placeholders within a database transaction block
 */
export async function safeScrubHOD(options: { dryRun?: boolean } = {}): Promise<SafeScrubHODSummary> {
  const isDryRun = options.dryRun === true;
  const timestamp = new Date().toISOString();
  let transactionSupported = false;

  const diskReports = readHodReportsFromDisk();
  const totalEvaluated = diskReports.length;

  const removedRecords: ScrubbedReportRecord[] = [];
  const preservedRecords: ScrubbedReportRecord[] = [];
  const retainedDiskReports: any[] = [];

  // Evaluate records
  for (const report of diskReports) {
    const id = String(report._id || report.id || 'rep-unknown');
    const dept = report.departmentName || 'General';
    const author = report.submittedBy || 'Unknown';
    const week = report.termWeek || 1;
    const subDate = report.submissionDate instanceof Date ? report.submissionDate.toISOString() : String(report.submissionDate || '');
    const preview = String(report.reportContent || '').slice(0, 100);

    const preservation = evaluatePreservationGuarantee(report);

    if (preservation.isPreserved) {
      preservedRecords.push({
        id,
        departmentName: dept,
        submittedBy: author,
        termWeek: week,
        submissionDate: subDate,
        preview,
        preservationReason: preservation.reason,
      });
      retainedDiskReports.push(report);
      continue;
    }

    const dummyCheck = matchesDummySignature(report);
    if (dummyCheck.isDummy) {
      removedRecords.push({
        id,
        departmentName: dept,
        submittedBy: author,
        termWeek: week,
        submissionDate: subDate,
        preview,
        scrubReason: dummyCheck.reason,
      });
    } else {
      // Unspecified records default to preservation for institutional safety
      preservedRecords.push({
        id,
        departmentName: dept,
        submittedBy: author,
        termWeek: week,
        submissionDate: subDate,
        preview,
        preservationReason: 'Default institutional safety preservation (No dummy signature detected)',
      });
      retainedDiskReports.push(report);
    }
  }

  // Execute database transaction block if Mongoose cluster connection is open
  if (!isDryRun && mongoose.connection.readyState === 1) {
    try {
      const session = await mongoose.startSession();
      try {
        session.startTransaction();
        transactionSupported = true;

        if (removedRecords.length > 0) {
          const idsToRemove = removedRecords.map((r) => r.id);
          await HodReportModel.deleteMany(
            {
              $or: [
                { _id: { $in: idsToRemove } },
                { id: { $in: idsToRemove } },
              ],
            },
            { session }
          );
        }

        await session.commitTransaction();
      } catch (txErr) {
        await session.abortTransaction();
        throw txErr;
      } finally {
        session.endSession();
      }
    } catch (dbErr: any) {
      console.warn('[Safe Scrub HOD] MongoDB transaction notice, applying atomic disk commit:', dbErr.message);
    }
  }

  // Atomic file write update if not dry run
  if (!isDryRun) {
    writeHodReportsToDisk(retainedDiskReports);
  }

  const summary: SafeScrubHODSummary = {
    success: true,
    operation: 'SAFE_HOD_SCRUB_MIGRATION',
    executionMode: isDryRun ? 'DRY_RUN_AUDIT' : 'ACTIVE_SCRUB_COMMITTED',
    dummyReportsRemoved: removedRecords.length,
    verifiedReportsPreserved: preservedRecords.length,
    totalReportsEvaluated: totalEvaluated,
    removedRecords,
    preservedRecords,
    transactionSupported,
    officialGoLiveDate: OFFICIAL_GO_LIVE_DATE.toISOString(),
    timestamp,
  };

  return summary;
}

// Allow direct execution via CLI (e.g. `npx tsx server/utils/safeScrubHOD.ts`)
if (process.argv[1] && process.argv[1].includes('safeScrubHOD')) {
  safeScrubHOD()
    .then((result) => {
      console.log('=== SAFE HOD SCRUB MIGRATION REPORT ===');
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
