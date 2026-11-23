import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  ClipboardCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  Users,
  Building,
  PackageCheck,
  Plus,
  ArrowRight,
  Eye,
  FileText,
  Activity,
  Calendar,
  Sparkles,
  Phone,
  Droplet,
  Sparkle,
  BookOpen,
  Lock,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';

export const HOSDailyOperationsModule: React.FC = () => {
  const {
    currentUser,
    stats,
    attendance,
    operationalSupplies,
    updateSupplyItem,
    addStockItem,
    issueStockItem,
    receiveStockItem,
    canManageInventory,
    triggerRestrictedNotice,
    movementEntries,
    addMovementEntry,
    clinicVisits,
    addClinicVisit,
    issues,
    escalateIssue,
    setActiveTab,
  } = useSchool();

  const [activeSubTab, setActiveSubTab] = useState<
    'readiness' | 'safety' | 'environment' | 'movement' | 'clinic' | 'workload'
  >('readiness');

  // Stock Inventory Management State (Admin & Executive Director only)
  const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
  const [newStockItem, setNewStockItem] = useState('');
  const [newStockCategory, setNewStockCategory] = useState<
    'Teaching Materials' | 'Office & Paper' | 'Cleaning & Hygiene' | 'First Aid / Health' | 'Lab / Practical'
  >('Teaching Materials');
  const [newStockUnit, setNewStockUnit] = useState('Packs');
  const [newStockOpening, setNewStockOpening] = useState(50);
  const [newStockMin, setNewStockMin] = useState(15);
  const [newStockReorder, setNewStockReorder] = useState(20);

  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [selectedStockId, setSelectedStockId] = useState<string | null>(null);
  const [issueQty, setIssueQty] = useState(5);
  const [issueRecipient, setIssueRecipient] = useState('Science Laboratory / Classroom');

  // New Movement Form Modal state
  const [isNewMovementOpen, setIsNewMovementOpen] = useState(false);
  const [movName, setMovName] = useState('');
  const [movRole, setMovRole] = useState('Staff');
  const [movDest, setMovDest] = useState('');
  const [movPurpose, setMovPurpose] = useState('');
  const [movAuth, setMovAuth] = useState(currentUser.name);

  // Safety checklist state
  const [safetyChecklist, setSafetyChecklist] = useState([
    { id: 'sec-1', label: 'Main security gates functional and manned by uniform guards', checked: true, critical: true },
    { id: 'sec-2', label: 'Visitor digital register & ID lanyard protocol enforced at reception', checked: true, critical: true },
    { id: 'sec-3', label: 'Playground equipment and soccer pitch perimeter inspected for hazards', checked: true, critical: false },
    { id: 'sec-4', label: 'Electrical distribution boards locked and surge monitors verified', checked: true, critical: true, note: 'Distribution panel surge arrestors operational' },
    { id: 'sec-5', label: 'Emergency fire exits and corridors free of obstructions', checked: true, critical: true },
    { id: 'sec-6', label: 'First aid kits verified in Sick Bay and Primary block', checked: true, critical: false },
    { id: 'sec-7', label: 'Water pump & potable water distribution verified across campus facilities', checked: false, critical: true, note: 'ISS-2026-092 replacement underway' },
    { id: 'sec-8', label: 'Classroom fans, lighting, and ventilation functional across all wings', checked: true, critical: false },
  ]);

  const toggleSafety = (id: string) => {
    setSafetyChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movName || !movDest || !movPurpose) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    addMovementEntry({
      name: movName,
      role: movRole,
      date: new Date().toISOString().split('T')[0],
      timeOut: timeStr,
      timeIn: 'Pending',
      destination: movDest,
      purpose: movPurpose,
      authorizedBy: movAuth,
      status: 'Out',
    });
    setMovName('');
    setMovDest('');
    setMovPurpose('');
    setIsNewMovementOpen(false);
  };

  const lowStockSupplies = operationalSupplies.filter(
    (s) => s.status === 'Low Stock' || s.status === 'Out of Stock' || s.status === 'Reorder Required'
  );

  return (
    <div className="space-y-6 text-left">
      {/* Header Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 rounded border border-blue-200">
              Master Operational Standard
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Daily HOS & Admin Operations Hub</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Head of School & Admin Daily Operational Operations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Daily inspection checklist, essential material readiness, safety audit, digital movement book, and Ilimbe clinic register.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewMovementOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Movement</span>
          </button>
        </div>
      </div>

      {/* Quick Indicator Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Staff Present Today</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {attendance[0]?.staffPresent || 32} / {attendance[0]?.staffTotal || 35}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
            {stats.staffPresentPercentage}% on active duty
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Active Learners Present</span>
            <User className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {attendance[0]?.studentPresent ?? (stats.totalStudents > 0 ? stats.totalStudents : 0)} / {attendance[0]?.studentTotal || stats.totalStudents || 0}
          </div>
          <div className="text-[11px] text-blue-700 mt-0.5 font-medium">
            {attendance[0] && attendance[0].studentTotal > 0
              ? `${((attendance[0].studentPresent / attendance[0].studentTotal) * 100).toFixed(1)}% student attendance`
              : stats.totalStudents > 0
              ? '100% student attendance'
              : '0% student attendance'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Stock Reorder Alerts</span>
            <PackageCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {lowStockSupplies.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Markers, phonics readers & lab reagents
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px]">Ilimbe Clinic Log</span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {clinicVisits.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            All minor; 100% parental consent verified
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
        <button
          onClick={() => setActiveSubTab('readiness')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'readiness'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Operational Materials & Stock ({operationalSupplies.length})
        </button>
        <button
          onClick={() => setActiveSubTab('safety')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'safety'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Safety & Security Inspection Checklist
        </button>
        <button
          onClick={() => setActiveSubTab('environment')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'environment'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Hygiene & Restroom Walkthrough
        </button>
        <button
          onClick={() => setActiveSubTab('movement')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'movement'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Digital Movement Book ({movementEntries.length})
        </button>
        <button
          onClick={() => setActiveSubTab('clinic')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'clinic'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ilimbe Health & Sick Bay Register
        </button>
        <button
          onClick={() => setActiveSubTab('workload')}
          className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
            activeSubTab === 'workload'
              ? 'bg-white text-slate-900 shadow-2xs font-semibold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Staff Workload & Conduct Monitoring
        </button>
      </div>

      {/* SUBTAB 1: Operational Materials & Stock Readiness */}
      {activeSubTab === 'readiness' && (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                School Operational Readiness & Essential Materials Register
              </h3>
              <p className="text-xs text-slate-500">
                Section 12 & 18: Tracking markers, paper, toner, first aid supplies, reagents, and hygiene cleaners.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 mr-1">
                Custody: <strong>Ms. Damilola Sikirullahi (Admin)</strong>
              </span>
              {canManageInventory ? (
                <button
                  type="button"
                  onClick={() => setIsAddStockModalOpen(true)}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Stock Item</span>
                </button>
              ) : (
                <span className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>View Only (HOS)</span>
                </span>
              )}
            </div>
          </div>

          {/* Role Inventory Scoping Notice */}
          {!canManageInventory ? (
            <div className="mx-4 mt-3 p-3 rounded-lg bg-indigo-50/70 border border-indigo-200/80 text-xs flex items-center justify-between text-indigo-950">
              <span className="flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>
                  <strong>View-Only Stock Inventory:</strong> Head of School has visibility into all operational stock balances. Stock addition, issuance, and subtraction are restricted to Administration & Executive Directorate.
                </span>
              </span>
              <span className="px-2 py-0.5 rounded bg-white text-indigo-700 text-[9px] font-bold border border-indigo-200 uppercase font-mono shrink-0">
                View Only (No Issue / Subtract)
              </span>
            </div>
          ) : (
            <div className="mx-4 mt-3 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-xs flex items-center justify-between text-emerald-950">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  <strong>Stock Administration Active:</strong> You hold full custody to add new supplies, receive shipments (+), and issue stock (-) to departments with audit trails.
                </span>
              </span>
              <span className="px-2 py-0.5 rounded bg-white text-emerald-800 text-[9px] font-bold border border-emerald-300 uppercase font-mono shrink-0">
                Authorized
              </span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Essential Item</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Opening</th>
                  <th className="py-3 px-4 font-semibold">Usage</th>
                  <th className="py-3 px-4 font-semibold">Current Stock</th>
                  <th className="py-3 px-4 font-semibold">Min Threshold</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operationalSupplies.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {item.item}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{item.category}</td>
                    <td className="py-3 px-4 tabular-nums font-mono">{item.openingBalance} {item.unit}</td>
                    <td className="py-3 px-4 tabular-nums font-mono text-slate-500">{item.usage} {item.unit}</td>
                    <td className="py-3 px-4 tabular-nums font-mono font-bold text-slate-900">
                      {item.closingBalance} {item.unit}
                    </td>
                    <td className="py-3 px-4 tabular-nums font-mono text-slate-500">
                      {item.minLevel} {item.unit}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          item.status === 'Available'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : item.status === 'Low Stock'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canManageInventory ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStockId(item.id);
                              setIssueQty(1);
                              setIsIssueModalOpen(true);
                            }}
                            disabled={item.closingBalance <= 0}
                            className="px-2 py-0.5 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition-colors cursor-pointer disabled:opacity-40"
                            title="Issue / Subtract stock to department"
                          >
                            - Issue
                          </button>
                          <button
                            type="button"
                            onClick={() => receiveStockItem(item.id, 20)}
                            className="px-2 py-0.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded transition-colors cursor-pointer"
                            title="Restock +20 units"
                          >
                            + Restock
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            triggerRestrictedNotice(
                              'Stock Issuance & Subtraction',
                              'Admin Officer or Executive Director',
                              'The Head of School has view-only rights to stock inventories. Adding, subtracting, or issuing materials is restricted to School Administration and Executive Directorate.'
                            )
                          }
                          className="px-2 py-0.5 text-[10px] font-medium text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Restricted from issuing or subtracting materials"
                        >
                          <Lock className="w-3 h-3 text-slate-400" />
                          <span>View Only</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: Safety & Security Checklist */}
      {activeSubTab === 'safety' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Daily Safety, Security & Safeguarding Inspection Checklist (Section 6)
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Mandatory end-of-morning walkthrough by Head of School & Security Lead. Items flagged as non-compliant automatically trigger critical management review.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
              {safetyChecklist.filter((s) => s.checked).length} of {safetyChecklist.length} Verified Safe
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {safetyChecklist.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleSafety(item.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  item.checked
                    ? 'bg-emerald-50/40 border-emerald-200 text-slate-900'
                    : 'bg-rose-50/40 border-rose-200 text-rose-950'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleSafety(item.id)}
                  className="mt-0.5 accent-emerald-600 rounded cursor-pointer"
                />
                <div className="flex-1 text-xs">
                  <div className="font-semibold">{item.label}</div>
                  {item.note && (
                    <div className="text-[11px] text-amber-800 font-medium mt-0.5">
                      ⚠️ Status Note: {item.note}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    {item.critical && (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 bg-rose-100 text-rose-800 rounded">
                        Mandatory Security
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      {item.checked ? 'Checked & Compliant' : 'Requires Attention'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: Hygiene & Restroom Walkthrough */}
      {activeSubTab === 'environment' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Daily Environmental & Restroom Inspection Walkthrough (Section 7 & 31)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Managed by Floor Managers & Cleaning Lead. Evaluates cleanliness, toilet functionality, running water, soap, and tissue availability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-slate-900">Primary Wing Restrooms</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                  Grade A (Clean)
                </span>
              </div>
              <ul className="space-y-1.5 text-slate-600 text-[11px]">
                <li>• Water availability: Constant running tap</li>
                <li>• Soap & tissue: Fully stocked in all 4 cubicles</li>
                <li>• Cleaners on duty: 2 designated primary staff</li>
                <li>• Floor Manager initial: Signed 11:00 AM</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-slate-900">Secondary Wing Restrooms</span>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-bold">
                  Grade B (Good)
                </span>
              </div>
              <ul className="space-y-1.5 text-slate-600 text-[11px]">
                <li>• Water availability: Supported by reserve tank</li>
                <li>• Soap & tissue: Replenished 12:30 PM</li>
                <li>• Cleaners on duty: 2 secondary attendants</li>
                <li>• Digital QR verification instituted</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-slate-900">Campus Facilities & Restroom Hygiene</span>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold">
                  Monitored
                </span>
              </div>
              <ul className="space-y-1.5 text-slate-600 text-[11px]">
                <li>• Auxiliary campus reserve tanker engaged for campus facilities</li>
                <li>• Morning inspection completed by supervisor</li>
                <li>• Waste evacuation completed 08:30 AM</li>
                <li>• Zero odor infractions logged today</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: Digital Movement Book */}
      {activeSubTab === 'movement' && (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Official Digital Movement Book (Section 14)
              </h3>
              <p className="text-xs text-slate-500">
                Logging all staff and driver movements outside the school compound during instructional hours.
              </p>
            </div>
            <button
              onClick={() => setIsNewMovementOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Movement</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Staff Name</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Time Out</th>
                  <th className="py-3 px-4 font-semibold">Time In</th>
                  <th className="py-3 px-4 font-semibold">Destination</th>
                  <th className="py-3 px-4 font-semibold">Purpose</th>
                  <th className="py-3 px-4 font-semibold">Authorized By</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movementEntries.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 text-slate-600">{m.role}</td>
                    <td className="py-3 px-4 font-mono">{m.timeOut}</td>
                    <td className="py-3 px-4 font-mono">{m.timeIn}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{m.destination}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{m.purpose}</td>
                    <td className="py-3 px-4 text-slate-500">{m.authorizedBy}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          m.status === 'Returned'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 5: Ilimbe Clinic Register */}
      {activeSubTab === 'clinic' && (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Ilimbe Health & Sick Bay Operational Log (Section 30)
              </h3>
              <p className="text-xs text-slate-500">
                Confidential clinic record of daily student/staff visits, medication administered, first aid, and parental contact verification.
              </p>
            </div>
            <span className="text-xs text-slate-500">
              Registered Nurse on Duty: <strong>Nurse Joy Olatunbosun (RN)</strong>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">Patient Name</th>
                  <th className="py-3 px-4 font-semibold">Type & Class</th>
                  <th className="py-3 px-4 font-semibold">Time</th>
                  <th className="py-3 px-4 font-semibold">Reason for Visit</th>
                  <th className="py-3 px-4 font-semibold">Treatment Provided</th>
                  <th className="py-3 px-4 font-semibold">Medication</th>
                  <th className="py-3 px-4 font-semibold">Parent Contacted</th>
                  <th className="py-3 px-4 font-semibold">Current State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clinicVisits.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{c.patientName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {c.patientType} {c.className ? `(${c.className})` : ''}
                    </td>
                    <td className="py-3 px-4 font-mono">{c.time}</td>
                    <td className="py-3 px-4 text-slate-700">{c.reasonForVisit}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">{c.treatmentProvided}</td>
                    <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">{c.medicationGiven}</td>
                    <td className="py-3 px-4">
                      {c.parentContacted ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-slate-400">Not required</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 6: Staff Workload & Professional Conduct */}
      {activeSubTab === 'workload' && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Staff Workload, Professional Conduct & Delegation Matrix (Section 10 & 11)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              The Head of School monitors teaching load distribution, punctual arrival, classroom preparedness, and identifies teachers requiring redistribution or additional assistants.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200">
              <span className="font-bold text-emerald-900 text-xs uppercase tracking-wider block mb-1">
                Optimal Load & Punctual (78 Staff)
              </span>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Operating within standard 18–22 teaching periods per week. 100% on-time lesson plan delivery and assembly coordination.
              </p>
            </div>

            <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200">
              <span className="font-bold text-amber-900 text-xs uppercase tracking-wider block mb-1">
                High Workload Flagged (6 Staff)
              </span>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                Teaching &gt; 24 periods due to dual subject assignments in Senior Secondary. Assistant teachers assigned to relieve marking load for Year 10.
              </p>
            </div>

            <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-200">
              <span className="font-bold text-indigo-900 text-xs uppercase tracking-wider block mb-1">
                Staff Development & Coaching (6 Staff)
              </span>
              <p className="text-indigo-800 text-[11px] leading-relaxed">
                Enrolled in Cambridge Checkpoint instructional coaching and digital phonics assessment training under Head Primary Grace Femmy.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Movement Log */}
      {isNewMovementOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Log Staff/Driver Movement</h3>
              <button
                onClick={() => setIsNewMovementOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMovement} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Staff Member Name</label>
                <input
                  type="text"
                  required
                  value={movName}
                  onChange={(e) => setMovName(e.target.value)}
                  placeholder="e.g. Mr. Emmanuel Bamidele"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Role / Designation</label>
                <input
                  type="text"
                  required
                  value={movRole}
                  onChange={(e) => setMovRole(e.target.value)}
                  placeholder="e.g. Transport Driver / Admin Assistant"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Destination</label>
                <input
                  type="text"
                  required
                  value={movDest}
                  onChange={(e) => setMovDest(e.target.value)}
                  placeholder="e.g. Sanden AC Workshop, Ikeja"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Purpose of Movement</label>
                <textarea
                  required
                  rows={2}
                  value={movPurpose}
                  onChange={(e) => setMovPurpose(e.target.value)}
                  placeholder="e.g. Deliver vehicle spare part for bench test"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Authorized By</label>
                <input
                  type="text"
                  required
                  value={movAuth}
                  onChange={(e) => setMovAuth(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-slate-400 bg-slate-50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewMovementOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg shadow-2xs cursor-pointer"
                >
                  Log Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Issue Stock Modal (Admin & Executive Director only) */}
      {isIssueModalOpen && selectedStockId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl text-left animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Issue / Subtract Stock Materials</h3>
                <p className="text-xs text-slate-500">Record physical dispatch and decrease inventory ledger balance.</p>
              </div>
              <button
                onClick={() => setIsIssueModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {(() => {
              const currentItem = operationalSupplies.find((s) => s.id === selectedStockId);
              if (!currentItem) return null;

              const handleIssueSubmit = (e: React.FormEvent) => {
                e.preventDefault();
                issueStockItem(currentItem.id, issueQty, issueRecipient);
                setIsIssueModalOpen(false);
                setSelectedStockId(null);
              };

              return (
                <form onSubmit={handleIssueSubmit} className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                    <div className="font-bold text-slate-900">{currentItem.item}</div>
                    <div className="text-slate-500 flex justify-between">
                      <span>Category: {currentItem.category}</span>
                      <span className="font-mono font-bold text-indigo-700">
                        Available: {currentItem.closingBalance} {currentItem.unit}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Quantity to Issue ({currentItem.unit}) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={currentItem.closingBalance}
                      required
                      value={issueQty}
                      onChange={(e) => setIssueQty(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Issued To (Department / Teacher / Usage) *
                    </label>
                    <input
                      type="text"
                      required
                      value={issueRecipient}
                      onChange={(e) => setIssueRecipient(e.target.value)}
                      placeholder="e.g. Chemistry Lab - Mr. Okehi Sheidu"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsIssueModalOpen(false)}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-2xs cursor-pointer"
                    >
                      Confirm Dispatch & Subtract Stock
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL 3: Add Stock Item Modal (Admin & Executive Director only) */}
      {isAddStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl text-left animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Add New Inventory Stock Item</h3>
                <p className="text-xs text-slate-500">Authorized: Administration & Executive Directorate</p>
              </div>
              <button
                onClick={() => setIsAddStockModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStockItem.trim()) return;
                addStockItem({
                  item: newStockItem.trim(),
                  category: newStockCategory,
                  openingBalance: newStockOpening,
                  purchases: 0,
                  usage: 0,
                  closingBalance: newStockOpening,
                  minLevel: newStockMin,
                  reorderLevel: newStockReorder,
                  unit: newStockUnit,
                  status: newStockOpening <= newStockMin ? 'Low Stock' : 'Available',
                  responsiblePerson: `${currentUser.name} (${currentUser.role})`,
                });
                setIsAddStockModalOpen(false);
                setNewStockItem('');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={newStockItem}
                  onChange={(e) => setNewStockItem(e.target.value)}
                  placeholder="e.g. Bunsen Burners / A4 Bond Paper"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <select
                    value={newStockCategory}
                    onChange={(e) => setNewStockCategory(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Teaching Materials">Teaching Materials</option>
                    <option value="Office & Paper">Office & Paper</option>
                    <option value="Cleaning & Hygiene">Cleaning & Hygiene</option>
                    <option value="First Aid / Health">First Aid / Health</option>
                    <option value="Lab / Practical">Lab / Practical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    required
                    value={newStockUnit}
                    onChange={(e) => setNewStockUnit(e.target.value)}
                    placeholder="e.g. Reams, Packs, Sets"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Opening Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newStockOpening}
                    onChange={(e) => setNewStockOpening(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Min Threshold</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newStockMin}
                    onChange={(e) => setNewStockMin(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Reorder Level</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newStockReorder}
                    onChange={(e) => setNewStockReorder(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddStockModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-2xs cursor-pointer"
                >
                  Save Stock Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
