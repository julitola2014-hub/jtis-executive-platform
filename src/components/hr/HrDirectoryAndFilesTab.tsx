import React, { useState, useMemo } from 'react';
import {
  Search,
  Trash2,
  RefreshCw,
  FileText,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  X,
  Plus,
  Award,
  Phone,
  Building2,
} from 'lucide-react';
import {
  HrPersonnelItem,
  PersonnelDossier,
  PayStructureType,
  ClearanceStatus,
  buildHrHeaders,
  formatNaira,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrDirectoryAndFilesTabProps {
  personnel: HrPersonnelItem[];
  currentUser: { id: string; name: string; role: string };
  canDeleteStaff: boolean;
  isPayrollAuthorized: boolean;
  onRefresh: () => Promise<void>;
  onDeleteSingleStaff: (staffId: string) => Promise<{ success: boolean; message: string }>;
  onBulkDeleteStaff: (staffIds: string[]) => Promise<{ success: boolean; deletedCount: number; message: string }>;
  onOpenOnboard?: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PAY_STRUCTURE_LABELS: Record<PayStructureType, string> = {
  SALARIED: 'Salaried Full-Time',
  HOURLY: 'Hourly Support',
  PART_TIME_COACH: 'Part-Time Coach',
  SUBSTITUTE: 'Substitute Rate',
};

export const HrDirectoryAndFilesTab: React.FC<HrDirectoryAndFilesTabProps> = ({
  personnel,
  currentUser,
  canDeleteStaff,
  isPayrollAuthorized,
  onRefresh,
  onDeleteSingleStaff,
  onBulkDeleteStaff,
  onOpenOnboard,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [payFilter, setPayFilter] = useState<'ALL' | PayStructureType>('ALL');
  const [clearanceFilter, setClearanceFilter] = useState<'ALL' | 'CLEARED' | 'NEEDS_ATTENTION'>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Delete confirmation modals (never window.confirm)
  const [singleDeleteTarget, setSingleDeleteTarget] = useState<HrPersonnelItem | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Digital Personnel File Editor modal
  const [editingStaff, setEditingStaff] = useState<HrPersonnelItem | null>(null);
  const [dossierForm, setDossierForm] = useState<PersonnelDossier | null>(null);
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [newCertName, setNewCertName] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertDate, setNewCertDate] = useState('');
  const [isSavingDossier, setIsSavingDossier] = useState(false);

  const departments = useMemo(() => {
    const set = new Set<string>();
    personnel.forEach((p) => {
      if (p.department) set.add(p.department);
    });
    return Array.from(set).sort();
  }, [personnel]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return personnel.filter((p) => {
      const matchQuery =
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.staffId.toLowerCase().includes(q) ||
        (p.position || '').toLowerCase().includes(q) ||
        (p.department || '').toLowerCase().includes(q) ||
        (p.dossier?.trcnNumber || '').toLowerCase().includes(q);
      const matchDept = deptFilter === 'All' || p.department === deptFilter;
      const matchPay = payFilter === 'ALL' || p.dossier?.payConfig?.payStructure === payFilter;
      const isCleared =
        p.dossier?.safeguarding?.dbsStatus === 'CLEARED' &&
        p.dossier?.safeguarding?.policeClearanceStatus === 'CLEARED';
      const matchClearance =
        clearanceFilter === 'ALL' ||
        (clearanceFilter === 'CLEARED' && isCleared) ||
        (clearanceFilter === 'NEEDS_ATTENTION' && !isCleared);
      return matchQuery && matchDept && matchPay && matchClearance;
    });
  }, [personnel, search, deptFilter, payFilter, clearanceFilter]);

  const filteredKeys = useMemo(() => filtered.map((p) => p.staffId || p.id), [filtered]);
  const allFilteredSelected =
    filteredKeys.length > 0 && filteredKeys.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredKeys.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredKeys])));
    }
  };

  const toggleSelectOne = (key: string) => {
    setSelectedIds((prev) =>
      prev.includes(key) ? prev.filter((id) => id !== key) : [...prev, key]
    );
  };

  const openDossierEditor = (staff: HrPersonnelItem) => {
    setEditingStaff(staff);
    setDossierForm(JSON.parse(JSON.stringify(staff.dossier)));
    setContactPhone(staff.phone || '');
    setContactEmail(staff.email || '');
    setNewCertName('');
    setNewCertIssuer('');
    setNewCertDate('');
  };

  const handleSaveDossier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !dossierForm) return;
    setIsSavingDossier(true);
    try {
      const res = await appFetch(`/api/hr/personnel/${encodeURIComponent(editingStaff.staffId)}`, {
        method: 'PUT',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          ...dossierForm,
          phone: contactPhone,
          email: contactEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update personnel file.');
      }
      onNotify('success', data.message || `Updated personnel file for ${editingStaff.fullName}.`);
      setEditingStaff(null);
      setDossierForm(null);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message || 'Could not save personnel file.');
    } finally {
      setIsSavingDossier(false);
    }
  };

  const handleSyncRoster = async () => {
    setIsSyncing(true);
    try {
      const res = await appFetch('/api/hr/staff/sync-registry', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Sync failed.');
      onNotify('success', data.message || 'Synchronized staff directory and check-in roster 1:1.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message || 'Failed to sync staff registry.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!singleDeleteTarget) return;
    setIsDeleting(true);
    try {
      const key = singleDeleteTarget.staffId || singleDeleteTarget.id;
      const res = await onDeleteSingleStaff(key);
      if (res.success) {
        onNotify('success', res.message);
        setSelectedIds((prev) => prev.filter((id) => id !== key));
        setSingleDeleteTarget(null);
        await onRefresh();
      } else {
        onNotify('error', res.message || 'Could not delete staff member.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsDeleting(true);
    try {
      const res = await onBulkDeleteStaff(selectedIds);
      if (res.success) {
        onNotify('success', res.message);
        setSelectedIds([]);
        setIsBulkDeleteModalOpen(false);
        await onRefresh();
      } else {
        onNotify('error', res.message || 'Bulk delete failed.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar & Bulk Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-lg border border-slate-200">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, staff ID, TRCN, role..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium text-slate-700"
          >
            <option value="All">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium text-slate-700"
          >
            <option value="ALL">All Pay Structures</option>
            <option value="SALARIED">Salaried Full-Time</option>
            <option value="HOURLY">Hourly Support</option>
            <option value="PART_TIME_COACH">Part-Time Coach</option>
            <option value="SUBSTITUTE">Substitute Rate</option>
          </select>

          <select
            value={clearanceFilter}
            onChange={(e) => setClearanceFilter(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-medium text-slate-700"
          >
            <option value="ALL">All Safeguarding Statuses</option>
            <option value="CLEARED">Fully Cleared (DBS + Police)</option>
            <option value="NEEDS_ATTENTION">Pending / Expiring Clearance</option>
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {canDeleteStaff && (
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedIds.length > 0
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-700'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
              title="Select one or more staff checkboxes to bulk remove non-staff or outdated entries"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Bulk Delete ({selectedIds.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSyncRoster}
            disabled={isSyncing}
            className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            title="Align attendance check-in roster 1:1 with verified staff directory"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>Sync Roster</span>
          </button>

          {onOpenOnboard && (
            <button
              type="button"
              onClick={onOpenOnboard}
              className="px-3 py-1.5 rounded-md text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Onboard Staff</span>
            </button>
          )}
        </div>
      </div>

      {/* Selection Banner when checkboxes selected */}
      {selectedIds.length > 0 && canDeleteStaff && (
        <div className="px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-rose-900">
            <strong className="font-mono tabular-nums">{selectedIds.length}</strong> staff record(s) selected for portal cleanup or bulk removal.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1 rounded border border-rose-300 bg-white text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer whitespace-nowrap"
            >
              Clear Selection
            </button>
            <button
              type="button"
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-3 py-1 rounded bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Digital Staff Records & Personnel Files Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong> of{' '}
            <strong className="font-mono tabular-nums text-slate-900">{personnel.length}</strong> active personnel files
          </span>
          <span className="text-[11px] text-slate-500">
            Linked live to Attendance Register, Leave Coverage &amp; Payroll
          </span>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider sticky top-0 z-10">
              <tr>
                {canDeleteStaff && (
                  <th className="py-2.5 px-3 w-9 text-center">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all filtered staff"
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                    />
                  </th>
                )}
                <th className="py-2.5 px-3">Staff Identity &amp; Role</th>
                <th className="py-2.5 px-3">Credentials &amp; Contract</th>
                <th className="py-2.5 px-3">Pay Structure</th>
                <th className="py-2.5 px-3">Linked Attendance</th>
                <th className="py-2.5 px-3">Safeguarding &amp; Emergency</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canDeleteStaff ? 7 : 6} className="py-12 text-center text-slate-400">
                    No staff records match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const rowKey = st.staffId || st.id;
                  const isSelected = selectedIds.includes(rowKey);
                  const d = st.dossier;
                  const dbsOk = d.safeguarding.dbsStatus === 'CLEARED';
                  const polOk = d.safeguarding.policeClearanceStatus === 'CLEARED';
                  const hasEmergency = Boolean(d.emergencyContact.name && d.emergencyContact.phone);

                  return (
                    <tr
                      key={rowKey}
                      className={`transition-colors ${
                        isSelected ? 'bg-rose-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      {canDeleteStaff && (
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(rowKey)}
                            aria-label={`Select ${st.fullName}`}
                            className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                          />
                        </td>
                      )}

                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{st.fullName}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                          <span className="font-mono text-slate-600">{st.staffId}</span>
                          <span>·</span>
                          <span className="truncate max-w-[180px]">{st.position || st.role}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span>{st.department}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Award className="w-3 h-3 text-indigo-600 shrink-0" />
                          <span>{d.highestQualification || st.qualificationLevel || 'B.Sc / B.Ed'}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 font-mono mt-0.5">
                          TRCN: {d.trcnNumber || 'Not Recorded'} · {d.employmentContract.contractType.replace('_', ' ')}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {d.certifications.length} cert(s) · {d.employmentContract.weeklyHours}h/wk
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">
                          {PAY_STRUCTURE_LABELS[d.payConfig.payStructure]}
                        </div>
                        {isPayrollAuthorized ? (
                          <div className="font-mono text-[11px] text-slate-700 tabular-nums mt-0.5">
                            {d.payConfig.payStructure === 'HOURLY' || d.payConfig.payStructure === 'PART_TIME_COACH'
                              ? `${formatNaira(d.payConfig.hourlyRate)}/hr`
                              : d.payConfig.payStructure === 'SUBSTITUTE'
                              ? `${formatNaira(d.payConfig.dailySubstituteRate)}/day`
                              : `${formatNaira(d.payConfig.baseMonthlySalary)}/mo`}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 font-mono">Restricted</div>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {st.liveTelemetry.attendanceRate}%{' '}
                          <span className="font-normal text-slate-500">
                            ({st.liveTelemetry.attendanceDaysPresent}/{st.liveTelemetry.attendanceDaysExpected || 22}d)
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5">
                          {st.liveTelemetry.lateArrivalsCount > 0 ? (
                            <span className="text-amber-700 font-semibold">
                              {st.liveTelemetry.lateArrivalsCount} late arrival(s)
                            </span>
                          ) : (
                            <span className="text-emerald-700">Zero late marks</span>
                          )}
                          {st.liveTelemetry.activeLeave && (
                            <span className="ml-1.5 text-rose-700 font-semibold">· On Leave</span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          {dbsOk && polOk ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>DBS &amp; Police Cleared</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>
                                DBS: {d.safeguarding.dbsStatus} · Pol: {d.safeguarding.policeClearanceStatus}
                              </span>
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>
                            {hasEmergency
                              ? `${d.emergencyContact.name} (${d.emergencyContact.phone})`
                              : 'Emergency contact missing'}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDossierEditor(st)}
                            className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Personnel File</span>
                          </button>

                          {canDeleteStaff && (
                            <button
                              type="button"
                              onClick={() => setSingleDeleteTarget(st)}
                              className="px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              title={`Delete ${st.fullName} off the portal`}
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Staff Delete Confirmation Modal */}
      {singleDeleteTarget && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setSingleDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Delete Staff Off Portal</h4>
                  <p className="text-[11px] text-slate-500">Permanent cross-store removal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSingleDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Permanently remove <strong className="text-slate-900">{singleDeleteTarget.fullName}</strong> (
              <span className="font-mono">{singleDeleteTarget.staffId}</span>, {singleDeleteTarget.department}) from
              the Staff Directory, Daily Attendance Check-In Roster, Payroll Run Calculations, and Cloud SQL?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setSingleDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmSingleDelete}
                className="px-4 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Removing...' : 'Confirm Permanent Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => !isDeleting && setIsBulkDeleteModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Bulk Delete {selectedIds.length} Staff Record(s)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Removes selected records across directory, check-in roster, and payroll
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100 text-xs">
              {personnel
                .filter((p) => selectedIds.includes(p.staffId || p.id))
                .map((p) => (
                  <div key={p.staffId} className="px-3 py-2 flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{p.fullName}</span>
                    <span className="font-mono text-[11px] text-slate-500">{p.staffId}</span>
                  </div>
                ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmBulkDelete}
                className="px-4 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting Selected...' : `Delete ${selectedIds.length} Staff Permanently`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Digital Personnel File & Contract Editor Modal */}
      {editingStaff && dossierForm && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/65 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => !isSavingDossier && setEditingStaff(null)}
        >
          <form
            onSubmit={handleSaveDossier}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-left"
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h4 className="text-sm font-bold">{editingStaff.fullName} — Digital Personnel File</h4>
                <p className="text-[11px] text-slate-300 font-mono">
                  {editingStaff.staffId} · {editingStaff.department} · {editingStaff.position}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* Credentials & Contract */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 space-y-3">
                  <h5 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                    1. Credentials &amp; Certifications
                  </h5>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Highest Qualification
                      </label>
                      <input
                        type="text"
                        value={dossierForm.highestQualification}
                        onChange={(e) =>
                          setDossierForm({ ...dossierForm, highestQualification: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        TRCN Registration No.
                      </label>
                      <input
                        type="text"
                        value={dossierForm.trcnNumber}
                        placeholder="e.g. TRCN/OY/2021/4821"
                        onChange={(e) =>
                          setDossierForm({ ...dossierForm, trcnNumber: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Recorded Certifications ({dossierForm.certifications.length})
                    </div>
                    {dossierForm.certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-slate-800">{cert.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {cert.issuer} · Issued {cert.issuedDate}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDossierForm({
                              ...dossierForm,
                              certifications: dossierForm.certifications.filter((c) => c.id !== cert.id),
                            })
                          }
                          className="text-rose-600 hover:text-rose-800 text-[10px] font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <input
                        type="text"
                        placeholder="Certification Name"
                        value={newCertName}
                        onChange={(e) => setNewCertName(e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-[11px]"
                      />
                      <input
                        type="text"
                        placeholder="Issuing Body"
                        value={newCertIssuer}
                        onChange={(e) => setNewCertIssuer(e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-[11px]"
                      />
                      <div className="flex gap-1">
                        <input
                          type="date"
                          value={newCertDate}
                          onChange={(e) => setNewCertDate(e.target.value)}
                          className="w-full px-1.5 py-1 border border-slate-300 rounded text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newCertName.trim()) return;
                            setDossierForm({
                              ...dossierForm,
                              certifications: [
                                ...dossierForm.certifications,
                                {
                                  id: `CERT-${Date.now().toString().slice(-5)}`,
                                  name: newCertName.trim(),
                                  issuer: newCertIssuer.trim() || 'Accredited Body',
                                  issuedDate: newCertDate || new Date().toISOString().split('T')[0],
                                  verified: true,
                                },
                              ],
                            });
                            setNewCertName('');
                            setNewCertIssuer('');
                            setNewCertDate('');
                          }}
                          className="px-2 py-1 bg-slate-900 text-white rounded font-bold cursor-pointer shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Employment Contract & Emergency Contact */}
                <div className="p-4 rounded-lg border border-slate-200 space-y-3">
                  <h5 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                    2. Employment Contract &amp; Emergency Contact
                  </h5>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Contract Type
                      </label>
                      <select
                        value={dossierForm.employmentContract.contractType}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            employmentContract: {
                              ...dossierForm.employmentContract,
                              contractType: e.target.value as any,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                      >
                        <option value="PERMANENT">Permanent Full-Time</option>
                        <option value="FIXED_TERM">Fixed-Term Contract</option>
                        <option value="PROBATIONARY">Probationary</option>
                        <option value="PART_TIME">Part-Time</option>
                        <option value="SUBSTITUTE_BANK">Substitute Bank</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Contract Ref / Hours per Week
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={dossierForm.employmentContract.documentRef}
                          onChange={(e) =>
                            setDossierForm({
                              ...dossierForm,
                              employmentContract: {
                                ...dossierForm.employmentContract,
                                documentRef: e.target.value,
                              },
                            })
                          }
                          className="w-2/3 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                        />
                        <input
                          type="number"
                          value={dossierForm.employmentContract.weeklyHours}
                          onChange={(e) =>
                            setDossierForm({
                              ...dossierForm,
                              employmentContract: {
                                ...dossierForm.employmentContract,
                                weeklyHours: Number(e.target.value || 40),
                              },
                            })
                          }
                          className="w-1/3 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Contract Start Date
                      </label>
                      <input
                        type="date"
                        value={dossierForm.employmentContract.startDate}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            employmentContract: {
                              ...dossierForm.employmentContract,
                              startDate: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Staff Phone &amp; Email
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Phone"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                        />
                        <input
                          type="email"
                          placeholder="Email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Emergency Contact Name
                      </label>
                      <input
                        type="text"
                        value={dossierForm.emergencyContact.name}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            emergencyContact: { ...dossierForm.emergencyContact, name: e.target.value },
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Relationship
                      </label>
                      <input
                        type="text"
                        placeholder="Spouse / Parent"
                        value={dossierForm.emergencyContact.relationship}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            emergencyContact: {
                              ...dossierForm.emergencyContact,
                              relationship: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Emergency Phone
                      </label>
                      <input
                        type="text"
                        value={dossierForm.emergencyContact.phone}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            emergencyContact: { ...dossierForm.emergencyContact, phone: e.target.value },
                          })
                        }
                        className="w-full px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Pay Structure & Safeguarding */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 space-y-3">
                  <h5 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                    3. Payroll Structure, Bank &amp; Tax Settings
                  </h5>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Pay Structure Type
                      </label>
                      <select
                        value={dossierForm.payConfig.payStructure}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: {
                              ...dossierForm.payConfig,
                              payStructure: e.target.value as PayStructureType,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-semibold"
                      >
                        <option value="SALARIED">Salaried Full-Time Teacher/Staff</option>
                        <option value="HOURLY">Hourly Support Staff</option>
                        <option value="PART_TIME_COACH">Part-Time Coach</option>
                        <option value="SUBSTITUTE">Substitute Daily Rate</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Base Monthly Salary (₦)
                      </label>
                      <input
                        type="number"
                        value={dossierForm.payConfig.baseMonthlySalary}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: {
                              ...dossierForm.payConfig,
                              baseMonthlySalary: Number(e.target.value || 0),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Hourly Rate (₦)
                      </label>
                      <input
                        type="number"
                        value={dossierForm.payConfig.hourlyRate}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: {
                              ...dossierForm.payConfig,
                              hourlyRate: Number(e.target.value || 0),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Substitute Daily Rate (₦)
                      </label>
                      <input
                        type="number"
                        value={dossierForm.payConfig.dailySubstituteRate}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: {
                              ...dossierForm.payConfig,
                              dailySubstituteRate: Number(e.target.value || 0),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Extra-Curricular Monthly Stipend (₦)
                      </label>
                      <input
                        type="number"
                        value={dossierForm.payConfig.extraCurricularStipend}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: {
                              ...dossierForm.payConfig,
                              extraCurricularStipend: Number(e.target.value || 0),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Bank &amp; Account Number
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={dossierForm.payConfig.bankName}
                          onChange={(e) =>
                            setDossierForm({
                              ...dossierForm,
                              payConfig: { ...dossierForm.payConfig, bankName: e.target.value },
                            })
                          }
                          className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="0012345678"
                          value={dossierForm.payConfig.accountNumber}
                          onChange={(e) =>
                            setDossierForm({
                              ...dossierForm,
                              payConfig: { ...dossierForm.payConfig, accountNumber: e.target.value },
                            })
                          }
                          className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        PAYE Tax ID (TIN)
                      </label>
                      <input
                        type="text"
                        value={dossierForm.payConfig.taxId}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: { ...dossierForm.payConfig, taxId: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Pension RSA PIN
                      </label>
                      <input
                        type="text"
                        value={dossierForm.payConfig.pensionPin}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            payConfig: { ...dossierForm.payConfig, pensionPin: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 space-y-3">
                  <h5 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>4. Safeguarding &amp; Regulatory Clearances</span>
                  </h5>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        DBS / Safeguarding Clearance
                      </label>
                      <select
                        value={dossierForm.safeguarding.dbsStatus}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              dbsStatus: e.target.value as ClearanceStatus,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                      >
                        <option value="CLEARED">CLEARED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        DBS Certificate Reference
                      </label>
                      <input
                        type="text"
                        value={dossierForm.safeguarding.dbsCertificateRef}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              dbsCertificateRef: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Police / Character Clearance
                      </label>
                      <select
                        value={dossierForm.safeguarding.policeClearanceStatus}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              policeClearanceStatus: e.target.value as ClearanceStatus,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                      >
                        <option value="CLEARED">CLEARED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Medical Fitness Clearance
                      </label>
                      <select
                        value={dossierForm.safeguarding.medicalFitnessStatus}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              medicalFitnessStatus: e.target.value as ClearanceStatus,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                      >
                        <option value="CLEARED">CLEARED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Verified Referees Count
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={dossierForm.safeguarding.referencesVerified}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              referencesVerified: Number(e.target.value || 0),
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Safeguarding Training Date
                      </label>
                      <input
                        type="date"
                        value={dossierForm.safeguarding.safeguardingTrainingDate || ''}
                        onChange={(e) =>
                          setDossierForm({
                            ...dossierForm,
                            safeguarding: {
                              ...dossierForm.safeguarding,
                              safeguardingTrainingDate: e.target.value,
                            },
                          })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={isSavingDossier}
                onClick={() => setEditingStaff(null)}
                className="px-4 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingDossier}
                className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSavingDossier ? 'Saving...' : 'Save Personnel File'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
