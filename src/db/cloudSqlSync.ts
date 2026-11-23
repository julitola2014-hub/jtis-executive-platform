import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import {
  getAllStoresFromDb,
  syncIssuesToSql,
  syncReportsToSql,
  syncVouchersToSql,
  upsertStoreInDb,
} from './stores.ts';

const SERVER_DATA_DIR = path.resolve('server/data');
const ROOT_DATA_DIR = path.resolve('data');
const ROOT_DATA_FILES = [
  'board_meetings_store.json',
  'auth_passwords_store.json',
  'password_reset_tokens.json',
];
const SYNCED_MTIMES = new Map<string, number>();

let hydrationCompleted = false;
let hydrationInFlight: Promise<void> | null = null;

function isCloudSqlConfigured(): boolean {
  return Boolean(process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME);
}

function listLocalStoreFiles(): string[] {
  if (!fs.existsSync(SERVER_DATA_DIR)) return [];
  return fs
    .readdirSync(SERVER_DATA_DIR)
    .filter((name) => name.endsWith('.json'))
    .sort();
}

function listRootDataStoreKeys(): { storeKey: string; fullPath: string }[] {
  if (!fs.existsSync(ROOT_DATA_DIR)) return [];
  return ROOT_DATA_FILES.filter((name) => fs.existsSync(path.join(ROOT_DATA_DIR, name))).map((name) => ({
    storeKey: `data/${name}`,
    fullPath: path.join(ROOT_DATA_DIR, name),
  }));
}

async function syncNormalizedTablesForStore(fileName: string, parsed: unknown): Promise<void> {
  if (!Array.isArray(parsed)) return;
  if (fileName === 'full_reports_ledger.json') {
    await syncReportsToSql(parsed, 'HOD Report');
  } else if (fileName === 'hod_reports_store.json') {
    // Only backfill if full_reports_ledger.json does not exist
    if (!fs.existsSync(path.join(SERVER_DATA_DIR, 'full_reports_ledger.json'))) {
      await syncReportsToSql(parsed, 'HOD Report');
    }
  } else if (fileName === 'academic_reports_store.json') {
    await syncReportsToSql(parsed, 'Academic Report Card');
  } else if (fileName === 'vouchers_store.json') {
    await syncVouchersToSql(parsed);
  } else if (fileName === 'budget_vouchers.json') {
    if (!fs.existsSync(path.join(SERVER_DATA_DIR, 'vouchers_store.json'))) {
      await syncVouchersToSql(parsed);
    }
  } else if (fileName === 'issues_store.json') {
    await syncIssuesToSql(parsed);
  }
}

export async function ensureHydratedFromCloudSql(): Promise<void> {
  if (!isCloudSqlConfigured() || hydrationCompleted) return;
  if (hydrationInFlight) return hydrationInFlight;

  hydrationInFlight = (async () => {
    try {
      fs.mkdirSync(SERVER_DATA_DIR, { recursive: true });
      fs.mkdirSync(ROOT_DATA_DIR, { recursive: true });
      const dbStores = await getAllStoresFromDb();
      const dbMap = new Map(dbStores.map((row) => [row.storeKey, row]));

      // 1. Restore persisted stores from Cloud SQL onto local runtime cache
      for (const row of dbStores) {
        if (!row.storeKey.endsWith('.json')) continue;
        const isRootData = row.storeKey.startsWith('data/');
        const targetPath = isRootData
          ? path.join(ROOT_DATA_DIR, path.basename(row.storeKey))
          : path.join(SERVER_DATA_DIR, path.basename(row.storeKey));
        fs.writeFileSync(targetPath, JSON.stringify(row.payload, null, 2), 'utf-8');
        const stat = fs.statSync(targetPath);
        SYNCED_MTIMES.set(row.storeKey, stat.mtimeMs);
      }

      // 2. Seed any initial local JSON stores not yet present in Cloud SQL
      for (const fileName of listLocalStoreFiles()) {
        const fullPath = path.join(SERVER_DATA_DIR, fileName);
        const stat = fs.statSync(fullPath);
        SYNCED_MTIMES.set(fileName, stat.mtimeMs);

        if (!dbMap.has(fileName)) {
          try {
            const raw = fs.readFileSync(fullPath, 'utf-8');
            const parsed = JSON.parse(raw);
            await upsertStoreInDb(fileName, parsed, 'initial-seed');
            await syncNormalizedTablesForStore(fileName, parsed);
          } catch (seedErr) {
            console.warn(`Skipping non-JSON or unreadable store ${fileName}:`, seedErr);
          }
        }
      }

      for (const { storeKey, fullPath } of listRootDataStoreKeys()) {
        const stat = fs.statSync(fullPath);
        SYNCED_MTIMES.set(storeKey, stat.mtimeMs);

        if (!dbMap.has(storeKey)) {
          try {
            const raw = fs.readFileSync(fullPath, 'utf-8');
            const parsed = JSON.parse(raw);
            await upsertStoreInDb(storeKey, parsed, 'initial-seed');
          } catch (seedErr) {
            console.warn(`Skipping unreadable root data store ${storeKey}:`, seedErr);
          }
        }
      }

      hydrationCompleted = true;
    } catch (error) {
      console.error('Cloud SQL hydration error:', error);
    } finally {
      hydrationInFlight = null;
    }
  })();

  return hydrationInFlight;
}

export async function syncModifiedStoresToCloudSql(updatedBy?: string): Promise<void> {
  if (!isCloudSqlConfigured()) return;
  for (const fileName of listLocalStoreFiles()) {
    const fullPath = path.join(SERVER_DATA_DIR, fileName);
    try {
      const stat = fs.statSync(fullPath);
      const prevMtime = SYNCED_MTIMES.get(fileName) || 0;
      if (stat.mtimeMs > prevMtime) {
        const raw = fs.readFileSync(fullPath, 'utf-8');
        const parsed = JSON.parse(raw);
        await upsertStoreInDb(fileName, parsed, updatedBy || 'api-mutation');
        await syncNormalizedTablesForStore(fileName, parsed);
        SYNCED_MTIMES.set(fileName, stat.mtimeMs);
      }
    } catch (err) {
      console.error(`Failed syncing store ${fileName} to Cloud SQL:`, err);
    }
  }

  for (const { storeKey, fullPath } of listRootDataStoreKeys()) {
    try {
      const stat = fs.statSync(fullPath);
      const prevMtime = SYNCED_MTIMES.get(storeKey) || 0;
      if (stat.mtimeMs > prevMtime) {
        const raw = fs.readFileSync(fullPath, 'utf-8');
        const parsed = JSON.parse(raw);
        await upsertStoreInDb(storeKey, parsed, updatedBy || 'api-mutation');
        SYNCED_MTIMES.set(storeKey, stat.mtimeMs);
      }
    } catch (err) {
      console.error(`Failed syncing root data store ${storeKey} to Cloud SQL:`, err);
    }
  }
}

export const cloudSqlHydrationMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  ensureHydratedFromCloudSql()
    .then(() => {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        res.on('finish', () => {
          if (res.statusCode < 500) {
            const actor =
              (req.headers['x-user-email'] as string) ||
              (req.headers['x-user-name'] as string) ||
              'api-user';
            void syncModifiedStoresToCloudSql(actor);
          }
        });
      }
      next();
    })
    .catch((err) => {
      console.error('Cloud SQL middleware notice:', err);
      next();
    });
};

export async function exportAllStoresSnapshot(): Promise<Record<string, unknown>> {
  await ensureHydratedFromCloudSql();
  const snapshot: Record<string, unknown> = {};
  if (isCloudSqlConfigured()) {
    const dbStores = await getAllStoresFromDb();
    for (const row of dbStores) {
      snapshot[row.storeKey] = row.payload;
    }
    return snapshot;
  }

  for (const fileName of listLocalStoreFiles()) {
    try {
      const raw = fs.readFileSync(path.join(SERVER_DATA_DIR, fileName), 'utf-8');
      snapshot[fileName] = JSON.parse(raw);
    } catch {
      // skip malformed files
    }
  }
  for (const { storeKey, fullPath } of listRootDataStoreKeys()) {
    try {
      const raw = fs.readFileSync(fullPath, 'utf-8');
      snapshot[storeKey] = JSON.parse(raw);
    } catch {
      // skip malformed files
    }
  }
  return snapshot;
}

export function normalizeBackupExportToStores(backupPayload: any): Record<string, unknown> {
  if (!backupPayload || typeof backupPayload !== 'object') return {};
  if (backupPayload.stores && typeof backupPayload.stores === 'object' && !Array.isArray(backupPayload.stores)) {
    return backupPayload.stores as Record<string, unknown>;
  }

  const stores: Record<string, unknown> = {};
  const api = backupPayload.apiData || {};
  const ls = backupPayload.localStorageData || {};

  const reports =
    api['/api/reports/all']?.data?.reports ||
    api['/api/reports/export?format=json']?.data?.reports;
  if (Array.isArray(reports)) {
    stores['full_reports_ledger.json'] = reports;
  }

  const vouchers = api['/api/vouchers']?.data?.vouchers || ls.julitola_vouchers;
  if (Array.isArray(vouchers)) {
    stores['vouchers_store.json'] = vouchers.filter((v: any) => !v?.metadata?.fallback);
  }

  const tasks = api['/api/tasks']?.data?.tasks;
  if (Array.isArray(tasks)) {
    stores['task_assignments.json'] = tasks;
  }

  const staff = api['/api/staff']?.data?.staff || ls.julitola_staff;
  if (Array.isArray(staff)) {
    stores['staff_store.json'] = staff;
  }

  const studentsData = api['/api/database/students']?.data;
  if (studentsData && Array.isArray(studentsData.students)) {
    stores['student_records_persistent.json'] = {
      students: studentsData.students,
      movements: studentsData.movements || [],
      graduatedLogs: studentsData.graduatedLogs || [],
      lastUpdated: studentsData.lastUpdated || new Date().toISOString(),
    };
  }

  const reportCardsData = api['/api/academic/report-cards']?.data;
  if (reportCardsData && Array.isArray(reportCardsData.reportCards)) {
    stores['academic_reports_store.json'] = {
      reportCards: reportCardsData.reportCards,
      lastUpdated: reportCardsData.lastUpdated || new Date().toISOString(),
    };
  }

  const fleetLogs = api['/api/fleet/logs']?.data?.logs;
  if (Array.isArray(fleetLogs)) stores['fleet_logs.json'] = fleetLogs;

  const fuelProcurements = api['/api/fuel-procurements']?.data?.fuelProcurements;
  if (Array.isArray(fuelProcurements)) stores['fuel_procurement_store.json'] = fuelProcurements;

  const notifications = api['/api/notifications']?.data?.notifications;
  if (Array.isArray(notifications)) stores['notifications_store.json'] = notifications;

  const duties = api['/api/staff-duties']?.data?.duties;
  if (Array.isArray(duties)) stores['staff_duties_ledger.json'] = duties;

  const leaves = api['/api/staff-leave']?.data?.leaves;
  if (Array.isArray(leaves)) stores['staff_leave_ledger.json'] = leaves;

  const queries = api['/api/staff-queries']?.data?.queries;
  if (Array.isArray(queries)) stores['staff_queries_ledger.json'] = queries;

  const transcriptions = api['/api/transcribe/sessions']?.data?.data;
  if (Array.isArray(transcriptions)) stores['transcription_sessions.json'] = transcriptions;

  const healingBay = api['/api/healing-bay/data']?.data?.data;
  if (healingBay && typeof healingBay === 'object') stores['healing_bay_store.json'] = healingBay;

  const boardMeetings = api['/api/governance/board-meetings']?.data?.meetings || ls.julitola_board_meetings;
  if (Array.isArray(boardMeetings)) stores['data/board_meetings_store.json'] = boardMeetings;

  if (Array.isArray(ls.julitola_fuel_audit_logs)) {
    stores['fuel_audit_logs.json'] = ls.julitola_fuel_audit_logs;
  }

  return stores;
}

export async function mergeLiveBackupIntoCloudSql(
  rawPayload: Record<string, unknown>,
  actorEmail?: string
): Promise<{ mergedStores: string[]; totalRecords: number }> {
  await ensureHydratedFromCloudSql();
  fs.mkdirSync(SERVER_DATA_DIR, { recursive: true });
  fs.mkdirSync(ROOT_DATA_DIR, { recursive: true });

  const storesPayload = rawPayload.apiData || rawPayload.localStorageData
    ? normalizeBackupExportToStores(rawPayload)
    : rawPayload;

  const mergedStores: string[] = [];
  let totalRecords = 0;

  for (const [rawKey, incoming] of Object.entries(storesPayload)) {
    const isRootData = rawKey.startsWith('data/');
    const baseName = path.basename(rawKey).endsWith('.json')
      ? path.basename(rawKey)
      : `${path.basename(rawKey)}.json`;
    const storeKey = isRootData ? `data/${baseName}` : baseName;
    const filePath = isRootData
      ? path.join(ROOT_DATA_DIR, baseName)
      : path.join(SERVER_DATA_DIR, baseName);

    let nextValue: unknown = incoming;

    if (Array.isArray(incoming)) {
      let existingArr: any[] = [];
      if (fs.existsSync(filePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          if (Array.isArray(parsed)) existingArr = parsed;
        } catch {
          existingArr = [];
        }
      }

      const byKey = new Map<string, any>();
      const getId = (item: any, idx: number) =>
        String(
          item?.id ||
            item?._id ||
            item?.admissionNo ||
            item?.staffId ||
            item?.code ||
            item?.email ||
            `idx-${idx}`
        );

      existingArr.forEach((item, idx) => byKey.set(getId(item, idx), item));
      incoming.forEach((item, idx) => byKey.set(getId(item, idx), item));

      const merged = Array.from(byKey.values());
      nextValue = merged;
      totalRecords += merged.length;
    } else if (incoming && typeof incoming === 'object') {
      let existingObj: Record<string, any> = {};
      if (fs.existsSync(filePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            existingObj = parsed;
          }
        } catch {
          existingObj = {};
        }
      }
      const merged: Record<string, any> = { ...existingObj };
      for (const [subKey, subVal] of Object.entries(incoming as Record<string, any>)) {
        if (Array.isArray(subVal) && Array.isArray(existingObj[subKey])) {
          const byId = new Map<string, any>();
          existingObj[subKey].forEach((x: any, idx: number) =>
            byId.set(String(x?.id || x?.admissionNo || x?.staffId || x?.code || `idx-${idx}`), x)
          );
          subVal.forEach((x: any, idx: number) =>
            byId.set(String(x?.id || x?.admissionNo || x?.staffId || x?.code || `idx-${idx}`), x)
          );
          merged[subKey] = Array.from(byId.values());
          totalRecords += merged[subKey].length;
        } else {
          merged[subKey] = subVal;
        }
      }
      nextValue = merged;
      if (totalRecords === 0) {
        totalRecords += Object.keys(merged).length;
      }
    }

    fs.writeFileSync(filePath, JSON.stringify(nextValue, null, 2), 'utf-8');
    const stat = fs.statSync(filePath);
    SYNCED_MTIMES.set(storeKey, stat.mtimeMs);

    if (isCloudSqlConfigured()) {
      await upsertStoreInDb(storeKey, nextValue, actorEmail || 'backup-merge');
      if (!isRootData) {
        await syncNormalizedTablesForStore(storeKey, nextValue);
      }
    }
    mergedStores.push(storeKey);
  }

  return { mergedStores, totalRecords };
}
