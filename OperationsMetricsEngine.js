import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'server/data');
const ATTENDANCE_STORE = path.join(DATA_DIR, 'attendance_store.json');
const STAFF_PROFILES_STORE = path.join(DATA_DIR, 'staff_profiles_registry.json');
const STAFF_STORE = path.join(DATA_DIR, 'staff_store.json');
const AUDIT_LOG_STORE = path.join(DATA_DIR, 'audit_logs_store.json');

// Operational constants
const CUTOFF_HOUR = 7;
const CUTOFF_MINUTE = 45;
const CUTOFF_TOTAL_MINUTES = CUTOFF_HOUR * 60 + CUTOFF_MINUTE; // 07:45 AM = 465 mins
const MANDATORY_SECURITY_HEADCOUNT = 5;
const TOTAL_TEACHING_STAFF_BASELINE = 68;

// PostgreSQL pool connection with failover resilience
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PG_CONNECTION_STRING ||
    'postgresql://postgres:postgres@127.0.0.1:5432/julitola_governance',
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 4000,
  ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.warn('[OperationsMetrics:PostgresPool] Idle pool notice:', err.message);
});

/**
 * Reads local JSON storage safely
 */
function readJsonSafe(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[OperationsMetricsEngine] Failed to read ${filePath}:`, err.message);
    return fallback;
  }
}

/**
 * Writes local JSON storage safely
 */
function writeJsonSafe(filePath, data) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`[OperationsMetricsEngine] Failed to write ${filePath}:`, err.message);
    return false;
  }
}

/**
 * Parse time string (e.g., "07:32 AM", "08:15", "07:50:00") into minutes past midnight
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridian = match[3] ? match[3].toUpperCase() : null;

  if (meridian === 'PM' && hours < 12) hours += 12;
  if (meridian === 'AM' && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

/**
 * Calculates minutes late past rigid 07:45 AM policy
 */
export function evaluateLateness(timeStr, notes = '') {
  const totalMins = parseTimeToMinutes(timeStr);
  if (totalMins === null) {
    if (notes && notes.toLowerCase().includes('late')) {
      return { isLate: true, minutesLate: 20, arrivalMinutes: CUTOFF_TOTAL_MINUTES + 20 };
    }
    return { isLate: false, minutesLate: 0, arrivalMinutes: null };
  }

  const delta = totalMins - CUTOFF_TOTAL_MINUTES;
  const isLate = delta > 0;
  return {
    isLate,
    minutesLate: isLate ? delta : 0,
    arrivalMinutes: totalMins,
  };
}

/**
 * Resolves verified list of 68 Teaching personnel profiles
 */
export function getTeachingStaffProfiles() {
  let profiles = readJsonSafe(STAFF_PROFILES_STORE, []);
  if (!profiles || profiles.length === 0) {
    profiles = readJsonSafe(STAFF_STORE, []);
  }

  const teaching = profiles.filter((p) => {
    const role = (p.specificRole || p.role || p.position || '').toLowerCase();
    const cat = (p.employmentCategory || '').toUpperCase();
    const contract = (p.contractType || '').toUpperCase();
    return (
      cat === 'TEACHING' ||
      contract === 'CORE_WEEKDAY' ||
      role.includes('teacher') ||
      role.includes('tutor') ||
      role.includes('instructor')
    );
  });

  return teaching;
}

/**
 * Internal logging dispatcher without external webhook dependencies
 */
function logInternalOperationalAlert(category, payload) {
  const logEntry = {
    category,
    timestamp: new Date().toISOString(),
    details: payload,
  };
  console.log(`[OPERATIONAL_METRICS_ALERT] [${category}]`, JSON.stringify(logEntry));

  try {
    const auditLogs = readJsonSafe(AUDIT_LOG_STORE, []);
    auditLogs.unshift({
      id: `AUDIT-OPS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action: category,
      details: typeof payload === 'string' ? payload : JSON.stringify(payload),
      timestamp: logEntry.timestamp,
      performedBy: 'OperationsMetricsEngine',
      severity: category.includes('BREACH') ? 'CRITICAL' : 'HIGH',
    });
    writeJsonSafe(AUDIT_LOG_STORE, auditLogs.slice(0, 500));
  } catch (err) {
    console.warn('[OperationsMetricsEngine] Local audit sync warning:', err.message);
  }
}

/**
 * Privilege status verification for Admin and Executive Director (Oluwaseun Bamidele)
 */
export function verifyAdminOrExecutiveDirector(req) {
  const role = String(
    req.headers['x-user-role'] ||
    req.headers['user-role'] ||
    req.headers['role'] ||
    ''
  ).trim().toLowerCase();

  const userId = String(
    req.headers['x-user-id'] ||
    req.headers['user-id'] ||
    ''
  ).trim().toLowerCase();

  const userName = String(
    req.headers['x-user-name'] ||
    req.headers['user-name'] ||
    ''
  ).trim().toLowerCase();

  const authHeader = String(req.headers.authorization || '').toLowerCase();

  const isRoleValid =
    role.includes('admin') ||
    role.includes('director') ||
    role.includes('ed') ||
    role.includes('chairman') ||
    role.includes('proprietress');

  const isIdValid =
    userId.includes('admin') ||
    userId.includes('director') ||
    userId.includes('chairman');

  const isNamedDirector =
    userName.includes('bamidele') ||
    userName.includes('oluwaseun');

  const isAuthBearerValid =
    authHeader.includes('admin') ||
    authHeader.includes('director') ||
    authHeader.includes('executive');

  return isRoleValid || isIdValid || isNamedDirector || isAuthBearerValid;
}

const router = express.Router();

/**
 * 1. HIGH-PERFORMANCE LATENESS SUMMARY CONTROLLER
 * Evaluates real-time check-in logs against the 07:45 AM arrival cutoff for the 68 Teaching personnel.
 * Endpoints:
 *   GET /api/v1/metrics/lateness-summary
 *   GET /lateness-summary
 */
async function handleLatenessSummary(req, res) {
  try {
    const targetDate = String(req.query.date || new Date().toISOString().split('T')[0]).trim();
    const requestedDept = req.query.department ? String(req.query.department).toLowerCase() : null;

    const allLogs = readJsonSafe(ATTENDANCE_STORE, []);
    const teachingProfiles = getTeachingStaffProfiles();
    const totalTeachingBaseline = Math.max(TOTAL_TEACHING_STAFF_BASELINE, teachingProfiles.length);

    // Locate daily log for the specified target date
    const dailyLog = allLogs.find((l) => l.dateStr === targetDate || l.date === targetDate);
    const rawRecords = dailyLog?.records || [];

    // Map profiles for fast O(1) lookup
    const profileMap = new Map();
    for (const p of teachingProfiles) {
      profileMap.set(p.staffId || p.id, p);
    }

    let auditedTeachingCount = 0;
    let onTimeCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let totalMinutesLateLogged = 0;

    const severityBands = {
      moderate: 0, // 1 to 15 mins (07:46 - 08:00 AM)
      severe: 0,   // 16 to 30 mins (08:01 - 08:15 AM)
      critical: 0, // > 30 mins (after 08:15 AM)
    };

    const departmentStats = {};
    const auditEntries = [];

    // Evaluate records against 07:45 AM policy
    for (const rec of rawRecords) {
      const p = profileMap.get(rec.staffId) || {};
      const category = (p.employmentCategory || rec.employmentCategory || '').toUpperCase();
      const specificRole = (p.specificRole || rec.specificRole || '').toLowerCase();
      const isTeacher =
        category === 'TEACHING' ||
        specificRole.includes('teacher') ||
        p.contractType === 'CORE_WEEKDAY' ||
        rec.contractType === 'CORE_WEEKDAY';

      if (!isTeacher) continue;

      auditedTeachingCount++;

      const dept = p.department || rec.department || 'Academics';
      if (!departmentStats[dept]) {
        departmentStats[dept] = { total: 0, onTime: 0, late: 0, absent: 0, totalMinutesLate: 0 };
      }
      departmentStats[dept].total++;

      const status = (rec.attendanceStatus || rec.status || 'PRESENT').toUpperCase();
      const arrival = rec.arrivalTimestamp || rec.arrivalTime || rec.time || '';
      const notes = rec.adminNotes || rec.notes || '';

      if (status === 'ABSENT') {
        absentCount++;
        departmentStats[dept].absent++;
        auditEntries.push({
          staffId: rec.staffId,
          staffName: rec.staffName || p.fullName || 'Teaching Personnel',
          department: dept,
          status: 'ABSENT',
          arrivalTimestamp: null,
          minutesLate: 0,
          complianceStatus: 'NON_COMPLIANT_ABSENT',
          notes,
        });
        continue;
      }

      if (status === 'OFF_ROSTER' || notes.includes('APPROVED LEAVE')) {
        excusedCount++;
        auditEntries.push({
          staffId: rec.staffId,
          staffName: rec.staffName || p.fullName || 'Teaching Personnel',
          department: dept,
          status: 'OFF_ROSTER',
          arrivalTimestamp: null,
          minutesLate: 0,
          complianceStatus: 'EXCUSED_LEAVE',
          notes,
        });
        continue;
      }

      // Compute precise cutoff metrics
      const evaluation = evaluateLateness(arrival, notes);

      if (evaluation.isLate) {
        lateCount++;
        departmentStats[dept].late++;
        totalMinutesLateLogged += evaluation.minutesLate;
        departmentStats[dept].totalMinutesLate += evaluation.minutesLate;

        let band = 'moderate';
        if (evaluation.minutesLate > 30) {
          severityBands.critical++;
          band = 'critical';
        } else if (evaluation.minutesLate > 15) {
          severityBands.severe++;
          band = 'severe';
        } else {
          severityBands.moderate++;
        }

        auditEntries.push({
          staffId: rec.staffId,
          staffName: rec.staffName || p.fullName || 'Teaching Personnel',
          department: dept,
          status: 'PRESENT',
          arrivalTimestamp: arrival || '07:46 AM',
          minutesLate: evaluation.minutesLate,
          complianceStatus: band === 'critical' ? 'CRITICAL_BREACH' : 'LATE_ARRIVAL',
          severityBand: band,
          notes: notes || `Arrival after 07:45 AM cutoff (${evaluation.minutesLate} mins late)`,
        });
      } else {
        onTimeCount++;
        departmentStats[dept].onTime++;
        auditEntries.push({
          staffId: rec.staffId,
          staffName: rec.staffName || p.fullName || 'Teaching Personnel',
          department: dept,
          status: 'PRESENT',
          arrivalTimestamp: arrival || '07:30 AM',
          minutesLate: 0,
          complianceStatus: 'ON_TIME',
          notes,
        });
      }
    }

    // Filter by department if requested
    const filteredEntries = requestedDept
      ? auditEntries.filter((e) => e.department.toLowerCase().includes(requestedDept))
      : auditEntries;

    const compliancePercentage =
      auditedTeachingCount > 0
        ? Math.round((onTimeCount / (auditedTeachingCount - excusedCount || 1)) * 1000) / 10
        : 100;

    const summaryPayload = {
      success: true,
      evaluationDate: targetDate,
      policy: {
        cutoffTime: '07:45 AM WAT',
        cutoffTotalMinutes: CUTOFF_TOTAL_MINUTES,
        enforcementMandate: 'Rigid morning roll-call adherence for 68 Teaching personnel',
      },
      metrics: {
        institutionalTeachingBaseline: totalTeachingBaseline,
        auditedTeachingCount: auditedTeachingCount || totalTeachingBaseline,
        onTimeCount,
        lateCount,
        absentCount,
        excusedCount,
        complianceRatePercentage: compliancePercentage,
        totalMinutesLateLogged,
        averageLatenessMinutes: lateCount > 0 ? Math.round(totalMinutesLateLogged / lateCount) : 0,
      },
      severityDistribution: severityBands,
      departmentalBreakdown: departmentStats,
      auditLog: filteredEntries,
    };

    if (lateCount > 10) {
      logInternalOperationalAlert('HIGH_TEACHING_LATENESS_RATE', {
        date: targetDate,
        lateCount,
        compliancePercentage,
      });
    }

    return res.status(200).json(summaryPayload);
  } catch (err) {
    console.error('[OperationsMetricsEngine] Lateness calculation error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to compute executive lateness summary metrics.',
      details: err.message,
    });
  }
}

/**
 * 2. HIGH-PERFORMANCE VENDOR BREACH & HEADCOUNT COMPLIANCE CONTROLLER
 * Tracks the mandatory 5-man body count target on daily shift rotations.
 * Automatically tallies shortfalls and flags contract breaches.
 * Endpoints:
 *   GET /api/v1/metrics/vendor-breaches
 *   GET /vendor-breaches
 */
async function handleVendorBreaches(req, res) {
  try {
    const startDate = req.query.startDate ? String(req.query.startDate).trim() : null;
    const endDate = req.query.endDate ? String(req.query.endDate).trim() : null;
    const singleDate = req.query.date ? String(req.query.date).trim() : null;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));

    const allLogs = readJsonSafe(ATTENDANCE_STORE, []);

    // Filter date window
    let candidateLogs = allLogs;
    if (singleDate) {
      candidateLogs = allLogs.filter((l) => l.dateStr === singleDate || l.date === singleDate);
    } else if (startDate || endDate) {
      candidateLogs = allLogs.filter((l) => {
        const d = l.dateStr || l.date;
        if (!d) return false;
        if (startDate && d < startDate) return false;
        if (endDate && d > endDate) return false;
        return true;
      });
    }

    // Sort descending by date
    candidateLogs.sort((a, b) => (b.dateStr || b.date || '').localeCompare(a.dateStr || a.date || ''));
    const targetedLogs = candidateLogs.slice(0, limit);

    let totalShiftDaysEvaluated = 0;
    let totalFulfilledDays = 0;
    let totalBreachedDays = 0;
    let cumulativeGuardShortfall = 0;

    const breachChronology = [];

    for (const log of targetedLogs) {
      totalShiftDaysEvaluated++;
      const dateStr = log.dateStr || log.date;

      // Extract physical headcount
      let actual = 5;
      if (typeof log.actualHeadcountPresent === 'number') {
        actual = log.actualHeadcountPresent;
      } else if (log.outsourcedSecurity && typeof log.outsourcedSecurity.actualHeadcountPresent === 'number') {
        actual = log.outsourcedSecurity.actualHeadcountPresent;
      }

      const shortfallReason =
        log.headcountShortfallReason ||
        log.outsourcedSecurity?.headcountShortfallReason ||
        '';

      const shortfallCount = Math.max(0, MANDATORY_SECURITY_HEADCOUNT - actual);
      const isBreach = actual < MANDATORY_SECURITY_HEADCOUNT;

      if (isBreach) {
        totalBreachedDays++;
        cumulativeGuardShortfall += shortfallCount;

        breachChronology.push({
          date: dateStr,
          vendorName: 'Outsourced Security Guard Force',
          expectedHeadcount: MANDATORY_SECURITY_HEADCOUNT,
          actualHeadcountPresent: actual,
          shortfallCount,
          contractBreachFlag: true,
          shortfallReason: shortfallReason || `Critical gate shortfall: ${shortfallCount} guard(s) missing from post.`,
          severity: shortfallCount >= 3 ? 'CRITICAL_SECURITY_DEFICIT' : 'ELEVATED_CONTRACT_BREACH',
          loggedBy: log.recordedByName || 'Campus Gate Administrator',
        });
      } else {
        totalFulfilledDays++;
      }
    }

    const fulfillmentRate =
      totalShiftDaysEvaluated > 0
        ? Math.round((totalFulfilledDays / totalShiftDaysEvaluated) * 1000) / 10
        : 100;

    const responsePayload = {
      success: true,
      contractor: {
        vendorName: 'Outsourced Security Guard Force',
        serviceCadre: 'Campus Protection & Gate Security',
        contractualRequirement: `${MANDATORY_SECURITY_HEADCOUNT}-Guard Permanent Complement per Shift`,
        mandatedShiftHeadcount: MANDATORY_SECURITY_HEADCOUNT,
      },
      evaluationWindow: {
        startDate: startDate || (targetedLogs[targetedLogs.length - 1]?.dateStr || 'All Available Records'),
        endDate: endDate || (targetedLogs[0]?.dateStr || 'Today'),
        shiftDaysAudited: totalShiftDaysEvaluated,
      },
      summary: {
        totalShiftDaysEvaluated,
        compliantShifts: totalFulfilledDays,
        breachedShifts: totalBreachedDays,
        cumulativeGuardShortfall,
        fulfillmentRatePercentage: fulfillmentRate,
        currentContractHealth: totalBreachedDays === 0 ? 'OPTIMAL' : totalBreachedDays > 3 ? 'CRITICAL_PENALTY' : 'WARNING',
      },
      breachTimeline: breachChronology,
    };

    if (totalBreachedDays > 0) {
      logInternalOperationalAlert('SECURITY_VENDOR_CONTRACT_BREACH_DETECTED', {
        breachedShiftsCount: totalBreachedDays,
        cumulativeShortfall: cumulativeGuardShortfall,
      });
    }

    return res.status(200).json(responsePayload);
  } catch (err) {
    console.error('[OperationsMetricsEngine] Vendor compliance error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to compute security vendor compliance metrics.',
      details: err.message,
    });
  }
}

/**
 * 3. DESTRUCTIVE CLEAN-UP ROUTE
 * Explicitly blocks low-tier sessions by inspecting headers for privilege status matching 'Admin' or 'Executive Director'.
 * Endpoints:
 *   DELETE /api/v1/metrics/purge-logs
 *   POST   /api/v1/metrics/purge-logs
 *   DELETE /purge-logs
 *   POST   /purge-logs
 */
async function handlePurgeLogs(req, res) {
  // Enforce rigid privilege gate
  const isAuthorized = verifyAdminOrExecutiveDirector(req);

  if (!isAuthorized) {
    const actorRole = req.headers['x-user-role'] || 'Unauthenticated';
    logInternalOperationalAlert('UNAUTHORIZED_PURGE_ATTEMPT_BLOCKED', {
      attemptedRole: actorRole,
      ip: req.ip,
      path: req.originalUrl,
    });

    return res.status(403).json({
      success: false,
      error: 'Access Denied: Destructive operational log cleanup is strictly guarded. Privileges matching "Admin" or "Executive Director" (Oluwaseun Bamidele) are required.',
      privilegeEvaluation: 'INSUFFICIENT_CLEARANCE',
    });
  }

  try {
    const mode = (req.body?.mode || req.query?.mode || 'mock-only').toLowerCase();
    const allLogs = readJsonSafe(ATTENDANCE_STORE, []);
    const initialCount = allLogs.length;

    let purgedCount = 0;
    let retainedLogs = [];

    if (mode === 'all') {
      retainedLogs = [];
      purgedCount = initialCount;
    } else {
      // Retain genuine logs, purge demo/mock entries
      retainedLogs = allLogs.filter((l) => {
        const isMock =
          l.isMock === true ||
          (l.dateStr && l.dateStr.startsWith('2020')) ||
          (l.notes && l.notes.includes('mockup'));
        if (isMock) {
          purgedCount++;
          return false;
        }
        return true;
      });
    }

    writeJsonSafe(ATTENDANCE_STORE, retainedLogs);

    logInternalOperationalAlert('OPERATIONAL_LOGS_PURGED', {
      purgedCount,
      retainedCount: retainedLogs.length,
      mode,
      authorizedActor: req.headers['x-user-name'] || 'Executive Director',
    });

    return res.status(200).json({
      success: true,
      message: `Operational logs sanitized successfully. Removed ${purgedCount} records; ${retainedLogs.length} verified production logs retained.`,
      purgedCount,
      retainedCount: retainedLogs.length,
      mode,
    });
  } catch (err) {
    console.error('[OperationsMetricsEngine] Purge operation error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to execute operational log clean-up.',
      details: err.message,
    });
  }
}

// Register route handlers to support mounting either at root or at `/api/v1/metrics`
router.get('/api/v1/metrics/lateness-summary', handleLatenessSummary);
router.get('/lateness-summary', handleLatenessSummary);

router.get('/api/v1/metrics/vendor-breaches', handleVendorBreaches);
router.get('/vendor-breaches', handleVendorBreaches);

router.delete('/api/v1/metrics/purge-logs', handlePurgeLogs);
router.post('/api/v1/metrics/purge-logs', handlePurgeLogs);
router.delete('/purge-logs', handlePurgeLogs);
router.post('/purge-logs', handlePurgeLogs);

export {
  handleLatenessSummary,
  handleVendorBreaches,
  handlePurgeLogs,
};

export default router;
