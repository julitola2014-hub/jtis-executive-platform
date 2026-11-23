import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { UserModel, IUser, readUsersFromDisk, writeUsersToDisk } from '../models/User';
import { readStaffStore, writeStaffStore } from '../staffStore';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface SeedBoardResult {
  success: boolean;
  upsertedCount: number;
  cleanedCount: number;
  records: Array<{
    name: string;
    email: string;
    role: string;
    active: boolean;
    phone: string;
  }>;
  cleanedNames: string[];
}

/**
 * Top-Three Executive Governance Definitions
 */
export function getProductionBoardDefinitions() {
  return [
    {
      name: 'Oluwaseun Bamidele',
      email: 'director@julitola.edu.ng',
      role: 'Executive Director',
      active: true,
      phone: process.env.ED_MOBILE_PHONE || process.env.SMS_ED_NUMBER || '+234 803 555 0100',
      department: 'Administrative & Secretarial',
      title: 'Executive Director',
    },
    {
      name: process.env.CHAIRMAN_NAME || process.env.REACT_APP_CHAIRMAN_NAME || 'Mr. Ajayi J. Bamidele',
      email: 'chairman@julitola.edu.ng',
      role: 'Chairman',
      active: true,
      phone: process.env.CHAIRMAN_MOBILE_PHONE || process.env.SMS_CHAIRMAN_NUMBER || '+234 803 200 1199',
      department: 'Administrative & Secretarial',
      title: 'Chairman, Board of Governors',
    },
    {
      name: process.env.PROPRIETRESS_NAME || process.env.REACT_APP_PROPRIETRESS_NAME || 'Mrs. Folashade Bamidele',
      email: 'proprietress@julitola.edu.ng',
      role: 'Proprietress',
      active: true,
      phone: process.env.PROPRIETRESS_MOBILE_PHONE || process.env.SMS_PROPRIETRESS_NUMBER || '+234 803 331 9922',
      department: 'Administrative & Secretarial',
      title: 'Proprietress & Trustee',
    },
  ];
}

/**
 * Atomic Upsert and Automatic Post-Save Cleanup for Real Board Members
 */
export async function seedRealBoard(): Promise<SeedBoardResult> {
  console.log('[SeedRealBoard] Commencing real institutional board seeding & profile synchronization...');

  const boardDefinitions = getProductionBoardDefinitions();
  const upsertedRecords: any[] = [];
  const isMongoReady = mongoose.connection.readyState === 1;

  // 1. Executive Record Upsert targeting top three governance roles
  for (const def of boardDefinitions) {
    if (isMongoReady) {
      try {
        const doc = await UserModel.findOneAndUpdate(
          { email: def.email.toLowerCase().trim() },
          {
            $set: {
              name: def.name,
              email: def.email.toLowerCase().trim(),
              role: def.role,
              active: def.active,
              phone: def.phone,
              department: def.department,
              title: def.title,
            },
          },
          { upsert: true, new: true, runValidators: true }
        );
        upsertedRecords.push(doc);
        console.log(`[SeedRealBoard] Mongo Upserted: ${def.role} -> ${def.name} (${def.email})`);
      } catch (err) {
        console.error(`[SeedRealBoard] Mongo upsert error for ${def.email}:`, err);
      }
    } else {
      // In-memory / persistent disk synchronization fallback
      upsertedRecords.push({
        name: def.name,
        email: def.email,
        role: def.role,
        active: def.active,
        phone: def.phone,
        department: def.department,
        title: def.title,
      });
    }
  }

  // Dual-sync to persistent JSON users store
  const diskUsers = readUsersFromDisk();
  for (const def of boardDefinitions) {
    const idx = diskUsers.findIndex((u: any) => u.email?.toLowerCase() === def.email.toLowerCase());
    const userPayload = {
      name: def.name,
      email: def.email,
      role: def.role,
      active: def.active,
      phone: def.phone,
      department: def.department,
      title: def.title,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      diskUsers[idx] = { ...diskUsers[idx], ...userPayload };
    } else {
      diskUsers.push({ ...userPayload, createdAt: new Date().toISOString() });
    }
  }

  // 2. Automatic Cleanup Chain: Delete any old document entries containing generic names or default template placeholder credentials
  const placeholderPatterns = [
    /dr\.?\s*f\.?\s*o\.?\s*adeleke/i,
    /elder\s*b\.?\s*a\.?\s*adeleke/i,
    /chief\s*mrs\.?\s*j\.?\s*t\.?\s*adeleke/i,
    /dummy\s*user/i,
    /test\s*user/i,
    /default\s*template/i,
  ];

  const dummyPhones = ['+234 803 555 0191', '+234 802 555 0100', '+234 809 555 0188', '555 0191', '555 0100', '555 0188'];

  let cleanedCount = 0;
  const cleanedNames: string[] = [];

  // Mongo Cleanup if active
  if (isMongoReady) {
    try {
      const deleteFilter = {
        $or: [
          { name: { $in: [/adeleke/i, /template/i, /dummy/i] }, email: { $nin: boardDefinitions.map((b) => b.email) } },
          { phone: { $in: dummyPhones } },
          { email: { $in: ['test@example.com', 'dummy@julitola.edu.ng', 'temp@julitola.edu.ng'] } },
        ],
      };
      const deleteResult = await UserModel.deleteMany(deleteFilter);
      cleanedCount += deleteResult.deletedCount || 0;
      console.log(`[SeedRealBoard] Cleaned ${deleteResult.deletedCount} legacy placeholder records from MongoDB`);
    } catch (err) {
      console.error('[SeedRealBoard] Mongo cleanup error:', err);
    }
  }

  // Disk Users Store Cleanup
  const validDiskUsers = diskUsers.filter((u: any) => {
    const name = String(u.name || '');
    const phone = String(u.phone || '');
    const isTargetRole = boardDefinitions.some((b) => b.email.toLowerCase() === u.email?.toLowerCase());

    if (isTargetRole) return true; // Keep newly upserted board members

    const isDummyPhone = dummyPhones.some((dp) => phone.includes(dp));
    const isPlaceholderName = placeholderPatterns.some((regex) => regex.test(name));
    const isDemoEmail = u.email === 'test@example.com' || u.email === 'dummy@julitola.edu.ng';

    if (isDummyPhone || isPlaceholderName || isDemoEmail) {
      cleanedCount++;
      cleanedNames.push(name || u.email);
      return false;
    }
    return true;
  });

  writeUsersToDisk(validDiskUsers);

  // 3. Central Staff Store Synchronization
  try {
    const staffStore = readStaffStore();
    let staffUpdated = false;

    // Ensure Executive Director 'Oluwaseun Bamidele' is updated in staff store
    const edStaff = staffStore.find(
      (s) => s.role === 'Executive Director' || s.email?.toLowerCase() === 'director@julitola.edu.ng'
    );
    if (edStaff) {
      edStaff.fullName = 'Oluwaseun Bamidele';
      edStaff.email = 'director@julitola.edu.ng';
      edStaff.role = 'Executive Director';
      if (process.env.ED_MOBILE_PHONE) {
        edStaff.phone = process.env.ED_MOBILE_PHONE;
      }
      staffUpdated = true;
    }

    if (staffUpdated) {
      writeStaffStore(staffStore);
      console.log('[SeedRealBoard] Staff store synchronized with Executive Director profile.');
    }
  } catch (err) {
    console.error('[SeedRealBoard] Staff store synchronization error:', err);
  }

  console.log(`[SeedRealBoard] Successfully upserted ${boardDefinitions.length} executive governance profiles.`);
  console.log(`[SeedRealBoard] Cleanup completed. Total legacy placeholder records removed: ${cleanedCount}`);

  return {
    success: true,
    upsertedCount: boardDefinitions.length,
    cleanedCount,
    records: boardDefinitions,
    cleanedNames,
  };
}

// Direct CLI invocation handler
if (process.argv[1] && (process.argv[1].endsWith('seedRealBoard.ts') || process.argv[1].endsWith('seedRealBoard.js'))) {
  seedRealBoard()
    .then((result) => {
      console.log('[SeedRealBoard] Execution complete:', JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[SeedRealBoard] Fatal error during seed execution:', err);
      process.exit(1);
    });
}
