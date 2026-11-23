import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Package,
  AlertTriangle,
  Pin,
  Clock,
  User,
  Plus,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Edit2,
  Calendar,
} from 'lucide-react';
import { ClinicInventoryItem, NurseHandoverNote } from '../../types';

interface FirstAidInventoryWidgetProps {
  onRequestRequisition?: (item: ClinicInventoryItem) => void;
}

export const FirstAidInventoryWidget: React.FC<FirstAidInventoryWidgetProps> = ({
  onRequestRequisition,
}) => {
  const {
    clinicInventory,
    nurseHandoverNotes,
    currentUser,
    updateClinicInventoryStock,
    addNurseHandoverNote,
    togglePinHandoverNote,
  } = useSchool();

  const [activeTab, setActiveTab] = useState<'inventory' | 'handover'>('inventory');
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [newStockVal, setNewStockVal] = useState<number>(0);

  // New Handover Note Form State
  const [noteForm, setNoteForm] = useState({
    shift: 'Morning (07:00 - 13:00)' as NurseHandoverNote['shift'],
    note: '',
    priority: 'HIGH' as NurseHandoverNote['priority'],
    pinned: true,
  });

  const handleSaveStock = async (item: ClinicInventoryItem) => {
    await updateClinicInventoryStock(item.id, Number(newStockVal));
    setEditingStockId(null);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteForm.note.trim()) return;

    await addNurseHandoverNote({
      date: new Date().toISOString().split('T')[0],
      shift: noteForm.shift,
      nurseName: currentUser.name || 'James Esther Ifeoluwa',
      dutyNurseId: currentUser.id || 'usr-nurse-esther',
      note: noteForm.note.trim(),
      pinned: noteForm.pinned,
      priority: noteForm.priority,
    });

    setNoteForm({
      shift: 'Morning (07:00 - 13:00)',
      note: '',
      priority: 'HIGH',
      pinned: true,
    });
    setIsAddingNote(false);
  };

  // Critical Low Stock Count
  const lowStockCount = clinicInventory.filter(
    (i) =>
      i.currentStock <= i.minimumThreshold ||
      i.status === 'Low Stock' ||
      i.status === 'Critical Depleted' ||
      i.status === 'Expiring Soon'
  ).length;

  const pinnedNotes = nurseHandoverNotes.filter((n) => n.pinned);
  const unpinnedNotes = nurseHandoverNotes.filter((n) => !n.pinned);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden text-left flex flex-col">
      {/* Widget Header with Tab Selector */}
      <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-rose-600 text-white">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider">
              First-Aid Inventory & Handover
            </h3>
            <p className="text-[10px] text-slate-400">
              School clinic consumables & shift follow-up notes
            </p>
          </div>
        </div>

        {lowStockCount > 0 && (
          <span className="px-2 py-0.5 text-[10px] font-extrabold bg-red-500 text-white rounded-full flex items-center gap-1 animate-pulse">
            <AlertTriangle className="w-3 h-3" />
            {lowStockCount} Low Stock
          </span>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50/70 p-1 text-xs">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'inventory'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Package className="w-3.5 h-3.5 text-rose-600" />
          <span>Supplies ({clinicInventory.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('handover')}
          className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'handover'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Pin className="w-3.5 h-3.5 text-amber-500" />
          <span>Handover Notes ({nurseHandoverNotes.length})</span>
        </button>
      </div>

      {/* TAB 1: INVENTORY COUNTS */}
      {activeTab === 'inventory' && (
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[11px]">Item & Category</span>
            <span className="font-semibold text-[11px]">Stock / Action</span>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {clinicInventory.map((item) => {
              const isLow =
                item.currentStock <= item.minimumThreshold ||
                item.status === 'Low Stock' ||
                item.status === 'Critical Depleted' ||
                item.status === 'Expiring Soon';

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border text-xs transition-colors ${
                    isLow
                      ? 'bg-red-50/70 border-red-300 ring-1 ring-red-400/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-xs truncate">{item.name}</span>
                        {isLow && (
                          <span className="px-1.5 py-0.2 text-[9px] font-black uppercase rounded bg-red-600 text-white shrink-0">
                            {item.status}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                        {item.category} · Shelf: {item.location}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Exp: {item.expiryDate} (Min: {item.minimumThreshold} {item.unit})
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {editingStockId === item.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={newStockVal}
                            onChange={(e) => setNewStockVal(Number(e.target.value))}
                            className="w-14 p-1 text-xs border border-slate-300 rounded font-mono font-bold text-center"
                            min={0}
                          />
                          <button
                            onClick={() => handleSaveStock(item)}
                            className="px-2 py-1 bg-slate-900 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className={`font-mono text-xs font-black ${isLow ? 'text-red-700' : 'text-slate-900'}`}>
                            {item.currentStock} {item.unit}
                          </div>
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => {
                                setEditingStockId(item.id);
                                setNewStockVal(item.currentStock);
                              }}
                              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                              title="Update stock count"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            {isLow && onRequestRequisition && (
                              <button
                                onClick={() => onRequestRequisition(item)}
                                className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[9px] font-bold cursor-pointer"
                                title="Request immediate restock requisition"
                              >
                                Restock
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Verified by duty nurses on daily shift</span>
            <span className="font-semibold text-rose-700">Supervisor: Mr. Shola Durowaiye</span>
          </div>
        </div>
      )}

      {/* TAB 2: NURSE SHIFT HANDOVER NOTES */}
      {activeTab === 'handover' && (
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Nurse Shift Handover Notes</h4>
              <p className="text-[10px] text-slate-500">Duty nurses internal follow-up reminders</p>
            </div>

            <button
              onClick={() => setIsAddingNote(!isAddingNote)}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{isAddingNote ? 'Cancel' : 'Pin Note'}</span>
            </button>
          </div>

          {/* New Note Form */}
          {isAddingNote && (
            <form onSubmit={handleCreateNote} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs animate-in fade-in duration-150">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-600 block mb-1">
                  Duty Shift & Schedule:
                </label>
                <select
                  value={noteForm.shift}
                  onChange={(e) => setNoteForm({ ...noteForm, shift: e.target.value as any })}
                  className="w-full p-1.5 text-xs rounded border border-slate-200 bg-white"
                >
                  <option value="Morning (07:00 - 13:00)">Morning (07:00 - 13:00)</option>
                  <option value="Afternoon (13:00 - 18:00)">Afternoon (13:00 - 18:00)</option>
                  <option value="Full Day Duty">Full Day Duty</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-600 block mb-1">
                  Handover Reminder / Clinical Follow-Up:
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Ensure Aisha Bello (Year 5) receives afternoon Salbutamol dose check before athletics..."
                  value={noteForm.note}
                  onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
                  className="w-full p-2 text-xs rounded border border-slate-200 bg-white outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <select
                    value={noteForm.priority}
                    onChange={(e) => setNoteForm({ ...noteForm, priority: e.target.value as any })}
                    className="p-1 text-xs rounded border border-slate-200 bg-white font-bold"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="ROUTINE">ROUTINE</option>
                  </select>

                  <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noteForm.pinned}
                      onChange={(e) => setNoteForm({ ...noteForm, pinned: e.target.checked })}
                      className="w-3.5 h-3.5 text-rose-600 rounded"
                    />
                    <span>Pin to top</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded cursor-pointer"
                >
                  Save Handover Note
                </button>
              </div>
            </form>
          )}

          {/* Handover Notes List */}
          <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
            {/* Pinned Notes First */}
            {pinnedNotes.map((note) => (
              <div
                key={note.id}
                className="p-3 rounded-xl border border-amber-300 bg-amber-50/60 text-xs space-y-1.5 shadow-2xs relative ring-1 ring-amber-400/20"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                    <span className="font-extrabold text-[10px] uppercase text-amber-900 tracking-wider">
                      PINNED · {note.priority} PRIORITY
                    </span>
                  </div>

                  <button
                    onClick={() => togglePinHandoverNote(note.id)}
                    className="text-[10px] text-amber-800 hover:underline cursor-pointer"
                  >
                    Unpin
                  </button>
                </div>

                <p className="text-slate-900 font-medium leading-relaxed text-[11px]">
                  {note.note}
                </p>

                <div className="pt-1.5 border-t border-amber-200 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-semibold text-slate-700">Duty Nurse: {note.nurseName}</span>
                  <span>{note.shift} · {note.date}</span>
                </div>
              </div>
            ))}

            {/* Unpinned Notes */}
            {unpinnedNotes.map((note) => (
              <div
                key={note.id}
                className="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1.5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">
                    {note.shift} · {note.priority}
                  </span>

                  <button
                    onClick={() => togglePinHandoverNote(note.id)}
                    className="text-[10px] text-slate-400 hover:text-slate-700 cursor-pointer flex items-center gap-0.5"
                  >
                    <Pin className="w-3 h-3" />
                    <span>Pin</span>
                  </button>
                </div>

                <p className="text-slate-800 text-[11px] leading-relaxed">{note.note}</p>

                <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Duty Nurse: {note.nurseName}</span>
                  <span>{note.date}</span>
                </div>
              </div>
            ))}

            {nurseHandoverNotes.length === 0 && (
              <div className="p-6 text-center text-slate-400 text-xs">
                No shift handover notes logged for today.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
