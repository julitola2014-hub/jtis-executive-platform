import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Shield,
  ShieldCheck,
  FileText,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  ChevronRight,
  ExternalLink,
  Edit3,
  Award,
  Hash,
  Sparkles,
  RefreshCw,
  Lock,
  Unlock,
  Check,
  X,
  FileCheck2,
  UserCheck,
  UserX,
  Building,
} from 'lucide-react';
import {
  BoardMeeting,
  BoardMember,
  BoardAttendanceRecord,
  BoardAttendanceStatus,
  BoardAgendaItem,
  BoardResolution,
  BoardActionItem,
  OFFICIAL_BOARD_MEMBERS,
} from '../../../shared/boardGovernance';
import { INITIAL_BOARD_MEETINGS } from '../../data/mockBoardMeetings';
import { appFetch } from '../../utils/apiResolution';
import { useSchool } from '../../context/SchoolContext';

interface BoardGovernanceMeetingsModuleProps {
  currentExecutiveUser?: string;
}

export const BoardGovernanceMeetingsModule: React.FC<BoardGovernanceMeetingsModuleProps> = ({
  currentExecutiveUser = 'Mr. Ajayi J. Bamidele (Chairman)',
}) => {
  const [meetings, setMeetings] = useState<BoardMeeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>('');
  const [activeSubTab, setActiveSubTab] = useState<
    'docket' | 'attendance' | 'minutes' | 'resolutions' | 'actions' | 'seal'
  >('docket');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);
  const [isNewResolutionModalOpen, setIsNewResolutionModalOpen] = useState<boolean>(false);
  const [isNewActionModalOpen, setIsNewActionModalOpen] = useState<boolean>(false);

  // Editable minutes draft state for currently selected meeting
  const [minutesDraft, setMinutesDraft] = useState<string>('');
  const [summaryDraft, setSummaryDraft] = useState<string>('');
  const [isEditingMinutes, setIsEditingMinutes] = useState<boolean>(false);

  // Load meetings from API with graceful fallback to localStorage / initial data
  const loadMeetings = async () => {
    setIsLoading(true);
    try {
      const res = await appFetch('/api/governance/board-meetings');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.meetings)) {
          setMeetings(data.meetings);
          return;
        }
      }
    } catch (err) {
      console.warn('API fetch failed, reading from local cache:', err);
    } finally {
      setIsLoading(false);
    }

    // Local fallback
    try {
      const cached = localStorage.getItem('julitola_board_meetings');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMeetings(parsed);
          return;
        }
      }
    } catch (e) {
      console.warn('LocalStorage read error:', e);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  // Save to localStorage whenever meetings change
  useEffect(() => {
    try {
      localStorage.setItem('julitola_board_meetings', JSON.stringify(meetings));
    } catch (e) {
      // ignore
    }
  }, [meetings]);

  // Selected meeting object
  const selectedMeeting = useMemo(() => {
    return meetings.find((m) => m.id === selectedMeetingId) || meetings[0];
  }, [meetings, selectedMeetingId]);

  // Sync draft states when selected meeting changes
  useEffect(() => {
    if (selectedMeeting) {
      setMinutesDraft(selectedMeeting.minutesBody || '');
      setSummaryDraft(selectedMeeting.executiveSummary || '');
      setIsEditingMinutes(false);
    }
  }, [selectedMeeting?.id]);

  // Quorum calculations
  const quorumStats = useMemo(() => {
    if (!selectedMeeting) return { totalVoting: 0, presentVoting: 0, isQuorumMet: false, pct: 0 };
    const votingMembers = selectedMeeting.attendance.filter((a) => a.isVotingMember);
    const presentVoting = votingMembers.filter((a) => a.status.startsWith('present'));
    const isQuorumMet = presentVoting.length >= (selectedMeeting.quorumRequired || 4);
    const pct = votingMembers.length > 0 ? Math.round((presentVoting.length / votingMembers.length) * 100) : 0;
    return {
      totalVoting: votingMembers.length,
      presentVoting: presentVoting.length,
      isQuorumMet,
      pct,
    };
  }, [selectedMeeting]);

  // Filtered meetings list
  const filteredMeetings = useMemo(() => {
    return meetings.filter((m) => {
      const matchesSearch =
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.venue.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
      if (statusFilter === 'All') return true;
      return m.status === statusFilter;
    });
  }, [meetings, searchQuery, statusFilter]);

  // Notification helper
  const showNotification = (type: 'success' | 'error', text: string) => {
    setFeedbackMessage({ type, text });
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  // 1. Update Member Attendance
  const handleUpdateAttendance = async (memberId: string, newStatus: BoardAttendanceStatus, notes?: string) => {
    if (!selectedMeeting) return;

    const now = new Date();
    const timeStr = `${String(now.getHours() % 12 || 12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;

    const updatedAttendance = selectedMeeting.attendance.map((att) => {
      if (att.memberId === memberId) {
        return {
          ...att,
          status: newStatus,
          timeLogged: newStatus.startsWith('present') ? att.timeLogged || timeStr : undefined,
          notes: notes !== undefined ? notes : att.notes,
        };
      }
      return att;
    });

    const updatedMeeting = {
      ...selectedMeeting,
      attendance: updatedAttendance,
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));

    // Sync to backend API
    try {
      await appFetch(`/api/governance/board-meetings/${selectedMeeting.id}/attendance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, status: newStatus, notes }),
      });
      showNotification('success', 'Attendance roll call updated in live governance registry.');
    } catch (e) {
      showNotification('success', 'Attendance updated locally.');
    }
  };

  // Mark all voting members present
  const handleMarkAllVotingPresent = () => {
    if (!selectedMeeting) return;
    const now = new Date();
    const timeStr = `${String(now.getHours() % 12 || 12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;

    const updatedAttendance = selectedMeeting.attendance.map((att) => ({
      ...att,
      status: 'present_in_person' as BoardAttendanceStatus,
      timeLogged: att.timeLogged || timeStr,
    }));

    const updatedMeeting = {
      ...selectedMeeting,
      attendance: updatedAttendance,
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));
    showNotification('success', 'All designated governors marked present for roll call.');
  };

  // 2. Save Minutes & Executive Summary
  const handleSaveMinutes = async () => {
    if (!selectedMeeting) return;

    const updatedMeeting = {
      ...selectedMeeting,
      executiveSummary: summaryDraft,
      minutesBody: minutesDraft,
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));
    setIsEditingMinutes(false);

    try {
      await appFetch(`/api/governance/board-meetings/${selectedMeeting.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          executiveSummary: summaryDraft,
          minutesBody: minutesDraft,
        }),
      });
      showNotification('success', 'Executive meeting minutes and deliberations successfully recorded.');
    } catch (e) {
      showNotification('success', 'Minutes saved to local register.');
    }
  };

  // 3. Meeting Status Transition
  const handleUpdateStatus = async (newStatus: BoardMeeting['status']) => {
    if (!selectedMeeting) return;

    const updatedMeeting = {
      ...selectedMeeting,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));

    try {
      await appFetch(`/api/governance/board-meetings/${selectedMeeting.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      showNotification('success', `Meeting status transitioned to "${newStatus}".`);
    } catch (e) {
      showNotification('success', `Status updated to ${newStatus}.`);
    }
  };

  // 4. Ratify and Seal Minutes
  const handleRatifyMinutes = async () => {
    if (!selectedMeeting) return;

    // The server is the only authority on ratification (role + quorum are enforced there, and the seal and
    // certificate reference are issued there). Nothing is shown as ratified unless the server accepted it.
    try {
      const res = await appFetch(`/api/governance/board-meetings/${selectedMeeting.id}/ratify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ digitalSealSeed: `${selectedMeeting.code}-${Date.now()}` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.meeting) {
        showNotification('error', data?.error || `Ratification was refused by the server (HTTP ${res.status}).`);
        return;
      }
      setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? (data.meeting as BoardMeeting) : m)));
      showNotification('success', 'Minutes cryptographically sealed and ratified.');
    } catch {
      showNotification(
        'error',
        'Could not reach the server, so the minutes were NOT ratified. Try again when you are online.'
      );
    }
  };

  // 5. Add Resolution
  const handleAddResolution = (resolution: Omit<BoardResolution, 'id'>) => {
    if (!selectedMeeting) return;
    const newRes: BoardResolution = {
      ...resolution,
      id: `res-${Date.now()}`,
    };

    const updatedMeeting = {
      ...selectedMeeting,
      resolutions: [...selectedMeeting.resolutions, newRes],
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));
    setIsNewResolutionModalOpen(false);

    appFetch(`/api/governance/board-meetings/${selectedMeeting.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutions: updatedMeeting.resolutions }),
    }).catch(() => {});

    showNotification('success', `Board Resolution ${newRes.code} formally logged.`);
  };

  // 6. Add Action Item
  const handleAddActionItem = (action: Omit<BoardActionItem, 'id'>) => {
    if (!selectedMeeting) return;
    const newAct: BoardActionItem = {
      ...action,
      id: `act-${Date.now()}`,
    };

    const updatedMeeting = {
      ...selectedMeeting,
      actionItems: [...selectedMeeting.actionItems, newAct],
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));
    setIsNewActionModalOpen(false);

    appFetch(`/api/governance/board-meetings/${selectedMeeting.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionItems: updatedMeeting.actionItems }),
    }).catch(() => {});

    showNotification('success', 'Executive Action Directive assigned to management lead.');
  };

  // Toggle Action Item status
  const handleToggleActionStatus = (actionId: string, newStatus: BoardActionItem['status']) => {
    if (!selectedMeeting) return;
    const updatedActions = selectedMeeting.actionItems.map((act) => {
      if (act.id === actionId) {
        return { ...act, status: newStatus };
      }
      return act;
    });

    const updatedMeeting = {
      ...selectedMeeting,
      actionItems: updatedActions,
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updatedMeeting : m)));

    appFetch(`/api/governance/board-meetings/${selectedMeeting.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionItems: updatedActions }),
    }).catch(() => {});
  };

  // Schedule New Meeting Submit Handler
  const handleScheduleSubmit = (newMeetingData: Partial<BoardMeeting>) => {
    const id = `bm-${Date.now()}`;
    const code = `BM-2026-${String(meetings.length + 1).padStart(2, '0')}`;

    const created: BoardMeeting = {
      id,
      code,
      title: newMeetingData.title || 'Special Board Governance Session',
      meetingType: newMeetingData.meetingType || 'Regular Board Session',
      date: newMeetingData.date || new Date().toISOString().split('T')[0],
      startTime: newMeetingData.startTime || '10:00 AM',
      endTime: newMeetingData.endTime || '01:00 PM',
      venue: newMeetingData.venue || 'Executive Boardroom, Senate Block A',
      presidingChair: newMeetingData.presidingChair || 'Mr. Ajayi J. Bamidele (Chairman)',
      recordingSecretary: newMeetingData.recordingSecretary || 'Barrister Chidi Nwosu (Board Secretary)',
      status: 'Scheduled',
      confidentiality: newMeetingData.confidentiality || 'Strictly Confidential - Board Only',
      quorumRequired: newMeetingData.quorumRequired || 4,
      attendance: OFFICIAL_BOARD_MEMBERS.map((m) => ({
        memberId: m.id,
        memberName: m.name,
        title: m.title,
        isVotingMember: m.isVotingMember,
        status: 'present_in_person',
      })),
      agenda: newMeetingData.agenda || [
        {
          id: 'ag-new-1',
          itemNumber: 1,
          title: 'Opening Prayer, Roll Call & Quorum Verification',
          category: 'Executive Matters',
          presenter: 'Barrister Chidi Nwosu',
          allocatedMinutes: 15,
          docketSummary: 'Ascertaining statutory attendance and quorum establishment.',
        },
        {
          id: 'ag-new-2',
          itemNumber: 2,
          title: 'Strategic Performance & Oversight Report',
          category: 'Strategic Review',
          presenter: 'Engr. Oluwaseun Bamidele',
          allocatedMinutes: 45,
          docketSummary: 'Executive overview of institutional performance indicators.',
        },
      ],
      executiveSummary: newMeetingData.executiveSummary || '',
      minutesBody: '',
      resolutions: [],
      actionItems: [],
      ratification: { isRatified: false },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setMeetings((prev) => [created, ...prev]);
    setSelectedMeetingId(created.id);
    setIsScheduleModalOpen(false);

    appFetch('/api/governance/board-meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(created),
    }).catch(() => {});

    showNotification('success', `Board meeting "${created.title}" successfully scheduled.`);
  };

  const { currentUser } = useSchool();
  // Display only. The server decides who may ratify (Chairman and Executive Director) and re-checks quorum.
  const canRatify = ['Chairman', 'Executive Director', 'Executive Director (ED)'].includes(
    String(currentUser?.role || '')
  );
  const totalResolutions = meetings.reduce((sum, m) => sum + m.resolutions.length, 0);
  const totalDirectives = meetings.reduce((sum, m) => sum + m.actionItems.length, 0);
  const completedDirectives = meetings.reduce(
    (sum, m) => sum + m.actionItems.filter((a) => a.status === 'Completed').length,
    0
  );
  const requiredQuorum = selectedMeeting?.quorumRequired || 4;

  return (
    <div className="space-y-6 text-left">
      {/* Feedback Banner */}
      {feedbackMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between transition-all ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
          <button onClick={() => setFeedbackMessage(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Board summary: one ruled strip of figures, not four cards */}
      <section
        aria-label="Board summary"
        className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-y-0"
      >
        <div className="p-5">
          <p className="text-sm font-semibold text-slate-700">Board sittings</p>
          <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-jtis-900">{meetings.length}</p>
          <p className="mt-1 text-sm text-slate-600">Stated and extraordinary sessions</p>
        </div>
        <div className="p-5">
          <p className="text-sm font-semibold text-slate-700">Quorum, selected sitting</p>
          <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-jtis-900">{quorumStats.pct}%</p>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-semibold tabular-nums text-slate-800">
              {quorumStats.presentVoting} of {quorumStats.totalVoting}
            </span>{' '}
            voting members present
          </p>
        </div>
        <div className="p-5">
          <p className="text-sm font-semibold text-slate-700">Resolutions logged</p>
          <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-jtis-900">{totalResolutions}</p>
          <p className="mt-1 text-sm text-slate-600">Across all governance cycles</p>
        </div>
        <div className="p-5">
          <p className="text-sm font-semibold text-slate-700">Executive directives</p>
          <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-jtis-900">{totalDirectives}</p>
          <p className="mt-1 text-sm text-slate-600">
            <span className="tabular-nums">{completedDirectives}</span> completed,{' '}
            <span className="tabular-nums">{totalDirectives - completedDirectives}</span> in progress
          </p>
        </div>
      </section>

      {/* Main Governance Workspace: Meeting Selector & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Meetings Docket Navigator (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Board Sittings Registry</h3>
                <p className="text-xs text-slate-500">Stated & Committee Sessions</p>
              </div>
              <button
                onClick={() => setIsScheduleModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-sm font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Meeting</span>
              </button>
            </div>

            {/* Search and Filter */}
            <div className="space-y-2 pt-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search dockets, venues, codes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-jtis-500"
                />
              </div>

              {/* Status Segmented Buttons */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto text-xs">
                {['All', 'Scheduled', 'In Session', 'Minutes Ratified'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Meetings List */}
            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {filteredMeetings.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No board meetings found matching query.
                </div>
              ) : (
                filteredMeetings.map((mtg) => {
                  const isSelected = selectedMeeting?.id === mtg.id;
                  const votingCount = mtg.attendance.filter(
                    (a) => a.isVotingMember && a.status.startsWith('present')
                  ).length;
                  const totalVoting = mtg.attendance.filter((a) => a.isVotingMember).length;

                  return (
                    <div
                      key={mtg.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedMeetingId(mtg.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMeetingId(mtg.id);
                        }
                      }}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-jtis-600 ${
                        isSelected
                          ? 'bg-jtis-50/60 border-jtis-300 ring-1 ring-jtis-200'
                          : 'bg-white border-slate-200/90 hover:bg-slate-50/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-mono font-semibold text-jtis-700">{mtg.code}</span>
                        <div className="flex items-center gap-1.5">
                          {mtg.status === 'Minutes Ratified' && (
                            <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Ratified
                            </span>
                          )}
                          {mtg.status === 'In Session' && (
                            <span className="text-amber-700 font-semibold flex items-center gap-0.5 animate-pulse">
                              <Clock className="w-3 h-3 text-amber-600" />
                              In Session
                            </span>
                          )}
                          {mtg.status === 'Scheduled' && <span className="text-jtis-800 font-semibold">Scheduled</span>}
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 line-clamp-2 mb-1.5">{mtg.title}</h4>

                      <div className="text-xs text-slate-500 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{mtg.date}</span>
                          <span className="text-slate-300">·</span>
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{mtg.startTime}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                          <span className="text-slate-600 font-medium">
                            Quorum: {votingCount}/{totalVoting}
                          </span>
                          <span className="text-slate-500">
                            {mtg.resolutions.length} resolutions · {mtg.actionItems.length} directives
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Meeting Oversight Deck (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {selectedMeeting ? (
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-5">
              {/* Meeting Header */}
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono font-bold text-jtis-700">{selectedMeeting.code}</span>
                      <span>·</span>
                      <span>{selectedMeeting.meetingType}</span>
                      <span>·</span>
                      <span className="text-slate-700 font-semibold">{selectedMeeting.confidentiality}</span>
                    </div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">{selectedMeeting.title}</h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedMeeting.date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {selectedMeeting.startTime} – {selectedMeeting.endTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedMeeting.venue}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Status Controls */}
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {selectedMeeting.status === 'Scheduled' && (
                      <button
                        onClick={() => handleUpdateStatus('In Session')}
                        className="h-9 px-3 text-sm font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Call to Order (Start Session)</span>
                      </button>
                    )}
                    {selectedMeeting.status === 'In Session' && (
                      <button
                        onClick={() => handleUpdateStatus('Adjourned')}
                        className="h-9 px-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Adjourn Meeting</span>
                      </button>
                    )}
                    <button
                      onClick={() => window.print()}
                      className="h-9 px-3 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Docket</span>
                    </button>
                  </div>
                </div>

                {/* Statutory Presiding Officers & Quorum Bar */}
                <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div>
                      <span className="text-slate-500 font-medium">Presiding Chair: </span>
                      <strong className="text-slate-800">{selectedMeeting.presidingChair}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium">Recording Secretary: </span>
                      <strong className="text-slate-800">{selectedMeeting.recordingSecretary}</strong>
                    </div>
                  </div>

                  {/* Quorum meter: one seat per voting member, a gold tick where quorum is reached */}
                  <div className="sm:min-w-[16rem]">
                    <div
                      role="img"
                      aria-label={`${quorumStats.presentVoting} of ${quorumStats.totalVoting} voting members present; ${requiredQuorum} required for quorum`}
                      className="flex items-end gap-1"
                    >
                      {Array.from({ length: quorumStats.totalVoting }).map((_, i) => (
                        <span
                          key={i}
                          className={`relative h-6 flex-1 rounded-sm ${i < quorumStats.presentVoting ? 'bg-jtis-700' : 'bg-slate-200'}`}
                        >
                          {i === requiredQuorum - 1 && (
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-1.5 left-1/2 h-1 w-full -translate-x-1/2 rounded-full bg-gold-400"
                            />
                          )}
                        </span>
                      ))}
                    </div>
                    <p
                      className={`mt-2.5 flex items-center gap-1.5 text-sm font-semibold ${quorumStats.isQuorumMet ? 'text-jtis-800' : 'text-rose-800'}`}
                    >
                      {quorumStats.isQuorumMet ? (
                        <CheckCircle2 className="h-4 w-4 text-jtis-700" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      )}
                      <span className="tabular-nums">
                        {quorumStats.isQuorumMet ? 'Quorum established' : 'Quorum not met'}: {quorumStats.presentVoting}{' '}
                        present, {requiredQuorum} required
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Sub-Tab Navigation inside Active Meeting */}
              <div
                role="tablist"
                aria-label="Meeting sections"
                className="flex flex-wrap gap-x-5 gap-y-0 border-b border-slate-200"
              >
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'docket'}
                  onClick={() => setActiveSubTab('docket')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'docket'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Agenda & Docket ({selectedMeeting.agenda.length})
                </button>
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'attendance'}
                  onClick={() => setActiveSubTab('attendance')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'attendance'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Attendance Roll Call ({selectedMeeting.attendance.length})
                </button>
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'minutes'}
                  onClick={() => setActiveSubTab('minutes')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'minutes'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Minutes & Deliberations
                </button>
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'resolutions'}
                  onClick={() => setActiveSubTab('resolutions')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'resolutions'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Board Resolutions ({selectedMeeting.resolutions.length})
                </button>
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'actions'}
                  onClick={() => setActiveSubTab('actions')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'actions'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Action Directives ({selectedMeeting.actionItems.length})
                </button>
                <button
                  role="tab"
                  aria-selected={activeSubTab === 'seal'}
                  onClick={() => setActiveSubTab('seal')}
                  className={`-mb-px border-b-[3px] px-0.5 pb-2.5 pt-1 text-sm font-semibold transition-colors ${
                    activeSubTab === 'seal'
                      ? 'border-gold-400 text-jtis-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Seal & certification
                </button>
              </div>

              {/* SUBTAB 1: Agenda Docket */}
              {activeSubTab === 'docket' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="text-xs font-bold text-slate-500">Approved Governance Agenda Schedule</h3>
                    <span className="text-xs text-slate-500">
                      Total Allocated: {selectedMeeting.agenda.reduce((s, a) => s + (a.allocatedMinutes || 0), 0)} mins
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {selectedMeeting.agenda.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 space-y-2 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-mono font-bold text-xs">
                              {item.itemNumber || idx + 1}
                            </span>
                            <span className="font-semibold text-slate-600">{item.category}</span>
                            <span className="text-slate-300">·</span>
                            <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 self-start sm:self-auto">
                            <span>
                              Presenter: <strong>{item.presenter}</strong>
                            </span>
                            <span>·</span>
                            <span>{item.allocatedMinutes} mins</span>
                          </div>
                        </div>

                        <p className="text-slate-600 text-xs pl-7">{item.docketSummary}</p>

                        {item.deliberationNotes && (
                          <div className="ml-7 p-2.5 bg-white rounded-lg border border-slate-200 text-xs text-slate-700">
                            <strong className="text-jtis-900">Recorded Deliberation:</strong> {item.deliberationNotes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBTAB 2: Attendance Roll Call & Quorum Tracker */}
              {activeSubTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                    <div>
                      <h3 className="text-xs font-bold text-slate-500">
                        Statutory Board Roll Call & Quorum Certification
                      </h3>
                      <p className="text-xs text-slate-500">
                        Live voting member presence status for governance validation.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleMarkAllVotingPresent}
                        className="px-2.5 py-1.5 text-xs font-semibold text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Mark All Voting Present</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Board Member / Governor</th>
                          <th className="py-2.5 px-3">Governance Role</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Time Logged</th>
                          <th className="py-2.5 px-3 text-right">Attendance Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {selectedMeeting.attendance.map((rec) => {
                          const isPresent = rec.status.startsWith('present');

                          return (
                            <tr key={rec.memberId} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-2.5 px-3 font-semibold text-slate-900">
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`w-2 h-2 rounded-full ${
                                      isPresent
                                        ? 'bg-emerald-500'
                                        : rec.status === 'apology_excused'
                                          ? 'bg-amber-400'
                                          : 'bg-rose-400'
                                    }`}
                                  />
                                  <span>{rec.memberName}</span>
                                </div>
                                <div className="text-xs text-slate-400 pl-4">{rec.title}</div>
                              </td>

                              <td className="py-2.5 px-3 text-slate-600">
                                <div className="flex items-center gap-1.5">
                                  <span>{rec.isVotingMember ? 'Voting Governor' : 'Officer In Attendance'}</span>
                                  {rec.isVotingMember && (
                                    <span className="text-[9px] font-bold text-gold-700 bg-gold-50 px-1.5 py-0.2 rounded border border-gold-200">
                                      Quorum
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-2.5 px-3">
                                <span
                                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                                    rec.status === 'present_in_person'
                                      ? 'text-emerald-700'
                                      : rec.status === 'present_virtual'
                                        ? 'text-jtis-700'
                                        : rec.status === 'apology_excused'
                                          ? 'text-amber-700'
                                          : 'text-rose-700'
                                  }`}
                                >
                                  {rec.status === 'present_in_person' && 'Present (In-Person)'}
                                  {rec.status === 'present_virtual' && 'Present (Virtual)'}
                                  {rec.status === 'apology_excused' && 'Apology (Excused)'}
                                  {rec.status === 'absent_unexcused' && 'Absent (Unexcused)'}
                                </span>
                                {rec.notes && <div className="text-xs text-slate-400 mt-0.5">{rec.notes}</div>}
                              </td>

                              <td className="py-2.5 px-3 text-slate-500 font-mono text-xs">{rec.timeLogged || '—'}</td>

                              <td className="py-2.5 px-3 text-right">
                                <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs">
                                  <button
                                    onClick={() => handleUpdateAttendance(rec.memberId, 'present_in_person')}
                                    title="Mark Present In-Person"
                                    className={`px-2 py-1 rounded transition-colors ${
                                      rec.status === 'present_in_person'
                                        ? 'bg-emerald-600 text-white font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    In-Person
                                  </button>
                                  <button
                                    onClick={() => handleUpdateAttendance(rec.memberId, 'present_virtual')}
                                    title="Mark Present Virtually"
                                    className={`px-2 py-1 rounded transition-colors ${
                                      rec.status === 'present_virtual'
                                        ? 'bg-jtis-600 text-white font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Virtual
                                  </button>
                                  <button
                                    onClick={() => handleUpdateAttendance(rec.memberId, 'apology_excused')}
                                    title="Mark Apology / Excused"
                                    className={`px-2 py-1 rounded transition-colors ${
                                      rec.status === 'apology_excused'
                                        ? 'bg-amber-600 text-white font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Excused
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUBTAB 3: Minutes & Deliberations Logger */}
              {activeSubTab === 'minutes' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                    <div>
                      <h3 className="text-xs font-bold text-slate-500">
                        Official Board Minutes & Executive Oversight Notes
                      </h3>
                      <p className="text-xs text-slate-500">
                        Permanent legal record of board deliberations and institutional resolutions.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isEditingMinutes ? (
                        <>
                          <button
                            onClick={() => setIsEditingMinutes(false)}
                            className="h-9 px-3 text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveMinutes}
                            className="h-9 px-3 text-sm font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save Minutes Draft</span>
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setIsEditingMinutes(true)}
                          className="h-9 px-3 text-sm font-semibold text-jtis-700 bg-jtis-50 hover:bg-jtis-100 border border-jtis-200 rounded-lg transition-colors flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Minutes Docket</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Executive Summary */}
                  <div className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/60 space-y-2">
                    <label className="text-xs font-bold text-slate-800 block">
                      Executive Summary & Chair's Overview
                    </label>
                    {isEditingMinutes ? (
                      <textarea
                        rows={3}
                        value={summaryDraft}
                        onChange={(e) => setSummaryDraft(e.target.value)}
                        placeholder="Enter concise executive summary of this stated sitting..."
                        className="w-full p-2.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500 bg-white"
                      />
                    ) : (
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {selectedMeeting.executiveSummary || (
                          <span className="italic text-slate-400">
                            No executive summary recorded yet. Click 'Edit Minutes Docket' to input.
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Full Minutes Text */}
                  <div className="p-4 rounded-xl border border-slate-200/90 bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">
                        Formal Minutes of Proceedings (Deliberations & Actions)
                      </label>
                      <span className="text-xs text-slate-400">Recorded by: {selectedMeeting.recordingSecretary}</span>
                    </div>

                    {isEditingMinutes ? (
                      <textarea
                        rows={12}
                        value={minutesDraft}
                        onChange={(e) => setMinutesDraft(e.target.value)}
                        placeholder="Draft the official proceedings, items arising, member contributions, and formal motions..."
                        className="w-full p-3 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500 leading-relaxed"
                      />
                    ) : (
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed max-h-[380px] overflow-y-auto">
                        {selectedMeeting.minutesBody || (
                          <span className="italic text-slate-400 font-sans">
                            Minutes have not yet been transcribed. Click 'Edit Minutes Docket' to record session
                            proceedings.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUBTAB 4: Board Resolutions */}
              {activeSubTab === 'resolutions' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                    <div>
                      <h3 className="text-xs font-bold text-slate-500">Formal Board Resolutions & Ratified Mandates</h3>
                      <p className="text-xs text-slate-500">
                        Statutory decisions passed by majority vote or unanimous council consensus.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsNewResolutionModalOpen(true)}
                      className="h-9 px-3 text-sm font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Log Board Resolution</span>
                    </button>
                  </div>

                  {selectedMeeting.resolutions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No formal board resolutions logged for this session yet. Click 'Log Board Resolution' to record a
                      binding directive.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedMeeting.resolutions.map((res) => (
                        <div
                          key={res.id}
                          className="p-4 rounded-xl border border-slate-200/90 bg-white space-y-2.5 text-xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-jtis-700">{res.code}</span>
                              <span className="text-slate-300">·</span>
                              <h4 className="font-bold text-slate-900 text-sm">{res.title}</h4>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  res.outcome === 'Unanimous Approval'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : res.outcome === 'Passed by Majority'
                                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {res.outcome}
                              </span>
                              <span className="text-xs text-slate-500">
                                ({res.voteBreakdown.yes} For / {res.voteBreakdown.no} Against)
                              </span>
                            </div>
                          </div>

                          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70 text-slate-800 text-xs leading-relaxed">
                            <strong className="text-slate-900">Mandate: </strong>
                            {res.mandateText}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600 pt-1">
                            <div>
                              <span className="text-slate-400">Moved By: </span>
                              <strong>{res.motionMovedBy}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400">Seconded By: </span>
                              <strong>{res.motionSecondedBy}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400">Accountable Lead: </span>
                              <strong className="text-jtis-800">{res.accountableExecutive}</strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 5: Action Directives */}
              {activeSubTab === 'actions' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                    <div>
                      <h3 className="text-xs font-bold text-slate-500">
                        Executive Oversight Directives & Action Tracker
                      </h3>
                      <p className="text-xs text-slate-500">
                        Action tasks assigned to executive leadership with deadline monitoring.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsNewActionModalOpen(true)}
                      className="h-9 px-3 text-sm font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Assign Directive</span>
                    </button>
                  </div>

                  {selectedMeeting.actionItems.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No executive action directives logged for this sitting.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedMeeting.actionItems.map((act) => (
                        <div
                          key={act.id}
                          className="p-3.5 rounded-xl border border-slate-200/90 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  act.priority === 'Critical'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : act.priority === 'High'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {act.priority}
                              </span>
                              <h4 className="font-bold text-slate-900">{act.task}</h4>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span>
                                Assignee: <strong className="text-slate-800">{act.assignedTo}</strong>
                              </span>
                              <span>·</span>
                              <span>
                                Deadline: <strong className="text-slate-800">{act.deadline}</strong>
                              </span>
                              {act.progressNotes && (
                                <>
                                  <span>·</span>
                                  <span className="text-slate-600 italic">{act.progressNotes}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Status Selector */}
                          <div className="flex items-center gap-1 self-start sm:self-auto">
                            {(['Pending', 'In Progress', 'Completed'] as const).map((st) => (
                              <button
                                key={st}
                                onClick={() => handleToggleActionStatus(act.id, st)}
                                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                                  act.status === st
                                    ? st === 'Completed'
                                      ? 'bg-emerald-600 text-white font-bold'
                                      : 'bg-jtis-600 text-white font-bold'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SUBTAB 6: Digital Seal & Certification */}
              {activeSubTab === 'seal' && (
                <div className="space-y-4">
                  <div className="pb-1">
                    <h3 className="text-xs font-bold text-slate-500">
                      Digital Cryptographic Seal & Minutes Ratification
                    </h3>
                    <p className="text-xs text-slate-500">
                      Final legal sealing of meeting minutes under the governance authority of the Board of Governors.
                    </p>
                  </div>

                  {selectedMeeting.ratification.isRatified ? (
                    <div className="p-6 rounded-xl bg-jtis-950 text-white border border-jtis-800 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                        <div className="flex items-center gap-2">
                          <Award className="w-6 h-6 text-emerald-400" />
                          <div>
                            <h4 className="font-bold text-sm text-white">Minutes Formally Ratified & Legally Sealed</h4>
                            <p className="text-xs text-emerald-300">
                              Certificate ref:{' '}
                              <span className="font-mono tabular-nums">
                                {selectedMeeting.ratification.certificateRef}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                          Seal verified
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1">
                          <span className="text-slate-400">Ratified By Authority:</span>
                          <div className="font-bold text-slate-100">{selectedMeeting.ratification.ratifiedBy}</div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-slate-400">Timestamp:</span>
                          <div className="font-mono text-slate-200">{selectedMeeting.ratification.ratifiedDate}</div>
                        </div>
                      </div>

                      <div className="p-3 bg-black/40 rounded-xl border border-slate-700/80 text-xs text-slate-300 break-all space-y-1">
                        <div className="text-slate-400 font-sans font-medium">Digital Cryptographic Seal:</div>
                        <div className="text-emerald-400">{selectedMeeting.ratification.digitalSealHash}</div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => window.print()}
                          className="h-10 px-4 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Export Signed Minutes Docket</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-4 text-center">
                      <div className="w-12 h-12 rounded-full bg-jtis-50 border border-jtis-200 text-jtis-700 flex items-center justify-center mx-auto">
                        <Lock className="w-6 h-6" />
                      </div>
                      <div className="max-w-md mx-auto">
                        <h4 className="font-bold text-slate-900 text-sm">Awaiting ratification</h4>
                        <p className="mt-1 text-sm text-slate-600">
                          Once the session minutes and resolutions are fully reviewed and confirmed, the Chairman or the
                          Executive Director ratifies them. The server checks that quorum was met, then applies the
                          digital governance seal.
                        </p>
                      </div>

                      <div className="pt-2">
                        <button
                          onClick={handleRatifyMinutes}
                          disabled={!canRatify || !quorumStats.isQuorumMet}
                          aria-describedby="ratify-help"
                          className="inline-flex h-11 items-center gap-2 rounded-lg bg-jtis-800 px-5 text-[15px] font-semibold text-white hover:bg-jtis-900 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                        >
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Ratify and seal minutes</span>
                        </button>
                        <p id="ratify-help" className="mt-3 text-sm text-slate-600">
                          {!canRatify
                            ? 'Only the Chairman or the Executive Director can ratify minutes.'
                            : !quorumStats.isQuorumMet
                              ? `Quorum is not met: ${quorumStats.presentVoting} voting members present, ${requiredQuorum} required. Record attendance first.`
                              : 'Quorum is met. Ratifying seals the minutes and issues a certificate reference.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
              Select a board meeting from the docket registry or schedule a new sitting.
            </div>
          )}
        </div>
      </div>

      {/* SCHEDULE MEETING MODAL */}
      {isScheduleModalOpen && (
        <ScheduleMeetingModal onClose={() => setIsScheduleModalOpen(false)} onSubmit={handleScheduleSubmit} />
      )}

      {/* NEW RESOLUTION MODAL */}
      {isNewResolutionModalOpen && (
        <NewResolutionModal onClose={() => setIsNewResolutionModalOpen(false)} onSubmit={handleAddResolution} />
      )}

      {/* NEW ACTION ITEM MODAL */}
      {isNewActionModalOpen && (
        <NewActionModal onClose={() => setIsNewActionModalOpen(false)} onSubmit={handleAddActionItem} />
      )}
    </div>
  );
};

// =========================================================================
// MODAL: Schedule New Board Meeting
// =========================================================================
interface ScheduleMeetingModalProps {
  onClose: () => void;
  onSubmit: (data: Partial<BoardMeeting>) => void;
}

const ScheduleMeetingModal: React.FC<ScheduleMeetingModalProps> = ({ onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState<BoardMeeting['meetingType']>('Regular Board Session');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('01:30 PM');
  const [venue, setVenue] = useState('Executive Boardroom, Senate Block A (Julitola Campus)');
  const [presidingChair, setPresidingChair] = useState('Mr. Ajayi J. Bamidele (Chairman)');
  const [recordingSecretary, setRecordingSecretary] = useState('Barrister Chidi Nwosu (Board Secretary)');
  const [confidentiality, setConfidentiality] = useState<BoardMeeting['confidentiality']>(
    'Strictly Confidential - Board Only'
  );
  const [quorumRequired, setQuorumRequired] = useState<number>(4);
  const [agendaTopic1, setAgendaTopic1] = useState('Review of Operational KPIs and Student Retention Benchmarks');
  const [agendaTopic2, setAgendaTopic2] = useState('Capital Expenditure & Academic Standards Oversight');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const agendaItems: BoardAgendaItem[] = [
      {
        id: `ag-${Date.now()}-1`,
        itemNumber: 1,
        title: 'Call to Order, Quorum Verification & Adoption of Agenda',
        category: 'Executive Matters',
        presenter: recordingSecretary,
        allocatedMinutes: 15,
        docketSummary: 'Statutory verification of quorum under the School Articles of Governance.',
      },
      {
        id: `ag-${Date.now()}-2`,
        itemNumber: 2,
        title: agendaTopic1,
        category: 'Strategic Review',
        presenter: 'Engr. Oluwaseun Bamidele',
        allocatedMinutes: 45,
        docketSummary: 'Review of term indicators and core institutional performance.',
      },
      {
        id: `ag-${Date.now()}-3`,
        itemNumber: 3,
        title: agendaTopic2,
        category: 'Financial & Budget',
        presenter: 'Alhaji Ibrahim Sanusi',
        allocatedMinutes: 40,
        docketSummary: 'Governance scrutiny and resource allocation.',
      },
    ];

    onSubmit({
      title,
      meetingType,
      date,
      startTime,
      endTime,
      venue,
      presidingChair,
      recordingSecretary,
      confidentiality,
      quorumRequired,
      agenda: agendaItems,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 text-left">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Schedule Board Meeting & Docket</h3>
            <p className="text-xs text-slate-500">Statutory Notice & Governance Calendar</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Sitting Title / Docket Name *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q2 2026 Comprehensive Strategic Oversight Session"
              className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Meeting Type</label>
              <select
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value as any)}
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500 bg-white"
              >
                <option value="Regular Board Session">Regular Board Session</option>
                <option value="Emergency Executive Session">Emergency Executive Session</option>
                <option value="Audit & Risk Committee">Audit & Risk Committee</option>
                <option value="Annual Strategic Retreat">Annual Strategic Retreat</option>
                <option value="Academic Governance Council">Academic Governance Council</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Sitting Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Start Time</label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="10:00 AM"
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">End Time</label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="01:30 PM"
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Venue / Physical / Hybrid Location</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Presiding Officer</label>
              <input
                type="text"
                value={presidingChair}
                onChange={(e) => setPresidingChair(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Statutory Quorum (Min. Voting)</label>
              <input
                type="number"
                min={1}
                max={6}
                value={quorumRequired}
                onChange={(e) => setQuorumRequired(parseInt(e.target.value) || 4)}
                className="w-full p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-jtis-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <label className="font-bold text-slate-700 block">Initial Docket Agenda Topics</label>
            <input
              type="text"
              value={agendaTopic1}
              onChange={(e) => setAgendaTopic1(e.target.value)}
              placeholder="Docket item 2 topic"
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              value={agendaTopic2}
              onChange={(e) => setAgendaTopic2(e.target.value)}
              placeholder="Docket item 3 topic"
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg"
            >
              Issue Notice & Schedule Sitting
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =========================================================================
// MODAL: Log New Resolution
// =========================================================================
interface NewResolutionModalProps {
  onClose: () => void;
  onSubmit: (data: Omit<BoardResolution, 'id'>) => void;
}

const NewResolutionModal: React.FC<NewResolutionModalProps> = ({ onClose, onSubmit }) => {
  const [code, setCode] = useState(`RES-2026/05-${Math.floor(10 + Math.random() * 90)}`);
  const [title, setTitle] = useState('');
  const [motionMovedBy, setMotionMovedBy] = useState('Alhaji Ibrahim Sanusi');
  const [motionSecondedBy, setMotionSecondedBy] = useState('Barrister Chidi Nwosu');
  const [outcome, setOutcome] = useState<BoardResolution['outcome']>('Unanimous Approval');
  const [yesVotes, setYesVotes] = useState(6);
  const [noVotes, setNoVotes] = useState(0);
  const [abstainVotes, setAbstainVotes] = useState(0);
  const [mandateText, setMandateText] = useState('');
  const [accountableExecutive, setAccountableExecutive] = useState('Engr. Oluwaseun Bamidele (Executive Director)');
  const [implementationDeadline, setImplementationDeadline] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !mandateText.trim()) return;

    onSubmit({
      code,
      title,
      motionMovedBy,
      motionSecondedBy,
      outcome,
      voteBreakdown: {
        yes: yesVotes,
        no: noVotes,
        abstain: abstainVotes,
      },
      mandateText,
      accountableExecutive,
      implementationDeadline,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 text-left">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Log Formal Board Resolution</h3>
            <p className="text-xs text-slate-500">Record Binding Decision & Executive Mandate</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Resolution Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Voting Outcome</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as any)}
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
              >
                <option value="Unanimous Approval">Unanimous Approval</option>
                <option value="Passed by Majority">Passed by Majority</option>
                <option value="Deferred for Audit">Deferred for Audit</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Resolution Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Approval of Early Learning Center Renovation Capex"
              className="w-full p-2.5 rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Full Mandate / Directive Text *</label>
            <textarea
              rows={3}
              required
              value={mandateText}
              onChange={(e) => setMandateText(e.target.value)}
              placeholder="Resolved that the Board authorizes the management to..."
              className="w-full p-2.5 rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Motion Moved By</label>
              <input
                type="text"
                value={motionMovedBy}
                onChange={(e) => setMotionMovedBy(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Motion Seconded By</label>
              <input
                type="text"
                value={motionSecondedBy}
                onChange={(e) => setMotionSecondedBy(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
            <div>
              <label className="text-xs font-bold text-slate-500 block">Yes Votes</label>
              <input
                type="number"
                min={0}
                value={yesVotes}
                onChange={(e) => setYesVotes(parseInt(e.target.value) || 0)}
                className="w-full p-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 block">No Votes</label>
              <input
                type="number"
                min={0}
                value={noVotes}
                onChange={(e) => setNoVotes(parseInt(e.target.value) || 0)}
                className="w-full p-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 block">Abstain</label>
              <input
                type="number"
                min={0}
                value={abstainVotes}
                onChange={(e) => setAbstainVotes(parseInt(e.target.value) || 0)}
                className="w-full p-1.5 rounded border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Accountable Executive</label>
              <input
                type="text"
                value={accountableExecutive}
                onChange={(e) => setAccountableExecutive(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Deadline Date</label>
              <input
                type="date"
                value={implementationDeadline}
                onChange={(e) => setImplementationDeadline(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg"
            >
              Log Resolution
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =========================================================================
// MODAL: Assign Action Directive
// =========================================================================
interface NewActionModalProps {
  onClose: () => void;
  onSubmit: (data: Omit<BoardActionItem, 'id'>) => void;
}

const NewActionModal: React.FC<NewActionModalProps> = ({ onClose, onSubmit }) => {
  const [task, setTask] = useState('');
  const [assignedTo, setAssignedTo] = useState('Engr. Oluwaseun Bamidele');
  const [deadline, setDeadline] = useState(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
  const [priority, setPriority] = useState<BoardActionItem['priority']>('High');
  const [progressNotes, setProgressNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim()) return;

    onSubmit({
      task,
      assignedTo,
      deadline,
      priority,
      status: 'Pending',
      progressNotes,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 text-left">
      <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Assign Executive Directive</h3>
            <p className="text-xs text-slate-500">Board Mandate Action Item</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Directive / Task Description *</label>
            <textarea
              rows={2}
              required
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="e.g. Conduct comprehensive fire safety audit and submit certificate"
              className="w-full p-2.5 rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Assigned Executive Lead</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
              >
                <option value="Engr. Oluwaseun Bamidele">Engr. Oluwaseun Bamidele (ED)</option>
                <option value="Mrs. Funke Balogun">Mrs. Funke Balogun (HOS)</option>
                <option value="Mr. Babatunde Raji">Mr. Babatunde Raji (Bursar)</option>
                <option value="Barrister Chidi Nwosu">Barrister Chidi Nwosu (Secretary)</option>
                <option value="Transport Master">Transport Master / Fleet Lead</option>
                <option value="Healing Bay Nurse">Healing Bay Head Nurse</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Mandatory Deadline Date</label>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Initial Context / Guidance Notes</label>
            <input
              type="text"
              value={progressNotes}
              onChange={(e) => setProgressNotes(e.target.value)}
              placeholder="e.g. Coordinate with state fire service unit."
              className="w-full p-2.5 rounded-lg border border-slate-300"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-jtis-600 hover:bg-jtis-700 rounded-lg"
            >
              Assign Directive
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
