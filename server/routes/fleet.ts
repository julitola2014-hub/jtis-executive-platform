import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import {
  FleetLogModel,
  readFleetLogsFromDisk,
  writeFleetLogsToDisk,
  IFleetLog,
  FleetLogType,
  FleetLogStatus,
} from '../models/FleetLog';
import { restrictToAdminAndED } from '../middleware/deleteGuard';
import { extractAuthSession } from '../middleware/auth';
import { pushOperationalNotification } from './notifications';

const router = express.Router();

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[Fleet Router] Broadcast mutation notice:', err);
  }
}

/**
 * GET /api/fleet/logs
 * Retrieves all logistics and fleet entries
 */
router.get('/logs', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let logs: any[] = [];
    if (mongoose.connection.readyState === 1) {
      try {
        logs = await FleetLogModel.find({}).sort({ timestamp: -1 });
      } catch (dbErr) {
        console.warn('[Fleet Router] Mongoose query failed, using disk fallback:', dbErr);
      }
    }

    if (logs.length === 0) {
      logs = readFleetLogsFromDisk();
    }

    const { type, status } = req.query;
    if (type && typeof type === 'string') {
      logs = logs.filter((l) => l.logType === type);
    }
    if (status && typeof status === 'string') {
      logs = logs.filter((l) => (l.status || '').toUpperCase() === status.toUpperCase());
    }

    res.status(200).json({
      success: true,
      totalCount: logs.length,
      logs,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/fleet/logs/:id
 * Retrieves a single fleet log
 */
router.get('/logs/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    let log: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        log = await FleetLogModel.findById(id);
      } catch {}
    }

    if (!log) {
      const diskLogs = readFleetLogsFromDisk();
      log = diskLogs.find((l) => String(l.id) === id || String(l._id) === id);
    }

    if (!log) {
      res.status(404).json({ success: false, error: 'Fleet log entry not found.' });
      return;
    }

    res.status(200).json({ success: true, log });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/fleet/logs
 * Creates a new fleet log (Fuel requisition, maintenance, or trip record).
 * Validates required fields: vehicleAssetCode, driverName, logType, costIncurred, justification.
 */
router.post('/logs', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const session = extractAuthSession(req);
    const {
      vehicleAssetCode,
      driverName,
      operatorRole = 'Fleet Operator',
      logType,
      costIncurred = 0,
      justification,
      timestamp = new Date(),
      status = 'PENDING',
    } = req.body;

    if (!vehicleAssetCode || !driverName || !logType || !justification) {
      res.status(400).json({
        success: false,
        error: 'Missing required fleet fields: vehicleAssetCode, driverName, logType, and justification are mandatory.',
      });
      return;
    }

    const validTypes: FleetLogType[] = ['FUEL_REQUISITION', 'MAINTENANCE_LOG', 'TRIP_RECORD'];
    if (!validTypes.includes(logType)) {
      res.status(400).json({
        success: false,
        error: `Invalid logType '${logType}'. Must be one of: ${validTypes.join(', ')}`,
      });
      return;
    }

    const validStatuses: FleetLogStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(', ')}`,
      });
      return;
    }

    const now = new Date(timestamp || Date.now());
    const id = `flt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const newEntry = {
      id,
      _id: id,
      vehicleAssetCode: String(vehicleAssetCode).trim().toUpperCase(),
      driverName: String(driverName).trim(),
      operatorRole: String(operatorRole).trim() || 'Fleet Operator',
      logType,
      costIncurred: Number(costIncurred) || 0,
      justification: String(justification).trim(),
      timestamp: now.toISOString(),
      status: (status || 'PENDING') as FleetLogStatus,
      executiveFeedbackNotes: '',
      submittedBy: session.name,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    // Save to Mongoose if connected
    if (mongoose.connection.readyState === 1) {
      try {
        await FleetLogModel.create({
          vehicleAssetCode: newEntry.vehicleAssetCode,
          driverName: newEntry.driverName,
          operatorRole: newEntry.operatorRole,
          logType: newEntry.logType,
          costIncurred: newEntry.costIncurred,
          justification: newEntry.justification,
          timestamp: now,
          status: newEntry.status,
          executiveFeedbackNotes: '',
        });
      } catch (dbErr) {
        console.warn('[Fleet Router] Mongoose creation failed, falling back to disk:', dbErr);
      }
    }

    // Save to persistent disk store
    const diskLogs = readFleetLogsFromDisk();
    diskLogs.unshift(newEntry);
    writeFleetLogsToDisk(diskLogs);

    notifyMutation('FLEET_LOG_CREATED', newEntry);

    pushOperationalNotification({
      dedupKey: `fleet:${newEntry.id}`,
      title: `Fleet ${String(logType).replace(/_/g, ' ')}: ${newEntry.vehicleAssetCode}`,
      message: `${newEntry.driverName} logged ${String(logType).toLowerCase().replace(/_/g, ' ')}${newEntry.costIncurred > 0 ? ` (₦${newEntry.costIncurred.toLocaleString()})` : ''}. ${newEntry.justification.slice(0, 120)}`,
      type: 'fleet_log',
      priority: newEntry.status === 'PENDING' ? 'HIGH' : 'MEDIUM',
      targetId: newEntry.id,
      targetType: 'fleet',
      ownerRole: 'ALL',
      actorName: newEntry.driverName,
      department: 'Transport & Fleet Logistics',
      metricName: `Fleet Log ${newEntry.id}`,
      targetDate: now.toISOString().split('T')[0],
    });

    res.status(201).json({
      success: true,
      message: 'Fleet operational record successfully committed.',
      log: newEntry,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT & PATCH /api/fleet/logs/:id
 * Administrative override & mutation controller: Exclusively restricted to Admin and Executive Director tiers.
 */
router.put('/logs/:id', restrictToAdminAndED, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const session = extractAuthSession(req);
    const updates = req.body;

    let updatedLog: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        updatedLog = await FleetLogModel.findByIdAndUpdate(
          id,
          {
            $set: {
              ...updates,
              updatedAt: new Date(),
            },
          },
          { new: true }
        );
      } catch (err) {
        console.warn('[Fleet Router] Mongoose update error:', err);
      }
    }

    const diskLogs = readFleetLogsFromDisk();
    const idx = diskLogs.findIndex((l) => String(l.id) === id || String(l._id) === id);
    if (idx !== -1) {
      diskLogs[idx] = {
        ...diskLogs[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
        modifiedBy: session.name,
      };
      writeFleetLogsToDisk(diskLogs);
      if (!updatedLog) {
        updatedLog = diskLogs[idx];
      }
    }

    if (!updatedLog) {
      res.status(404).json({ success: false, error: 'Fleet record not found for update.' });
      return;
    }

    notifyMutation('FLEET_LOG_MUTATED', { id, modifiedBy: session.name });

    pushOperationalNotification({
      title: `Fleet Log Updated: ${updatedLog.vehicleAssetCode || id} (${updatedLog.status || 'UPDATED'})`,
      message: `${session.name} updated fleet log for ${updatedLog.driverName || 'Fleet Operator'}.`,
      type: 'fleet_log',
      priority: 'LOW',
      targetId: String(updatedLog.id || id),
      targetType: 'fleet',
      ownerRole: 'ALL',
      actorName: session.name,
      department: 'Transport & Fleet Logistics',
      metricName: `Fleet Update ${id} ${updatedLog.status || ''}`,
      targetDate: new Date().toISOString().split('T')[0],
    });

    res.status(200).json({
      success: true,
      message: 'Fleet record administratively updated.',
      log: updatedLog,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/logs/:id/status', restrictToAdminAndED, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const session = extractAuthSession(req);
    const { status, executiveFeedbackNotes } = req.body;

    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      res.status(400).json({ success: false, error: 'Invalid status. Must be PENDING, APPROVED, or REJECTED.' });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      try {
        await FleetLogModel.findByIdAndUpdate(id, {
          $set: {
            status,
            executiveFeedbackNotes: executiveFeedbackNotes || '',
            approvedBy: session.name,
            approvedAt: new Date(),
          },
        });
      } catch {}
    }

    const diskLogs = readFleetLogsFromDisk();
    const idx = diskLogs.findIndex((l) => String(l.id) === id || String(l._id) === id);
    if (idx !== -1) {
      diskLogs[idx].status = status;
      diskLogs[idx].executiveFeedbackNotes = executiveFeedbackNotes || '';
      diskLogs[idx].approvedBy = session.name;
      diskLogs[idx].approvedAt = new Date().toISOString();
      writeFleetLogsToDisk(diskLogs);
    }

    notifyMutation('FLEET_LOG_STATUS_UPDATED', { id, status, approvedBy: session.name });

    res.status(200).json({
      success: true,
      message: `Fleet log status successfully marked as ${status}.`,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/fleet/logs/:id
 * Destructive deletion controller: Strictly restricted to Admin and Executive Director only.
 * Fleet operators or assistants attempting deletion are blocked with 403 Forbidden.
 */
router.delete('/logs/:id', restrictToAdminAndED, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const session = extractAuthSession(req);

    let deletedFromDb = false;
    if (mongoose.connection.readyState === 1) {
      try {
        const res = await FleetLogModel.findByIdAndDelete(id);
        if (res) deletedFromDb = true;
      } catch {}
    }

    const diskLogs = readFleetLogsFromDisk();
    const initialLen = diskLogs.length;
    const remaining = diskLogs.filter((l) => String(l.id) !== id && String(l._id) !== id);
    const deletedFromDisk = remaining.length < initialLen;

    if (deletedFromDisk) {
      writeFleetLogsToDisk(remaining);
    }

    if (!deletedFromDb && !deletedFromDisk) {
      res.status(404).json({ success: false, error: 'Fleet log not found.' });
      return;
    }

    notifyMutation('FLEET_LOG_DELETED', { id, deletedBy: session.name });

    res.status(200).json({
      success: true,
      message: `Fleet log ${id} has been permanently expunged by authorized leadership (${session.role}).`,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
