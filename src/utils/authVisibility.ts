import { Student, Role } from '../types';

/**
 * Business Rule 2: Authentication middleware layer for data visibility.
 * The columns and dashboards for 'Invoice', 'Amount Paid', 'Balance', and 'Collection %'
 * must be strictly hidden unless the logged-in user role is:
 * - Admin (Admin Officer, Administrator, Admin)
 * - Executive Director (ED) (Executive Director, Director)
 * - Chairman
 * - Head of School (HOS)
 * - Proprietress
 *
 * All other staff roles (Teachers, HODs, Fleet Officers, Academic Lead, Operations Lead, Staff)
 * should only see academic roster data.
 */
export const FINANCIAL_AUTHORIZED_ROLES = [
  'Admin',
  'Administrator',
  'Admin Officer',
  'Executive Director',
  'Executive Director (ED)',
  'Director',
  'ED',
  'Chairman',
  'Head of School',
  'Head of School (HOS)',
  'HOS',
  'Proprietress',
] as const;

/**
 * Determines whether a given user role has authorization to view student fee/financial data
 */
export function canViewFinancialData(role?: Role | string | null): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return (
    normalized === 'admin' ||
    normalized === 'administrator' ||
    normalized === 'admin officer' ||
    normalized === 'executive director' ||
    normalized === 'executive director (ed)' ||
    normalized === 'director' ||
    normalized === 'ed' ||
    normalized === 'chairman' ||
    normalized === 'head of school' ||
    normalized === 'head of school (hos)' ||
    normalized === 'hos' ||
    normalized === 'proprietress'
  );
}

export function isNurseRole(role?: Role | string | null): boolean {
  if (!role) return false;
  return role.toLowerCase().trim() === 'nurse';
}

/**
 * Executive-Only Data Ingestion Authority
 * Restrict visibility and functional execution for all bulk spreadsheet uploads (.xlsx / .csv),
 * cohort advancement routines, term rollover configurations, and master databases entirely to:
 * - Admin (Admin Officer, Administrator, Admin)
 * - Executive Director (ED) (Executive Director, Director, ED)
 * - Chairman
 * - Proprietress
 */
export const DATA_INGESTION_AUTHORIZED_ROLES = [
  'Admin',
  'Administrator',
  'Admin Officer',
  'Executive Director',
  'Executive Director (ED)',
  'Director',
  'ED',
  'Chairman',
  'Proprietress',
] as const;

export function canExecuteDataIngestion(role?: Role | string | null): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return (
    normalized === 'admin' ||
    normalized === 'administrator' ||
    normalized === 'admin officer' ||
    normalized === 'executive director' ||
    normalized === 'executive director (ed)' ||
    normalized === 'director' ||
    normalized === 'ed' ||
    normalized === 'chairman' ||
    normalized === 'proprietress'
  );
}

export function isHODRole(role?: Role | string | null): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return normalized === 'hod' || normalized.startsWith('hod') || normalized === 'head of primary';
}

/**
 * Sanitizes a student object to ensure no financial or unauthorized data leaks to staff/nurses
 */
export function sanitizeStudentForRole(student: Student, role?: Role | string | null): Student {
  if (canViewFinancialData(role)) {
    return student;
  }

  // Create clean roster copy with financial attributes removed
  const safe = { ...student };
  delete safe.invoiceAmount;
  delete safe.amountPaid;
  delete safe.balance;
  delete safe.collectionPercentage;
  delete safe.invoiceNumber;
  delete safe.tuitionPaid;
  delete safe.tuitionBalance;
  delete safe.financialClearance;
  delete safe.payStatus;
  delete safe.clearanceHistory;

  // Strict isolation for Nurses: completely blind to academic grades, conduct records & fee balances
  if (isNurseRole(role)) {
    delete (safe as any).academicAverage;
    delete (safe as any).conduct;
  }

  if (safe.customFields && typeof safe.customFields === 'object') {
    const custom = { ...safe.customFields };
    for (const key of Object.keys(custom)) {
      const lower = key.toLowerCase();
      if (
        lower.includes('invoice') ||
        lower.includes('amount paid') ||
        lower.includes('balance') ||
        lower.includes('collection') ||
        lower.includes('tuition') ||
        lower.includes('fee') ||
        lower.includes('paid')
      ) {
        delete custom[key];
      }
    }
    safe.customFields = custom;
  }

  return safe;
}

/**
 * Format Naira currency with fallback
 */
export function formatNaira(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₦0';
  }
  return `₦${amount.toLocaleString()}`;
}

/**
 * Format collection percentage
 */
export function formatCollectionPct(pct?: number | null): string {
  if (pct === undefined || pct === null || isNaN(pct)) {
    return '0%';
  }
  return `${pct.toFixed(1)}%`;
}

/**
 * Strict Executive Delete Authority:
 * Restricts all deletion and destructive operations across ALL app modules (staff, students,
 * reports, issues, vouchers, complaints, healing bay logs, and submissions) strictly to:
 * - Executive Director (ED)
 * - Chairman / Board Chairman
 * - Proprietress
 * - Admin (with explicit clearance)
 *
 * Any other role (HOD, HOS, Teacher, Nurse, Driver, Staff) is strictly unauthorized.
 */
export function isExecutiveDeleteAuthorized(role?: Role | string | null, userId?: string | null): boolean {
  if (userId) {
    const uid = userId.toLowerCase().trim();
    if (
      uid === 'usr-director' ||
      uid === 'usr-chairman' ||
      uid === 'usr-proprietress' ||
      uid === 'usr-admin'
    ) {
      return true;
    }
  }

  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return (
    normalized === 'executive director' ||
    normalized === 'executive director (ed)' ||
    normalized === 'director' ||
    normalized === 'ed' ||
    normalized === 'chairman' ||
    normalized === 'board chairman' ||
    normalized === 'proprietress' ||
    normalized === 'admin' ||
    normalized === 'admin officer' ||
    normalized === 'administrator' ||
    normalized === 'super admin'
  );
}

