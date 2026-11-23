import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DailyAttendanceModel,
  StaffProfileModel,
  IDailyAttendance,
  IStaffProfile,
  IAttendanceRecord,
  EmploymentCategory,
  SpecificRole,
  ContractType,
  AttendanceStatus,
  mapSpecificRole,
  resolveContractType,
  readDailyAttendanceFromDisk,
  writeDailyAttendanceToDisk,
  readStaffProfilesFromDisk,
  writeStaffProfilesToDisk,
} from '../models/StaffRegistry';
import { readStaffStore } from '../staffStore';
import { getActiveApprovedLeaveForStaff } from './staffLeave';
import { pushOperationalNotification } from './notifications';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const ATTENDANCE_STORE_FILE = path.join(DATA_DIR, 'attendance_store.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[AttendanceLog Router] Mutation broadcast notice:', err);
  }
}

/**
 * Validates whether the user has Admin, ED, Chairman, or Proprietress authority
 */
export function isRosterAdminAuthorized(req: Request): boolean {
  const role = ((req.headers['x-user-role'] as string) || '').trim().toLowerCase();
  const userId = ((req.headers['x-user-id'] as string) || '').trim().toLowerCase();
  const authHeader = (req.headers.authorization || '').toLowerCase();

  const authorizedRoles = [
    'admin',
    'school admin',
    'registrar',
    'executive director',
    'ed',
    'director',
    'chairman',
    'board chairman',
    'proprietress',
  ];

  const authorizedIds = [
    'usr-admin',
    'usr-director',
    'usr-chairman',
    'usr-proprietress',
    'admin-1',
    'admin-principal',
  ];

  if (authorizedRoles.some((r) => role.includes(r))) return true;
  if (authorizedIds.some((id) => userId.includes(id))) return true;
  if (authHeader.includes('admin') || authHeader.includes('director') || authHeader.includes('chairman')) return true;

  return false;
}

/**
 * Initializes or resolves staff profiles and ensures individual guard names are replaced
 * with the canonical Outsourced Security Guard Force entry (expectedHeadcount: 5).
 */
export function getOrInitStaffProfiles(): any[] {
  let profiles = readStaffProfilesFromDisk();

  // Purge any legacy individual guard records and ensure vendor entry exists
  let needsSync = false;
  let sanitized = profiles.filter((p: any) => {
    const role = p.specificRole || mapSpecificRole(p.position || p.role || '', p.position || '');
    if (role === 'In-House Security' && !p.isVendor) {
      needsSync = true;
      return false; // remove individual guard name record
    }
    return true;
  });

  const hasVendor = sanitized.some(
    (p: any) => p.staffId === 'VENDOR-SEC-OUTSOURCED' || (p.specificRole === 'In-House Security' && p.isVendor)
  );

  if (!hasVendor) {
    sanitized.push({
      fullName: 'Outsourced Security Guard Force',
      staffId: 'VENDOR-SEC-OUTSOURCED',
      email: 'security.vendor@julitola.edu.ng',
      phoneNumber: '+234 800 732 8748',
      employmentCategory: 'NON_TEACHING',
      specificRole: 'In-House Security',
      contractType: 'ROTATIONAL_SHIFT',
      department: 'Security & Campus Protection',
      position: 'Outsourced Security Guard Force (5-Guard Complement)',
      gender: 'Corporate Entity',
      shiftSquad: 'ALPHA',
      expectedHeadcount: 5,
      isVendor: true,
      status: 'ACTIVE',
    });
    needsSync = true;
  }

  const profilesFileExists = fs.existsSync(path.join(DATA_DIR, 'staff_profiles_registry.json'));

  if (!profilesFileExists && sanitized.length === 0) {
    const rawStaff = readStaffStore();
    sanitized = rawStaff
      .filter((s: any) => {
        const role = mapSpecificRole(s.role || '', s.position || '');
        return role !== 'In-House Security'; // remove individual guard name records
      })
      .map((s: any, idx: number) => {
        const specificRole: SpecificRole = mapSpecificRole(s.role || '', s.position || '');
        const contractType: ContractType = resolveContractType(specificRole);
        const employmentCategory: EmploymentCategory =
          specificRole === 'Teacher' ? 'TEACHING' : 'NON_TEACHING';
        const shiftSquad = idx % 2 === 0 ? 'ALPHA' : 'BETA';

        return {
          fullName: s.fullName || s.name || `Staff Member ${idx + 1}`,
          staffId: s.staffId || `STAFF-${idx + 100}`,
          email: s.email || '',
          phoneNumber: s.phone || '',
          employmentCategory,
          specificRole,
          contractType,
          department: s.department || 'Operations',
          position: s.position || s.role || '',
          gender: s.gender || 'Unspecified',
          shiftSquad,
          expectedHeadcount: 1,
          isVendor: false,
          status: s.status || 'ACTIVE',
        };
      });

    // Add structured vendor tracking entry
    sanitized.push({
      fullName: 'Outsourced Security Guard Force',
      staffId: 'VENDOR-SEC-OUTSOURCED',
      email: 'security.vendor@julitola.edu.ng',
      phoneNumber: '+234 800 732 8748',
      employmentCategory: 'NON_TEACHING',
      specificRole: 'In-House Security',
      contractType: 'ROTATIONAL_SHIFT',
      department: 'Security & Campus Protection',
      position: 'Outsourced Security Guard Force (5-Guard Complement)',
      gender: 'Corporate Entity',
      shiftSquad: 'ALPHA',
      expectedHeadcount: 5,
      isVendor: true,
      status: 'ACTIVE',
    });

    needsSync = true;
  }

  if (needsSync) {
    writeStaffProfilesToDisk(sanitized);
  }

  // Sync to Mongo if connected
  if (mongoose.connection?.readyState === 1 && needsSync) {
    StaffProfileModel.deleteMany({ specificRole: 'In-House Security', isVendor: { $ne: true } })
      .then(() => {
        StaffProfileModel.updateOne(
          { staffId: 'VENDOR-SEC-OUTSOURCED' },
          {
            $set: {
              fullName: 'Outsourced Security Guard Force',
              staffId: 'VENDOR-SEC-OUTSOURCED',
              email: 'security.vendor@julitola.edu.ng',
              phoneNumber: '+234 800 732 8748',
              employmentCategory: 'NON_TEACHING',
              specificRole: 'In-House Security',
              contractType: 'ROTATIONAL_SHIFT',
              department: 'Security & Campus Protection',
              position: 'Outsourced Security Guard Force (5-Guard Complement)',
              gender: 'Corporate Entity',
              shiftSquad: 'ALPHA',
              expectedHeadcount: 5,
              isVendor: true,
              status: 'ACTIVE',
            },
          },
          { upsert: true }
        ).catch(() => {});
      })
      .catch(() => {});
  }

  return sanitized;
}

const router = express.Router();

/**
 * GET /api/admin/attendance-log/roster
 * Returns all active staff pre-categorized into the 3 scheduling panels:
 * Panel A: Teaching Staff (CORE_WEEKDAY)
 * Panel B: Non-Teaching Shift Operations (ROTATIONAL_SHIFT, including Outsourced Security Guard Force)
 * Panel C: On-Call Trades & Contractors (ON_CALL)
 */
router.get('/roster', (req: Request, res: Response) => {
  try {
    const profiles = getOrInitStaffProfiles();

    const teachingStaff = profiles.filter((p) => p.contractType === 'CORE_WEEKDAY');
    const shiftStaff = profiles.filter((p) => p.contractType === 'ROTATIONAL_SHIFT');
    const onCallStaff = profiles.filter((p) => p.contractType === 'ON_CALL');

    return res.json({
      success: true,
      totalCount: profiles.length,
      categorizedRoster: {
        teaching: {
          title: 'Teaching Staff (Daily Weekday Check)',
          count: teachingStaff.length,
          members: teachingStaff,
        },
        shiftOperations: {
          title: 'Non-Teaching Shift Operations',
          count: shiftStaff.length,
          members: shiftStaff,
        },
        onCallTrades: {
          title: 'On-Call Trades & Contractors',
          count: onCallStaff.length,
          members: onCallStaff,
        },
      },
    });
  } catch (err: any) {
    console.error('[AttendanceLog] Failed to fetch roster breakdown:', err);
    return res.status(500).json({ success: false, error: err.message || 'Error fetching staff roster.' });
  }
});

/**
 * GET /api/admin/attendance-log
 * Retrieves logged attendance for a specific date (defaults to today in WAT/UTC)
 * Includes outsourced security headcount verification and vendorContractBreach flag.
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const queryDateStr = (req.query.date as string) || new Date().toISOString().split('T')[0];
    const diskLogs = readDailyAttendanceFromDisk();
    const existingLog = diskLogs.find((l: any) => l.dateStr === queryDateStr);

    if (existingLog) {
      const actualHeadcountPresent =
        typeof existingLog.actualHeadcountPresent === 'number'
          ? existingLog.actualHeadcountPresent
          : (existingLog.outsourcedSecurity?.actualHeadcountPresent ?? 5);
      const headcountShortfallReason =
        existingLog.headcountShortfallReason ||
        existingLog.outsourcedSecurity?.headcountShortfallReason ||
        '';
      const vendorContractBreach =
        typeof existingLog.vendorContractBreach === 'boolean'
          ? existingLog.vendorContractBreach
          : actualHeadcountPresent < 5;

      const normalizedLog = {
        ...existingLog,
        actualHeadcountPresent,
        headcountShortfallReason,
        vendorContractBreach,
        outsourcedSecurity: existingLog.outsourcedSecurity || {
          vendorName: 'Outsourced Security Guard Force',
          expectedHeadcount: 5,
          actualHeadcountPresent,
          headcountShortfallReason,
          vendorContractBreach,
        },
      };

      return res.json({
        success: true,
        date: queryDateStr,
        log: normalizedLog,
        isCommitted: true,
      });
    }

    // Try MongoDB if connected
    if (mongoose.connection?.readyState === 1) {
      try {
        const dbLog: any = await DailyAttendanceModel.findOne({ dateStr: queryDateStr }).lean();
        if (dbLog) {
          const actualHeadcountPresent =
            typeof dbLog.actualHeadcountPresent === 'number'
              ? dbLog.actualHeadcountPresent
              : (dbLog.outsourcedSecurity?.actualHeadcountPresent ?? 5);
          const headcountShortfallReason =
            dbLog.headcountShortfallReason ||
            dbLog.outsourcedSecurity?.headcountShortfallReason ||
            '';
          const vendorContractBreach =
            typeof dbLog.vendorContractBreach === 'boolean'
              ? dbLog.vendorContractBreach
              : actualHeadcountPresent < 5;

          return res.json({
            success: true,
            date: queryDateStr,
            log: {
              ...dbLog,
              actualHeadcountPresent,
              headcountShortfallReason,
              vendorContractBreach,
              outsourcedSecurity: dbLog.outsourcedSecurity || {
                vendorName: 'Outsourced Security Guard Force',
                expectedHeadcount: 5,
                actualHeadcountPresent,
                headcountShortfallReason,
                vendorContractBreach,
              },
            },
            isCommitted: true,
          });
        }
      } catch {}
    }

    // If not yet logged, generate default template
    const profiles = getOrInitStaffProfiles();
    const defaultRecords: IAttendanceRecord[] = profiles.map((p) => {
      let status: AttendanceStatus = 'PRESENT';
      let arrival: string | undefined = '07:30 AM';
      const isVendorSec = p.isVendor || p.specificRole === 'In-House Security';
      let adminNotes = isVendorSec ? 'Contract Fulfilled (5/5 On Duty)' : '';

      if (p.contractType === 'ON_CALL') {
        status = 'OFF_ROSTER'; // On-Call defaults to OFF_ROSTER
        arrival = undefined;
      } else if (p.contractType === 'ROTATIONAL_SHIFT') {
        status = p.shiftSquad === 'ALPHA' ? 'PRESENT' : 'OFF_ROSTER';
        arrival = status === 'PRESENT' ? '07:30 AM' : undefined;
      }

      // Intelligent Attendance Auto-Override:
      // When the Admin loads the daily roster sheet, if a staff member falls within an active,
      // 'APPROVED' leave date window, automatically lock their daily status property to 'OFF_ROSTER'
      // and pre-populate the notes field with their specific leave category.
      const activeLeave = getActiveApprovedLeaveForStaff(p.staffId, queryDateStr);
      if (activeLeave) {
        status = 'OFF_ROSTER';
        arrival = undefined;
        adminNotes = `[APPROVED LEAVE: ${activeLeave.leaveType}] ${activeLeave.executiveDirectiveNotes || activeLeave.reason || 'Leave authorized by Executive Management'}`;
      }

      return {
        staffId: p.staffId,
        staffName: p.fullName,
        employmentCategory: p.employmentCategory,
        specificRole: p.specificRole,
        contractType: p.contractType,
        attendanceStatus: status,
        arrivalTimestamp: arrival,
        adminNotes,
        actualHeadcountPresent: isVendorSec ? 5 : undefined,
        expectedHeadcount: isVendorSec ? 5 : 1,
        vendorContractBreach: false,
      };
    });

    return res.json({
      success: true,
      date: queryDateStr,
      log: {
        dateStr: queryDateStr,
        termWeek: 3,
        records: defaultRecords,
        actualHeadcountPresent: 5,
        headcountShortfallReason: '',
        vendorContractBreach: false,
        outsourcedSecurity: {
          vendorName: 'Outsourced Security Guard Force',
          expectedHeadcount: 5,
          actualHeadcountPresent: 5,
          headcountShortfallReason: '',
          vendorContractBreach: false,
        },
      },
      isCommitted: false,
    });
  } catch (err: any) {
    console.error('[AttendanceLog] Fetch error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Failed to retrieve attendance log.' });
  }
});

/**
 * POST /api/admin/attendance-log & PUT /api/admin/attendance-log
 * Bulk Ingestion & Upsert endpoint guarded by Admin/ED/Chairman authorization.
 * Applies intelligent status mapping and calculates live institutional metrics.
 */
router.all(['/', '/bulk-upsert', '/commit'], async (req: Request, res: Response) => {
  if (req.method !== 'POST' && req.method !== 'PUT') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Use POST or PUT.' });
  }

  // 1. Authorization Guard
  if (!isRosterAdminAuthorized(req)) {
    return res.status(403).json({
      success: false,
      error: 'Security Access Denied: Staff attendance roster ingestion is strictly guarded. Authorized roles: Admin, Executive Director, Chairman, Proprietress.',
    });
  }

  const body = req.body || {};
  const targetDateStr = (body.date || new Date().toISOString().split('T')[0]).trim();
  const termWeek = Number(body.termWeek) || 3;
  const inputRecords: any[] = Array.isArray(body.records) ? body.records : [];
  const recordedByName = (body.recordedByName || req.headers['x-user-name'] || 'Campus Administrator').toString();
  const recordedBy = (body.recordedBy || req.headers['x-user-id'] || 'usr-admin').toString();

  // Parse outsourced security vendor headcount inputs
  const rawHeadcount =
    typeof body.actualHeadcountPresent === 'number'
      ? body.actualHeadcountPresent
      : (typeof body.securityHeadcount === 'number' ? body.securityHeadcount : 5);
  const actualHeadcountPresent = Math.max(0, Math.round(Number(rawHeadcount) || 0));
  const headcountShortfallReason = (body.headcountShortfallReason || body.vendorShortfallReason || '').toString().trim();
  // Automated Vendor Breach Flag: If actualHeadcountPresent evaluates as less than 5, tag vendorContractBreach: true
  const vendorContractBreach = actualHeadcountPresent < 5;

  if (inputRecords.length === 0) {
    return res.status(400).json({ success: false, error: 'Empty records array. Provide staff attendance entries.' });
  }

  try {
    const profiles = getOrInitStaffProfiles();
    const profileMap = new Map<string, any>();
    for (const p of profiles) {
      profileMap.set(p.staffId, p);
    }

    // 2. Intelligent Status Mapping Engine
    const finalizedRecords: IAttendanceRecord[] = [];
    let scheduledExpected = 0;
    let presentCount = 0;
    let absentCount = 0;
    let offRosterCount = 0;
    let onCallActiveCount = 0;

    let teachingExpected = 0;
    let teachingPresent = 0;
    let nonTeachingExpected = 0;
    let nonTeachingPresent = 0;
    let vendorRecordProcessed = false;

    for (const rec of inputRecords) {
      const p = profileMap.get(rec.staffId) || {};
      const specificRole: SpecificRole = p.specificRole || rec.specificRole || 'Teacher';
      const contractType: ContractType = p.contractType || rec.contractType || 'CORE_WEEKDAY';
      const employmentCategory: EmploymentCategory =
        p.employmentCategory || rec.employmentCategory || (contractType === 'CORE_WEEKDAY' ? 'TEACHING' : 'NON_TEACHING');

      // Check if this record is the Outsourced Security Guard Force vendor
      const isVendorSec =
        p.isVendor ||
        p.specificRole === 'In-House Security' ||
        rec.specificRole === 'In-House Security' ||
        rec.staffId === 'VENDOR-SEC-OUTSOURCED';

      if (isVendorSec) {
        vendorRecordProcessed = true;
        scheduledExpected += 5;
        nonTeachingExpected += 5;
        presentCount += actualHeadcountPresent;
        nonTeachingPresent += actualHeadcountPresent;
        if (actualHeadcountPresent < 5) {
          absentCount += (5 - actualHeadcountPresent);
        }

        const secStatus: AttendanceStatus = actualHeadcountPresent > 0 ? 'PRESENT' : 'ABSENT';
        const defaultSecNotes = vendorContractBreach
          ? (headcountShortfallReason || `🚨 Security Shortfall: Only ${actualHeadcountPresent} Guards Present. Vendor Breach Detected.`)
          : (headcountShortfallReason || 'Contract Fulfilled (5/5 On Duty)');

        finalizedRecords.push({
          staffId: rec.staffId || 'VENDOR-SEC-OUTSOURCED',
          staffName: 'Outsourced Security Guard Force',
          employmentCategory: 'NON_TEACHING',
          specificRole: 'In-House Security',
          contractType: 'ROTATIONAL_SHIFT',
          attendanceStatus: secStatus,
          arrivalTimestamp: rec.arrivalTimestamp || '06:00 AM',
          adminNotes: defaultSecNotes,
          actualHeadcountPresent,
          expectedHeadcount: 5,
          vendorContractBreach,
        });
        continue;
      }

      let rawStatus = (rec.attendanceStatus || rec.status || 'PRESENT').toUpperCase();

      // Normalize LATE to PRESENT with note
      let arrivalTimestamp = rec.arrivalTimestamp || (rawStatus === 'PRESENT' ? '07:30 AM' : undefined);
      let adminNotes = rec.adminNotes || '';

      if (rawStatus === 'LATE') {
        rawStatus = 'PRESENT';
        if (!adminNotes) adminNotes = 'Late clock-in recorded';
      }

      let finalStatus: AttendanceStatus = 'PRESENT';

      // Intelligent Attendance Auto-Override:
      // If staff falls within active, APPROVED leave window, lock status to OFF_ROSTER
      const activeApprovedLeave = getActiveApprovedLeaveForStaff(rec.staffId, targetDateStr);
      if (activeApprovedLeave) {
        finalStatus = 'OFF_ROSTER';
        offRosterCount++;
        arrivalTimestamp = undefined;
        if (!adminNotes || !adminNotes.includes('APPROVED LEAVE')) {
          adminNotes = `[APPROVED LEAVE: ${activeApprovedLeave.leaveType}] ${activeApprovedLeave.executiveDirectiveNotes || activeApprovedLeave.reason || 'Leave authorized by Executive Management'}`.trim();
        }
      } else if (contractType === 'CORE_WEEKDAY') {
        // Teachers: Always expected on school weekdays. Absences count directly against baseline.
        if (rawStatus === 'ABSENT') {
          finalStatus = 'ABSENT';
        } else {
          finalStatus = 'PRESENT';
        }
        scheduledExpected++;
        teachingExpected++;
        if (finalStatus === 'PRESENT') {
          presentCount++;
          teachingPresent++;
        } else {
          absentCount++;
        }
      } else if (contractType === 'ROTATIONAL_SHIFT') {
        // Cleaners, Security, Cooks, Drivers, Nurses:
        // Off-duty shift squads are mapped as OFF_ROSTER so they do NOT distort daily percentage!
        if (rawStatus === 'OFF_ROSTER' || rawStatus === 'OFF' || rawStatus === 'OFF_DUTY') {
          finalStatus = 'OFF_ROSTER';
          offRosterCount++;
        } else if (rawStatus === 'ABSENT') {
          finalStatus = 'ABSENT';
          scheduledExpected++;
          nonTeachingExpected++;
          absentCount++;
        } else {
          finalStatus = 'PRESENT';
          scheduledExpected++;
          nonTeachingExpected++;
          presentCount++;
          nonTeachingPresent++;
        }
      } else if (contractType === 'ON_CALL') {
        // Plumber, Welder: Default to OFF_ROSTER unless called out for emergency repairs.
        if (rawStatus === 'ON_CALL_ACTIVE' || rawStatus === 'ACTIVE' || rawStatus === 'PRESENT') {
          finalStatus = 'ON_CALL_ACTIVE';
          onCallActiveCount++;
          scheduledExpected++;
          nonTeachingExpected++;
          presentCount++;
          nonTeachingPresent++;
        } else {
          finalStatus = 'OFF_ROSTER';
          offRosterCount++;
        }
      }

      finalizedRecords.push({
        staffId: rec.staffId,
        staffName: p.fullName || rec.staffName || '',
        employmentCategory,
        specificRole,
        contractType,
        attendanceStatus: finalStatus,
        arrivalTimestamp,
        adminNotes,
      });
    }

    // If Outsourced Security Force was not present in incoming records array, append it safely
    if (!vendorRecordProcessed) {
      scheduledExpected += 5;
      nonTeachingExpected += 5;
      presentCount += actualHeadcountPresent;
      nonTeachingPresent += actualHeadcountPresent;
      if (actualHeadcountPresent < 5) {
        absentCount += (5 - actualHeadcountPresent);
      }
      const secStatus: AttendanceStatus = actualHeadcountPresent > 0 ? 'PRESENT' : 'ABSENT';
      const defaultSecNotes = vendorContractBreach
        ? (headcountShortfallReason || `🚨 Security Shortfall: Only ${actualHeadcountPresent} Guards Present. Vendor Breach Detected.`)
        : (headcountShortfallReason || 'Contract Fulfilled (5/5 On Duty)');

      finalizedRecords.push({
        staffId: 'VENDOR-SEC-OUTSOURCED',
        staffName: 'Outsourced Security Guard Force',
        employmentCategory: 'NON_TEACHING',
        specificRole: 'In-House Security',
        contractType: 'ROTATIONAL_SHIFT',
        attendanceStatus: secStatus,
        arrivalTimestamp: '06:00 AM',
        adminNotes: defaultSecNotes,
        actualHeadcountPresent,
        expectedHeadcount: 5,
        vendorContractBreach,
      });
    }

    // 3. Automated Executive Metrics Compilation
    const overallPct =
      scheduledExpected > 0 ? Number(((presentCount / scheduledExpected) * 100).toFixed(1)) : 100.0;
    const teachingPct =
      teachingExpected > 0 ? Number(((teachingPresent / teachingExpected) * 100).toFixed(1)) : 100.0;
    const nonTeachingPct =
      nonTeachingExpected > 0 ? Number(((nonTeachingPresent / nonTeachingExpected) * 100).toFixed(1)) : 100.0;

    const targetDate = new Date(targetDateStr);
    targetDate.setUTCHours(0, 0, 0, 0);

    const logPayload = {
      date: targetDate,
      dateStr: targetDateStr,
      termWeek,
      academicSession: body.academicSession || 'Session 2026/2027',
      academicTerm: body.academicTerm || 'First Term',
      recordedBy,
      recordedByName,
      records: finalizedRecords,
      outsourcedSecurity: {
        vendorName: 'Outsourced Security Guard Force',
        expectedHeadcount: 5,
        actualHeadcountPresent,
        headcountShortfallReason,
        vendorContractBreach,
        loggedAt: new Date(),
      },
      actualHeadcountPresent,
      headcountShortfallReason,
      vendorContractBreach,
      totalScheduledExpected: scheduledExpected,
      totalPresent: presentCount,
      totalAbsent: absentCount,
      totalOffRoster: offRosterCount,
      totalOnCallActive: onCallActiveCount,
      overallAttendancePercentage: overallPct,
      teachingAttendancePercentage: teachingPct,
      nonTeachingAttendancePercentage: nonTeachingPct,
      updatedAt: new Date(),
    };

    // 4. Persistence to Disk Ledger (Atomic replacement or append)
    const diskLogs = readDailyAttendanceFromDisk();
    const existingIndex = diskLogs.findIndex((l: any) => l.dateStr === targetDateStr);
    if (existingIndex >= 0) {
      diskLogs[existingIndex] = { ...diskLogs[existingIndex], ...logPayload };
    } else {
      diskLogs.unshift(logPayload);
    }
    writeDailyAttendanceToDisk(diskLogs);

    // 5. Update Central Attendance Store for Executive Dashboard instant reflection
    ensureDataDir();
    const activeStaffTotal = profiles.length;
    const liveAttendanceRecord = {
      id: `att-${targetDateStr}`,
      date: targetDateStr,
      termWeek,
      staffTotal: scheduledExpected, // Expected staff scheduled to be on campus that day
      allStaffTotal: activeStaffTotal, // Full roster size
      staffPresent: presentCount,
      staffAbsent: absentCount,
      staffOffRoster: offRosterCount,
      staffAttendanceRate: overallPct,
      teachingAttendanceRate: teachingPct,
      nonTeachingAttendanceRate: nonTeachingPct,
      actualHeadcountPresent,
      headcountShortfallReason,
      vendorContractBreach,
      outsourcedSecurity: {
        vendorName: 'Outsourced Security Guard Force',
        expectedHeadcount: 5,
        actualHeadcountPresent,
        headcountShortfallReason,
        vendorContractBreach,
      },
      isCleanScheduleCalculated: true,
      lastCommittedAt: new Date().toISOString(),
      loggedBy: recordedByName,
    };

    try {
      fs.writeFileSync(ATTENDANCE_STORE_FILE, JSON.stringify([liveAttendanceRecord], null, 2), 'utf-8');
    } catch (e) {
      console.warn('[AttendanceLog] Warning writing attendance_store.json:', e);
    }

    // 6. Attempt Mongoose Save if MongoDB is available
    if (mongoose.connection?.readyState === 1) {
      try {
        await DailyAttendanceModel.findOneAndUpdate(
          { dateStr: targetDateStr },
          { $set: logPayload },
          { upsert: true, new: true, runValidators: true }
        );
      } catch (mErr) {
        console.warn('[AttendanceLog] MongoDB sync optional note:', (mErr as any)?.message);
      }
    }

    // 7. Fire Database Mutation Broadcast so all dashboards re-hydrate instantly
    notifyMutation('ATTENDANCE_LOGGED', {
      date: targetDateStr,
      termWeek,
      staffPresent: presentCount,
      staffTotal: scheduledExpected,
      attendanceRate: overallPct,
      recordedBy: recordedByName,
      actualHeadcountPresent,
      headcountShortfallReason,
      vendorContractBreach,
    });

    pushOperationalNotification({
      dedupKey: `attendance:${targetDateStr}`,
      title: `Daily Staff Roster Committed (${targetDateStr})`,
      message: `${recordedByName} logged ${presentCount}/${scheduledExpected} expected staff on duty (${overallPct}% compliance)${vendorContractBreach ? ` · Security shortfall: ${actualHeadcountPresent}/5 guards present` : ''}.`,
      type: 'attendance_logged',
      priority: vendorContractBreach ? 'HIGH' : 'LOW',
      targetId: targetDateStr,
      targetType: 'attendance',
      ownerRole: 'ALL',
      actorName: recordedByName,
      department: 'Campus Administration',
      metricName: `Daily Roster ${targetDateStr}`,
      targetDate: targetDateStr,
    });

    return res.json({
      success: true,
      message: `Daily staff attendance for ${targetDateStr} successfully committed and broadcast to Executive Dashboard.`,
      date: targetDateStr,
      termWeek,
      actualHeadcountPresent,
      headcountShortfallReason,
      vendorContractBreach,
      outsourcedSecurity: {
        vendorName: 'Outsourced Security Guard Force',
        expectedHeadcount: 5,
        actualHeadcountPresent,
        headcountShortfallReason,
        vendorContractBreach,
      },
      metrics: {
        totalStaffInRegistry: profiles.length,
        totalScheduledExpected: scheduledExpected,
        totalPresent: presentCount,
        totalAbsent: absentCount,
        totalOffRoster: offRosterCount,
        totalOnCallActive: onCallActiveCount,
        overallAttendancePercentage: overallPct,
        teachingAttendancePercentage: teachingPct,
        nonTeachingAttendancePercentage: nonTeachingPct,
        summaryText: `${presentCount} of ${scheduledExpected} expected staff on duty (${overallPct}% compliance)`,
        securitySummary: vendorContractBreach
          ? `🚨 Security Shortfall: Only ${actualHeadcountPresent} Guards Present. Vendor Breach Detected.`
          : `Contract Fulfilled (5/5 On Duty)`,
      },
      log: logPayload,
    });
  } catch (err: any) {
    console.error('[AttendanceLog] Ingestion failed:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Fatal error processing daily attendance upsert.',
    });
  }
});

export default router;
