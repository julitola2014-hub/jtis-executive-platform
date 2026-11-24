import React, { useState } from 'react';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { SchoolIntelligenceAssistant } from './components/executive/SchoolIntelligenceAssistant';
import { GeneralSchoolDashboard } from './components/dashboard/GeneralSchoolDashboard';
import { ChairmanExecutiveDashboard } from './components/dashboard/ChairmanExecutiveDashboard';
import { ExecutiveDashboard } from './components/executive/ExecutiveDashboard';
import { ChairmanExecutiveReport } from './components/executive/ChairmanExecutiveReport';
import { IssuesList } from './components/accountability/IssuesList';
import { IssueDetailModal } from './components/accountability/IssueDetailModal';
import { CreateIssueModal } from './components/accountability/CreateIssueModal';
import { ReportsCenter } from './components/operations/ReportsCenter';
import { HODReportModal } from './components/operations/HODReportModal';
import { DepartmentOverview } from './components/departments/DepartmentOverview';
import { AttendanceModule } from './components/monitoring/AttendanceModule';
import { ImprovementsModule } from './components/monitoring/ImprovementsModule';
import { AchievementsModule } from './components/monitoring/AchievementsModule';
import { IncidentsModule } from './components/monitoring/IncidentsModule';
import { ComplaintsModule } from './components/accountability/ComplaintsModule';
import { StudentsModule } from './components/people/StudentsModule';
import { StaffModule } from './components/people/StaffModule';
import { AuditLogModule } from './components/administration/AuditLogModule';
import { SettingsAndRoles } from './components/administration/SettingsAndRoles';
import { AnalyticsModule } from './components/executive/AnalyticsModule';
import { SchoolOrganogram } from './components/administration/SchoolOrganogram';
import { FleetOperationsModule } from './components/operations/FleetOperationsModule';
import { FuelProcurementLedger } from './components/operations/FuelProcurementLedger';
import { PersonalKPIMonitor } from './components/dashboard/PersonalKPIMonitor';
import { AppraisalRoutingPipeline } from './components/operations/AppraisalRoutingPipeline';
import { StudentSupportModule } from './components/operations/StudentSupportModule';
import { HOSDailyOperationsModule } from './components/operations/HOSDailyOperationsModule';
import { StrategicGovernanceModule } from './components/executive/StrategicGovernanceModule';
import { StudentRetentionAnalyticsModule } from './components/executive/StudentRetentionAnalyticsModule';
import { EnrollStudentModal } from './components/people/EnrollStudentModal';
import { CohortPromotionModal } from './components/people/CohortPromotionModal';
import { DirectContactModal } from './components/common/DirectContactModal';
import { FinancialModule } from './components/executive/FinancialModule';
import { DepartmentBudgetRequisitionModule } from './components/operations/DepartmentBudgetRequisitionModule';
import { ExamClearanceModule } from './components/operations/ExamClearanceModule';
import { SmsSimulationModal } from './components/common/SmsSimulationModal';
import { AccessRestrictedModal } from './components/common/AccessRestrictedModal';
import { DocumentParserModal } from './components/operations/DocumentParserModal';
import { SessionTransitionModal } from './components/operations/SessionTransitionModal';
import { StaffOnboardingModal } from './components/people/StaffOnboardingModal';
import { StaffHRSuiteModal } from './components/people/StaffHRSuiteModal';
import { HealingBayPortal } from './components/healingbay/HealingBayPortal';
import { MasterPurgeDashboard } from './components/executive/MasterPurgeDashboard';
import { HodReportsManager } from './components/executive/HodReportsManager';
import { DailyBriefingSummary } from './components/executive/DailyBriefingSummary';
import { WeeklyBriefingCenter } from './components/executive/WeeklyBriefingCenter';
import { StudentResultInsightsModule } from './components/academic/StudentResultInsightsModule';
import { LoginPage } from './components/auth/LoginPage';
import { AuthBoundary } from './context/AuthBoundary';
import { UnifiedApprovalDesk } from './components/executive/UnifiedApprovalDesk';
import { MySubmissionsPanel } from './components/staff/MySubmissionsPanel';
import { DailyRosterInput } from './components/admin/DailyRosterInput';
import { LatenessComplianceTracker } from './components/executive/LatenessComplianceTracker';
import { PremiumHrSuite } from './components/executive/PremiumHrSuite';
import { LiveAudioTranscriber } from './components/executive/LiveAudioTranscriber';
import { PrintExecutiveHeader, PrintExecutiveFooter } from './components/common/PrintExecutiveHeader';
import { Lock } from 'lucide-react';

const MainLayout: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    canAccessTab,
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    isPromotionModalOpen,
    setIsPromotionModalOpen,
    isDirectContactOpen,
    setIsDirectContactOpen,
    isRestrictedNoticeOpen,
    restrictedNoticeData,
    closeRestrictedNotice,
    smsSimulationModalData,
    closeSmsSimulationModal,
    isDocumentUploadModalOpen,
    setIsDocumentUploadModalOpen,
    isSessionTransitionModalOpen,
    setIsSessionTransitionModalOpen,
    isStaffOnboardModalOpen,
    setIsStaffOnboardModalOpen,
    isStaffHRSuiteModalOpen,
    setIsStaffHRSuiteModalOpen,
  } = useSchool();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modal triggers
  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);
  const [isCreateReportOpen, setIsCreateReportOpen] = useState(false);

  const renderContent = () => {
    // Strict tab-level role gate
    if (!canAccessTab(activeTab)) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm text-center max-w-xl mx-auto my-12 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Restricted Institutional Section</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            You are currently signed in as <strong>{currentUser.name}</strong> ({currentUser.role} · {currentUser.department}). Access to the requested section is restricted to authorized personnel per Julitola International Schools governance standards.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setActiveTab(currentUser.canAccessTabs?.[0] || 'dashboard')}
              className="px-5 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shadow-sm"
            >
              Return to My Permitted Workspace
            </button>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <GeneralSchoolDashboard
            onOpenReportModal={() => setIsCreateReportOpen(true)}
            onOpenIssueModal={() => setIsCreateIssueOpen(true)}
          />
        );

      case 'chairman-executive':
        return <ChairmanExecutiveDashboard />;

      case 'daily-briefing':
      case 'briefing-summary':
        return <DailyBriefingSummary variant="full" />;

      case 'executive-suite':
      case 'kpi-executive':
      case 'executive-dashboard':
        return <ExecutiveDashboard />;

      case 'chairman-report':
        return <ChairmanExecutiveReport />;

      case 'organogram':
        return <SchoolOrganogram />;

      case 'my-kpis':
        return <PersonalKPIMonitor />;

      case 'appraisals':
      case 'classroom-obs':
        return <AppraisalRoutingPipeline />;

      case 'fuel-procurement':
        return <FuelProcurementLedger />;

      case 'fleet-ops':
        return <FleetOperationsModule />;

      case 'hos-operations':
      case 'admin-movement':
        return <HOSDailyOperationsModule />;

      case 'strategic-goals':
      case 'policy-compliance':
      case 'meeting-agenda':
        return <StrategicGovernanceModule />;

      case 'student-support':
        return <StudentSupportModule />;

      case 'issues':
      case 'pending-actions':
      case 'escalations':
      case 'resolutions':
        return <IssuesList onOpenCreateModal={() => setIsCreateIssueOpen(true)} />;

      case 'hod-reports':
      case 'hos-review':
      case 'reports-center':
        return <ReportsCenter onOpenCreateModal={() => setIsCreateReportOpen(true)} />;

      case 'director-ops':
      case 'departments':
        return <DepartmentOverview />;

      case 'complaints':
        return <ComplaintsModule />;

      case 'student-insights':
      case 'academic-insights':
      case 'learner-insights':
        return <StudentResultInsightsModule />;

      case 'students':
        return <StudentsModule />;

      case 'staff':
      case 'staff-hr-suite':
        return <StaffModule />;

      case 'attendance':
        return <AttendanceModule />;

      case 'daily-roster':
      case 'staff-roster':
      case 'attendance-roster':
      case 'staff-attendance-log':
        return <DailyRosterInput />;

      case 'lateness-metrics':
      case 'lateness-tracker':
        return <LatenessComplianceTracker />;

      case 'hr-suite':
      case 'executive-hr':
        return <PremiumHrSuite userRole={currentUser.role} />;

      case 'improvements':
        return <ImprovementsModule />;

      case 'achievements':
        return <AchievementsModule />;

      case 'incidents':
        return <IncidentsModule />;

      case 'analytics':
        return <AnalyticsModule />;

      case 'retention-analytics':
        return <StudentRetentionAnalyticsModule />;

      case 'audit-log':
        return <AuditLogModule />;

      case 'finances':
        return <FinancialModule />;

      case 'budget-requisitions':
        return <DepartmentBudgetRequisitionModule />;

      case 'exam-clearance':
        return <ExamClearanceModule />;

      case 'healing-bay':
        return <HealingBayPortal />;

      case 'master-purge':
      case 'database-purge':
      case 'executive-purge':
        return <MasterPurgeDashboard />;

      case 'hod-reports-manager':
      case 'hod-audit':
      case 'hod-purge':
        return <HodReportsManager />;

      case 'weekly-briefing':
      case 'weekly-digest':
      case 'weekly-briefing-center':
      case 'executive-digest':
        return <WeeklyBriefingCenter />;

      case 'settings':
        return <SettingsAndRoles />;

      case 'my-submissions':
      case 'staff-submissions':
        return <MySubmissionsPanel />;

      case 'unified-approvals':
      case 'approval-desk':
        return <UnifiedApprovalDesk userRole={currentUser.role} />;

      case 'live-transcription':
      case 'transcribe':
      case 'audio-transcriber':
      case 'speech-to-text':
        return <LiveAudioTranscriber />;

      default:
        return (
          <GeneralSchoolDashboard
            onOpenReportModal={() => setIsCreateReportOpen(true)}
            onOpenIssueModal={() => setIsCreateIssueOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen text-slate-900 flex flex-col font-sans">
      {/* Top Header */}
      <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Workspace with Sidebar */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto flex flex-col justify-between">
          <div key={activeTab} className="jt-page">
            {activeTab !== 'chairman-report' && <PrintExecutiveHeader />}
            {renderContent()}
          </div>
          <footer className="mt-12 pt-4 pb-2 border-t border-slate-200 text-center text-xs text-slate-500 no-print">
            © 2026 Julitola International Schools (JTIS)
          </footer>
        </main>
      </div>

      <PrintExecutiveFooter />

      {/* Shared Modals */}
      <GlobalSearchModal />
      <SchoolIntelligenceAssistant />
      <IssueDetailModal />
      <CreateIssueModal
        isOpen={isCreateIssueOpen}
        onClose={() => setIsCreateIssueOpen(false)}
      />
      <HODReportModal
        isOpen={isCreateReportOpen}
        onClose={() => setIsCreateReportOpen(false)}
      />
      <EnrollStudentModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
      />
      <CohortPromotionModal
        isOpen={isPromotionModalOpen}
        onClose={() => setIsPromotionModalOpen(false)}
      />
      <DirectContactModal
        isOpen={isDirectContactOpen}
        onClose={() => setIsDirectContactOpen(false)}
      />
      <AccessRestrictedModal
        isOpen={isRestrictedNoticeOpen}
        onClose={closeRestrictedNotice}
        {...(restrictedNoticeData || {})}
      />
      <SmsSimulationModal
        isOpen={smsSimulationModalData?.isOpen || false}
        voucher={smsSimulationModalData?.voucher || null}
        onClose={closeSmsSimulationModal}
      />
      <DocumentParserModal
        isOpen={isDocumentUploadModalOpen}
        onClose={() => setIsDocumentUploadModalOpen(false)}
      />
      <SessionTransitionModal
        isOpen={isSessionTransitionModalOpen}
        onClose={() => setIsSessionTransitionModalOpen(false)}
      />
      <StaffOnboardingModal
        isOpen={isStaffOnboardModalOpen}
        onClose={() => setIsStaffOnboardModalOpen(false)}
      />
      <StaffHRSuiteModal
        isOpen={isStaffHRSuiteModalOpen}
        onClose={() => setIsStaffHRSuiteModalOpen(false)}
      />
    </div>
  );
};

const AppContent: React.FC = () => {
  const { isAuthenticated, authLoading } = useSchool();

  if (authLoading) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen grid place-items-center text-sm text-slate-600">
        Verifying your session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <MainLayout />;
};

export function App() {
  return (
    <AuthBoundary>
      <SchoolProvider>
        <AppContent />
      </SchoolProvider>
    </AuthBoundary>
  );
}

export default App;
