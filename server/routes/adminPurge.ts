import express, { Request, Response } from 'express';
import { extractAuthSession } from '../middleware/auth.js';
import { MedicalRecordModel } from '../models/operationalModels.js';
import { restrictToAdminAndED } from '../middleware/deleteGuard.js';

const router = express.Router();

/**
 * Validates that user role is strictly 'Chairman' or 'Executive Director'
 */
export function isStrictExecutiveOverseer(role?: string): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().trim();
  return (
    normalized === 'chairman' ||
    normalized === 'executive director' ||
    normalized === 'board chairman' ||
    normalized === 'executive director (ed)'
  );
}

/**
 * Controller to purge fake or test healing bay records, or execute complete fresh start
 */
export async function purgeHealingBayRecordsController(req: Request, res: Response): Promise<Response> {
  try {
    // 1. Restricted Access Module: Strictly Chairman or Executive Director
    const authSession = extractAuthSession(req);
    const userRole = authSession.role;

    if (!isStrictExecutiveOverseer(userRole)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Global administrative authorization strictly required. Only Chairman or Executive Director can execute database purges.',
        userRole,
      });
    }

    // 2. Targeted Collection Clearing
    // Mode selection: either clean function await MedicalRecordModel.deleteMany({}) for fresh start
    // or targeted query matching isTestData: true / studentName regex: /test|dummy|fake/i
    const mode = (req.body?.mode || req.query?.mode || 'targeted') as 'targeted' | 'all';
    let queryResult;

    if (mode === 'all') {
      // Clear legacy archive array completely for a fresh start
      queryResult = await MedicalRecordModel.deleteMany({});
    } else {
      // Targeted deletion query matching test records and dummy regex
      queryResult = await MedicalRecordModel.deleteMany({
        isTestData: true,
        studentName: { $regex: /test|dummy|fake|sample/i },
      });
    }

    // 3. Transaction Safety & Confirmation Payload
    return res.status(200).json({
      success: true,
      message: `Database purge executed successfully. ${queryResult.deletedCount} healing bay records permanently wiped from institutional infrastructure.`,
      permanentlyWipedCount: queryResult.deletedCount,
      deletedCount: queryResult.deletedCount,
      details: queryResult.details,
      mode,
      authorizedBy: {
        name: authSession.name,
        role: authSession.role,
        userId: authSession.userId,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[Admin Purge] Exception during healing bay database purge:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Internal error encountered while executing administrative database purge.',
      timestamp: new Date().toISOString(),
    });
  }
}

// Route definitions for admin purge
router.post('/purge/healing-bay', restrictToAdminAndED, purgeHealingBayRecordsController);
router.delete('/purge/healing-bay', restrictToAdminAndED, purgeHealingBayRecordsController);
router.post('/healing-bay', restrictToAdminAndED, purgeHealingBayRecordsController);
router.delete('/healing-bay', restrictToAdminAndED, purgeHealingBayRecordsController);

export default router;
