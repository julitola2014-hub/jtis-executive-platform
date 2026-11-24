import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Calendar,
  DollarSign,
  UserPlus,
  Award,
  UserCheck,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { HrOverviewResponse, buildHrHeaders, formatNaira } from './hrTypes';
import { HrDirectoryAndFilesTab } from './HrDirectoryAndFilesTab';
import { HrLeaveCalendarTab } from './HrLeaveCalendarTab';
import { HrPayrollAndAttendanceTab } from './HrPayrollAndAttendanceTab';
import { HrRecruitmentOnboardingTab } from './HrRecruitmentOnboardingTab';
import { HrAppraisalsTab } from './HrAppraisalsTab';
import { HrSelfServiceTab } from './HrSelfServiceTab';
import { HrComplianceReportsTab } from './HrComplianceReportsTab';
import { appFetch } from '../../utils/apiResolution';

export type HrSuiteModuleTab =
  | 'directory'
  | 'leave-calendar'
  | 'payroll-attendance'
  | 'recruitment'
  | 'appraisals'
  | 'self-service'
  | 'compliance';

interface StaffHrSuiteWorkspaceProps {
  initialTab?: HrSuiteModuleTab;
  onOpenOnboardModal?: () => void;
}

export const StaffHrSuiteWorkspace: React.FC<StaffHrSuiteWorkspaceProps> = ({
  initialTab = 'directory',
  onOpenOnboardModal,
}) => {
  const { currentUser, deleteStaff, bulkDeleteStaff, syncAllData } = useSchool();

  const [activeTab, setActiveTab] = useState<HrSuiteModuleTab>(initialTab);
  const [periodMonth, setPeriodMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [overview, setOverview] = useState<HrOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const roleLower = (currentUser.role || '').toLowerCase();
  const canDeleteStaff =
    roleLower.includes('director') ||
    roleLower.includes('chairman') ||
    roleLower.includes('proprietress') ||
    roleLower.includes('admin') ||
    ['usr-director', 'usr-chairman', 'usr-proprietress', 'usr-admin'].includes(currentUser.id);

  const isPayrollAuthorized = canDeleteStaff;

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchOverview = useCallback(async () => {
    setLoading((prev) => (overview ? prev : true));
    try {
      const res = await appFetch(`/api/hr/overview?periodMonth=${encodeURIComponent(periodMonth)}`, {
        headers: buildHrHeaders(currentUser),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOverview(data);
      }
    } catch (err) {
      console.warn('[StaffHrSuiteWorkspace] Overview fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [periodMonth, currentUser]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    const onMutation = () => {
      fetchOverview();
    };
    window.addEventListener('jtos-database-mutation', onMutation);
    return () => window.removeEventListener('jtos-database-mutation', onMutation);
  }, [fetchOverview]);

  const handleRefreshAll = async () => {
    await fetchOverview();
    await syncAllData();
  };

  const tabs: Array<{ id: HrSuiteModuleTab; label: string; icon: any; count?: number }> = [
    {
      id: 'directory',
      label: 'Personnel Directory & Files',
      icon: Users,
      count: overview?.personnelCount,
    },
    {
      id: 'leave-calendar',
      label: 'Leave & Substitute Cover',
      icon: Calendar,
      count: overview?.leaves?.length,
    },
    {
      id: 'payroll-attendance',
      label: 'Attendance-Linked Payroll & Tax',
      icon: DollarSign,
    },
    {
      id: 'recruitment',
      label: 'Recruitment & Safeguarding',
      icon: UserPlus,
      count: overview?.recruitmentCandidates?.length,
    },
    {
      id: 'appraisals',
      label: 'Performance Appraisals',
      icon: Award,
      count: overview?.appraisals?.length,
    },
    {
      id: 'self-service',
      label: 'Employee Self-Service',
      icon: UserCheck,
    },
    {
      id: 'compliance',
      label: 'Compliance & Audit Reports',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-4 text-left">
      {/* Connected Live KPI Header Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Verified Active Personnel
            </span>
            <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
              {overview?.personnelCount ?? '—'}
            </span>
          </div>
          <Users className="w-5 h-5 text-slate-500" />
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Attendance Logs Linked
            </span>
            <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
              {overview?.logsAnalyzed ?? 0} Day(s)
            </span>
          </div>
          <Calendar className="w-5 h-5 text-slate-500" />
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Projected Net Payroll ({periodMonth})
            </span>
            <span className="text-lg font-extrabold text-emerald-700 font-mono tabular-nums">
              {isPayrollAuthorized
                ? formatNaira(overview?.payrollPreview?.totals?.totalNetPayable)
                : 'Restricted'}
            </span>
          </div>
          <DollarSign className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Leave Records &amp; Candidates
            </span>
            <span className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">
              {overview?.leaves?.length ?? 0} Lv · {overview?.recruitmentCandidates?.length ?? 0} Cand
            </span>
          </div>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="p-1.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title="Refresh interconnected HR telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-lg border flex items-center justify-between text-xs ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-slate-100 border-slate-300 text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Sub-Module Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                    active ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      {!overview ? (
        <div className="p-10 bg-white rounded-lg border border-slate-200 text-center text-xs text-slate-500">
          Loading connected Institutional HR Suite...
        </div>
      ) : (
        <>
          {activeTab === 'directory' && (
            <HrDirectoryAndFilesTab
              personnel={overview.personnel}
              currentUser={currentUser}
              canDeleteStaff={canDeleteStaff}
              isPayrollAuthorized={isPayrollAuthorized}
              onRefresh={handleRefreshAll}
              onDeleteSingleStaff={deleteStaff}
              onBulkDeleteStaff={bulkDeleteStaff}
              onOpenOnboard={onOpenOnboardModal}
              onNotify={showToast}
            />
          )}

          {activeTab === 'leave-calendar' && (
            <HrLeaveCalendarTab
              personnel={overview.personnel}
              calendar={overview.academicCalendar}
              leaves={overview.leaves}
              currentUser={currentUser}
              onRefresh={handleRefreshAll}
              onNotify={showToast}
            />
          )}

          {activeTab === 'payroll-attendance' && (
            <HrPayrollAndAttendanceTab
              periodMonth={periodMonth}
              onChangePeriodMonth={setPeriodMonth}
              personnel={overview.personnel}
              payrollPreview={overview.payrollPreview}
              payrollRuns={overview.payrollRuns}
              timeAdjustments={overview.timeAdjustments}
              isPayrollAuthorized={isPayrollAuthorized}
              currentUser={currentUser}
              onRefresh={handleRefreshAll}
              onNotify={showToast}
            />
          )}

          {activeTab === 'recruitment' && (
            <HrRecruitmentOnboardingTab
              requisitions={overview.recruitmentRequisitions}
              candidates={overview.recruitmentCandidates}
              currentUser={currentUser}
              onRefresh={handleRefreshAll}
              onNotify={showToast}
            />
          )}

          {activeTab === 'appraisals' && (
            <HrAppraisalsTab
              personnel={overview.personnel}
              appraisals={overview.appraisals}
              currentUser={currentUser}
              onRefresh={handleRefreshAll}
              onNotify={showToast}
            />
          )}

          {activeTab === 'self-service' && (
            <HrSelfServiceTab
              personnel={overview.personnel}
              currentUser={currentUser}
              onRefreshParent={handleRefreshAll}
              onNotify={showToast}
            />
          )}

          {activeTab === 'compliance' && (
            <HrComplianceReportsTab periodMonth={periodMonth} currentUser={currentUser} />
          )}
        </>
      )}
    </div>
  );
};
