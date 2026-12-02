import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pushOperationalNotification } from './notifications.js';

/**
 * Fleet Operations store: vehicles, fuel fills, maintenance plans/records,
 * repair work orders, daily inspections. Persisted as JSON (atomic write).
 * GET  /api/fleet-ops/state
 * POST /api/fleet-ops/:collection          create
 * PUT  /api/fleet-ops/:collection/:id      update (merge)
 * DELETE /api/fleet-ops/:collection/:id    delete
 */
const router = express.Router();
const __dir = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dir, '../data');
const FILE = path.join(DATA_DIR, 'fleet_ops_store.json');
const COLLECTIONS = ['vehicles', 'fuel', 'plans', 'maintenance', 'repairs', 'inspections'] as const;
type Coll = (typeof COLLECTIONS)[number];
type Store = Record<Coll, any[]>;

const empty = (): Store => ({ vehicles: [], fuel: [], plans: [], maintenance: [], repairs: [], inspections: [] });

function read(): Store {
  try {
    if (!fs.existsSync(FILE)) return empty();
    const parsed = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
    return { ...empty(), ...parsed };
  } catch {
    return empty();
  }
}

function write(store: Store): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmp, FILE);
}

const isColl = (c: string): c is Coll => (COLLECTIONS as readonly string[]).includes(c);
const newId = (c: string) => `${c.slice(0, 3)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

router.get('/state', (_req: Request, res: Response) => {
  res.json({ success: true, state: read() });
});

router.post('/:collection', (req: Request, res: Response) => {
  const { collection } = req.params;
  if (!isColl(collection)) return res.status(400).json({ success: false, error: 'Unknown collection' });
  const store = read();
  const now = new Date().toISOString();
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const item = { ...body, id: body.id || newId(collection), createdAt: body.createdAt || now, updatedAt: now };
  if (store[collection].some((x) => x.id === item.id)) return res.status(409).json({ success: false, error: 'Duplicate id' });
  store[collection].unshift(item);
  write(store);

  const actor = item.loggedBy || item.driverName || item.inspectorName || item.requestedBy || 'Fleet Officer';
  const assetLabel = item.vehicleName || item.busNumber || item.plateNumber || item.vehicleId || item.title || collection;
  pushOperationalNotification({
    dedupKey: `fleet_ops:${collection}:${item.id}`,
    title: `Fleet ${collection}: ${assetLabel}`,
    message: `${actor} recorded ${collection} entry${item.cost ? ` (₦${Number(item.cost).toLocaleString()})` : ''}${item.amount ? ` (₦${Number(item.amount).toLocaleString()})` : ''}. ${String(item.notes || item.description || item.issue || '').slice(0, 120)}`,
    type: 'fleet_ops',
    priority: collection === 'repairs' ? 'HIGH' : 'MEDIUM',
    targetId: item.id,
    targetType: 'fleet',
    ownerRole: 'ALL',
    actorName: actor,
    department: 'Transport & Fleet Logistics',
    metricName: `Fleet Ops ${collection} ${item.id}`,
    targetDate: now.split('T')[0],
  });

  res.json({ success: true, item });
});

router.put('/:collection/:id', (req: Request, res: Response) => {
  const { collection, id } = req.params;
  if (!isColl(collection)) return res.status(400).json({ success: false, error: 'Unknown collection' });
  const store = read();
  const idx = store[collection].findIndex((x) => x.id === id);
  if (idx < 0) return res.status(404).json({ success: false, error: 'Not found' });
  const item = { ...store[collection][idx], ...req.body, id, updatedAt: new Date().toISOString() };
  store[collection][idx] = item;
  write(store);

  pushOperationalNotification({
    title: `Fleet ${collection} updated: ${item.vehicleName || item.busNumber || item.title || id}`,
    message: `Fleet ${collection} record updated${item.status ? ` (Status: ${item.status})` : ''}.`,
    type: 'fleet_ops',
    priority: 'LOW',
    targetId: id,
    targetType: 'fleet',
    ownerRole: 'ALL',
    department: 'Transport & Fleet Logistics',
    metricName: `Fleet Ops Update ${id} ${item.status || ''}`,
    targetDate: new Date().toISOString().split('T')[0],
  });

  res.json({ success: true, item });
});

router.delete('/:collection/:id', (req: Request, res: Response) => {
  const { collection, id } = req.params;
  if (!isColl(collection)) return res.status(400).json({ success: false, error: 'Unknown collection' });
  const store = read();
  const before = store[collection].length;
  store[collection] = store[collection].filter((x) => x.id !== id);
  if (store[collection].length === before) return res.status(404).json({ success: false, error: 'Not found' });
  write(store);
  res.json({ success: true });
});

export default router;
