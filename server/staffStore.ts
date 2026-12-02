import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MOCK_STAFF } from '../src/data/mockStaffMembers.js';
import { StaffMember } from '../src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STAFF_STORE_FILE = path.join(DATA_DIR, 'staff_store.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readStaffStore(): StaffMember[] {
  ensureDataDir();
  if (!fs.existsSync(STAFF_STORE_FILE)) {
    try {
      fs.writeFileSync(STAFF_STORE_FILE, JSON.stringify([], null, 2), 'utf-8');
    } catch (e) {
      console.error('[staffStore] Error writing empty staff store:', e);
    }
    return [];
  }

  try {
    const raw = fs.readFileSync(STAFF_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((s: any) => ({
        ...s,
        fullName: s.fullName || s.name || '',
        name: s.fullName || s.name || '',
      }));
    }
    return [];
  } catch (err) {
    console.error('[staffStore] Error reading staff store:', err);
    return [];
  }
}

export function writeStaffStore(staff: StaffMember[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(STAFF_STORE_FILE, JSON.stringify(staff, null, 2), 'utf-8');
  } catch (err) {
    console.error('[staffStore] Error writing staff store:', err);
    throw err;
  }
}

export interface BulkStaffUpsertResult {
  totalProcessed: number;
  updatedCount: number;
  addedCount: number;
  staff: StaffMember[];
}

export function upsertBulkStaff(
  newRecords: Partial<StaffMember>[],
  options: { replaceAll?: boolean; authorizedBy?: string } = {}
): BulkStaffUpsertResult {
  const current = options.replaceAll ? [] : readStaffStore();
  let updatedCount = 0;
  let addedCount = 0;

  const currentMap = new Map<string, StaffMember>();
  // Index by staffId, id, and normalized fullName
  current.forEach((s) => {
    if (s.staffId) currentMap.set(s.staffId.toUpperCase().trim(), s);
    if (s.id) currentMap.set(s.id.toUpperCase().trim(), s);
    if (s.fullName) currentMap.set(s.fullName.toUpperCase().trim(), s);
  });

  const staffList = [...current];

  newRecords.forEach((item, index) => {
    const rawId = item.staffId || item.id || `STAFF-TCH-${String(staffList.length + 1).padStart(3, '0')}`;
    const rawName = (item.fullName || (item as any).name || `Staff Member ${index + 1}`).trim().toUpperCase();
    const searchKeyId = rawId.toUpperCase().trim();
    const searchKeyName = rawName.toUpperCase().trim();

    const existing = currentMap.get(searchKeyId) || currentMap.get(searchKeyName);

    if (existing) {
      // Merge updates
      const idx = staffList.findIndex((s) => s.id === existing.id || s.staffId === existing.staffId);
      if (idx !== -1) {
        staffList[idx] = {
          ...existing,
          ...item,
          fullName: rawName,
          staffId: existing.staffId || rawId,
          department: item.department || existing.department,
          position: item.position || existing.position,
          role: item.role || existing.role,
          netMonthlySalary: item.netMonthlySalary !== undefined ? Number(item.netMonthlySalary) : existing.netMonthlySalary,
          phone: item.phone || existing.phone,
          email: item.email || existing.email,
          status: item.status || existing.status || 'ACTIVE',
        };
        updatedCount++;
      }
    } else {
      // Append new staff record
      const newStaffRecord: StaffMember = {
        id: item.id || `staff-${Date.now()}-${index}`,
        staffId: rawId,
        fullName: rawName,
        gender: (item.gender === 'Male' ? 'Male' : 'Female') as any,
        department: (item.department || 'Secondary School') as any,
        position: item.position || 'Academic Subject Teacher',
        role: item.role || 'Teacher',
        disposition: item.disposition || 'Permanent Academic Faculty',
        classification: item.classification || 'Permanent Full-Time',
        netMonthlySalary: item.netMonthlySalary !== undefined ? Number(item.netMonthlySalary) : 185000,
        email: item.email || `${rawName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@julitola.edu.ng`,
        phone: item.phone || '+234 800 000 0000',
        attendanceRate: item.attendanceRate ?? 98.5,
        reportsSubmitted: item.reportsSubmitted ?? 0,
        pendingActions: item.pendingActions ?? 0,
        status: (item.status || 'ACTIVE') as any,
        reportsTo: item.reportsTo || 'Adedayo Adewunmi (Head of School)',
        appointments: item.appointments || [
          {
            subject: item.position?.includes('Physics') ? 'Physics' : 'General Academic',
            section: 'Secondary',
            governingDepartment: item.department || 'Science Department',
            classification: item.classification || 'Permanent Full-Time',
            isAttendanceExempt: false,
          },
        ],
        isAttendanceExempt: item.isAttendanceExempt ?? (item.classification === 'Bank/Relief Staff'),
        is30DayReviewFlagged: item.is30DayReviewFlagged ?? (item.classification === 'Probationary'),
        attachments: [],
      };
      staffList.unshift(newStaffRecord);
      currentMap.set(searchKeyId, newStaffRecord);
      currentMap.set(searchKeyName, newStaffRecord);
      addedCount++;
    }
  });

  writeStaffStore(staffList);

  return {
    totalProcessed: newRecords.length,
    updatedCount,
    addedCount,
    staff: staffList,
  };
}

export function wipeStaffStore(): void {
  writeStaffStore([]);
}

export function resetStaffToBaseline(): StaffMember[] {
  const baseline = [...MOCK_STAFF];
  writeStaffStore(baseline);
  return baseline;
}

const PROFILES_REGISTRY_FILE = path.join(DATA_DIR, 'staff_profiles_registry.json');

function removeFromProfilesRegistry(matchKeys: Set<string>): number {
  try {
    if (!fs.existsSync(PROFILES_REGISTRY_FILE)) return 0;
    const raw = fs.readFileSync(PROFILES_REGISTRY_FILE, 'utf-8');
    const profiles = JSON.parse(raw);
    if (!Array.isArray(profiles)) return 0;
    const before = profiles.length;
    const kept = profiles.filter((p: any) => {
      const id = String(p.id || '').trim().toLowerCase();
      const staffId = String(p.staffId || '').trim().toLowerCase();
      const fullName = String(p.fullName || p.name || '').trim().toLowerCase();
      return !(matchKeys.has(id) || matchKeys.has(staffId) || (fullName && matchKeys.has(fullName)));
    });
    if (kept.length !== before) {
      fs.writeFileSync(PROFILES_REGISTRY_FILE, JSON.stringify(kept, null, 2), 'utf-8');
    }
    return before - kept.length;
  } catch (err) {
    console.warn('[staffStore] Error syncing profile deletion:', err);
    return 0;
  }
}

/**
 * Permanently deletes a single staff member from both institutional staff stores
 */
export function deleteStaffMember(identifier: string): {
  success: boolean;
  deletedStaff?: StaffMember;
  remainingCount: number;
  message: string;
} {
  const result = bulkDeleteStaffMembers([identifier]);
  if (result.deletedCount === 0) {
    return {
      success: false,
      remainingCount: result.remainingCount,
      message: `Staff member '${identifier}' not found in roster.`,
    };
  }
  const removed = result.deletedStaff[0];
  return {
    success: true,
    deletedStaff: removed,
    remainingCount: result.remainingCount,
    message: `Staff member ${removed.fullName} (${removed.staffId}) permanently removed from institutional register.`,
  };
}

/**
 * Permanently deletes multiple staff members across staff_store.json and staff_profiles_registry.json
 */
export function bulkDeleteStaffMembers(identifiers: string[]): {
  success: boolean;
  deletedCount: number;
  deletedStaff: any[];
  remainingCount: number;
  message: string;
} {
  const normalizedKeys = new Set(
    (identifiers || [])
      .map((v) => String(v || '').trim().toLowerCase())
      .filter(Boolean)
  );

  if (normalizedKeys.size === 0) {
    const current = readStaffStore();
    return {
      success: false,
      deletedCount: 0,
      deletedStaff: [],
      remainingCount: current.length,
      message: 'No valid staff identifiers provided for deletion.',
    };
  }

  const current = readStaffStore();
  const removedFromStaffStore: StaffMember[] = [];
  const remainingStaff: StaffMember[] = [];

  for (const s of current) {
    const idKey = String(s.id || '').trim().toLowerCase();
    const staffIdKey = String(s.staffId || '').trim().toLowerCase();
    const nameKey = String(s.fullName || (s as any).name || '').trim().toLowerCase();
    const matched =
      normalizedKeys.has(idKey) ||
      normalizedKeys.has(staffIdKey) ||
      (nameKey && normalizedKeys.has(nameKey));

    if (matched) {
      removedFromStaffStore.push(s);
      if (idKey) normalizedKeys.add(idKey);
      if (staffIdKey) normalizedKeys.add(staffIdKey);
      if (nameKey) normalizedKeys.add(nameKey);
    } else {
      remainingStaff.push(s);
    }
  }

  if (removedFromStaffStore.length > 0) {
    writeStaffStore(remainingStaff);
  }

  // Also remove any matching profiles in staff_profiles_registry.json (even if only in profiles registry)
  let removedProfilesOnly: any[] = [];
  try {
    if (fs.existsSync(PROFILES_REGISTRY_FILE)) {
      const profiles = JSON.parse(fs.readFileSync(PROFILES_REGISTRY_FILE, 'utf-8'));
      if (Array.isArray(profiles)) {
        removedProfilesOnly = profiles.filter((p: any) => {
          const idKey = String(p.id || '').trim().toLowerCase();
          const staffIdKey = String(p.staffId || '').trim().toLowerCase();
          const nameKey = String(p.fullName || p.name || '').trim().toLowerCase();
          const matched =
            normalizedKeys.has(idKey) ||
            normalizedKeys.has(staffIdKey) ||
            (nameKey && normalizedKeys.has(nameKey));
          return matched && !removedFromStaffStore.some((r) => r.staffId.toLowerCase() === staffIdKey);
        });
      }
    }
  } catch {}

  const profilesRemovedCount = removeFromProfilesRegistry(normalizedKeys);
  const allDeleted = [...removedFromStaffStore, ...removedProfilesOnly];
  const deletedCount = allDeleted.length;

  return {
    success: deletedCount > 0 || profilesRemovedCount > 0,
    deletedCount,
    deletedStaff: allDeleted,
    remainingCount: remainingStaff.length,
    message:
      deletedCount > 0
        ? `Permanently removed ${deletedCount} staff record(s) from the institutional portal.`
        : 'No matching staff records found to remove.',
  };
}

