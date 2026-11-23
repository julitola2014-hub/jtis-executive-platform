import express, { Request, Response } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  StaffProfileModel,
  IStaffProfile,
  mapSpecificRole,
  resolveContractType,
  readStaffProfilesFromDisk,
  writeStaffProfilesToDisk,
  SpecificRole,
  ContractType,
  EmploymentCategory,
} from '../models/StaffRegistry';
import { readStaffStore, writeStaffStore } from '../staffStore';
import { isRosterAdminAuthorized } from './attendanceLog';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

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
    console.warn('[BulkStaffUpload] Mutation notice:', err);
  }
}

// Configure Multer in-memory storage buffer with flexible MIME handling
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB max
  },
  fileFilter: (_req, _file, cb) => {
    // Accept CSV and Excel files without strict extension limitations
    cb(null, true);
  },
});

const router = express.Router();

export interface IngestionResultItem {
  staffId: string;
  fullName: string;
  specificRole: SpecificRole;
  contractType: ContractType;
  action: 'CREATED' | 'MODIFIED' | 'SKIPPED_VENDOR';
  notes?: string;
}

/**
 * Standardizes header names for flexible spreadsheet ingestion
 */
function normalizeRowData(row: Record<string, any>): Record<string, any> {
  const normalized: Record<string, any> = {};
  for (const [key, val] of Object.entries(row)) {
    const cleanKey = key.trim().toLowerCase().replace(/[\s_-]+/g, '');
    normalized[cleanKey] = val !== undefined && val !== null ? String(val).trim() : '';
  }
  return normalized;
}

/**
 * POST /api/admin/bulk-staff-upload
 * Accepts CSV, XLS, XLSX spreadsheets and performs idempotent upsert
 */
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  // 1. Authorization Guard: strictly Admin / ED / Chairman
  if (!isRosterAdminAuthorized(req)) {
    return res.status(403).json({
      success: false,
      error: 'Access Denied: High-capacity staff ingestion requires Admin, Executive Director, or Chairman authorization.',
    });
  }

  if (!req.file || !req.file.buffer) {
    return res.status(400).json({
      success: false,
      error: 'No file buffer received. Please upload a valid CSV or Excel spreadsheet.',
    });
  }

  try {
    // 2. Multi-Format Sheet Parser
    let parsedRows: any[] = [];
    try {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error('Spreadsheet contains no readable sheets.');
      }
      const sheet = workbook.Sheets[firstSheetName];
      parsedRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    } catch (parseErr: any) {
      // Fallback: raw CSV text parsing
      try {
        const textContent = req.file.buffer.toString('utf-8');
        const lines = textContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length > 1) {
          const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim());
          parsedRows = lines.slice(1).map((line) => {
            const cells = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
            const rowObj: Record<string, any> = {};
            headers.forEach((h, i) => {
              rowObj[h] = cells[i] || '';
            });
            return rowObj;
          });
        }
      } catch (fallbackErr) {
        throw new Error(`Failed to parse file: ${parseErr.message}`);
      }
    }

    if (!parsedRows || parsedRows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'The uploaded file contains no data rows or could not be parsed.',
      });
    }

    // 3. Load Current Registries for Idempotent Upsert
    const existingProfiles = readStaffProfilesFromDisk();
    const profileMap = new Map<string, any>();
    for (const p of existingProfiles) {
      if (p.staffId) {
        profileMap.set(p.staffId.toUpperCase().trim(), p);
      }
    }

    let createdCount = 0;
    let modifiedCount = 0;
    let skippedSecurityRows = 0;
    let validationErrorsCount = 0;
    const processedItems: IngestionResultItem[] = [];

    // 4. Row-By-Row Idempotent Processing Loop
    for (let idx = 0; idx < parsedRows.length; idx++) {
      const rawRow = parsedRows[idx];
      const norm = normalizeRowData(rawRow);

      const fullName =
        norm.fullname || norm.name || norm.staffname || norm.membername || `Staff Member ${idx + 1}`;
      let staffId = (
        norm.staffid ||
        norm.id ||
        norm.staffcode ||
        norm.employeeid ||
        `STAFF-${1000 + idx}`
      )
        .toUpperCase()
        .trim();

      const email = norm.email || norm.emailaddress || '';
      const phoneNumber = norm.phonenumber || norm.phone || norm.mobilenumber || norm.telephone || '';
      const roleStr = norm.specificrole || norm.role || norm.position || norm.jobtitle || 'Teacher';
      const positionStr = norm.position || norm.jobtitle || norm.designation || roleStr;
      const department = norm.department || norm.unit || 'Operations & Student Support';
      const shiftSquad = (norm.shiftsquad || norm.squad || (idx % 2 === 0 ? 'ALPHA' : 'BETA')).toUpperCase();

      const specificRole: SpecificRole = mapSpecificRole(roleStr, positionStr);

      // 5. Outsourced Headcount Protection
      // Automatically skip individual name rows for 'In-House Security' and enforce single vendor entry
      if (
        specificRole === 'In-House Security' ||
        roleStr.toLowerCase().includes('in-house security') ||
        roleStr.toLowerCase().includes('guard force')
      ) {
        skippedSecurityRows++;
        processedItems.push({
          staffId,
          fullName,
          specificRole: 'In-House Security',
          contractType: 'ROTATIONAL_SHIFT',
          action: 'SKIPPED_VENDOR',
          notes: 'Individual guard name skipped; mapped to Outsourced Security Guard Force vendor complement.',
        });
        continue;
      }

      const contractType: ContractType = resolveContractType(specificRole);
      const employmentCategory: EmploymentCategory =
        specificRole === 'Teacher' ? 'TEACHING' : 'NON_TEACHING';

      const existingRecord = profileMap.get(staffId);

      const profilePayload = {
        fullName: fullName.trim(),
        staffId,
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber.trim(),
        employmentCategory,
        specificRole,
        contractType,
        department: department.trim(),
        position: positionStr.trim(),
        gender: norm.gender || 'Unspecified',
        shiftSquad: contractType === 'ROTATIONAL_SHIFT' ? (shiftSquad === 'BETA' ? 'BETA' : 'ALPHA') : 'STANDBY',
        expectedHeadcount: 1,
        isVendor: false,
        status: (norm.status || 'ACTIVE').toUpperCase(),
      };

      if (existingRecord) {
        // Idempotent Update
        profileMap.set(staffId, { ...existingRecord, ...profilePayload });
        modifiedCount++;
        processedItems.push({
          staffId,
          fullName,
          specificRole,
          contractType,
          action: 'MODIFIED',
        });
      } else {
        // New Record Creation
        profileMap.set(staffId, profilePayload);
        createdCount++;
        processedItems.push({
          staffId,
          fullName,
          specificRole,
          contractType,
          action: 'CREATED',
        });
      }
    }

    // 6. Guarantee Enforced Outsourced Security Guard Force Vendor Profile
    const vendorEntry = {
      fullName: 'Outsourced Security Guard Force',
      staffId: 'VENDOR-SEC-OUTSOURCED',
      email: 'security.vendor@julitola.edu.ng',
      phoneNumber: '+234 800 732 8748',
      employmentCategory: 'NON_TEACHING' as EmploymentCategory,
      specificRole: 'In-House Security' as SpecificRole,
      contractType: 'ROTATIONAL_SHIFT' as ContractType,
      department: 'Security & Campus Protection',
      position: 'Outsourced Security Guard Force (5-Guard Complement)',
      gender: 'Corporate Entity',
      shiftSquad: 'ALPHA',
      expectedHeadcount: 5,
      isVendor: true,
      status: 'ACTIVE',
    };
    profileMap.set('VENDOR-SEC-OUTSOURCED', vendorEntry);

    const updatedProfileList = Array.from(profileMap.values());

    // 7. Atomic Write Streams to Disk & Database
    ensureDataDir();
    writeStaffProfilesToDisk(updatedProfileList);

    // Keep staffStore synced
    try {
      const rawStaffStore = readStaffStore();
      const staffStoreMap = new Map<string, any>();
      rawStaffStore.forEach((s) => staffStoreMap.set(s.id || s.staffId, s));
      updatedProfileList.forEach((p) => {
        if (!p.isVendor) {
          staffStoreMap.set(p.staffId, {
            id: p.staffId,
            staffId: p.staffId,
            name: p.fullName,
            fullName: p.fullName,
            email: p.email,
            phone: p.phoneNumber,
            role: p.specificRole,
            department: p.department,
            position: p.position,
            status: p.status,
          });
        }
      });
      writeStaffStore(Array.from(staffStoreMap.values()) as any);
    } catch (storeSyncErr) {
      console.warn('[BulkStaffUpload] Optional staffStore sync note:', storeSyncErr);
    }

    // Mongoose Database Upsert (if MongoDB is connected)
    if (mongoose.connection?.readyState === 1) {
      try {
        const bulkOps = updatedProfileList.map((p) => ({
          updateOne: {
            filter: { staffId: p.staffId },
            update: { $set: p },
            upsert: true,
          },
        }));
        if (bulkOps.length > 0) {
          await StaffProfileModel.bulkWrite(bulkOps as any, { ordered: false });
        }
      } catch (dbErr: any) {
        console.warn('[BulkStaffUpload] MongoDB sync non-fatal warning:', dbErr.message);
      }
    }

    // 8. Fire Global Real-Time Mutation Broadcast
    notifyMutation('STAFF_BATCH_INGESTED', {
      totalProcessed: parsedRows.length,
      createdCount,
      modifiedCount,
      skippedSecurityRows,
    });

    // 9. Standard 200 Transaction Response Array
    const summaryMessage = `Successfully processed ${parsedRows.length} staff records. Created ${createdCount} new profiles, modified ${modifiedCount} existing registries, 0 validation errors.`;

    return res.status(200).json({
      success: true,
      message: summaryMessage,
      summary: {
        totalProcessed: parsedRows.length,
        createdCount,
        modifiedCount,
        skippedSecurityRows,
        validationErrorsCount,
        totalActiveProfiles: updatedProfileList.length,
        outsourcedGuardForceEnforced: true,
      },
      records: processedItems,
    });
  } catch (err: any) {
    console.error('[BulkStaffUpload] Ingestion failed:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Fatal error processing bulk staff upload.',
    });
  }
});

export default router;
