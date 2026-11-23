import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffCampusDuty } from '../../types';
import {
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  MapPin,
  Users,
  Search,
  Filter,
  X,
  AlertCircle,
} from 'lucide-react';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

const CAMPUS_ZONES = [
  { name: 'Morning Assembly & Main Gate', slot: '07:15 AM - 08:00 AM', tag: 'Arrival & Punctuality' },
  { name: 'Midday Recess & Playground Safety', slot: '11:00 AM - 11:45 AM', tag: 'Learner Safety' },
  { name: 'Dining Hall & Lunchtime Supervision', slot: '01:15 PM - 02:00 PM', tag: 'Nutrition & Etiquette' },
  { name: 'Afternoon Dismissal & Bus Transit Bay', slot: '03:30 PM - 04:15 PM', tag: 'Fleet & Departure' },
  { name: 'Science Wing & Laboratory Safety', slot: '08:30 AM - 03:00 PM', tag: 'Lab Protocol' },
  { name: 'Library, ICT & Study Hall', slot: '02:00 PM - 03:30 PM', tag: 'Academic Silence' },
];

export const StaffCampusDutyRoster: React.FC = () => {
  const {
    staff,
    staffDuties,
    createStaffDuty,
    updateStaffDuty,
    deleteStaffDuty,
    currentUser,
    academicSession,
    academicTerm,
  } = useSchool();

  const [selectedDay, setSelectedDay] = useState<typeof DAYS_OF_WEEK[number]>('Monday');
  const [selectedWeek, setSelectedWeek] = useState<number>(6);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [dutyToDelete, setDutyToDelete] = useState<StaffCampusDuty | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [staffId, setStaffId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<typeof DAYS_OF_WEEK[number]>('Monday');
  const [zone, setZone] = useState(CAMPUS_ZONES[0].name);
  const [timeSlot, setTimeSlot] = useState(CAMPUS_ZONES[0].slot);
  const [supervisorNotes, setSupervisorNotes] = useState('');

  const isExecutive = [
    'Admin',
    'Admin Officer',
    'Executive Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  // Filtered duties by day and week
  const dayDuties = staffDuties.filter(
    (d) => d.dayOfWeek === selectedDay && (d.weekNumber === selectedWeek || !d.weekNumber)
  );

  const completedCount = staffDuties.filter((d) => d.status === 'COMPLETED').length;
  const assignedCount = staffDuties.filter((d) => d.status === 'ASSIGNED').length;

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId) return;

    const chosen = staff.find((s) => s.id === staffId || s.staffId === staffId);
    if (!chosen) return;

    setIsSubmitting(true);
    try {
      await createStaffDuty({
        staffId: chosen.id,
        staffName: chosen.fullName,
        dayOfWeek,
        weekNumber: selectedWeek,
        session: academicSession,
        term: academicTerm,
        zone,
        timeSlot,
        status: 'ASSIGNED',
        supervisorNotes,
      });
      setIsAssignModalOpen(false);
      setStaffId('');
      setSupervisorNotes('');
    } catch (err) {
      console.error('Failed to assign duty:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (duty: StaffCampusDuty) => {
    const nextStatus = duty.status === 'ASSIGNED' ? 'COMPLETED' : 'ASSIGNED';
    await updateStaffDuty(duty.id, {
      status: nextStatus,
      completedAt: nextStatus === 'COMPLETED' ? new Date().toISOString() : undefined,
    });
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header & Week Selector */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 rounded border border-purple-200">
              Campus Operations & Vigilance
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Week {selectedWeek} · {academicTerm}</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Weekly Campus Supervision & Duty Roster
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Rotational faculty posts across morning gates, playground recesses, dining halls, and afternoon transit bays.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Week Selector */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <span className="text-slate-500 px-2 text-[11px]">Week:</span>
            {[5, 6, 7, 8].map((w) => (
              <button
                key={w}
                onClick={() => setSelectedWeek(w)}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  selectedWeek === w
                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Wk {w}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsAssignModalOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Assign Campus Duty</span>
          </button>
        </div>
      </div>

      {/* Day of Week Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {DAYS_OF_WEEK.map((day) => {
          const count = staffDuties.filter(
            (d) => d.dayOfWeek === day && (d.weekNumber === selectedWeek || !d.weekNumber)
          ).length;
          const isSelected = selectedDay === day;

          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                  : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                  Duty Day
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono font-bold ${
                    isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count} Assigned
                </span>
              </div>
              <div className="text-base font-bold mt-1">{day}</div>
            </button>
          );
        })}
      </div>

      {/* Campus Zones Grid for Selected Day */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {CAMPUS_ZONES.map((zoneItem) => {
          const zoneDuties = dayDuties.filter((d) => d.zone === zoneItem.name);

          return (
            <div
              key={zoneItem.name}
              className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col"
            >
              {/* Zone Header */}
              <div className="p-3.5 border-b border-slate-100 bg-slate-50/70">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {zoneItem.tag}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{zoneItem.slot}</span>
                  </div>
                </div>
                <h3 className="text-xs font-bold text-slate-900 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{zoneItem.name}</span>
                </h3>
              </div>

              {/* Assigned Staff */}
              <div className="p-3.5 space-y-2 flex-1">
                {zoneDuties.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs italic">
                    No faculty assigned to this post yet.
                  </div>
                ) : (
                  zoneDuties.map((duty) => (
                    <div
                      key={duty.id}
                      className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-all ${
                        duty.status === 'COMPLETED'
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {duty.staffName}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {duty.timeSlot}
                        </div>
                        {duty.supervisorNotes && (
                          <div className="text-[10px] text-indigo-700 font-medium truncate mt-0.5">
                            "{duty.supervisorNotes}"
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleToggleStatus(duty)}
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                            duty.status === 'COMPLETED'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-100'
                          }`}
                          title="Toggle duty completion"
                        >
                          {duty.status === 'COMPLETED' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Completed</span>
                            </>
                          ) : (
                            <span>Mark Done</span>
                          )}
                        </button>

                        <button
                          onClick={() => setDutyToDelete(duty)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="Remove duty assignment (in case of wrong inputation)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Assign Duty Modal */}
      {isAssignModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setIsAssignModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-left space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Assign Campus Supervision Post
                  </h3>
                  <p className="text-xs text-slate-500">
                    Week {selectedWeek} · Active Session Roster
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Faculty / Staff Member <span className="text-rose-500">*</span>
                </label>
                <select
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  required
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white font-medium text-slate-900"
                >
                  <option value="">— Select Real Staff Member —</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.staffId} · {s.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Day of the Week
                  </label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white font-semibold text-slate-900"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Supervision Zone
                  </label>
                  <select
                    value={zone}
                    onChange={(e) => {
                      const selectedZ = e.target.value;
                      setZone(selectedZ);
                      const matched = CAMPUS_ZONES.find((z) => z.name === selectedZ);
                      if (matched) setTimeSlot(matched.slot);
                    }}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
                  >
                    {CAMPUS_ZONES.map((z) => (
                      <option key={z.name} value={z.name}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Time Slot / Hours
                </label>
                <input
                  type="text"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Specific Supervisor Directives / Protocols
                </label>
                <textarea
                  rows={2}
                  value={supervisorNotes}
                  onChange={(e) => setSupervisorNotes(e.target.value)}
                  placeholder="e.g. Ensure all learners remain within cafeteria boundary; prevent running around laboratory corridors..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Assigning...' : 'Assign Post'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Duty Modal */}
      {dutyToDelete && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isSubmitting && setDutyToDelete(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 text-left space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-2.5 rounded-full bg-rose-100 text-rose-700">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Remove Duty Slot</h3>
                <p className="text-xs text-slate-500">
                  {dutyToDelete.staffName} · {dutyToDelete.zone} ({dutyToDelete.dayOfWeek})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to remove this duty assignment? This option is provided in case of wrong inputation or schedule rescheduling.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDutyToDelete(null)}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    await deleteStaffDuty(dutyToDelete.id);
                    setDutyToDelete(null);
                  } catch (err) {
                    console.error('Delete duty failed:', err);
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer disabled:opacity-50 shadow-2xs"
              >
                {isSubmitting ? 'Removing...' : 'Confirm Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
