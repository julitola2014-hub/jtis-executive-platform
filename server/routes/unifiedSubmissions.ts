import { Router, Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ContinuousImprovementModel, VoucherRequisitionModel } from '../models/ContinuousImprovement';
import {
  FleetLogModel,
  readFleetLogsFromDisk,
  writeFleetLogsToDisk,
} from '../models/FleetLog';
import { restrictToAdminAndED } from '../middleware/deleteGuard';

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

const IMPROVEMENTS_FILE = path.join(DATA_DIR, 'continuous_improvements_store.json');
const VOUCHERS_FILE = path.join(DATA_DIR, 'vouchers_store.json');
const FLEET_LOGS_FILE = path.join(DATA_DIR, 'fleet_logs.json');

function notifyMutation(type: string, payload: any = {}): void {
  try {
    if (typeof (globalThis as any).__broadcastDatabaseMutation === 'function') {
      (globalThis as any).__broadcastDatabaseMutation(type, payload);
    }
  } catch (err) {
    console.warn('[UnifiedSubmissions] Mutation broadcast notice:', err);
  }
}

function readJsonFile<T = any>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const content = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn(`[UnifiedSubmissions] Failed to read ${filePath}:`, err);
    return [];
  }
}

function writeJsonFile(filePath: string, data: any): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`[UnifiedSubmissions] Failed to write to ${filePath}:`, err);
  }
}

/**
 * Normalizes priority to 'NORMAL' | 'HIGH' | 'URGENT'
 */
function normalizePriority(val?: string): 'NORMAL' | 'HIGH' | 'URGENT' {
  if (!val) return 'NORMAL';
  const upper = String(val).toUpperCase();
  if (upper.includes('URG') || upper.includes('CRIT')) return 'URGENT';
  if (upper.includes('HIGH')) return 'HIGH';
  return 'NORMAL';
}

/**
 * GET /api/executive/fleet-logs
 * Dedicated endpoint to retrieve raw and active fleet logistics records
 */
router.get('/fleet-logs', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let logs: any[] = [];
    if (mongoose.connection.readyState === 1) {
      try {
        logs = await FleetLogModel.find({}).sort({ timestamp: -1 });
      } catch (dbErr) {
        console.warn('[UnifiedSubmissions] FleetLogModel find error, falling back to disk:', dbErr);
      }
    }
    if (logs.length === 0) {
      logs = readFleetLogsFromDisk();
    }
    res.status(200).json({
      success: true,
      count: logs.length,
      fleetLogs: logs,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/executive/all-submissions
 * Pulls all incoming institutional items chronologically into a single executive dashboard queue,
 * explicitly normalizing FUEL_REQUISITION and MAINTENANCE_LOG into actionable gold transaction cards.
 */
router.get('/all-submissions', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userRole = (req.headers['x-user-role'] as string) || (req.query.role as string) || 'Executive Director';
    const isAuthorized = [
      'Chairman',
      'Executive Director',
      'Director',
      'Proprietress',
      'Admin',
      'Admin Officer',
      'Head of School',
      'Principal',
    ].some((r) => userRole.toLowerCase().includes(r.toLowerCase()));

    if (!isAuthorized) {
      res.status(403).json({ error: 'Access Denied: Open governance feeds are restricted to top-level overseers.' });
      return;
    }

    let normalizedImprovements: any[] = [];
    let normalizedVouchers: any[] = [];
    let normalizedFleet: any[] = [];

    // 1. If MongoDB is connected and ready, query Mongoose models
    if (mongoose.connection.readyState === 1) {
      try {
        const [rawImprovements, rawVouchers, rawFleet] = await Promise.all([
          ContinuousImprovementModel.find({}).sort({ timestamp: -1 }),
          VoucherRequisitionModel.find({}).populate('parentFormId'),
          FleetLogModel.find({
            logType: { $in: ['FUEL_REQUISITION', 'MAINTENANCE_LOG'] },
          }).sort({ timestamp: -1 }),
        ]);

        normalizedImprovements = rawImprovements.map((item) => ({
          id: String(item._id),
          formType: 'Continuous Improvement',
          submittedBy: item.submittedBy,
          contactEmail: item.contactEmail,
          department: item.department,
          timestamp: item.timestamp,
          priorityLevel: normalizePriority(item.priorityLevel),
          status: item.status || 'PENDING',
          contentSummary: item.category,
          metadata: {
            urgency: item.urgency,
            executiveFeedbackNotes: '',
          },
        }));

        normalizedVouchers = rawVouchers.map((voucher) => {
          const parent = voucher.parentFormId as any;
          return {
            id: String(voucher._id),
            formType: 'Voucher Requisition',
            submittedBy: parent?.submittedBy || 'Unknown Staff',
            contactEmail: parent?.contactEmail || 'N/A',
            department: parent?.department || 'General',
            timestamp: parent?.timestamp || new Date(),
            priorityLevel: normalizePriority(parent?.priorityLevel),
            status: parent?.status || 'PENDING',
            contentSummary: voucher.item,
            metadata: {
              voucherCode: voucher.voucherCode,
              amount: voucher.amount,
              justification: voucher.justification,
              tieredApprovalGate: voucher.tieredApprovalGate,
              executiveFeedbackNotes: voucher.executiveFeedbackNotes,
            },
          };
        });

        normalizedFleet = rawFleet.map((fleet) => {
          const cost = Number(fleet.costIncurred) || 0;
          const typeLabel =
            fleet.logType === 'FUEL_REQUISITION'
              ? 'Fuel Requisition'
              : 'Maintenance Log';
          return {
            id: String(fleet._id),
            formType: 'Voucher Requisition',
            submittedBy: `${fleet.driverName} (${fleet.operatorRole || 'Fleet Operator'})`,
            contactEmail: 'fleet@julitola.edu.ng',
            department: 'Transport & Fleet Logistics',
            timestamp: fleet.timestamp || new Date(),
            priorityLevel: cost > 100000 ? 'HIGH' : 'NORMAL',
            status: fleet.status || 'PENDING',
            contentSummary: `[${typeLabel}] Vehicle ${fleet.vehicleAssetCode}: ${fleet.justification}`,
            metadata: {
              voucherCode: `FLT-${fleet.vehicleAssetCode}-${String(fleet._id).slice(-4).toUpperCase()}`,
              amount: cost,
              justification: `Vehicle: ${fleet.vehicleAssetCode} | Operator: ${fleet.driverName} | Justification: ${fleet.justification}`,
              tieredApprovalGate:
                cost > 500000
                  ? 'Board Dual Co-Approval (> ₦500k)'
                  : 'Executive Director Single Sign-Off (≤ ₦500k)',
              executiveFeedbackNotes: fleet.executiveFeedbackNotes || '',
              vehicleAssetCode: fleet.vehicleAssetCode,
              driverName: fleet.driverName,
              operatorRole: fleet.operatorRole,
              logType: fleet.logType,
              isFleetLog: true,
              urgency: cost > 100000 ? 'High' : 'Normal',
            },
          };
        });
      } catch (dbErr) {
        console.warn('[UnifiedSubmissions] Mongoose query failed, using persistent disk fallback:', dbErr);
      }
    }

    // 2. Disk-based store fallback (or supplementation)
    if (normalizedImprovements.length === 0 && normalizedVouchers.length === 0) {
      const diskImprovements = readJsonFile(IMPROVEMENTS_FILE);
      const diskVouchers = readJsonFile(VOUCHERS_FILE);

      normalizedImprovements = diskImprovements.map((imp: any) => ({
        id: String(imp.id || imp._id),
        formType: 'Continuous Improvement',
        submittedBy: imp.submittedBy || 'Staff Member',
        contactEmail: imp.contactEmail || 'staff@julitola.edu.ng',
        department: imp.department || 'Operations',
        timestamp: imp.timestamp || imp.createdAt || new Date().toISOString(),
        priorityLevel: normalizePriority(imp.priorityLevel || imp.priority),
        status: (imp.status || 'PENDING').toUpperCase(),
        contentSummary: imp.category || imp.title || 'Continuous Improvement Initiative',
        metadata: {
          urgency: imp.urgency || imp.priority || 'Normal',
          executiveFeedbackNotes: imp.executiveFeedback || '',
        },
      }));

      normalizedVouchers = diskVouchers.map((v: any) => ({
        id: String(v.id || v.code || v._id),
        formType: 'Voucher Requisition',
        submittedBy: v.requestedBy || 'Mrs. Folashade Esther Olumorin (HOD Business Studies)',
        contactEmail: v.contactEmail || 'folashade.olumorin@julitola.edu.ng',
        department: v.department || 'Business Studies',
        timestamp: v.createdAt || v.date || new Date().toISOString(),
        priorityLevel: normalizePriority(v.urgency || v.priority),
        status: (v.status || 'PENDING').toUpperCase(),
        contentSummary: v.item || v.justification || 'Departmental Expense Voucher Requisition',
        metadata: {
          voucherCode: v.code || v.voucherCode || v.id,
          amount: Number(v.amount) || 0,
          justification: v.justification || v.item || '',
          tieredApprovalGate:
            v.tieredApprovalGate ||
            (Number(v.amount) > 500000
              ? 'Board Dual Co-Approval (> ₦500k)'
              : 'Executive Director Single Sign-Off (≤ ₦500k)'),
          executiveFeedbackNotes: v.executiveFeedbackNotes || v.executiveFeedback || '',
          urgency: v.urgency || 'Normal',
        },
      }));
    }

    // Disk fallback for Fleet Logs if Mongoose returned empty
    if (normalizedFleet.length === 0) {
      const diskFleet = readFleetLogsFromDisk();
      normalizedFleet = diskFleet
        .filter(
          (f: any) =>
            f.logType === 'FUEL_REQUISITION' || f.logType === 'MAINTENANCE_LOG'
        )
        .map((f: any) => {
          const cost = Number(f.costIncurred) || 0;
          const typeLabel =
            f.logType === 'FUEL_REQUISITION'
              ? 'Fuel Requisition'
              : 'Maintenance Log';
          const fId = String(f.id || f._id);
          return {
            id: fId,
            formType: 'Voucher Requisition',
            submittedBy: `${f.driverName} (${f.operatorRole || 'Fleet Operator'})`,
            contactEmail: 'fleet@julitola.edu.ng',
            department: 'Transport & Fleet Logistics',
            timestamp: f.timestamp || f.createdAt || new Date().toISOString(),
            priorityLevel: cost > 100000 ? 'HIGH' : 'NORMAL',
            status: (f.status || 'PENDING').toUpperCase(),
            contentSummary: `[${typeLabel}] Vehicle ${f.vehicleAssetCode}: ${f.justification}`,
            metadata: {
              voucherCode: `FLT-${f.vehicleAssetCode}-${fId.slice(-4).toUpperCase()}`,
              amount: cost,
              justification: `Vehicle: ${f.vehicleAssetCode} | Operator: ${f.driverName} | Justification: ${f.justification}`,
              tieredApprovalGate:
                cost > 500000
                  ? 'Board Dual Co-Approval (> ₦500k)'
                  : 'Executive Director Single Sign-Off (≤ ₦500k)',
              executiveFeedbackNotes: f.executiveFeedbackNotes || '',
              vehicleAssetCode: f.vehicleAssetCode,
              driverName: f.driverName,
              operatorRole: f.operatorRole,
              logType: f.logType,
              isFleetLog: true,
              urgency: cost > 100000 ? 'High' : 'Normal',
            },
          };
        });
    }

    // Merge and sort everything down a clean chronological timeline
    const unifiedQueue = [
      ...normalizedImprovements,
      ...normalizedVouchers,
      ...normalizedFleet,
    ].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    res.status(200).json(unifiedQueue);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/executive/respond/:id
 * Processes executive directive notes and saves the approval or rejection state,
 * supporting standard vouchers, continuous improvement forms, and fleet requisition cards.
 */
router.put('/respond/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userRole = (req.headers['x-user-role'] as string) || (req.query.role as string) || 'Executive Director';
    const isAuthorized = [
      'Chairman',
      'Executive Director',
      'Director',
      'Proprietress',
      'Admin',
      'Admin Officer',
      'Head of School',
      'Principal',
    ].some((r) => userRole.toLowerCase().includes(r.toLowerCase()));

    if (!isAuthorized) {
      res.status(403).json({ error: 'Access Denied: Only global overseers can commit authorization overrides.' });
      return;
    }

    const { id } = req.params;
    const { status, executiveFeedbackNotes, isVoucher, isFleetLog } = req.body;

    // Check if this is a Fleet Log
    const diskFleet = readFleetLogsFromDisk();
    const isFleetMatch =
      isFleetLog ||
      diskFleet.some(
        (f: any) =>
          String(f.id).toLowerCase() === String(id).toLowerCase() ||
          String(f._id).toLowerCase() === String(id).toLowerCase()
      );

    if (isFleetMatch) {
      // 1. Mongoose update if available
      if (mongoose.connection.readyState === 1) {
        try {
          await FleetLogModel.findByIdAndUpdate(
            id,
            {
              $set: {
                status,
                executiveFeedbackNotes,
                approvedBy: userRole,
                approvedAt: new Date(),
              },
            },
            { new: true }
          );
        } catch (fErr) {
          console.warn('[UnifiedSubmissions] Mongoose FleetLog update warning:', fErr);
        }
      }

      // 2. Disk store persistence
      const fIndex = diskFleet.findIndex(
        (f: any) =>
          String(f.id).toLowerCase() === String(id).toLowerCase() ||
          String(f._id).toLowerCase() === String(id).toLowerCase()
      );

      if (fIndex !== -1) {
        diskFleet[fIndex].status = status;
        diskFleet[fIndex].executiveFeedbackNotes = executiveFeedbackNotes;
        diskFleet[fIndex].approvedBy = userRole;
        diskFleet[fIndex].approvedAt = new Date().toISOString();
        writeFleetLogsToDisk(diskFleet);
      }

      notifyMutation('FLEET_LOG_STATUS_UPDATED', { id, status, approvedBy: userRole });

      res.status(200).json({
        success: true,
        message: `Fleet log status successfully marked as ${status}. Directive logged into institutional audit trail.`,
      });
      return;
    }

    // 1. If Mongoose is active, update collections for vouchers / improvements
    if (mongoose.connection.readyState === 1) {
      try {
        if (isVoucher) {
          const updatedVoucher = await VoucherRequisitionModel.findByIdAndUpdate(
            id,
            { $set: { executiveFeedbackNotes } },
            { new: true }
          );

          if (updatedVoucher) {
            await ContinuousImprovementModel.findByIdAndUpdate(updatedVoucher.parentFormId, {
              $set: { status },
            });
          }
        } else {
          await ContinuousImprovementModel.findByIdAndUpdate(
            id,
            { $set: { status } },
            { new: true }
          );
        }
      } catch (mErr) {
        console.warn('[UnifiedSubmissions] Mongoose mutation failed, proceeding with disk store:', mErr);
      }
    }

    // 2. Persist to disk stores
    if (isVoucher) {
      const diskVouchers = readJsonFile(VOUCHERS_FILE);
      const voucherIndex = diskVouchers.findIndex(
        (v: any) =>
          String(v.id).toLowerCase() === String(id).toLowerCase() ||
          String(v.code).toLowerCase() === String(id).toLowerCase()
      );

      if (voucherIndex !== -1) {
        diskVouchers[voucherIndex].status = status;
        diskVouchers[voucherIndex].executiveFeedback = executiveFeedbackNotes;
        diskVouchers[voucherIndex].executiveFeedbackNotes = executiveFeedbackNotes;
        diskVouchers[voucherIndex].respondedAt = new Date().toISOString();
        diskVouchers[voucherIndex].respondedBy = userRole;
        if (!diskVouchers[voucherIndex].executiveVetting) {
          diskVouchers[voucherIndex].executiveVetting = {};
        }
        diskVouchers[voucherIndex].executiveVetting.status = status;
        diskVouchers[voucherIndex].executiveVetting.notes = executiveFeedbackNotes;
        diskVouchers[voucherIndex].executiveVetting.approvedAt = new Date().toISOString();
        diskVouchers[voucherIndex].executiveVetting.approvedBy = userRole;

        writeJsonFile(VOUCHERS_FILE, diskVouchers);
      }

      notifyMutation('VOUCHER_STATUS_UPDATED', { id, status, approvedBy: userRole });

      res.status(200).json({
        success: true,
        message: 'Executive voucher directive successfully locked into server logs.',
      });
      return;
    }

    // Standard Continuous Improvement status mutation
    const diskImprovements = readJsonFile(IMPROVEMENTS_FILE);
    const impIndex = diskImprovements.findIndex(
      (imp: any) => String(imp.id).toLowerCase() === String(id).toLowerCase()
    );

    if (impIndex !== -1) {
      diskImprovements[impIndex].status = status;
      diskImprovements[impIndex].executiveFeedback = executiveFeedbackNotes;
      diskImprovements[impIndex].respondedAt = new Date().toISOString();
      diskImprovements[impIndex].respondedBy = userRole;

      writeJsonFile(IMPROVEMENTS_FILE, diskImprovements);
    }

    notifyMutation('IMPROVEMENT_STATUS_UPDATED', { id, status, approvedBy: userRole });

    res.status(200).json({
      success: true,
      message: 'Form item status successfully modified.',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
