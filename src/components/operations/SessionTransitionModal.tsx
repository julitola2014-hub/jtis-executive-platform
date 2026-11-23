import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Calendar,
  ArrowRight,
  ShieldCheck,
  X,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  Users,
  DollarSign,
  Activity,
  Bus,
  FileText,
  History,
  Lock,
  Sparkles,
} from 'lucide-react';

interface SessionTransitionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SessionTransitionModal: React.FC<SessionTransitionModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    academicSession,
    academicTerm,
    availableSessions,
    sessionManager,
    archivedSessions,
    canConfigureAcademicSession,
    currentUser,
  } = useSchool();

  // Compute default next session (e.g. "Session 2026/2027" -> "Session 2027/2028")
  const defaultNextSession = React.useMemo(() => {
    const match = academicSession.match(/(\d{4})\/(\d{4})/);
    if (match) {
      const startYear = parseInt(match[1], 10) + 1;
      const endYear = parseInt(match[2], 10) + 1;
      return `Session ${startYear}/${endYear}`;
    }
    return 'Session 2027/2028';
  }, [academicSession]);

  const [targetSession, setTargetSession] = useState(defaultNextSession);
  const [promoteCohorts, setPromoteCohorts] = useState(true);
  const [notes, setNotes] = useState(
    `Official annual academic session rollover from ${academicSession} to new academic year. Historical metrics permanently archived.`
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'configure' | 'history'>('configure');
  const [successResult, setSuccessResult] = useState<{
    previousSession: string;
    newSession: string;
    archiveId: string;
    promotedCount?: number;
    graduatedCount?: number;
  } | null>(null);

  // Sync default target session when academicSession changes
  React.useEffect(() => {
    setTargetSession(defaultNextSession);
    setNotes(
      `Official annual academic session rollover from ${academicSession} to ${defaultNextSession}. Historical metrics permanently archived.`
    );
  }, [academicSession, defaultNextSession]);

  if (!isOpen) return null;

  const handleExecuteTransition = async () => {
    setIsProcessing(true);
    try {
      const result = await sessionManager.transitionToNewSession({
        targetSession,
        promoteCohorts,
        notes,
        resetTerms: true,
      });

      if (result.success) {
        setSuccessResult({
          previousSession: result.previousSession,
          newSession: result.newSession,
          archiveId: result.archiveSnapshot.id,
          promotedCount: result.promotedCount,
          graduatedCount: result.graduatedCount,
        });
      }
    } catch (err: any) {
      console.error('Session transition failed:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSuccessResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden text-left my-8 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Academic Session Transition & Archival Gateway
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded uppercase font-mono">
                  SessionManager
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Automatically transition from <strong>{academicSession}</strong> to the new academic year and archive historical metrics into the audit log.
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation: Configuration vs Archive History */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50 shrink-0 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('configure')}
            className={`py-3 px-4 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'configure'
                ? 'border-indigo-600 text-indigo-600 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>Session Rollover Configuration</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-indigo-600 text-indigo-600 font-bold bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4 text-slate-500" />
            <span>Archived Sessions ({archivedSessions.length})</span>
          </button>
        </div>

        {/* Body content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {successResult ? (
            /* Success confirmation card */
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-emerald-900">
                    Academic Year Rollover Completed Successfully!
                  </h3>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    The platform has officially transitioned from <strong>{successResult.previousSession}</strong> to{' '}
                    <strong>{successResult.newSession}</strong>. Active term has been initialized to <strong>First Term</strong>.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">New Active Session</span>
                  <span className="text-sm font-extrabold text-emerald-800 mt-0.5 block">{successResult.newSession}</span>
                  <span className="text-[10px] text-emerald-600 font-medium">Term: First Term</span>
                </div>

                <div className="p-3 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Learners Promoted</span>
                  <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">
                    {successResult.promotedCount ?? 'All Active'} Learners
                  </span>
                  <span className="text-[10px] text-indigo-600 font-medium">
                    Graduated: {successResult.graduatedCount ?? 0}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white border border-emerald-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Audit Ledger Status</span>
                  <span className="text-sm font-extrabold text-emerald-800 mt-0.5 block">Archived & Sealed</span>
                  <span className="text-[10px] font-mono text-slate-500 truncate block">Ref: {successResult.archiveId}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white/80 border border-emerald-200/80 text-[11px] text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Metrics permanently archived in the institutional audit log under © 2026 Julitola International Schools (JTIS).
                </span>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleClose}
                  className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  Return to Active Workspace
                </button>
              </div>
            </div>
          ) : activeTab === 'configure' ? (
            /* Main configuration flow */
            <>
              {/* Session Migration Visualizer */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 via-indigo-50/40 to-slate-50 border border-slate-200 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-[140px]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Closing Academic Year</span>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-base font-extrabold text-slate-900">{academicSession}</span>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                      {academicTerm}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">To be archived in audit log</span>
                </div>

                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <ArrowRight className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-[140px]">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">New Academic Year</span>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-base font-extrabold text-indigo-950">{targetSession}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                      First Term
                    </span>
                  </div>
                  <span className="text-[11px] text-indigo-600 mt-0.5 block">Incoming operational baseline</span>
                </div>
              </div>

              {/* Summary of live metrics to be archived */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Statutory Metrics to be Archived into Audit Log:</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Automatic Snapshot at Execution</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Learners Roster</span>
                    <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">Active Headcount</span>
                    <span className="text-[10px] text-slate-500">Early Years, Primary & Sec</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Financial Ledger</span>
                    <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">Fee Collection %</span>
                    <span className="text-[10px] text-slate-500">Billed, Paid & Arrears</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Attendance Baseline</span>
                    <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">Composite Rate</span>
                    <span className="text-[10px] text-slate-500">Roster Attendance Avg</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Institutional Ops</span>
                    <span className="text-sm font-extrabold text-slate-900 mt-0.5 block">Operations Matrix</span>
                    <span className="text-[10px] text-slate-500">Fleet, Clinic & Incidents</span>
                  </div>
                </div>
              </div>

              {/* Target Session Selection */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="space-y-1">
                  <label htmlFor="target-session-input" className="text-xs font-bold text-slate-900 block">
                    Designated New Academic Session
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="target-session-input"
                      type="text"
                      value={targetSession}
                      onChange={(e) => setTargetSession(e.target.value)}
                      placeholder="e.g. Session 2027/2028"
                      className="flex-1 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                    <select
                      value={targetSession}
                      onChange={(e) => setTargetSession(e.target.value)}
                      aria-label="Preset session suggestions"
                      className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl text-slate-700 font-semibold cursor-pointer"
                    >
                      <option value="Session 2027/2028">Session 2027/2028</option>
                      <option value="Session 2028/2029">Session 2028/2029</option>
                      <option value="Session 2029/2030">Session 2029/2030</option>
                      {availableSessions
                        .filter((s) => s !== academicSession && s !== 'Session 2027/2028')
                        .map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                    </select>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    The platform's global active session will immediately update to this designation.
                  </p>
                </div>

                {/* Cohort Promotion Toggle */}
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="promote-cohorts-checkbox"
                    checked={promoteCohorts}
                    onChange={(e) => setPromoteCohorts(e.target.checked)}
                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer w-4 h-4"
                  />
                  <div className="text-xs">
                    <label htmlFor="promote-cohorts-checkbox" className="font-bold text-indigo-950 cursor-pointer block">
                      Automatically Advance Learner Cohorts
                    </label>
                    <p className="text-[11px] text-indigo-800 mt-0.5 leading-relaxed">
                      Promote active learners to their next class progression (Year 1 → Year 2, Year 11 → Year 12).
                      Year 12 candidates are automatically archived into the Graduated Alumni ledger.
                    </p>
                  </div>
                </div>

                {/* Executive Notes */}
                <div className="space-y-1">
                  <label htmlFor="session-rollover-notes" className="text-xs font-bold text-slate-900 block">
                    Executive Authorization Directives / Notes
                  </label>
                  <textarea
                    id="session-rollover-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter official executive comments for this session archival..."
                  />
                </div>
              </div>

              {/* Warning Notice */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Permanent Audit Action:</strong> This operation writes an authoritative archival record to the institutional audit log and resets the active term to First Term. Only authorized executive roles (Admin, Executive Director, Chairman, Proprietress) can execute this transition.
                </p>
              </div>
            </>
          ) : (
            /* History view */
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="text-xs font-bold text-slate-900">
                  Historical Archived Academic Sessions ({archivedSessions.length})
                </h3>
                <span className="text-[11px] text-slate-500">Locked in Audit Ledger</span>
              </div>

              {archivedSessions.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                  <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">
                    No academic sessions have been archived yet.
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    When you transition from {academicSession} using the trigger below, previous metrics will be logged and preserved here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {archivedSessions.map((archive) => (
                    <div
                      key={archive.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-sm">
                            {archive.previousSession}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 text-[11px]">
                            {archive.newSession}
                          </span>
                          <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-mono">
                            {archive.terminalTerm}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          Archived on: {new Date(archive.archivedAt).toLocaleString('en-GB')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 block">Active Learners</span>
                          <strong className="text-slate-900">{archive.metrics.activeLearners}</strong>
                          <span className="text-[9px] text-slate-500 block">
                            (P: {archive.metrics.departmentBreakdown.primary}, S: {archive.metrics.departmentBreakdown.secondary})
                          </span>
                        </div>

                        <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 block">Tuition Recovery</span>
                          <strong className="text-emerald-700">
                            {archive.metrics.financialMetrics.collectionEfficiencyRate.toFixed(1)}%
                          </strong>
                          <span className="text-[9px] text-slate-500 block">
                            ₦{archive.metrics.financialMetrics.totalTuitionCollected.toLocaleString()}
                          </span>
                        </div>

                        <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 block">Attendance Avg</span>
                          <strong className="text-slate-900">{archive.metrics.overallAttendanceRate.toFixed(1)}%</strong>
                          <span className="text-[9px] text-slate-500 block">Academic: {archive.metrics.academicAverage.toFixed(1)}%</span>
                        </div>

                        <div className="p-2 bg-white rounded-lg border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 block">Authorized By</span>
                          <strong className="text-slate-900 truncate block">{archive.archivedBy}</strong>
                          <span className="text-[9px] text-slate-500 block">{archive.archivedByRole}</span>
                        </div>
                      </div>

                      {archive.notes && (
                        <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded-lg border border-slate-200/60">
                          "{archive.notes}"
                        </p>
                      )}

                      <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-200">
                        <span>Ledger Block ID: {archive.id}</span>
                        <span className="font-semibold text-emerald-700">✓ Sealed in Audit Log</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {!successResult && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {activeTab === 'configure' ? (
              <button
                onClick={handleExecuteTransition}
                disabled={isProcessing || !canConfigureAcademicSession}
                className={`px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer ${
                  isProcessing || !canConfigureAcademicSession
                    ? 'bg-slate-400 cursor-not-allowed opacity-60'
                    : 'bg-indigo-600 hover:bg-indigo-700 active:scale-98'
                }`}
              >
                {isProcessing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Archiving Metrics & Transitioning Session...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-indigo-200" />
                    <span>Authorize Session Transition & Archive Metrics</span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('configure')}
                className="px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer"
              >
                Return to Rollover Gateway
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionTransitionModal;
