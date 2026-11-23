import React, { useMemo, useState } from 'react';
import { Bus, Fuel, Wrench, Hammer, ClipboardCheck, BarChart3, ShieldAlert, LayoutDashboard, Receipt, Plus, Trash2, Download, CloudOff, AlertTriangle, CheckCircle2, Gauge, CalendarClock, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { useSchool } from '../../context/SchoolContext';
import { FuelProcurementLedger } from './FuelProcurementLedger';
import { Field, Modal, Pill, Empty, inputCls, btnPrimary, btnGhost } from './fleet/ui';
import {
  useFleetOps, Vehicle, Repair, RepairStatus, FleetState, currentOdometer, planStatus, fuelEfficiency, vehicleAvailability,
  daysUntil, naira, todayStr, DOC_FIELDS,
} from './fleet/useFleetOps';

type Tab = 'overview' | 'vehicles' | 'fuel' | 'maintenance' | 'repairs' | 'inspections' | 'costs' | 'ledger';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'vehicles', label: 'Vehicles', icon: Bus },
  { id: 'fuel', label: 'Fuel', icon: Fuel }, { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'repairs', label: 'Repairs', icon: Hammer }, { id: 'inspections', label: 'Inspections', icon: ClipboardCheck },
  { id: 'costs', label: 'Costs', icon: BarChart3 }, { id: 'ledger', label: 'Procurement ledger', icon: Receipt },
];
const CHECKS = ['Tyres & pressure', 'Brakes', 'Lights & indicators', 'Engine oil level', 'Coolant level', 'Fuel level', 'Horn & wipers', 'Mirrors & windscreen', 'Seatbelts', 'First-aid kit', 'Fire extinguisher', 'Doors & emergency exit'];
const REPAIR_FLOW: RepairStatus[] = ['Reported', 'Diagnosed', 'Awaiting Approval', 'In Progress', 'Completed'];
const prioTone = { Low: 'slate', Medium: 'blue', High: 'amber', Critical: 'red' } as const;

const downloadCsv = (name: string, rows: (string | number)[][]) => {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click();
};

export const FleetOperationsModule: React.FC = () => {
  const { currentUser } = useSchool();
  const fleet = useFleetOps();
  const { state, add, update, remove, online, loading } = fleet;
  const [tab, setTab] = useState<Tab>('overview');
  const canDelete = ['Admin', 'Admin Officer', 'Executive Director', 'Head of School', 'Chairman', 'Proprietress', 'Fleet Coordinator'].includes(currentUser.role) || currentUser.id === 'usr-fleet-coord';
  const vName = (id: string) => state.vehicles.find((v) => v.id === id)?.name || 'Unknown vehicle';
  const ctx = { fleet, state, add, update, remove, canDelete, vName, who: currentUser.name };

  const loadSample = async () => {
    const t = todayStr(); const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10); const ahead = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
    const mk = async (name: string, plate: string, type: Vehicle['type'], odo: number, fuelType: Vehicle['fuelType'], ins: string, rw: string) =>
      add<Vehicle>('vehicles', { name, plate, type, make: type === 'Bus' ? '30-seater' : 'Saloon', capacity: type === 'Bus' ? 30 : 4, fuelType, driver: 'Sample Driver', route: 'Sample route', status: 'Active', odometer: odo, insuranceExpiry: ins, roadworthyExpiry: rw, licenceExpiry: ahead(200), driverLicenceExpiry: ahead(300), sample: true } as any);
    const b1 = await mk('Sample Bus 1', 'SAMPLE-001', 'Bus', 48200, 'Diesel (AGO)', ahead(12), ahead(120));
    const b2 = await mk('Sample Bus 2', 'SAMPLE-002', 'Bus', 61850, 'Diesel (AGO)', ahead(160), ago(5));
    const c1 = await mk('Sample Car 1', 'SAMPLE-003', 'Car', 22400, 'Petrol (PMS)', ahead(90), ahead(90));
    for (const [v, odo, l, c, d] of [[b1, 47400, 70, 105000, 30], [b1, 47850, 62, 93000, 15], [b1, 48200, 40, 60000, 3], [b2, 60900, 80, 120000, 28], [b2, 61400, 45, 67500, 14], [b2, 61850, 70, 105000, 2], [c1, 22000, 30, 51000, 10], [c1, 22400, 20, 34000, 1]] as [Vehicle, number, number, number, number][])
      await add('fuel', { vehicleId: v.id, date: ago(d), litres: l, cost: c, odometer: odo, station: 'Sample Station', fullTank: true, sample: true } as any);
    await add('plans', { vehicleId: b1.id, task: 'Engine oil & filter service', intervalKm: 5000, intervalDays: 90, lastDoneKm: 43000, lastDoneDate: ago(70), sample: true } as any);
    await add('plans', { vehicleId: b2.id, task: 'Brake pad inspection', intervalKm: 10000, intervalDays: 180, lastDoneKm: 50000, lastDoneDate: ago(200), sample: true } as any);
    await add('plans', { vehicleId: c1.id, task: 'Engine oil & filter service', intervalKm: 5000, intervalDays: 180, lastDoneKm: 20000, lastDoneDate: ago(40), sample: true } as any);
    await add('maintenance', { vehicleId: b1.id, task: 'Engine oil & filter service', date: ago(70), odometer: 43000, cost: 38500, vendor: 'Sample Garage', sample: true } as any);
    await add('repairs', { vehicleId: b2.id, title: 'Air-conditioning compressor failure', priority: 'Medium', status: 'In Progress', reportedDate: ago(4), outOfService: false, estimatedCost: 185000, vendor: 'Sample Garage', sample: true } as any);
    await add('repairs', { vehicleId: b1.id, title: 'Cracked windscreen', priority: 'High', status: 'Awaiting Approval', reportedDate: t, outOfService: true, estimatedCost: 95000, sample: true } as any);
  };
  const clearSample = async () => { for (const k of ['vehicles', 'fuel', 'plans', 'maintenance', 'repairs', 'inspections'] as const) for (const x of (state as any)[k]) if (x.sample) await remove(k, x.id); };
  const hasSample = Object.values(state).some((arr: any) => arr.some((x: any) => x.sample));

  return (
    <div className="space-y-5 text-left">
      <header className="relative overflow-hidden rounded-3xl text-white p-5 sm:p-7 bg-gradient-to-br from-forest via-[#0c4a30] to-forest-deep shadow-lg">
        <div aria-hidden className="absolute -top-20 -right-10 w-80 h-80 rounded-full bg-gold-crest/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/70">Logistics &amp; Care</div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold">Fleet Operations</h1>
            <p className="text-sm text-white/75 mt-1 max-w-xl">Vehicles, fuel, scheduled maintenance, repair work orders, daily inspections and compliance documents in one record.</p>
          </div>
          <div className="flex items-center gap-2">
            {!online && !loading && <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-300 text-amber-950"><CloudOff className="w-3 h-3" />Offline — saved on this device</span>}
            {hasSample && canDelete && <button type="button" onClick={clearSample} className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-white/15 ring-1 ring-white/25 hover:bg-white/25">Clear sample data</button>}
          </div>
        </div>
      </header>

      <nav className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Fleet sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${tab === t.id ? 'bg-leaf-600 text-white border-leaf-600 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:border-leaf-300 hover:text-leaf-700'}`}>
            <t.icon className="w-3.5 h-3.5" />{t.label}
          </button>
        ))}
      </nav>

      {tab !== 'ledger' && state.vehicles.length === 0 && !loading && tab !== 'vehicles' ? (
        <Empty icon={Bus} title="Add your first vehicle" text="Everything in Fleet Operations hangs off the vehicle register. Add a vehicle, or load clearly-labelled sample data to explore how it works.">
          <button className={btnPrimary} onClick={() => setTab('vehicles')}><Plus className="w-3.5 h-3.5" />Add vehicle</button>
          <button className={btnGhost} onClick={loadSample}><Sparkles className="w-3.5 h-3.5" />Load sample data</button>
        </Empty>
      ) : (
        <>
          {tab === 'overview' && <Overview {...ctx} go={setTab} />}
          {tab === 'vehicles' && <Vehicles {...ctx} onSample={loadSample} />}
          {tab === 'fuel' && <FuelTab {...ctx} />}
          {tab === 'maintenance' && <MaintTab {...ctx} />}
          {tab === 'repairs' && <RepairsTab {...ctx} />}
          {tab === 'inspections' && <InspectTab {...ctx} />}
          {tab === 'costs' && <CostsTab {...ctx} />}
          {tab === 'ledger' && <FuelProcurementLedger />}
        </>
      )}
    </div>
  );
};

type P = { state: FleetState; add: any; update: any; remove: any; canDelete: boolean; vName: (id: string) => string; who: string };

/* ---------- Overview ---------- */
const Overview: React.FC<P & { go: (t: Tab) => void }> = ({ state, go, vName }) => {
  const avail = state.vehicles.map((v) => vehicleAvailability(state, v));
  const overdue = state.plans.filter((p) => planStatus(state, p).health === 'Overdue');
  const soon = state.plans.filter((p) => planStatus(state, p).health === 'Due Soon');
  const openRepairs = state.repairs.filter((r) => !['Completed', 'Cancelled'].includes(r.status));
  const docs = state.vehicles.flatMap((v) => DOC_FIELDS.map(([k, label]) => ({ v, label, days: daysUntil(v[k] as string) })).filter((d) => d.days !== null && d.days <= 30)).sort((a, b) => (a.days as number) - (b.days as number));
  const month = todayStr().slice(0, 7);
  const monthSpend = state.fuel.filter((f) => f.date.startsWith(month)).reduce((s, f) => s + f.cost, 0) + state.maintenance.filter((m) => m.date.startsWith(month)).reduce((s, m) => s + m.cost, 0) + state.repairs.filter((r) => (r.completedDate || '').startsWith(month)).reduce((s, r) => s + (r.actualCost || 0), 0);
  const kpis = [
    { l: 'Vehicles available', v: `${avail.filter((a) => a === 'Available').length}/${state.vehicles.filter((v) => v.status !== 'Retired').length}`, i: Bus, c: 'from-lime-crest to-leaf-600', t: 'vehicles' as Tab },
    { l: 'Maintenance overdue', v: overdue.length, i: CalendarClock, c: overdue.length ? 'from-rose-400 to-rose-600' : 'from-emerald-400 to-emerald-600', t: 'maintenance' as Tab },
    { l: 'Open repairs', v: openRepairs.length, i: Hammer, c: 'from-gold-crest to-ember-crest', t: 'repairs' as Tab },
    { l: 'Spend this month', v: naira(monthSpend), i: BarChart3, c: 'from-indigo-400 to-indigo-600', t: 'costs' as Tab },
  ];
  const alerts = [
    ...avail.map((a, i) => a === 'Out of Service' ? { t: 'red', m: `${state.vehicles[i].name} is out of service`, go: 'repairs' as Tab } : null),
    ...overdue.map((p) => ({ t: 'red', m: `${vName(p.vehicleId)}: ${p.task} overdue`, go: 'maintenance' as Tab })),
    ...docs.map((d) => ({ t: (d.days as number) < 0 ? 'red' : 'amber', m: `${d.v.name}: ${d.label} ${(d.days as number) < 0 ? `expired ${-(d.days as number)} day(s) ago` : `expires in ${d.days} day(s)`}`, go: 'vehicles' as Tab })),
    ...soon.map((p) => ({ t: 'amber', m: `${vName(p.vehicleId)}: ${p.task} due soon`, go: 'maintenance' as Tab })),
    ...state.repairs.filter((r) => r.status === 'Awaiting Approval').map((r) => ({ t: 'amber', m: `${vName(r.vehicleId)}: "${r.title}" awaiting approval`, go: 'repairs' as Tab })),
  ].filter(Boolean) as { t: 'red' | 'amber'; m: string; go: Tab }[];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <button key={k.l} type="button" onClick={() => go(k.t)} className="group relative overflow-hidden text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
            <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${k.c}`} />
            <div className={`inline-flex p-2 rounded-xl bg-gradient-to-br ${k.c} text-white shadow-sm`}><k.i className="w-4 h-4" /></div>
            <div className="mt-2 text-2xl font-display font-bold tabular-nums">{k.v}</div>
            <div className="text-xs font-semibold text-slate-500">{k.l}</div>
          </button>
        ))}
      </div>
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 font-display font-semibold"><ShieldAlert className="w-4 h-4 text-amber-500" />Needs attention <span className="text-xs font-sans text-slate-400">({alerts.length})</span></div>
        {alerts.length === 0 ? <div className="p-6 text-sm text-slate-500 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" />All vehicles are compliant and up to date.</div> :
          <ul className="divide-y divide-slate-100">{alerts.map((a, i) => (
            <li key={i}><button type="button" onClick={() => go(a.go)} className="w-full text-left px-5 py-2.5 flex items-center gap-3 hover:bg-slate-50 text-sm">
              <span className={`w-2 h-2 rounded-full ${a.t === 'red' ? 'bg-rose-500' : 'bg-amber-400'}`} />{a.m}</button></li>))}</ul>}
      </section>
    </div>
  );
};

/* ---------- Vehicles ---------- */
const blankVehicle = (): Partial<Vehicle> => ({ name: '', plate: '', type: 'Bus', make: '', capacity: 30, fuelType: 'Diesel (AGO)', driver: '', route: '', status: 'Active', odometer: 0 });
const Vehicles: React.FC<P & { onSample: () => void }> = ({ state, add, update, remove, canDelete, onSample }) => {
  const [edit, setEdit] = useState<Partial<Vehicle> | null>(null);
  const save = async () => { if (!edit?.name || !edit.plate) return; edit.id ? await update('vehicles', edit.id, edit) : await add('vehicles', edit); setEdit(null); };
  const set = (k: keyof Vehicle, v: any) => setEdit((e) => ({ ...e, [k]: v }));
  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">{state.vehicles.length === 0 && <button className={btnGhost} onClick={onSample}><Sparkles className="w-3.5 h-3.5" />Load sample data</button>}<button className={btnPrimary} onClick={() => setEdit(blankVehicle())}><Plus className="w-3.5 h-3.5" />Add vehicle</button></div>
      {state.vehicles.length === 0 ? <Empty icon={Bus} title="No vehicles yet" text="Add each bus, car or generator so fuel, service and repairs can be tracked against it." /> :
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.vehicles.map((v) => {
            const av = vehicleAvailability(state, v); const odo = currentOdometer(state, v);
            return (
              <article key={v.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div><div className="font-display font-semibold text-slate-900">{v.name}</div><div className="text-xs font-mono text-slate-500">{v.plate} · {v.type}{v.capacity ? ` · ${v.capacity} seats` : ''}</div></div>
                  <Pill t={av === 'Available' ? 'green' : av === 'Out of Service' ? 'red' : 'slate'}>{av}</Pill>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2"><div className="text-slate-400 font-semibold">Odometer</div><div className="font-bold tabular-nums flex items-center gap-1"><Gauge className="w-3 h-3" />{odo.toLocaleString()} km</div></div>
                  <div className="rounded-xl bg-slate-50 p-2"><div className="text-slate-400 font-semibold">Driver</div><div className="font-bold truncate">{v.driver || '—'}</div></div>
                </div>
                <div className="space-y-1">{DOC_FIELDS.map(([k, label]) => { const d = daysUntil(v[k] as string); if (d === null) return null;
                  return <div key={k} className="flex items-center justify-between text-xs"><span className="text-slate-500">{label}</span><Pill t={d < 0 ? 'red' : d <= 30 ? 'amber' : 'green'}>{d < 0 ? `Expired ${-d}d` : d <= 30 ? `${d}d left` : v[k] as string}</Pill></div>; })}</div>
                <div className="flex gap-2 pt-1"><button className={btnGhost} onClick={() => setEdit(v)}>Edit</button>
                  {canDelete && <button className="p-2 rounded-xl text-rose-600 hover:bg-rose-50" aria-label="Delete vehicle" onClick={() => confirm(`Delete ${v.name}? Its fuel, service and repair history stays but will show as unknown vehicle.`) && remove('vehicles', v.id)}><Trash2 className="w-3.5 h-3.5" /></button>}</div>
              </article>);
          })}
        </div>}
      {edit && (
        <Modal title={edit.id ? 'Edit vehicle' : 'Add vehicle'} onClose={() => setEdit(null)} wide>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Name *"><input className={inputCls} value={edit.name || ''} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Bus 1" /></Field>
            <Field label="Plate number *"><input className={inputCls} value={edit.plate || ''} onChange={(e) => set('plate', e.target.value.toUpperCase())} /></Field>
            <Field label="Type"><select className={inputCls} value={edit.type} onChange={(e) => set('type', e.target.value)}>{['Bus', 'Car', 'Van', 'Generator', 'Other'].map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Make / model"><input className={inputCls} value={edit.make || ''} onChange={(e) => set('make', e.target.value)} /></Field>
            <Field label="Seats"><input type="number" min={0} className={inputCls} value={edit.capacity ?? 0} onChange={(e) => set('capacity', +e.target.value)} /></Field>
            <Field label="Fuel type"><select className={inputCls} value={edit.fuelType} onChange={(e) => set('fuelType', e.target.value)}><option>Diesel (AGO)</option><option>Petrol (PMS)</option></select></Field>
            <Field label="Assigned driver"><input className={inputCls} value={edit.driver || ''} onChange={(e) => set('driver', e.target.value)} /></Field>
            <Field label="Route"><input className={inputCls} value={edit.route || ''} onChange={(e) => set('route', e.target.value)} /></Field>
            <Field label="Opening odometer (km)" hint="Generators: use engine hours"><input type="number" min={0} className={inputCls} value={edit.odometer ?? 0} onChange={(e) => set('odometer', +e.target.value)} /></Field>
            <Field label="Status"><select className={inputCls} value={edit.status} onChange={(e) => set('status', e.target.value)}><option>Active</option><option>Standby</option><option>Retired</option></select></Field>
            {DOC_FIELDS.map(([k, label]) => <Field key={k} label={`${label} expiry`}><input type="date" className={inputCls} value={(edit[k] as string) || ''} onChange={(e) => set(k, e.target.value)} /></Field>)}
          </div>
          <div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setEdit(null)}>Cancel</button><button className={btnPrimary} disabled={!edit.name || !edit.plate} onClick={save}>Save vehicle</button></div>
        </Modal>)}
    </div>
  );
};

/* ---------- Fuel ---------- */
const FuelTab: React.FC<P> = ({ state, add, remove, canDelete, vName, who }) => {
  const [open, setOpen] = useState(false); const [vf, setVf] = useState('all');
  const [f, setF] = useState<any>({ vehicleId: '', date: todayStr(), litres: '', cost: '', odometer: '', station: '', receiptNo: '', fullTank: true });
  const eff = useMemo(() => { const m: Record<string, any> = {}; state.vehicles.forEach((v) => Object.assign(m, fuelEfficiency(state.fuel.filter((x) => x.vehicleId === v.id)))); return m; }, [state]);
  const baseline = (vid: string) => { const xs = state.fuel.filter((x) => x.vehicleId === vid).map((x) => eff[x.id]?.kmpl).filter(Boolean).sort((a, b) => a - b); return xs.length >= 3 ? xs[Math.floor(xs.length / 2)] : null; };
  const rows = state.fuel.filter((x) => vf === 'all' || x.vehicleId === vf).sort((a, b) => b.date.localeCompare(a.date) || b.odometer - a.odometer);
  const v = state.vehicles.find((x) => x.id === f.vehicleId);
  const lastOdo = v ? currentOdometer(state, v) : 0;
  const odoBad = f.odometer !== '' && v && +f.odometer < lastOdo;
  const valid = f.vehicleId && +f.litres > 0 && +f.cost > 0 && +f.odometer > 0 && !odoBad;
  const save = async () => { await add('fuel', { ...f, litres: +f.litres, cost: +f.cost, odometer: +f.odometer, loggedBy: who }); setOpen(false); setF({ ...f, litres: '', cost: '', odometer: '', receiptNo: '' }); };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <select className={inputCls + ' !w-auto'} value={vf} onChange={(e) => setVf(e.target.value)}><option value="all">All vehicles</option>{state.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <div className="flex gap-2"><button className={btnGhost} onClick={() => downloadCsv('fleet-fuel.csv', [['Date', 'Vehicle', 'Litres', 'Cost', 'Odometer', 'km/L', 'Station', 'Receipt'], ...rows.map((r) => [r.date, vName(r.vehicleId), r.litres, r.cost, r.odometer, eff[r.id]?.kmpl.toFixed(2) || '', r.station, r.receiptNo || ''])])}><Download className="w-3.5 h-3.5" />CSV</button>
          <button className={btnPrimary} onClick={() => { setF({ ...f, vehicleId: f.vehicleId || state.vehicles[0]?.id || '' }); setOpen(true); }}><Plus className="w-3.5 h-3.5" />Log fill-up</button></div>
      </div>
      {rows.length === 0 ? <Empty icon={Fuel} title="No fuel logged" text="Log every fill-up with the odometer reading. The system works out km per litre and flags unusual consumption." /> :
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]"><thead><tr className="text-[11px] uppercase tracking-wider text-slate-400 text-left"><th className="p-3">Date</th><th>Vehicle</th><th className="text-right">Litres</th><th className="text-right">Cost</th><th className="text-right">Odometer</th><th className="text-right">km/L</th><th>Check</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{rows.map((r) => { const e = eff[r.id]; const b = baseline(r.vehicleId); const high = e && b && e.kmpl < b * 0.7;
              return (<tr key={r.id} className="hover:bg-slate-50"><td className="p-3 whitespace-nowrap">{r.date}</td><td className="font-semibold">{vName(r.vehicleId)}</td><td className="text-right tabular-nums">{r.litres}</td><td className="text-right tabular-nums">{naira(r.cost)}</td><td className="text-right tabular-nums">{r.odometer.toLocaleString()}</td>
                <td className="text-right tabular-nums">{e ? e.kmpl.toFixed(1) : '—'}</td><td>{high ? <Pill t="red">High use</Pill> : e ? <Pill t="green">Normal</Pill> : <span className="text-slate-300">—</span>}</td>
                <td className="pr-3 text-right">{canDelete && <button className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg" aria-label="Delete fill" onClick={() => confirm('Delete this fuel entry?') && remove('fuel', r.id)}><Trash2 className="w-3.5 h-3.5" /></button>}</td></tr>); })}</tbody></table>
        </div>}
      {open && (
        <Modal title="Log fill-up" onClose={() => setOpen(false)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vehicle *" className="col-span-2"><select className={inputCls} value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })}>{state.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.plate})</option>)}</select></Field>
            <Field label="Date"><input type="date" className={inputCls} value={f.date} max={todayStr()} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Odometer (km) *" hint={v ? `Last known: ${lastOdo.toLocaleString()}` : ''}><input type="number" className={inputCls} value={f.odometer} onChange={(e) => setF({ ...f, odometer: e.target.value })} /></Field>
            <Field label="Litres *"><input type="number" step="0.1" className={inputCls} value={f.litres} onChange={(e) => setF({ ...f, litres: e.target.value })} /></Field>
            <Field label="Total cost (₦) *" hint={+f.litres > 0 && +f.cost > 0 ? `${naira(+f.cost / +f.litres)} per litre` : ''}><input type="number" className={inputCls} value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
            <Field label="Station"><input className={inputCls} value={f.station} onChange={(e) => setF({ ...f, station: e.target.value })} /></Field>
            <Field label="Receipt no."><input className={inputCls} value={f.receiptNo} onChange={(e) => setF({ ...f, receiptNo: e.target.value })} /></Field>
            <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={f.fullTank} onChange={(e) => setF({ ...f, fullTank: e.target.checked })} />Filled to full (needed to calculate km/L)</label>
          </div>
          {odoBad && <p className="mt-3 text-xs text-rose-600 font-semibold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />Odometer is lower than the last reading ({lastOdo.toLocaleString()} km). Check the figure.</p>}
          <div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setOpen(false)}>Cancel</button><button className={btnPrimary} disabled={!valid} onClick={save}>Save fill-up</button></div>
        </Modal>)}
    </div>
  );
};

/* ---------- Maintenance ---------- */
const MaintTab: React.FC<P> = ({ state, add, update, remove, canDelete, vName, who }) => {
  const [plan, setPlan] = useState<any>(null); const [done, setDone] = useState<any>(null);
  const hOrder = { Overdue: 0, 'Due Soon': 1, OK: 2 } as const;
  const plans = state.plans.map((p) => ({ p, s: planStatus(state, p) })).sort((a, b) => hOrder[a.s.health] - hOrder[b.s.health]);
  const savePlan = async () => { await add('plans', { ...plan, intervalKm: +plan.intervalKm || undefined, intervalDays: +plan.intervalDays || undefined, lastDoneKm: +plan.lastDoneKm || 0 }); setPlan(null); };
  const complete = async () => {
    const p = done.plan; const odo = +done.odometer;
    await add('maintenance', { vehicleId: p.vehicleId, planId: p.id, task: p.task, date: done.date, odometer: odo, cost: +done.cost || 0, vendor: done.vendor, notes: done.notes, performedBy: who });
    await update('plans', p.id, { lastDoneKm: odo, lastDoneDate: done.date }); setDone(null);
  };
  return (
    <div className="space-y-5">
      <div className="flex justify-end"><button className={btnPrimary} onClick={() => setPlan({ vehicleId: state.vehicles[0]?.id, task: '', intervalKm: '', intervalDays: '', lastDoneKm: '', lastDoneDate: todayStr() })}><Plus className="w-3.5 h-3.5" />Add service schedule</button></div>
      {plans.length === 0 ? <Empty icon={Wrench} title="No service schedules" text="Set recurring services (oil change, brakes, tyres, servicing) by kilometres, days or both. The system tells you what is due." /> :
        <div className="grid md:grid-cols-2 gap-3">{plans.map(({ p, s }) => (
          <article key={p.id} className={`bg-white rounded-2xl border p-4 shadow-xs ${s.health === 'Overdue' ? 'border-rose-300' : s.health === 'Due Soon' ? 'border-amber-300' : 'border-slate-200/80'}`}>
            <div className="flex justify-between gap-2"><div><div className="font-semibold">{p.task}</div><div className="text-xs text-slate-500">{vName(p.vehicleId)}</div></div><Pill t={s.health === 'Overdue' ? 'red' : s.health === 'Due Soon' ? 'amber' : 'green'}>{s.health}</Pill></div>
            <div className="mt-2 text-xs text-slate-600 space-y-0.5">
              {s.kmLeft !== null && <div>{s.kmLeft < 0 ? `${(-s.kmLeft).toLocaleString()} km over` : `${s.kmLeft.toLocaleString()} km remaining`} <span className="text-slate-400">(every {p.intervalKm?.toLocaleString()} km)</span></div>}
              {s.daysLeft !== null && <div>{s.daysLeft < 0 ? `${-s.daysLeft} days over` : `${s.daysLeft} days remaining`} <span className="text-slate-400">(every {p.intervalDays} days)</span></div>}
              <div className="text-slate-400">Last done {p.lastDoneDate} at {p.lastDoneKm.toLocaleString()} km</div></div>
            <div className="mt-3 flex gap-2"><button className={btnPrimary} onClick={() => { const v = state.vehicles.find((x) => x.id === p.vehicleId); setDone({ plan: p, date: todayStr(), odometer: v ? currentOdometer(state, v) : '', cost: '', vendor: '', notes: '' }); }}><CheckCircle2 className="w-3.5 h-3.5" />Mark done</button>
              {canDelete && <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl" aria-label="Delete schedule" onClick={() => confirm('Delete this schedule?') && remove('plans', p.id)}><Trash2 className="w-3.5 h-3.5" /></button>}</div>
          </article>))}</div>}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-100 font-display font-semibold">Service history</div>
        {state.maintenance.length === 0 ? <p className="p-5 text-sm text-slate-500">Completed services will appear here.</p> :
          <div className="overflow-x-auto"><table className="w-full text-sm min-w-[600px]"><tbody className="divide-y divide-slate-100">{[...state.maintenance].sort((a, b) => b.date.localeCompare(a.date)).map((m) => (
            <tr key={m.id}><td className="p-3 whitespace-nowrap">{m.date}</td><td className="font-semibold">{vName(m.vehicleId)}</td><td>{m.task}</td><td className="text-slate-500">{m.vendor || '—'}</td><td className="text-right tabular-nums">{m.odometer.toLocaleString()} km</td><td className="text-right pr-3 tabular-nums font-semibold">{naira(m.cost)}</td></tr>))}</tbody></table></div>}
      </section>
      {plan && (<Modal title="Add service schedule" onClose={() => setPlan(null)}><div className="grid grid-cols-2 gap-3">
        <Field label="Vehicle" className="col-span-2"><select className={inputCls} value={plan.vehicleId} onChange={(e) => setPlan({ ...plan, vehicleId: e.target.value })}>{state.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Task *" className="col-span-2"><input className={inputCls} value={plan.task} placeholder="e.g. Engine oil & filter" onChange={(e) => setPlan({ ...plan, task: e.target.value })} /></Field>
        <Field label="Every (km)"><input type="number" className={inputCls} value={plan.intervalKm} onChange={(e) => setPlan({ ...plan, intervalKm: e.target.value })} /></Field>
        <Field label="Every (days)"><input type="number" className={inputCls} value={plan.intervalDays} onChange={(e) => setPlan({ ...plan, intervalDays: e.target.value })} /></Field>
        <Field label="Last done at (km)"><input type="number" className={inputCls} value={plan.lastDoneKm} onChange={(e) => setPlan({ ...plan, lastDoneKm: e.target.value })} /></Field>
        <Field label="Last done on"><input type="date" className={inputCls} value={plan.lastDoneDate} onChange={(e) => setPlan({ ...plan, lastDoneDate: e.target.value })} /></Field></div>
        <div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setPlan(null)}>Cancel</button><button className={btnPrimary} disabled={!plan.task || (!+plan.intervalKm && !+plan.intervalDays)} onClick={savePlan}>Save</button></div></Modal>)}
      {done && (<Modal title={`Mark done: ${done.plan.task}`} onClose={() => setDone(null)}><div className="grid grid-cols-2 gap-3">
        <Field label="Date"><input type="date" className={inputCls} max={todayStr()} value={done.date} onChange={(e) => setDone({ ...done, date: e.target.value })} /></Field>
        <Field label="Odometer (km) *"><input type="number" className={inputCls} value={done.odometer} onChange={(e) => setDone({ ...done, odometer: e.target.value })} /></Field>
        <Field label="Cost (₦)"><input type="number" className={inputCls} value={done.cost} onChange={(e) => setDone({ ...done, cost: e.target.value })} /></Field>
        <Field label="Garage / vendor"><input className={inputCls} value={done.vendor} onChange={(e) => setDone({ ...done, vendor: e.target.value })} /></Field>
        <Field label="Notes" className="col-span-2"><textarea rows={2} className={inputCls} value={done.notes} onChange={(e) => setDone({ ...done, notes: e.target.value })} /></Field></div>
        <div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setDone(null)}>Cancel</button><button className={btnPrimary} disabled={!+done.odometer} onClick={complete}>Save &amp; reset schedule</button></div></Modal>)}
    </div>
  );
};

/* ---------- Repairs ---------- */
const RepairsTab: React.FC<P> = ({ state, add, update, remove, canDelete, vName, who }) => {
  const [open, setOpen] = useState<any>(null); const [show, setShow] = useState<'open' | 'all'>('open');
  const list = state.repairs.filter((r) => show === 'all' || !['Completed', 'Cancelled'].includes(r.status));
  const advance = async (r: Repair) => {
    const i = REPAIR_FLOW.indexOf(r.status); if (i < 0 || i >= REPAIR_FLOW.length - 1) return;
    const next = REPAIR_FLOW[i + 1]; const patch: any = { status: next };
    if (next === 'In Progress') patch.approvedBy = r.approvedBy || who;
    if (next === 'Completed') { const c = prompt('Final cost (₦)?', String(r.actualCost ?? r.estimatedCost ?? '')); if (c === null) return; patch.actualCost = +c || 0; patch.completedDate = todayStr(); patch.outOfService = false; }
    await update('repairs', r.id, patch);
  };
  const save = async () => { await add('repairs', { ...open, estimatedCost: +open.estimatedCost || undefined, status: 'Reported', reportedBy: who }); setOpen(null); };
  return (
    <div className="space-y-4">
      <div className="flex justify-between"><div className="inline-flex rounded-xl bg-white border border-slate-200 p-0.5 text-xs font-bold">{(['open', 'all'] as const).map((k) => <button key={k} onClick={() => setShow(k)} className={`px-3 py-1.5 rounded-[10px] ${show === k ? 'bg-leaf-600 text-white' : 'text-slate-500'}`}>{k === 'open' ? 'Open' : 'All'}</button>)}</div>
        <button className={btnPrimary} onClick={() => setOpen({ vehicleId: state.vehicles[0]?.id, title: '', description: '', priority: 'Medium', outOfService: false, reportedDate: todayStr(), estimatedCost: '', vendor: '' })}><Plus className="w-3.5 h-3.5" />Report fault</button></div>
      {list.length === 0 ? <Empty icon={Hammer} title="No repair work orders" text="Report a fault to open a work order, then move it through diagnosis, approval, repair and completion." /> :
        <div className="space-y-3">{list.map((r) => { const i = REPAIR_FLOW.indexOf(r.status); const days = Math.max(0, Math.round(((r.completedDate ? new Date(r.completedDate) : new Date()).getTime() - new Date(r.reportedDate).getTime()) / 86400000));
          return (<article key={r.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-semibold">{r.title}</div><div className="text-xs text-slate-500">{vName(r.vehicleId)} · reported {r.reportedDate}{r.reportedBy ? ` by ${r.reportedBy}` : ''} · {days}d {r.status === 'Completed' ? 'to fix' : 'open'}</div></div>
              <div className="flex gap-1.5"><Pill t={prioTone[r.priority]}>{r.priority}</Pill>{r.outOfService && r.status !== 'Completed' && <Pill t="red">Out of service</Pill>}</div></div>
            {r.description && <p className="text-sm text-slate-600 mt-2">{r.description}</p>}
            <div className="flex items-center gap-1 mt-3">{REPAIR_FLOW.map((s, k) => <div key={s} className="flex-1"><div className={`h-1.5 rounded-full ${k <= i ? 'bg-leaf-500' : 'bg-slate-200'}`} /><div className={`text-[9px] mt-1 font-bold ${k === i ? 'text-leaf-700' : 'text-slate-400'}`}>{s}</div></div>)}</div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {r.estimatedCost ? <span>Est. <b className="text-slate-800">{naira(r.estimatedCost)}</b></span> : null}{r.actualCost ? <span>Final <b className="text-slate-800">{naira(r.actualCost)}</b></span> : null}{r.vendor && <span>Garage: {r.vendor}</span>}{r.approvedBy && <span>Approved by {r.approvedBy}</span>}
              <span className="ml-auto flex gap-2">{i >= 0 && i < REPAIR_FLOW.length - 1 && <button className={btnPrimary} onClick={() => advance(r)}>Move to “{REPAIR_FLOW[i + 1]}”</button>}
                {!['Completed', 'Cancelled'].includes(r.status) && <button className={btnGhost} onClick={() => update('repairs', r.id, { status: 'Cancelled', outOfService: false })}>Cancel</button>}
                {canDelete && <button className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl" aria-label="Delete work order" onClick={() => confirm('Delete this work order?') && remove('repairs', r.id)}><Trash2 className="w-3.5 h-3.5" /></button>}</span></div>
          </article>); })}</div>}
      {open && (<Modal title="Report a fault" onClose={() => setOpen(null)}><div className="grid grid-cols-2 gap-3">
        <Field label="Vehicle" className="col-span-2"><select className={inputCls} value={open.vehicleId} onChange={(e) => setOpen({ ...open, vehicleId: e.target.value })}>{state.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="What is wrong? *" className="col-span-2"><input className={inputCls} value={open.title} onChange={(e) => setOpen({ ...open, title: e.target.value })} placeholder="e.g. Brake squeal, gearbox noise" /></Field>
        <Field label="Details" className="col-span-2"><textarea rows={2} className={inputCls} value={open.description} onChange={(e) => setOpen({ ...open, description: e.target.value })} /></Field>
        <Field label="Priority"><select className={inputCls} value={open.priority} onChange={(e) => setOpen({ ...open, priority: e.target.value })}>{['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Estimated cost (₦)"><input type="number" className={inputCls} value={open.estimatedCost} onChange={(e) => setOpen({ ...open, estimatedCost: e.target.value })} /></Field>
        <Field label="Garage / vendor" className="col-span-2"><input className={inputCls} value={open.vendor} onChange={(e) => setOpen({ ...open, vendor: e.target.value })} /></Field>
        <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={open.outOfService} onChange={(e) => setOpen({ ...open, outOfService: e.target.checked })} />Vehicle is unsafe / out of service until fixed</label></div>
        <div className="mt-5 flex justify-end gap-2"><button className={btnGhost} onClick={() => setOpen(null)}>Cancel</button><button className={btnPrimary} disabled={!open.title || !open.vehicleId} onClick={save}>Open work order</button></div></Modal>)}
    </div>
  );
};

/* ---------- Inspections ---------- */
const InspectTab: React.FC<P> = ({ state, add, remove, canDelete, vName, who }) => {
  const [o, setO] = useState<any>(null);
  const start = () => setO({ vehicleId: state.vehicles[0]?.id, date: todayStr(), driver: state.vehicles[0]?.driver || '', odometer: '', checks: Object.fromEntries(CHECKS.map((c) => [c, true])), remarks: '' });
  const failed = o ? CHECKS.filter((c) => !o.checks[c]) : [];
  const save = async (raise: boolean) => {
    await add('inspections', { vehicleId: o.vehicleId, date: o.date, driver: o.driver, odometer: +o.odometer, checks: o.checks, remarks: o.remarks, failed });
    if (raise && failed.length) await add('repairs', { vehicleId: o.vehicleId, title: `Inspection failures: ${failed.join(', ')}`, description: o.remarks, priority: 'High', status: 'Reported', reportedBy: who, reportedDate: o.date, outOfService: false });
    setO(null);
  };
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button className={btnPrimary} onClick={start}><Plus className="w-3.5 h-3.5" />New daily inspection</button></div>
      {state.inspections.length === 0 ? <Empty icon={ClipboardCheck} title="No inspections yet" text="Drivers complete a 12-point pre-trip check each day. Any failure can open a repair work order in one tap." /> :
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">{[...state.inspections].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60).map((i) => (
          <div key={i.id} className="p-3.5 flex flex-wrap items-center gap-3 text-sm"><span className="tabular-nums text-slate-500 w-24">{i.date}</span><span className="font-semibold">{vName(i.vehicleId)}</span><span className="text-slate-500">{i.driver}</span>
            <span className="ml-auto flex items-center gap-2">{i.failed.length ? <Pill t="red">{i.failed.length} failed: {i.failed.slice(0, 2).join(', ')}{i.failed.length > 2 ? '…' : ''}</Pill> : <Pill t="green">All 12 passed</Pill>}
              {canDelete && <button className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg" aria-label="Delete inspection" onClick={() => confirm('Delete this inspection?') && remove('inspections', i.id)}><Trash2 className="w-3.5 h-3.5" /></button>}</span></div>))}</div>}
      {o && (<Modal title="Daily pre-trip inspection" onClose={() => setO(null)} wide><div className="grid sm:grid-cols-3 gap-3">
        <Field label="Vehicle"><select className={inputCls} value={o.vehicleId} onChange={(e) => setO({ ...o, vehicleId: e.target.value, driver: state.vehicles.find((x) => x.id === e.target.value)?.driver || o.driver })}>{state.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Driver"><input className={inputCls} value={o.driver} onChange={(e) => setO({ ...o, driver: e.target.value })} /></Field>
        <Field label="Odometer (km) *"><input type="number" className={inputCls} value={o.odometer} onChange={(e) => setO({ ...o, odometer: e.target.value })} /></Field></div>
        <div className="mt-4 grid sm:grid-cols-2 gap-2">{CHECKS.map((c) => (
          <button key={c} type="button" onClick={() => setO({ ...o, checks: { ...o.checks, [c]: !o.checks[c] } })} className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-semibold ${o.checks[c] ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-700'}`}>{c}<span className="text-[11px]">{o.checks[c] ? 'Pass' : 'FAIL'}</span></button>))}</div>
        <Field label="Remarks" className="mt-3"><textarea rows={2} className={inputCls} value={o.remarks} onChange={(e) => setO({ ...o, remarks: e.target.value })} /></Field>
        <div className="mt-5 flex flex-wrap justify-end gap-2"><button className={btnGhost} onClick={() => setO(null)}>Cancel</button>
          {failed.length > 0 && <button className={btnGhost} disabled={!+o.odometer} onClick={() => save(true)}>Save &amp; open repair</button>}
          <button className={btnPrimary} disabled={!+o.odometer} onClick={() => save(false)}>Save inspection</button></div></Modal>)}
    </div>
  );
};

/* ---------- Costs ---------- */
const CostsTab: React.FC<P> = ({ state }) => {
  const [range, setRange] = useState<'month' | '90' | 'all'>('90');
  const from = range === 'all' ? '0000' : range === 'month' ? todayStr().slice(0, 7) + '-01' : new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  const rows = state.vehicles.map((v) => {
    const fuel = state.fuel.filter((x) => x.vehicleId === v.id && x.date >= from); const m = state.maintenance.filter((x) => x.vehicleId === v.id && x.date >= from); const r = state.repairs.filter((x) => x.vehicleId === v.id && (x.completedDate || x.reportedDate) >= from);
    const odos = fuel.map((x) => x.odometer); const km = odos.length > 1 ? Math.max(...odos) - Math.min(...odos) : 0;
    const fuelC = fuel.reduce((s, x) => s + x.cost, 0), mC = m.reduce((s, x) => s + x.cost, 0), rC = r.reduce((s, x) => s + (x.actualCost ?? x.estimatedCost ?? 0), 0);
    return { name: v.name, Fuel: fuelC, Maintenance: mC, Repairs: rC, total: fuelC + mC + rC, km, perKm: km ? (fuelC + mC + rC) / km : 0 };
  });
  const total = rows.reduce((s, r) => s + r.total, 0);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2"><div className="inline-flex rounded-xl bg-white border border-slate-200 p-0.5 text-xs font-bold">{([['month', 'This month'], ['90', 'Last 90 days'], ['all', 'All time']] as const).map(([k, l]) => <button key={k} onClick={() => setRange(k)} className={`px-3 py-1.5 rounded-[10px] ${range === k ? 'bg-leaf-600 text-white' : 'text-slate-500'}`}>{l}</button>)}</div>
        <button className={btnGhost} onClick={() => downloadCsv('fleet-costs.csv', [['Vehicle', 'Fuel', 'Maintenance', 'Repairs', 'Total', 'km driven', 'Cost per km'], ...rows.map((r) => [r.name, r.Fuel, r.Maintenance, r.Repairs, r.total, r.km, r.perKm.toFixed(0)])])}><Download className="w-3.5 h-3.5" />Export CSV</button></div>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5"><div className="flex items-baseline justify-between mb-3"><h3 className="font-display font-semibold">Running cost by vehicle</h3><div className="text-sm font-bold tabular-nums">{naira(total)}</div></div>
        <div className="h-64"><ResponsiveContainer><BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dce5da" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} /><Tooltip formatter={(v: any) => naira(Number(v) || 0)} /><Legend />
          <Bar dataKey="Fuel" stackId="a" fill="#25a24a" /><Bar dataKey="Maintenance" stackId="a" fill="#f7b32b" /><Bar dataKey="Repairs" stackId="a" fill="#9340e0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto"><table className="w-full text-sm min-w-[600px]"><thead><tr className="text-[11px] uppercase tracking-wider text-slate-400 text-left"><th className="p-3">Vehicle</th><th className="text-right">Fuel</th><th className="text-right">Maintenance</th><th className="text-right">Repairs</th><th className="text-right">Total</th><th className="text-right pr-3">₦ / km</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{rows.map((r) => <tr key={r.name}><td className="p-3 font-semibold">{r.name}</td><td className="text-right tabular-nums">{naira(r.Fuel)}</td><td className="text-right tabular-nums">{naira(r.Maintenance)}</td><td className="text-right tabular-nums">{naira(r.Repairs)}</td><td className="text-right tabular-nums font-bold">{naira(r.total)}</td><td className="text-right pr-3 tabular-nums">{r.perKm ? naira(r.perKm) : '—'}</td></tr>)}</tbody></table></div>
    </div>
  );
};

export default FleetOperationsModule;
