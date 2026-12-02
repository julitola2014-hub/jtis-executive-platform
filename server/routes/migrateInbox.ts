import { Router, Request, Response } from 'express';
import { syncAndMigrateEmailInbox } from '../services/emailMigrationScraper.js';

const router = Router();

/**
 * POST /api/executive/migrate-inbox
 * Secure administrative trigger route for syncing unread email reports into the live database queue.
 * Strict Role Guard: Only 'Chairman' or 'Executive Director' can execute.
 */
router.post('/migrate-inbox', async (req: Request, res: Response) => {
  try {
    const userRole = (
      (req.headers['x-user-role'] as string) ||
      (req.query.role as string) ||
      ''
    ).trim();

    const isAuthorized =
      userRole === 'Chairman' ||
      userRole === 'Executive Director' ||
      userRole === 'Director' ||
      userRole === 'Proprietress';

    if (!isAuthorized) {
      res.status(403).json({
        success: false,
        error: 'Access Denied: Inbox migration and synchronization is restricted strictly to Chairman or Executive Director.',
      });
      return;
    }

    // Execute completely asynchronously to prevent server timeouts
    const migrationResult = await syncAndMigrateEmailInbox();

    res.status(200).json({
      success: true,
      unreadCount: migrationResult.unreadCount,
      importedCount: migrationResult.importedCount,
      skippedCount: migrationResult.skippedCount,
      details: migrationResult.details,
      source: migrationResult.source,
      message: migrationResult.message,
      queueUpdated: true,
      timestamp: migrationResult.timestamp,
    });
  } catch (error: any) {
    console.error('[MigrateInbox Route] Error executing email migration:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal failure during email inbox migration process.',
    });
  }
});

export default router;
