import { useCallback, useEffect, useRef, useState } from 'react';
import { appFetch } from '../../../utils/apiResolution';

export type Coll = 'vehicles' | 'fuel' | 'plans' | 'maintenance' | 'repairs' | 'inspections';
export interface Vehicle {
  id: string; name: string; plate: string; type: 'Bus' | 'Car' | 'Van' | 'Generator' | 'Other'; make: string; capacity: number;
  fuelType: 'Diesel (AGO)' | 'Petrol (PMS)'; driver: string; route: string; status: 'Active' | 'Standby' | 'Retired';
  odometer: number; insuranceExpiry?: string; roadworthyExpiry?: string; licenceExpiry?: string; driverLicenceExpiry?: string; notes?: string; sample?: boolean;
}
export interface FuelFill { id: string; vehicleId: string; date: string; litres: number; cost: number; odometer: number; station: string; receiptNo?: string; fullTank: boolean; driver?: string; loggedBy?: string; sample?: boolean }
export interface Plan { id: string; vehicleId: string; task: string; intervalKm?: number; intervalDays?: number; lastDoneKm: number; lastDoneDate: string; sample?: boolean }
export interface MaintRecord { id: string; vehicleId: string; planId?: string; task: string; date: string; odometer: number; cost: number; vendor?: string; notes?: string; performedBy?: string; sample?: boolean }
export type RepairStatus = 'Reported' | 'Diagnosed' | 'Awaiting Approval' | 'In Progress' | 'Completed' | 'Cancelled';
export interface Repair { id: string; vehicleId: string; title: string; description?: string; priority: 'Low' | 'Medium' | 'High' | 'Critical'; status: RepairStatus; reportedBy?: string; reportedDate: string; outOfService: boolean; estimatedCost?: number; actualCost?: number; vendor?: string; parts?: string; approvedBy?: string; completedDate?: string; sample?: boolean }
export interface Inspection { id: string; vehicleId: string; date: string; driver: string; odometer: number; checks: Record<string, boolean>; remarks?: string; failed: string[]; sample?: boolean }
export interface FleetState { vehicles: Vehicle[]; fuel: FuelFill[]; plans: Plan[]; maintenance: MaintRecord[]; repairs: Repair[]; inspections: Inspection[] }

const LS = 'julitola_fleet_ops_v1';
const emptyState = (): FleetState => ({ vehicles: [], fuel: [], plans: [], maintenance: [], repairs: [], inspections: [] });
const uid = (c: string) => `${c.slice(0, 3)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const loadLocal = (): FleetState => { try { return { ...emptyState(), ...JSON.parse(localStorage.getItem(LS) || '{}') }; } catch { return emptyState(); } };

/** Server-backed store with optimistic updates and an offline localStorage mirror. */
export function useFleetOps() {
  const [state, setState] = useState<FleetState>(loadLocal);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const stateRef = useRef(state); stateRef.current = state;

  useEffect(() => { try { localStorage.setItem(LS, JSON.stringify(state)); } catch { /* quota */ } }, [state]);

  const refresh = useCallback(async () => {
    try {
      const r = await appFetch('/api/fleet-ops/state');
      const j = await r.json();
      if (j?.success && j.state) { setState({ ...emptyState(), ...j.state }); setOnline(true); }
      else setOnline(false);
    } catch { setOnline(false); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const send = async (method: string, url: string, body?: any) => {
    try {
      const r = await appFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      setOnline(r.ok); return r.ok;
    } catch { setOnline(false); return false; }
  };

  const add = async <T extends { id?: string }>(c: Coll, item: Omit<T, 'id'> & { id?: string }) => {
    const full: any = { ...item, id: item.id || uid(c), createdAt: new Date().toISOString() };
    setState((s) => ({ ...s, [c]: [full, ...(s as any)[c]] }));
    await send('POST', `/api/fleet-ops/${c}`, full);
    return full as T;
  };
  const update = async (c: Coll, id: string, patch: any) => {
    setState((s) => ({ ...s, [c]: (s as any)[c].map((x: any) => (x.id === id ? { ...x, ...patch } : x)) }));
    await send('PUT', `/api/fleet-ops/${c}/${id}`, patch);
  };
  const remove = async (c: Coll, id: string) => {
    setState((s) => ({ ...s, [c]: (s as any)[c].filter((x: any) => x.id !== id) }));
    await send('DELETE', `/api/fleet-ops/${c}/${id}`);
  };
  return { state, loading, online, refresh, add, update, remove };
}

/* ---------------- derived helpers ---------------- */
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const daysUntil = (d?: string) => (d ? Math.ceil((new Date(d + 'T00:00:00').getTime() - new Date(todayStr() + 'T00:00:00').getTime()) / 86400000) : null);
export const naira = (n: number) => '₦' + Math.round(n || 0).toLocaleString('en-NG');

export function currentOdometer(s: FleetState, v: Vehicle): number {
  const pts = [v.odometer || 0, ...s.fuel.filter((f) => f.vehicleId === v.id).map((f) => f.odometer),
    ...s.maintenance.filter((m) => m.vehicleId === v.id).map((m) => m.odometer),
    ...s.inspections.filter((i) => i.vehicleId === v.id).map((i) => i.odometer)];
  return Math.max(...pts.filter((n) => Number.isFinite(n)));
}

export type Health = 'OK' | 'Due Soon' | 'Overdue';
export function planStatus(s: FleetState, p: Plan) {
  const v = s.vehicles.find((x) => x.id === p.vehicleId);
  const odo = v ? currentOdometer(s, v) : p.lastDoneKm;
  const kmLeft = p.intervalKm ? p.lastDoneKm + p.intervalKm - odo : null;
  let daysLeft: number | null = null;
  if (p.intervalDays) { const due = new Date(p.lastDoneDate + 'T00:00:00'); due.setDate(due.getDate() + p.intervalDays); daysLeft = daysUntil(due.toISOString().slice(0, 10)); }
  let health: Health = 'OK';
  if ((kmLeft !== null && kmLeft < 0) || (daysLeft !== null && daysLeft < 0)) health = 'Overdue';
  else if ((kmLeft !== null && kmLeft <= 500) || (daysLeft !== null && daysLeft <= 14)) health = 'Due Soon';
  return { kmLeft, daysLeft, health };
}

/** km/L between consecutive full-tank fills, per fill id. */
export function fuelEfficiency(fills: FuelFill[]) {
  const sorted = [...fills].sort((a, b) => a.odometer - b.odometer);
  const out: Record<string, { kmpl: number; costPerKm: number } | null> = {};
  let prev: FuelFill | null = null;
  for (const f of sorted) {
    out[f.id] = null;
    if (prev && f.fullTank && f.odometer > prev.odometer && f.litres > 0) {
      const km = f.odometer - prev.odometer;
      out[f.id] = { kmpl: km / f.litres, costPerKm: f.cost / km };
    }
    if (f.fullTank) prev = f;
  }
  return out;
}

export function vehicleAvailability(s: FleetState, v: Vehicle): 'Available' | 'Out of Service' | 'Standby' | 'Retired' {
  if (v.status === 'Retired') return 'Retired';
  if (s.repairs.some((r) => r.vehicleId === v.id && r.outOfService && !['Completed', 'Cancelled'].includes(r.status))) return 'Out of Service';
  return v.status === 'Standby' ? 'Standby' : 'Available';
}

export const DOC_FIELDS: [keyof Vehicle, string][] = [['insuranceExpiry', 'Insurance'], ['roadworthyExpiry', 'Roadworthiness'], ['licenceExpiry', 'Vehicle licence'], ['driverLicenceExpiry', "Driver's licence"]];
