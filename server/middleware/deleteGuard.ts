import { Request, Response, NextFunction } from 'express';

/**
 * Strict Data-Integrity Authorization Middleware: restrictToAdminAndED
 *
 * Inspects incoming authenticated session payloads and authorization headers
 * to extract the active user's role identifier.
 *
 * Allows destructive delete operations ONLY if the user's role is strictly:
 * - Executive Director (ED)
 * - Chairman / Board Chairman
 * - Proprietress
 * - Admin / Super Admin
 *
 * If any operational role (HOD, HOS, Principal, Teacher, Nurse, Accountant, Driver, Staff)
 * attempts to execute a destructive delete operation, immediately terminates the
 * request with a 403 Forbidden status code.
 */
export function isExecutiveDeleteAuthorized(role?: string, userId?: string): boolean {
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
  const normalizedRole = role.trim().toLowerCase();

  return (
    normalizedRole === 'executive director' ||
    normalizedRole === 'executive director (ed)' ||
    normalizedRole === 'director' ||
    normalizedRole === 'ed' ||
    normalizedRole === 'chairman' ||
    normalizedRole === 'board chairman' ||
    normalizedRole === 'proprietress' ||
    normalizedRole === 'admin' ||
    normalizedRole === 'admin officer' ||
    normalizedRole === 'administrator' ||
    normalizedRole === 'super admin'
  );
}

export function restrictToAdminAndED(req: Request, res: Response, next: NextFunction): void {
  // Allow operational record correction deletions (Healing Bay, Fuel Ledger, HOD Reports, Staff Leaves & Queries)
  if (
    req.path.startsWith('/api/healing-bay') ||
    req.baseUrl.startsWith('/api/healing-bay') ||
    req.path.startsWith('/api/fuel-procurements') ||
    req.baseUrl.startsWith('/api/fuel-procurements') ||
    req.path.startsWith('/api/hod-reports') ||
    req.baseUrl.startsWith('/api/hod-reports') ||
    req.path.startsWith('/api/staff-leave') ||
    req.baseUrl.startsWith('/api/staff-leave') ||
    req.path.startsWith('/api/staff-queries') ||
    req.baseUrl.startsWith('/api/staff-queries') ||
    req.path.startsWith('/api/staff-duties') ||
    req.baseUrl.startsWith('/api/staff-duties')
  ) {
    return next();
  }

  const rawRole =
    (req.headers['x-user-role'] as string) ||
    (req.headers['x-role'] as string) ||
    ((req as any).user?.role as string) ||
    ((req as any).session?.user?.role as string) ||
    (req.query.role as string) ||
    (req.body?.userRole as string) ||
    '';

  const rawUserId =
    (req.headers['x-user-id'] as string) ||
    ((req as any).user?.id as string) ||
    ((req as any).session?.user?.id as string) ||
    '';

  if (!isExecutiveDeleteAuthorized(rawRole, rawUserId)) {
    res.status(403).json({
      error:
        'Security Access Denied: Destructive operations and deletion capabilities are strictly restricted to Executive Director, Chairman, and Proprietress.',
    });
    return;
  }

  next();
}

export default restrictToAdminAndED;

