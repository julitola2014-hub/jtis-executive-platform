import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export type FleetLogType = 'FUEL_REQUISITION' | 'MAINTENANCE_LOG' | 'TRIP_RECORD';
export type FleetLogStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IFleetLog {
  vehicleAssetCode: string;
  driverName: string;
  operatorRole: string;
  logType: FleetLogType;
  costIncurred: number;
  justification: string;
  timestamp: Date;
  status: FleetLogStatus;
  executiveFeedbackNotes?: string;
  approvedBy?: string;
  approvedAt?: Date;
  metadata?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const FLEET_LOGS_FILE = path.join(DATA_DIR, 'fleet_logs.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Reads fleet logs from disk store fallback
 */
export function readFleetLogsFromDisk(): any[] {
  ensureDataDir();
  if (!fs.existsSync(FLEET_LOGS_FILE)) {
    const initialSeed = [
      {
        id: 'flt-log-001',
        _id: 'flt-log-001',
        vehicleAssetCode: 'BUS-01',
        driverName: 'Mr Miracle (Miracle John Abu)',
        operatorRole: 'Fleet Operator',
        logType: 'FUEL_REQUISITION',
        costIncurred: 45000,
        justification: 'Diesel fuel procurement 40 Liters for Felele 1 morning and afternoon school transit runs.',
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        status: 'PENDING',
        executiveFeedbackNotes: '',
      },
      {
        id: 'flt-log-002',
        _id: 'flt-log-002',
        vehicleAssetCode: 'BUS-05',
        driverName: 'Mr Kola Olukaye',
        operatorRole: 'Fleet Operator',
        logType: 'MAINTENANCE_LOG',
        costIncurred: 85000,
        justification: 'Replacement of worn front brake pads, brake fluid purge, and wheel calibration for safe pupil commute.',
        timestamp: new Date(Date.now() - 3600000 * 9).toISOString(),
        status: 'PENDING',
        executiveFeedbackNotes: '',
      },
      {
        id: 'flt-log-003',
        _id: 'flt-log-003',
        vehicleAssetCode: 'BUS-02',
        driverName: 'Mr James Olusegun',
        operatorRole: 'Fleet Operator',
        logType: 'FUEL_REQUISITION',
        costIncurred: 52000,
        justification: 'Diesel top-up 48 Liters for Felele 2 residential corridor transit.',
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
        status: 'APPROVED',
        executiveFeedbackNotes: 'Approved per weekly transport quota.',
      },
      {
        id: 'flt-log-004',
        _id: 'flt-log-004',
        vehicleAssetCode: 'BUS-03',
        driverName: 'Mr Ahmed (Ahmed Raji Aremu)',
        operatorRole: 'Fleet Operator',
        logType: 'TRIP_RECORD',
        costIncurred: 0,
        justification: 'Morning and afternoon transit trip completed for Zone 8 and Town stops with zero incidents.',
        timestamp: new Date(Date.now() - 3600000 * 30).toISOString(),
        status: 'APPROVED',
        executiveFeedbackNotes: 'Logged.',
      },
    ];
    try {
      fs.writeFileSync(FLEET_LOGS_FILE, JSON.stringify(initialSeed, null, 2), 'utf-8');
      return initialSeed;
    } catch {
      return [];
    }
  }

  try {
    const raw = fs.readFileSync(FLEET_LOGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[FleetLog] Failed to read disk store:', err);
    return [];
  }
}

/**
 * Writes fleet logs to disk store
 */
export function writeFleetLogsToDisk(data: any[]): void {
  ensureDataDir();
  try {
    fs.writeFileSync(FLEET_LOGS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[FleetLog] Failed writing to disk store:', err);
  }
}
