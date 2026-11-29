import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { Calendar, CheckCircle2, Clock, AlertTriangle, UserCheck, Shield, Wrench, Search, Filter, Save, Check, X, RefreshCw, Users, ChevronDown, Building, Sparkles, ArrowRight, Flame, Info, AlertOctagon } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { getCurrentWatDate, getAcademicWeekNumber } from '../../utils/executiveBriefingGenerator';

export type EmploymentCategory = 'TEACHING' | 'NON_TEACHING';
export type SpecificRole =
  | 'Teacher'
  | 'Cleaner'
  | 'Fleet Operator'
  | 'Cook'
  | 'Nurse'
  | 'In-House Security'
  | 'Police'
  | 'Vigilante'
  | 'Hunter'
  | 'Plumber'
  | 'Welder';
export type ContractType = 'CORE_WEEKDAY' | 'ROTATIONAL_SHIFT' | 'ON_CALL';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'OFF_ROSTER' | 'ON_CALL_ACTIVE';

export interface RosterMember {
  fullName: string;
  staffId: string;
  email: string;
  phoneNumber: string;
  employmentCategory: EmploymentCategory;
  specificRole: SpecificRole;
  contractType: ContractType;
  department?: string;
  position?: string;
  shiftSquad?: 'ALPHA' | 'BETA' | 'STANDBY';
  status: string;
}

export interface AttendanceEntry {
  staffId: string;
  staffName: string;
  employmentCategory: EmploymentCategory;
  specificRole: SpecificRole;
  contractType: ContractType;
  attendanceStatus: AttendanceStatus;
  isLate?: boolean;
  arrivalTimestamp: string;
  adminNotes: string;
  department?: string;
  position?: string;
  shiftSquad?: 'ALPHA' | 'BETA' | 'STANDBY';
}

export interface DailyRosterInputProps {
  userRole?: string;
  onCommitSuccess?: () => void;
}

export const DailyRosterInput: React.FC<DailyRosterInputProps> = ({ userRole, onCommitSuccess }) => {
  const { currentUser, syncAllData, isGlobalSyncing } = useSchool();

  const currentWat = getCurrentWatDate();
  const defaultDateStr = currentWat.dateStr || new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(defaultDateStr);
  const [termWeek, setTermWeek] = useState<number>(() => getAcademicWeekNumber(defaultDateStr));

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activePanelFilter, setActivePanelFilter] = useState<'ALL' | 'TEACHING' | 'SHIFT' | 'ON_CALL'>('ALL');

  // Dedicated Outsourced Security Headcount State
  const [actualHeadcountPresent, setActualHeadcountPresent] = useState<number>(5);
  const [headcountShortfallReason, setHeadcountShortfallReason] = useState<string>('');

  // Entries indexed by staffId
  const [entries, setEntries] = useState<Record<string, AttendanceEntry>>({});
  const [lastCommittedMetrics, setLastCommittedMetrics] = useState<any | null>(null);

  // Fetch roster & existing logs on mount or date change
  const fetchRosterAndLog = async (targetDate: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    setSubmitSuccessMessage(null);
    try {
      // 1. Fetch roster breakdown
      const rosterRes = await axios.get('/api/admin/attendance-log/roster', {
        headers: {
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });

      // 2. Fetch attendance log for this date (if existing)
      const logRes = await axios.get(`/api/admin/attendance-log?date=${targetDate}`, {
        headers: {
          'x-user-role': currentUser.role,
          'x-user-id': currentUser.id,
          'x-user-name': currentUser.name,
        },
      });

      const rosterData = rosterRes.data?.categorizedRoster || {};
      const allMembers: RosterMember[] = [
        ...(rosterData.teaching?.members || []),
        ...(rosterData.shiftOperations?.members || []),
        ...(rosterData.onCallTrades?.members || []),
      ];

      const logData = logRes.data?.log || {};
      const existingRecords: any[] = logData.records || [];
      const recordMap = new Map<string, any>();
      for (const rec of existingRecords) {
        recordMap.set(rec.staffId, rec);
      }

      // Restore saved outsourced security headcount
      if (typeof logData.actualHeadcountPresent === 'number') {
        setActualHeadcountPresent(logData.actualHeadcountPresent);
      } else if (typeof logData.outsourcedSecurity?.actualHeadcountPresent === 'number') {
        setActualHeadcountPresent(logData.outsourcedSecurity.actualHeadcountPresent);
      } else {
        setActualHeadcountPresent(5);
      }

      if (logData.headcountShortfallReason) {
        setHeadcountShortfallReason(logData.headcountShortfallReason);
      } else if (logData.outsourcedSecurity?.headcountShortfallReason) {
        setHeadcountShortfallReason(logData.outsourcedSecurity.headcountShortfallReason);
      } else {
        setHeadcountShortfallReason('');
      }

      const initialEntries: Record<string, AttendanceEntry> = {};

      for (const m of allMembers) {
        const saved = recordMap.get(m.staffId);
        if (saved) {
          initialEntries[m.staffId] = {
            staffId: m.staffId,
            staffName: m.fullName,
            employmentCategory: m.employmentCategory,
            specificRole: m.specificRole,
            contractType: m.contractType,
            attendanceStatus: saved.attendanceStatus || 'PRESENT',
            isLate: (saved.adminNotes || '').toLowerCase().includes('late'),
            arrivalTimestamp: saved.arrivalTimestamp || (saved.attendanceStatus === 'PRESENT' ? '07:30 AM' : ''),
            adminNotes: saved.adminNotes || '',
            department: m.department,
            position: m.position,
            shiftSquad: m.shiftSquad,
          };
        } else {
          // Default mapping
          let defaultStatus: AttendanceStatus = 'PRESENT';
          let arrival = '07:30 AM';
          if (m.contractType === 'ON_CALL') {
            defaultStatus = 'OFF_ROSTER';
            arrival = '';
          } else if (m.contractType === 'ROTATIONAL_SHIFT') {
            defaultStatus = m.shiftSquad === 'ALPHA' ? 'PRESENT' : 'OFF_ROSTER';
            arrival = defaultStatus === 'PRESENT' ? '07:30 AM' : '';
          }

          initialEntries[m.staffId] = {
            staffId: m.staffId,
            staffName: m.fullName,
            employmentCategory: m.employmentCategory,
            specificRole: m.specificRole,
            contractType: m.contractType,
            attendanceStatus: defaultStatus,
            isLate: false,
            arrivalTimestamp: arrival,
            adminNotes: '',
            department: m.department,
            position: m.position,
            shiftSquad: m.shiftSquad,
          };
        }
      }

      setEntries(initialEntries);
      if (logRes.data?.isCommitted && logRes.data?.log) {
        setLastCommittedMetrics(logRes.data.log);
      } else {
        setLastCommittedMetrics(null);
      }
    } catch (err: any) {
      console.error('Failed to load roster:', err);
      setErrorMessage(err.response?.data?.error || err.message || 'Error loading staff roster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRosterAndLog(selectedDate);
  }, [selectedDate]);

  // Status updates
  const setMemberStatus = (staffId: string, status: AttendanceStatus, isLate: boolean = false) => {
    setEntries((prev) => {
      const current = prev[staffId];
      if (!current) return prev;

      let arrival = current.arrivalTimestamp;
      if (status === 'PRESENT' && !arrival) {
        arrival = isLate ? '08:15 AM' : '07:30 AM';
      } else if (status === 'OFF_ROSTER' || status === 'ABSENT') {
        arrival = '';
      } else if (status === 'ON_CALL_ACTIVE' && !arrival) {
        arrival = '09:00 AM';
      }

      let notes = current.adminNotes;
      if (isLate && !notes) {
        notes = 'Late arrival recorded';
      }

      return {
        ...prev,
        [staffId]: {
          ...current,
          attendanceStatus: status,
          isLate,
          arrivalTimestamp: arrival,
          adminNotes: notes,
        },
      };
    });
  };

  const updateMemberNotes = (staffId: string, notes: string) => {
    setEntries((prev) => {
      const current = prev[staffId];
      if (!current) return prev;
      return {
        ...prev,
        [staffId]: { ...current, adminNotes: notes },
      };
    });
  };

  const updateArrivalTime = (staffId: string, time: string) => {
    setEntries((prev) => {
      const current = prev[staffId];
      if (!current) return prev;
      return {
        ...prev,
        [staffId]: { ...current, arrivalTimestamp: time },
      };
    });
  };

  // Bulk actions for Panel A (Teaching)
  const markAllTeaching = (status: AttendanceStatus) => {
    setEntries((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        if (updated[id].contractType === 'CORE_WEEKDAY') {
          updated[id] = {
            ...updated[id],
            attendanceStatus: status,
            isLate: false,
            arrivalTimestamp: status === 'PRESENT' ? '07:30 AM' : '',
          };
        }
      });
      return updated;
    });
  };

  // Bulk actions for Panel B (Shift Rotations)
  const setShiftSquad = (activeSquad: 'ALPHA' | 'BETA') => {
    setEntries((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        if (updated[id].contractType === 'ROTATIONAL_SHIFT') {
          const isSquad = updated[id].shiftSquad === activeSquad;
          updated[id] = {
            ...updated[id],
            attendanceStatus: isSquad ? 'PRESENT' : 'OFF_ROSTER',
            arrivalTimestamp: isSquad ? '07:30 AM' : '',
          };
        }
      });
      return updated;
    });
  };

  // Real-time calculated metrics across active entries
  const metrics = useMemo(() => {
    const list = Object.values(entries);
    let totalScheduledExpected = 0;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalOffRoster = 0;
    let totalOnCallActive = 0;

    let teachingExpected = 0;
    let teachingPresent = 0;
    let nonTeachingExpected = 0;
    let nonTeachingPresent = 0;

    for (const e of list) {
      if (e.specificRole === 'In-House Security' || e.staffId === 'VENDOR-SEC-OUTSOURCED') {
        // Vendor Allocation: 5 guards permanently expected
        totalScheduledExpected += 5;
        nonTeachingExpected += 5;
        totalPresent += actualHeadcountPresent;
        nonTeachingPresent += actualHeadcountPresent;
        if (actualHeadcountPresent < 5) {
          totalAbsent += (5 - actualHeadcountPresent);
        }
        continue;
      }

      if (e.contractType === 'CORE_WEEKDAY') {
        totalScheduledExpected++;
        teachingExpected++;
        if (e.attendanceStatus === 'PRESENT') {
          totalPresent++;
          teachingPresent++;
        } else {
          totalAbsent++;
        }
      } else if (e.contractType === 'ROTATIONAL_SHIFT') {
        if (e.attendanceStatus === 'OFF_ROSTER') {
          totalOffRoster++;
        } else if (e.attendanceStatus === 'ABSENT') {
          totalScheduledExpected++;
          nonTeachingExpected++;
          totalAbsent++;
        } else {
          totalScheduledExpected++;
          nonTeachingExpected++;
          totalPresent++;
          nonTeachingPresent++;
        }
      } else if (e.contractType === 'ON_CALL') {
        if (e.attendanceStatus === 'ON_CALL_ACTIVE') {
          totalOnCallActive++;
          totalScheduledExpected++;
          nonTeachingExpected++;
          totalPresent++;
          nonTeachingPresent++;
        } else {
          totalOffRoster++;
        }
      }
    }

    const overallPct =
      totalScheduledExpected > 0
        ? Number(((totalPresent / totalScheduledExpected) * 100).toFixed(1))
        : 100.0;
    const teachingPct =
      teachingExpected > 0 ? Number(((teachingPresent / teachingExpected) * 100).toFixed(1)) : 100.0;
    const nonTeachingPct =
      nonTeachingExpected > 0
        ? Number(((nonTeachingPresent / nonTeachingExpected) * 100).toFixed(1))
        : 100.0;

    return {
      totalStaff: list.length,
      totalScheduledExpected,
      totalPresent,
      totalAbsent,
      totalOffRoster,
      totalOnCallActive,
      overallPct,
      teachingPct,
      nonTeachingPct,
    };
  }, [entries, actualHeadcountPresent]);

  // Grouped members for 3 panels
  const teachingList = useMemo(() => {
    return Object.values(entries).filter(
      (e) =>
        e.contractType === 'CORE_WEEKDAY' &&
        (searchQuery === '' ||
          e.staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.staffId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.position || '').toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [entries, searchQuery]);

  const shiftList = useMemo(() => {
    return Object.values(entries).filter(
      (e) =>
        e.contractType === 'ROTATIONAL_SHIFT' &&
        (searchQuery === '' ||
          e.staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.staffId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.specificRole || '').toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [entries, searchQuery]);

  const onCallList = useMemo(() => {
    return Object.values(entries).filter(
      (e) =>
        e.contractType === 'ON_CALL' &&
        (searchQuery === '' ||
          e.staffName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.staffId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.specificRole || '').toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [entries, searchQuery]);

  // Submit Handler
  const handleFinalizeAndPost = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setSubmitSuccessMessage(null);

    const recordsArray = Object.values(entries).map((e) => {
      const isVendorSec = e.specificRole === 'In-House Security' || e.staffId === 'VENDOR-SEC-OUTSOURCED';
      const notes = isVendorSec
        ? actualHeadcountPresent < 5
          ? (headcountShortfallReason || `Security Shortfall: Only ${actualHeadcountPresent} Guards Present. Vendor Breach Detected.`)
          : (headcountShortfallReason || 'Contract Fulfilled (5/5 On Duty)')
        : e.isLate && !e.adminNotes.toLowerCase().includes('late')
        ? `[LATE] ${e.adminNotes}`.trim()
        : e.adminNotes;

      return {
        staffId: e.staffId,
        staffName: e.staffName,
        employmentCategory: e.employmentCategory,
        specificRole: e.specificRole,
        contractType: e.contractType,
        attendanceStatus: isVendorSec ? (actualHeadcountPresent > 0 ? 'PRESENT' : 'ABSENT') : e.attendanceStatus,
        arrivalTimestamp: isVendorSec ? '06:00 AM' : e.arrivalTimestamp,
        adminNotes: notes,
        actualHeadcountPresent: isVendorSec ? actualHeadcountPresent : undefined,
        expectedHeadcount: isVendorSec ? 5 : undefined,
        vendorContractBreach: isVendorSec ? actualHeadcountPresent < 5 : false,
      };
    });

    try {
      const response = await axios.post(
        '/api/admin/attendance-log',
        {
          date: selectedDate,
          termWeek,
          recordedBy: currentUser.id,
          recordedByName: currentUser.name,
          actualHeadcountPresent,
          headcountShortfallReason,
          records: recordsArray,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-user-role': currentUser.role,
            'x-user-id': currentUser.id,
            'x-user-name': currentUser.name,
          },
        }
      );

      if (response.data?.success) {
        setSubmitSuccessMessage(
          `Daily attendance for ${selectedDate} (Week ${termWeek}) finalized! Executive compliance audited at ${response.data.metrics?.overallAttendancePercentage}% (${response.data.metrics?.totalPresent} of ${response.data.metrics?.totalScheduledExpected} scheduled staff on duty).`
        );
        setLastCommittedMetrics(response.data.log);

        // Immediate central state sync to re-hydrate Executive Dashboard instantly
        await syncAllData();
        onCommitSuccess?.();
      } else {
        throw new Error(response.data?.error || 'Failed to finalize attendance log.');
      }
    } catch (err: any) {
      console.error('Error posting daily attendance:', err);
      setErrorMessage(
        err.response?.data?.error || err.message || 'Error posting daily attendance to server.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* 1. Header & Configuration Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-jtis-50 border border-jtis-200 text-jtis-700">
                <UserCheck className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-xl font-black text-slate-950 tracking-tight">
                  Daily Staff Attendance & Shift Roster Ingestion
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Multi-tiered daily administrative data entry with intelligent shift rotation and on-call isolation.
                </p>
              </div>
            </div>
          </div>

          {/* Date, Week & Refresh Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <label htmlFor="roster-date" className="text-slate-500 font-medium">Date:</label>
              <input
                id="roster-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent font-bold text-slate-900 outline-none cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <span className="text-slate-500 font-medium">Cycle:</span>
              <select
                value={termWeek}
                onChange={(e) => setTermWeek(Number(e.target.value))}
                className="bg-transparent font-bold text-jtis-700 outline-none cursor-pointer"
              >
                {Array.from({ length: 14 }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Week {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => fetchRosterAndLog(selectedDate)}
              disabled={isLoading}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              title="Refresh Roster and Reset to Saved Log"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-jtis-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Live Calculation KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Expected on Duty
            </div>
            <div className="text-lg font-black text-slate-900 mt-0.5">
              {metrics.totalScheduledExpected}{' '}
              <span className="text-xs font-normal text-slate-400">/ {metrics.totalStaff} staff</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Present on Campus
            </div>
            <div className="text-lg font-black text-emerald-900 mt-0.5">
              {metrics.totalPresent}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
              Scheduled Absent
            </div>
            <div className="text-lg font-black text-rose-900 mt-0.5">
              {metrics.totalAbsent}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
              Off-Roster / Standby
            </div>
            <div className="text-lg font-black text-blue-900 mt-0.5">
              {metrics.totalOffRoster}
              {metrics.totalOnCallActive > 0 && (
                <span className="text-[11px] font-semibold text-blue-700 ml-1">
                  ({metrics.totalOnCallActive} Active)
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-jtis-50 border border-jtis-200">
            <div className="text-[10px] font-bold uppercase tracking-wider text-jtis-800">
              Compliance Rate
            </div>
            <div className="text-lg font-black text-jtis-900 mt-0.5">
              {metrics.overallPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation & Error Banners */}
      {submitSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <div className="font-bold text-emerald-900">Roster Successfully Committed</div>
            <div className="text-emerald-700 mt-0.5">{submitSuccessMessage}</div>
          </div>
          <button
            onClick={() => setSubmitSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 animate-in fade-in">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <div className="font-bold text-rose-900">Ingestion Error</div>
            <div className="text-rose-700 mt-0.5">{errorMessage}</div>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-600 hover:text-rose-900 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Rapid Search & Panel Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-semibold w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActivePanelFilter('ALL')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activePanelFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Staff ({metrics.totalStaff})
          </button>
          <button
            type="button"
            onClick={() => setActivePanelFilter('TEACHING')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activePanelFilter === 'TEACHING'
                ? 'bg-white text-jtis-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Panel A: Teaching ({teachingList.length})
          </button>
          <button
            type="button"
            onClick={() => setActivePanelFilter('SHIFT')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activePanelFilter === 'SHIFT'
                ? 'bg-white text-blue-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Panel B: Shifts ({shiftList.length})
          </button>
          <button
            type="button"
            onClick={() => setActivePanelFilter('ON_CALL')}
            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
              activePanelFilter === 'ON_CALL'
                ? 'bg-white text-amber-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Panel C: On-Call ({onCallList.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, ID or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-jtis-500"
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* PANEL A: TEACHING STAFF (DAILY WEEKDAY CHECK)                 */}
      {/* ============================================================== */}
      {(activePanelFilter === 'ALL' || activePanelFilter === 'TEACHING') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-jtis-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Panel A: Teaching Staff (Daily Weekday Check)
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  ({teachingList.length} Faculty · Core Weekday Roster)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Full-time faculty expected daily. Unexcused marks directly evaluate against institutional baseline compliance.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => markAllTeaching('PRESENT')}
                className="px-2.5 py-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAllTeaching('ABSENT')}
                className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Faculty Member</th>
                  <th className="py-2.5 px-3">Department & Position</th>
                  <th className="py-2.5 px-3">Attendance State</th>
                  <th className="py-2.5 px-3">Clock-In Time</th>
                  <th className="py-2.5 px-4">Administrative Notes / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachingList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No teaching faculty matching current filter criteria.
                    </td>
                  </tr>
                ) : (
                  teachingList.map((entry) => {
                    const isPresent = entry.attendanceStatus === 'PRESENT' && !entry.isLate;
                    const isLate = entry.isLate;
                    const isAbsent = entry.attendanceStatus === 'ABSENT';

                    return (
                      <tr key={entry.staffId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          <div>{entry.staffName}</div>
                          <code className="text-[10px] font-mono font-normal text-slate-400">
                            {entry.staffId}
                          </code>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          <div className="font-medium text-slate-800">{entry.department}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {entry.position || entry.specificRole}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'PRESENT', false)}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isPresent
                                  ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'PRESENT', true)}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isLate
                                  ? 'bg-amber-500 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Late
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'ABSENT', false)}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isAbsent
                                  ? 'bg-rose-600 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            placeholder="07:30 AM"
                            value={entry.arrivalTimestamp}
                            onChange={(e) => updateArrivalTime(entry.staffId, e.target.value)}
                            disabled={isAbsent}
                            className={`w-24 px-2 py-1 text-xs border rounded outline-none focus:ring-1 focus:ring-jtis-500 ${
                              isAbsent
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                : 'bg-white border-slate-200 text-slate-800'
                            }`}
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            placeholder="Log notes, gate notes, or leave remarks..."
                            value={entry.adminNotes}
                            onChange={(e) => updateMemberNotes(entry.staffId, e.target.value)}
                            className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded outline-none focus:ring-1 focus:ring-jtis-500 focus:bg-white transition-colors"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PANEL B: NON-TEACHING SHIFT OPERATIONS                         */}
      {/* ============================================================== */}
      {(activePanelFilter === 'ALL' || activePanelFilter === 'SHIFT') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Panel B: Non-Teaching Shift Operations
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  ({shiftList.length} Personnel · Cleaners, Fleet, Cooks, Nurses, Security)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Operates on 5-on/5-off rotation. Marking squads Off-Roster isolates them from penalizing overall compliance.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShiftSquad('ALPHA')}
                className="px-2.5 py-1 text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
                title="Squad Alpha On Duty / Squad Beta Off Roster"
              >
                Squad Alpha Active
              </button>
              <button
                type="button"
                onClick={() => setShiftSquad('BETA')}
                className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                title="Squad Beta On Duty / Squad Alpha Off Roster"
              >
                Squad Beta Active
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Personnel</th>
                  <th className="py-2.5 px-3">Role / Service Cadre</th>
                  <th className="py-2.5 px-3">Shift Squad</th>
                  <th className="py-2.5 px-3">Shift Status</th>
                  <th className="py-2.5 px-3">Arrival</th>
                  <th className="py-2.5 px-4">Shift & Gate Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shiftList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No shift operations personnel matching current search.
                    </td>
                  </tr>
                ) : (
                  shiftList.map((entry) => {
                    const isVendorSec =
                      entry.specificRole === 'In-House Security' ||
                      entry.staffId === 'VENDOR-SEC-OUTSOURCED';

                    // Specialized Headcount Ingestion Row for Outsourced Security Guard Force
                    if (isVendorSec) {
                      const isShortfall = actualHeadcountPresent < 5;
                      return (
                        <tr
                          key={entry.staffId}
                          className={`transition-colors ${
                            isShortfall
                              ? 'bg-rose-50/50 hover:bg-rose-50 border-l-4 border-l-rose-600'
                              : 'bg-emerald-50/30 hover:bg-emerald-50/50 border-l-4 border-l-emerald-600'
                          }`}
                        >
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <Shield className={`w-4 h-4 shrink-0 ${isShortfall ? 'text-rose-600' : 'text-emerald-600'}`} />
                              <span className="font-bold">Outsourced Security Guard Force</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <code className="text-[10px] text-slate-400">VENDOR-SEC-OUTSOURCED</code>
                              <span className="text-[10px] px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                Outsourced Vendor
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              In-House Security
                            </span>
                            <div className="text-[10.5px] text-slate-600 mt-1 font-medium">
                              Contract: <strong>5 Guards Required</strong>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              Active Shift
                            </span>
                          </td>
                          <td className="py-3 px-3" colSpan={2}>
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-slate-700">Physical Count:</span>
                                
                                {/* Quick Ticker Selector Buttons */}
                                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white shadow-2xs">
                                  {[0, 1, 2, 3, 4, 5, 6].map((count) => (
                                    <button
                                      key={count}
                                      type="button"
                                      onClick={() => setActualHeadcountPresent(count)}
                                      className={`w-7 h-7 flex items-center justify-center rounded text-xs font-bold transition-all cursor-pointer ${
                                        actualHeadcountPresent === count
                                          ? count < 5
                                            ? 'bg-rose-600 text-white shadow-xs'
                                            : 'bg-emerald-600 text-white shadow-xs'
                                          : 'text-slate-600 hover:bg-slate-100'
                                      }`}
                                    >
                                      {count}
                                    </button>
                                  ))}
                                </div>

                                {/* Numerical Ticker Input */}
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min="0"
                                    max="20"
                                    value={actualHeadcountPresent}
                                    onChange={(e) => setActualHeadcountPresent(Math.max(0, parseInt(e.target.value) || 0))}
                                    className="w-14 px-2 py-1 text-center font-black text-xs bg-white border border-slate-300 rounded-md outline-none focus:ring-1 focus:ring-jtis-500"
                                  />
                                  <span className="text-xs font-semibold text-slate-500">/ 5 expected</span>
                                </div>

                                {/* Status Indicator Badge */}
                                {!isShortfall ? (
                                  <span className="px-2 py-0.5 rounded text-[10.5px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    Contract Fulfilled (5/5 On Duty)
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10.5px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                                    <AlertOctagon className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Breach: -{5 - actualHeadcountPresent} Shortfall
                                  </span>
                                )}
                              </div>

                              {/* Automated Shortfall Reason Input if count < 5 */}
                              {isShortfall && (
                                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 space-y-1 animate-in fade-in duration-200">
                                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-rose-900">
                                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                    <span>Reason for Guard Shortfall / Vendor Explanation:</span>
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="e.g. Vendor patrol officer notified 2 guards absent due to vehicle breakdown; replacements ETA 08:30"
                                    value={headcountShortfallReason}
                                    onChange={(e) => setHeadcountShortfallReason(e.target.value)}
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-rose-300 rounded outline-none focus:ring-1 focus:ring-rose-500 text-slate-800 font-medium"
                                  />
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="text"
                              placeholder="Gate notes or supervisor sign-off..."
                              value={entry.adminNotes}
                              onChange={(e) => updateMemberNotes(entry.staffId, e.target.value)}
                              className="w-full px-2.5 py-1 text-xs bg-white border border-slate-200 rounded outline-none focus:ring-1 focus:ring-jtis-500"
                            />
                          </td>
                        </tr>
                      );
                    }

                    const isPresent = entry.attendanceStatus === 'PRESENT';
                    const isAbsent = entry.attendanceStatus === 'ABSENT';
                    const isOff = entry.attendanceStatus === 'OFF_ROSTER';

                    return (
                      <tr key={entry.staffId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          <div>{entry.staffName}</div>
                          <code className="text-[10px] font-mono font-normal text-slate-400">
                            {entry.staffId}
                          </code>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {entry.specificRole}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[170px]">
                            {entry.position}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                              entry.shiftSquad === 'ALPHA'
                                ? 'bg-jtis-50 text-jtis-700 border border-jtis-200'
                                : 'bg-gold-50 text-gold-700 border border-gold-200'
                            }`}
                          >
                            Squad {entry.shiftSquad || 'ALPHA'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'PRESENT')}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isPresent
                                  ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'ABSENT')}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isAbsent
                                  ? 'bg-rose-600 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Absent
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'OFF_ROSTER')}
                              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                                isOff
                                  ? 'bg-slate-700 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Off-Roster
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            placeholder="07:30 AM"
                            value={entry.arrivalTimestamp}
                            onChange={(e) => updateArrivalTime(entry.staffId, e.target.value)}
                            disabled={!isPresent}
                            className={`w-24 px-2 py-1 text-xs border rounded outline-none ${
                              !isPresent
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                : 'bg-white border-slate-200 text-slate-800'
                            }`}
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            placeholder="e.g. Relieved by night watch officer"
                            value={entry.adminNotes}
                            onChange={(e) => updateMemberNotes(entry.staffId, e.target.value)}
                            className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded outline-none focus:ring-1 focus:ring-jtis-500 focus:bg-white"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PANEL C: ON-CALL TRADES & CONTRACTORS                           */}
      {/* ============================================================== */}
      {(activePanelFilter === 'ALL' || activePanelFilter === 'ON_CALL') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">
                  Panel C: On-Call Trades & Contractors
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  ({onCallList.length} Technical Contractors · Plumbers & Welders)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Always defaults to Off-Roster (Standby). Switch to Active only if summoned to campus for structural repairs.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Contractor / Technician</th>
                  <th className="py-2.5 px-3">Trade Cadre</th>
                  <th className="py-2.5 px-3">Call-Out State</th>
                  <th className="py-2.5 px-3">Arrival Time</th>
                  <th className="py-2.5 px-4">Emergency Repair / Maintenance Job Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {onCallList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No on-call trade contractors registered.
                    </td>
                  </tr>
                ) : (
                  onCallList.map((entry) => {
                    const isActive = entry.attendanceStatus === 'ON_CALL_ACTIVE';

                    return (
                      <tr key={entry.staffId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          <div>{entry.staffName}</div>
                          <code className="text-[10px] font-mono font-normal text-slate-400">
                            {entry.staffId}
                          </code>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                            {entry.specificRole}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-1">
                            {entry.position}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 text-[11px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'OFF_ROSTER')}
                              className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
                                !isActive
                                  ? 'bg-slate-700 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              Off-Roster (Standby)
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberStatus(entry.staffId, 'ON_CALL_ACTIVE')}
                              className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              On-Call Active
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="text"
                            placeholder="09:00 AM"
                            value={entry.arrivalTimestamp}
                            onChange={(e) => updateArrivalTime(entry.staffId, e.target.value)}
                            disabled={!isActive}
                            className={`w-24 px-2 py-1 text-xs border rounded outline-none ${
                              !isActive
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                : 'bg-white border-slate-200 text-slate-800'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="e.g. Plumber called out for emergency pipe rupture patch at Senior Hostel"
                            value={entry.adminNotes}
                            onChange={(e) => updateMemberNotes(entry.staffId, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded outline-none focus:ring-1 focus:ring-jtis-500 focus:bg-white"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. ONE-CLICK COMMIT TRIGGER BAR (Sticky Baseline)              */}
      {/* ============================================================== */}
      <div className="sticky bottom-4 z-20 bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="text-sm font-bold text-white">
              Institutional Baseline Calculation: {metrics.totalPresent} of {metrics.totalScheduledExpected} Scheduled Staff on Duty
            </div>
          </div>
          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
            <span>Overall Rate: <strong className="text-emerald-400">{metrics.overallPct}%</strong></span>
            <span>·</span>
            <span>Teaching: <strong>{metrics.teachingPct}%</strong></span>
            <span>·</span>
            <span>Non-Teaching: <strong>{metrics.nonTeachingPct}%</strong></span>
            <span>·</span>
            <span>Standby/Off-Roster: <strong>{metrics.totalOffRoster}</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleFinalizeAndPost}
            disabled={isSubmitting || isLoading}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-jtis-600 hover:bg-jtis-500 active:scale-95 text-white font-bold text-xs shadow-lg shadow-jtis-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Posting Roster to Central Store...</span>
              </>
            ) : (
              <>
                <span><Save className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Finalize and Post Daily Attendance</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyRosterInput;
