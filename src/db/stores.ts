import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  accountabilityIssues,
  budgetVouchers,
  institutionalStores,
  schoolReports,
} from './schema.ts';

export interface StoreRow {
  storeKey: string;
  payload: unknown;
  recordCount: number;
  updatedBy: string | null;
  updatedAt: Date | null;
}

export async function getAllStoresFromDb(): Promise<StoreRow[]> {
  try {
    return await db.select().from(institutionalStores);
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getStoreFromDb(storeKey: string): Promise<StoreRow | null> {
  try {
    const rows = await db
      .select()
      .from(institutionalStores)
      .where(eq(institutionalStores.storeKey, storeKey));
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertStoreInDb(
  storeKey: string,
  payload: unknown,
  updatedBy?: string
): Promise<void> {
  try {
    const recordCount = Array.isArray(payload)
      ? payload.length
      : payload && typeof payload === 'object'
      ? Object.keys(payload as Record<string, unknown>).length
      : 0;

    await db
      .insert(institutionalStores)
      .values({
        storeKey,
        payload,
        recordCount,
        updatedBy: updatedBy || 'system',
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: institutionalStores.storeKey,
        set: {
          payload,
          recordCount,
          updatedBy: updatedBy || 'system',
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function syncReportsToSql(items: any[], reportType: string): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;
  try {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const reportId = String(item.id || item._id || item.code || '');
      if (!reportId) continue;

      const department = String(item.department || item.departmentName || 'General');
      const submittedBy = String(item.hodName || item.submittedBy || item.teacherName || 'Staff');
      const status = String(item.status || 'Submitted');
      const rawDate = item.date || item.submissionDate || item.createdAt || new Date().toISOString();
      const reportDate = String(rawDate).slice(0, 10);

      await db
        .insert(schoolReports)
        .values({
          reportId,
          reportType,
          department,
          submittedBy,
          status,
          reportDate,
          payload: item,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schoolReports.reportId,
          set: {
            reportType,
            department,
            submittedBy,
            status,
            reportDate,
            payload: item,
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function syncVouchersToSql(items: any[]): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;
  try {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const voucherId = String(item.id || item._id || item.code || '');
      if (!voucherId) continue;
      const numericAmount = Number(item.amount ?? item.estimatedCost ?? 0);
      const safeAmount = Number.isFinite(numericAmount) ? numericAmount.toFixed(2) : '0.00';

      await db
        .insert(budgetVouchers)
        .values({
          voucherId,
          code: String(item.code || voucherId),
          department: String(item.department || 'General'),
          submittedBy: String(item.submittedBy || item.requestedBy || 'Staff'),
          amount: safeAmount,
          status: String(item.status || 'PENDING'),
          payload: item,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: budgetVouchers.voucherId,
          set: {
            code: String(item.code || voucherId),
            department: String(item.department || 'General'),
            submittedBy: String(item.submittedBy || item.requestedBy || 'Staff'),
            amount: safeAmount,
            status: String(item.status || 'PENDING'),
            payload: item,
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function syncIssuesToSql(items: any[]): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;
  try {
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const issueId = String(item.id || item._id || item.code || '');
      if (!issueId) continue;

      await db
        .insert(accountabilityIssues)
        .values({
          issueId,
          code: String(item.code || issueId),
          department: String(item.department || 'General'),
          priority: String(item.priority || 'Medium'),
          status: String(item.status || 'Open'),
          payload: item,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: accountabilityIssues.issueId,
          set: {
            code: String(item.code || issueId),
            department: String(item.department || 'General'),
            priority: String(item.priority || 'Medium'),
            status: String(item.status || 'Open'),
            payload: item,
            updatedAt: new Date(),
          },
        });
    }
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
