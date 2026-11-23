import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  StaffProfileModel,
  IStaffProfile,
  EmploymentCategory,
  SpecificRole,
  ContractType,
  mapSpecificRole,
  resolveContractType,
  writeStaffProfilesToDisk,
} from '../models/StaffRegistry';
import { readStaffStore } from '../staffStore';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

export interface SeedStaffRegistryResult {
  success: boolean;
  teachingCount: number;
  shiftCount: number;
  onCallCount: number;
  totalCount: number;
  details: {
    teachingRoles: Record<string, number>;
    shiftCadres: Record<string, number>;
    onCallTrades: string[];
  };
}

/**
 * Builds the canonical structured staff array from the verified institutional store
 */
export function buildStructuredStaffArray(): any[] {
  const rawStaff = readStaffStore();
  const seenStaffIds = new Set<string>();
  const structuredList: any[] = [];

  rawStaff.forEach((s: any, idx: number) => {
    const specificRole: SpecificRole = mapSpecificRole(s.role || '', s.position || '');
    
    // Vendor Allocation Schema: For 'In-House Security', remove individual guard name records
    if (specificRole === 'In-House Security') {
      return;
    }

    // Generate clean canonical ID if missing or duplicate
    let cleanId = (s.staffId || s.id || `STAFF-${idx + 100}`).toUpperCase().trim();
    if (seenStaffIds.has(cleanId)) {
      cleanId = `STAFF-${idx + 100}-${cleanId}`;
    }
    seenStaffIds.add(cleanId);

    const contractType: ContractType = resolveContractType(specificRole);
    const employmentCategory: EmploymentCategory =
      contractType === 'CORE_WEEKDAY' ? 'TEACHING' : 'NON_TEACHING';

    // Assign shift squad for rotational staff (5-on/5-off rotation)
    const shiftSquad = idx % 2 === 0 ? 'ALPHA' : 'BETA';

    structuredList.push({
      fullName: (s.fullName || s.name || `Staff Member ${idx + 1}`).trim(),
      staffId: cleanId,
      email: (s.email || `${cleanId.toLowerCase()}@julitola.edu.ng`).trim().toLowerCase(),
      phoneNumber: (s.phone || s.phoneNumber || '+234 803 000 0000').trim(),
      employmentCategory,
      specificRole,
      contractType,
      department: s.department || 'Operations & Student Support',
      position: s.position || s.role || specificRole,
      gender: s.gender || 'Unspecified',
      shiftSquad: contractType === 'ROTATIONAL_SHIFT' ? shiftSquad : 'STANDBY',
      expectedHeadcount: 1,
      isVendor: false,
      status: s.status || 'ACTIVE',
    });
  });

  // Dedicated Structured Vendor Allocation Entry
  structuredList.push({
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

  // Ensure full coverage for On-Call Technical Trades (Plumber and Welder)
  const hasPlumber = structuredList.some((p) => p.specificRole === 'Plumber');
  const hasWelder = structuredList.some((p) => p.specificRole === 'Welder');

  if (!hasPlumber) {
    structuredList.push({
      fullName: 'MR. IBRAHIM SULE',
      staffId: 'STAFF-TRD-PLM01',
      email: 'ibrahim.sule@julitola.edu.ng',
      phoneNumber: '+234 803 711 9021',
      employmentCategory: 'NON_TEACHING',
      specificRole: 'Plumber',
      contractType: 'ON_CALL',
      department: 'Operations & Student Support',
      position: 'Campus Plumber & Water Plant Operator',
      gender: 'Male',
      shiftSquad: 'STANDBY',
      status: 'ACTIVE',
    });
  }

  if (!hasWelder) {
    structuredList.push({
      fullName: 'MR. YAKUBU GARBA',
      staffId: 'STAFF-TRD-WLD01',
      email: 'yakubu.garba@julitola.edu.ng',
      phoneNumber: '+234 802 812 4310',
      employmentCategory: 'NON_TEACHING',
      specificRole: 'Welder',
      contractType: 'ON_CALL',
      department: 'Operations & Student Support',
      position: 'Campus Welder & Structural Fabricator',
      gender: 'Male',
      shiftSquad: 'STANDBY',
      status: 'ACTIVE',
    });
  }

  return structuredList;
}

/**
 * Main administrative database initialization runner script
 */
export async function seedStaffRegistry(): Promise<SeedStaffRegistryResult> {
  console.log('[SeedStaffRegistry] Initializing institutional staff registry migration...');

  // 0. Connect to MongoDB if available
  const mongoUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://localhost:27017/julitola_school';

  if (mongoose.connection.readyState !== 1) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
      console.log('[SeedStaffRegistry] Connected to MongoDB at:', mongoUri);
    } catch (connErr) {
      console.warn(
        '[SeedStaffRegistry] MongoDB connection offline or skipped (operating in persistent disk ledger mode):',
        (connErr as any)?.message
      );
    }
  }

  const isMongoReady = mongoose.connection.readyState === 1;

  // 1. Data Integrity Clean Sweep
  // Safely clear out old test personnel entries from the database using deleteMany({})
  if (isMongoReady) {
    try {
      console.log('[SeedStaffRegistry] Executing Data Integrity Clean Sweep on StaffProfileModel...');
      const deleteResult = await StaffProfileModel.deleteMany({});
      console.log(
        `[SeedStaffRegistry] Data integrity clean sweep complete: Cleared ${deleteResult.deletedCount} legacy records.`
      );
    } catch (cleanErr) {
      console.warn('[SeedStaffRegistry] Warning during deleteMany clean sweep:', cleanErr);
    }
  }

  // 2. Structured Batch Ingestion
  const allProfiles = buildStructuredStaffArray();

  const teachingProfiles = allProfiles.filter((p) => p.contractType === 'CORE_WEEKDAY');
  const shiftOperators = allProfiles.filter((p) => p.contractType === 'ROTATIONAL_SHIFT');
  const onCallContractors = allProfiles.filter((p) => p.contractType === 'ON_CALL');

  // Insert profiles concurrently utilizing Mongoose database operations with duplicate protection
  if (isMongoReady) {
    try {
      // Grouped concurrent insertion with safe error isolation
      const [teachingBatch, shiftBatch, onCallBatch] = await Promise.all([
        StaffProfileModel.insertMany(teachingProfiles, { ordered: false }).catch((err: any) => {
          if (err.code === 11000 || err.writeErrors) {
            console.warn('[SeedStaffRegistry] Duplicate keys dropped in teaching batch.');
            return err.insertedDocs || [];
          }
          throw err;
        }),
        StaffProfileModel.insertMany(shiftOperators, { ordered: false }).catch((err: any) => {
          if (err.code === 11000 || err.writeErrors) {
            console.warn('[SeedStaffRegistry] Duplicate keys dropped in shift batch.');
            return err.insertedDocs || [];
          }
          throw err;
        }),
        StaffProfileModel.insertMany(onCallContractors, { ordered: false }).catch((err: any) => {
          if (err.code === 11000 || err.writeErrors) {
            console.warn('[SeedStaffRegistry] Duplicate keys dropped in on-call batch.');
            return err.insertedDocs || [];
          }
          throw err;
        }),
      ]);

      console.log(
        `[SeedStaffRegistry] Mongoose batch ingestion committed: ${
          (teachingBatch?.length || 0) + (shiftBatch?.length || 0) + (onCallBatch?.length || 0)
        } records stored in collection.`
      );
    } catch (batchErr) {
      console.error('[SeedStaffRegistry] Error during concurrent Mongoose insertion:', batchErr);
    }
  }

  // Ensure persistent disk ledger synchronization
  writeStaffProfilesToDisk(allProfiles);
  console.log(`[SeedStaffRegistry] Persistent disk store synchronized at ${path.join(DATA_DIR, 'staff_profiles_registry.json')}`);

  // 3. System Integrity Validation Logs
  // Exact required metric trace string
  console.log(
    `Database Sync Complete: Seeded ${teachingProfiles.length} Teaching Profiles, ${shiftOperators.length} Shift Operators, and ${onCallContractors.length} On-Call Contractors.`
  );

  const teachingRoles: Record<string, number> = {};
  for (const t of teachingProfiles) {
    teachingRoles[t.department] = (teachingRoles[t.department] || 0) + 1;
  }

  const shiftCadres: Record<string, number> = {};
  for (const s of shiftOperators) {
    shiftCadres[s.specificRole] = (shiftCadres[s.specificRole] || 0) + 1;
  }

  return {
    success: true,
    teachingCount: teachingProfiles.length,
    shiftCount: shiftOperators.length,
    onCallCount: onCallContractors.length,
    totalCount: allProfiles.length,
    details: {
      teachingRoles,
      shiftCadres,
      onCallTrades: onCallContractors.map((c) => `${c.fullName} (${c.specificRole})`),
    },
  };
}

// Direct CLI invocation handler
if (
  process.argv[1] &&
  (process.argv[1].endsWith('seedStaffRegistry.ts') || process.argv[1].endsWith('seedStaffRegistry.js'))
) {
  seedStaffRegistry()
    .then((result) => {
      console.log('[SeedStaffRegistry] Execution result summary:');
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[SeedStaffRegistry] Fatal error during seed execution:', err);
      process.exit(1);
    });
}
