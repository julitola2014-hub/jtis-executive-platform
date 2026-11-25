import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffClassification, TeacherAppointment, DepartmentName, StaffMember } from '../../types';
import { mapStaffProfileToKpiTrackingMetrics, StaffKpiTrackingMetrics } from '../../../shared/kpiSchema';
import {
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Award,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Building,
  Plus,
  Trash2,
  Lock,
  ArrowRight,
  TrendingUp,
  Clock,
  Briefcase,
  GraduationCap,
  Percent,
  X,
  Phone,
  Mail,
  User,
} from 'lucide-react';

interface StaffOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (createdStaff: StaffMember) => void;
}

export const StaffOnboardingModal: React.FC<StaffOnboardingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const {
    currentUser,
    departments,
    addStaffMember,
    addAuditLog,
    triggerRestrictedNotice,
  } = useSchool();

  // Executive Clearance Verification:
  // Strictly accessible by Executive Director, Chairman, and Proprietress (and Admin)
  const isExecutiveAuthorized = useMemo(() => {
    const role = (currentUser.role || '').toLowerCase();
    const id = currentUser.id || '';
    return (
      role.includes('director') ||
      role.includes('chairman') ||
      role.includes('proprietress') ||
      role.includes('admin') ||
      ['usr-director', 'usr-chairman', 'usr-proprietress', 'usr-admin'].includes(id)
    );
  }, [currentUser]);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Female');
  const [phone, setPhone] = useState('+234 ');
  const [email, setEmail] = useState('');
  const [qualificationLevel, setQualificationLevel] = useState<string>('B.Sc + PGDE (TRCN Certified)');
  const [classification, setClassification] = useState<StaffClassification>('Permanent Full-Time');

  // Classification-specific fields
  const [contractStartDate, setContractStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [contractEndDate, setContractEndDate] = useState(
    new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0]
  );
  const [probationReviewDueDate, setProbationReviewDueDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [reliefDeploymentNote, setReliefDeploymentNote] = useState('');

  // Primary Role & Department
  const [primaryDepartment, setPrimaryDepartment] = useState<DepartmentName>('Science Department');
  const [role, setRole] = useState<'Teacher' | 'Academic Lead' | 'Administrative Staff'>('Teacher');
  const [position, setPosition] = useState('Senior Chemistry & Physics Specialist');
  const [netMonthlySalary, setNetMonthlySalary] = useState('195000');

  // Core Job Description & Duties (Dynamic auto-expanding text area)
  const [coreJobDescription, setCoreJobDescription] = useState(
    'Conduct senior secondary physics and chemistry laboratory practicals, deliver syllabus pacing benchmarks, administer weekly formative assessments, and maintain rigorous classroom decorum aligned with JTIS institutional standards.'
  );

  // Target input for 'Base Termly KPI Compliance Floor (Default 85%)'
  const [baseTermlyKpiComplianceFloor, setBaseTermlyKpiComplianceFloor] = useState<number>(85);

  // Multi-Department Appointment Matrix
  const [appointments, setAppointments] = useState<TeacherAppointment[]>([
    {
      subject: 'Chemistry',
      section: 'Secondary',
      governingDepartment: 'Science Department',
      classification: 'Permanent Full-Time',
      isAttendanceExempt: false,
    },
    {
      subject: 'Physics',
      section: 'Secondary',
      governingDepartment: 'Science Department',
      classification: 'Permanent Full-Time',
      isAttendanceExempt: false,
    },
  ]);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    metrics?: StaffKpiTrackingMetrics;
  } | null>(null);

  // Live KPI metrics computation
  const liveKpiMetrics = useMemo<StaffKpiTrackingMetrics>(() => {
    return mapStaffProfileToKpiTrackingMetrics({
      staffId: 'STAFF-TCH-PREVIEW',
      fullName: fullName || 'PREVIEW CANDIDATE',
      qualificationLevel,
      classification,
      coreJobDescription,
      baseTermlyKpiComplianceFloor,
      department: primaryDepartment,
      appointments,
    });
  }, [fullName, qualificationLevel, classification, coreJobDescription, baseTermlyKpiComplianceFloor, primaryDepartment, appointments]);

  if (!isOpen) return null;

  // Helper to add appointment to matrix
  const handleAddAppointment = () => {
    setAppointments((prev) => [
      ...prev,
      {
        subject: primaryDepartment === 'Science Department' ? 'Biology' : 'General Studies',
        section: 'Secondary',
        governingDepartment: primaryDepartment,
        classification,
        isAttendanceExempt: classification === 'Bank/Relief Staff',
      },
    ]);
  };

  const handleRemoveAppointment = (index: number) => {
    if (appointments.length <= 1) return;
    setAppointments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateAppointment = (index: number, updates: Partial<TeacherAppointment>) => {
    setAppointments((prev) =>
      prev.map((appt, i) => (i === index ? { ...appt, ...updates } : appt))
    );
  };

  // Quick Preset Job Descriptions
  const handleSelectPresetJobDescription = (presetType: string) => {
    switch (presetType) {
      case 'science':
        setPosition('Senior Chemistry & Physics Specialist');
        setPrimaryDepartment('Science Department');
        setCoreJobDescription(
          'Oversee WAEC/NECO laboratory chemistry titration and physics mechanics practicals, supervise learner safety standards, submit weekly syllabus delivery trackers to HOD Sheidu Okehi Mohammed, and prepare students for National Olympiad competitions.'
        );
        setAppointments([
          { subject: 'Chemistry', section: 'Secondary', governingDepartment: 'Science Department', classification },
          { subject: 'Physics', section: 'Secondary', governingDepartment: 'Science Department', classification },
        ]);
        break;
      case 'primary':
        setPosition('Primary Numeracy & Phonics Form Tutor');
        setPrimaryDepartment('Primary School');
        setCoreJobDescription(
          'Lead daily early-years phonics drills, Jolly Phonics blending exercises, formative numeracy checks, maintain continuous pupil observation logs, and liaise with Head of Primary Grace Aiyejugbagbe.'
        );
        setAppointments([
          { subject: 'Phonics & Literacy', section: 'Primary', governingDepartment: 'Primary School', classification },
          { subject: 'Primary Mathematics', section: 'Primary', governingDepartment: 'Primary School', classification },
        ]);
        break;
      case 'business':
        setPosition('Senior Commercial Studies & Accounting Master');
        setPrimaryDepartment('Business Studies');
        setCoreJobDescription(
          'Deliver secondary financial accounting and commerce curricula, mentor students in enterprise finance drills, audit student ledger exercise books, and report to HOD Olumorin Folashade Esther.'
        );
        setAppointments([
          { subject: 'Financial Accounting', section: 'Secondary', governingDepartment: 'Business Studies', classification },
          { subject: 'Commerce', section: 'Secondary', governingDepartment: 'Business Studies', classification },
        ]);
        break;
      case 'cross-department':
        setPosition('Cross-Department STEM & Technical Drawing Lead');
        setPrimaryDepartment('Science Department');
        setCoreJobDescription(
          'Provide multi-departmental instructional service: Physics and Further Mathematics under HOD Sheidu Okehi Mohammed (Science), and Technical Drawing under HOD Durowaiye Shola Samuel (Entrepreneurship & Tech).'
        );
        setAppointments([
          { subject: 'Physics', section: 'Secondary', governingDepartment: 'Science Department', classification },
          { subject: 'Technical Drawing', section: 'Secondary', governingDepartment: 'Entrepreneurship & Tech', classification },
        ]);
        break;
      default:
        break;
    }
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setSubmissionFeedback({
        type: 'error',
        message: 'Please provide the staff member\'s Full Legal Name.',
      });
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setSubmissionFeedback({
        type: 'error',
        message: 'A valid email address is required for official institutional communications.',
      });
      return;
    }

    setIsSubmitting(true);
    setSubmissionFeedback(null);

    try {
      const generatedStaffId = `STAFF-TCH-${Math.floor(100 + Math.random() * 900)}`;

      // Resolve supervising HODs for multi-department appointment matrix
      const governingDepts = Array.from(new Set(appointments.map((a) => a.governingDepartment)));
      const supervisorList: string[] = [];
      if (governingDepts.some((d) => d.includes('Science'))) supervisorList.push('SHEIDU OKEHI MOHAMMED (HOD Science)');
      if (governingDepts.some((d) => d.includes('Business'))) supervisorList.push('OLUMORIN FOLASHADE ESTHER (HOD Business)');
      if (governingDepts.some((d) => d.includes('Humanities'))) supervisorList.push('AKINOLA PECULIAR MARY (HOD Humanities)');
      if (governingDepts.some((d) => d.includes('Tech') || d.includes('Entrepreneur'))) supervisorList.push('DUROWAIYE SHOLA SAMUEL (HOD Entrepreneur/Tech)');
      if (governingDepts.some((d) => d.includes('Primary'))) supervisorList.push('AIYEJUGBAGBE GRACE (Head Primary)');
      const reportsTo = supervisorList.length > 0 ? supervisorList.join(' & ') : 'Adedayo Adewunmi (Head of School)';

      const payload = {
        staffId: generatedStaffId,
        fullName: fullName.trim().toUpperCase(),
        gender,
        department: primaryDepartment,
        position,
        role,
        disposition: role === 'Teacher' ? 'Permanent Academic Faculty' : 'Administrative Staff',
        classification,
        qualificationLevel,
        coreJobDescription,
        baseTermlyKpiComplianceFloor,
        kpiComplianceFloor: baseTermlyKpiComplianceFloor,
        netMonthlySalary: Number(netMonthlySalary) || 185000,
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        attendanceRate: classification === 'Bank/Relief Staff' ? 100 : 98.5,
        reportsSubmitted: 0,
        pendingActions: 0,
        status: 'ACTIVE' as const,
        reportsTo,
        appointments: appointments.map((appt) => ({
          ...appt,
          classification,
          isAttendanceExempt: classification === 'Bank/Relief Staff',
          is30DayReviewFlagged: classification === 'Probationary',
          probationReviewDueDate: classification === 'Probationary' ? probationReviewDueDate : undefined,
          contractStartDate: classification === 'Temporary Contract' ? contractStartDate : undefined,
          contractEndDate: classification === 'Temporary Contract' ? contractEndDate : undefined,
        })),
        isAttendanceExempt: classification === 'Bank/Relief Staff',
        is30DayReviewFlagged: classification === 'Probationary',
        probationReviewDueDate: classification === 'Probationary' ? probationReviewDueDate : undefined,
        probationDaysRemaining: classification === 'Probationary' ? 30 : undefined,
        contractStartDate: classification === 'Temporary Contract' ? contractStartDate : undefined,
        contractEndDate: classification === 'Temporary Contract' ? contractEndDate : undefined,
        reliefDeploymentNote: classification === 'Bank/Relief Staff' ? reliefDeploymentNote : undefined,
      };

      // 1. Commit to SchoolContext client state, localStorage & backend POST /api/staff
      const newStaff = addStaffMember(payload);

      // 2. Map into active kpiSchema.ts metrics
      const kpiMetrics = mapStaffProfileToKpiTrackingMetrics(payload);

      addAuditLog(
        `Staff Profile Onboarded: ${newStaff.fullName}`,
        `Classification: ${classification} · Dept: ${primaryDepartment} · Base KPI Floor: ${baseTermlyKpiComplianceFloor}% · Appointments: ${appointments.length} subject(s) mapped into Double-Loop Matrix by ${currentUser.name}`
      );

      setSubmissionFeedback({
        type: 'success',
        message: `Staff profile for ${newStaff.fullName} successfully ratified! Instantly populated across ${governingDepts.join(', ')} departmental registers. Sheidu Okehi Mohammed and designated HODs can immediately select this teacher for Double-Loop Classroom Observations and attendance logging without server reboots.`,
        metrics: kpiMetrics,
      });

      if (onSuccess) {
        onSuccess(newStaff);
      }
    } catch (err: any) {
      console.error('Error during staff onboarding:', err);
      setSubmissionFeedback({
        type: 'error',
        message: err.message || 'Failed to onboard staff member. Please check fields and retry.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setFullName('');
    setEmail('');
    setPhone('+234 ');
    setClassification('Permanent Full-Time');
    setQualificationLevel('B.Sc + PGDE (TRCN Certified)');
    setCoreJobDescription('Conduct classroom instruction and laboratory sessions aligned with JTIS curriculum.');
    setBaseTermlyKpiComplianceFloor(85);
    setSubmissionFeedback(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden text-left my-4 relative">
        {/* Floating Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
              <UserPlus className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Staff Onboarding & Faculty Induction Form
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 rounded uppercase font-mono">
                  Executive Authority
                </span>
                <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded border border-amber-400/30">
                  JTOS
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Onboard academic faculty and staff with explicit employment classifications, multi-department appointment matrices, and termly KPI compliance baselines.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {!isExecutiveAuthorized ? (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Executive Clearance Required</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Staff onboarding is strictly reserved for the Executive Director, Chairman, and Proprietress.
                Please sign in with executive credentials to access this onboarding portal.
              </p>
              <div className="pt-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Submission Feedback Banner */}
              {submissionFeedback && (
                <div
                  className={`p-4 rounded-xl border ${
                    submissionFeedback.type === 'success'
                      ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/90 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {submissionFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-2 text-xs">
                      <div className="font-bold text-sm">
                        {submissionFeedback.type === 'success'
                          ? 'Staff Profile Successfully Ratified & Synchronized!'
                          : 'Onboarding Validation Error'}
                      </div>
                      <p className="leading-relaxed">{submissionFeedback.message}</p>

                      {submissionFeedback.metrics && (
                        <div className="mt-3 p-3 bg-white/80 rounded-lg border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div>
                            <span className="text-slate-500 block">MPI Risk Horizon</span>
                            <span className="font-bold text-emerald-700">
                              {submissionFeedback.metrics.calculatedMetrics.riskThreshold}%
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Classroom Obs. Target</span>
                            <span className="font-bold text-indigo-700">
                              {submissionFeedback.metrics.calculatedMetrics.minimumClassroomObservationScore}%
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Punctuality Floor</span>
                            <span className="font-bold text-purple-700">
                              {submissionFeedback.metrics.calculatedMetrics.attendancePunctualityFloor}%
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Active Status</span>
                            <span className="font-bold text-slate-800">Ready for Observations</span>
                          </div>
                        </div>
                      )}

                      {submissionFeedback.type === 'success' && (
                        <div className="pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleResetForm}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-semibold text-xs transition-colors"
                          >
                            Onboard Another Staff Member
                          </button>
                          <button
                            type="button"
                            onClick={onClose}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md font-semibold text-xs transition-colors"
                          >
                            Done / View Staff Register
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Section 1: Candidate Legal Identity & Verification */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      1. Legal Identity & Contact Details
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">Fields marked * are mandatory</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Legal Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Full Legal Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. MR. EMMANUEL O. ADEYEMI"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 uppercase tracking-tight bg-slate-50/50"
                    />
                    <span className="text-[10px] text-slate-400">
                      Must match official TRCN and government identity documents.
                    </span>
                  </div>

                  {/* Gender */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Gender <span className="text-rose-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setGender('Female')}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all ${
                          gender === 'Female'
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-800 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Female
                      </button>
                      <button
                        type="button"
                        onClick={() => setGender('Male')}
                        className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all ${
                          gender === 'Male'
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-800 font-bold'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Male
                      </button>
                    </div>
                  </div>

                  {/* Verified Email Address */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Verified Email Address <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. emmanuel.adeyemi@julitola.edu.ng"
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50/50"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Used for double-loop feedback digests and institutional memos.
                    </span>
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Phone Number (Nigerian GSM) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 803 123 4567"
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono bg-slate-50/50"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Standardized E.164 Nigerian numbering format for urgent SMS broadcasts.
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 2: Qualifications & Employment Classification */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    2. Qualifications & Explicit Employment Classification
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Staff Qualification Level */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Staff Qualification Level <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={qualificationLevel}
                      onChange={(e) => setQualificationLevel(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value="B.Sc + PGDE (TRCN Certified)">B.Sc + PGDE (TRCN Certified) - Highest Academic Tier</option>
                      <option value="B.Ed / B.Sc(Ed)">B.Ed / B.Sc(Ed) - Professional Education Degree</option>
                      <option value="M.Sc / M.Ed">M.Sc / M.Ed - Postgraduate Degree</option>
                      <option value="NCE (National Certificate in Education)">NCE - Standard Basic Education Teaching Certificate</option>
                      <option value="HND with PGDE">HND with Post-Graduate Diploma in Education</option>
                      <option value="Ph.D / Doctorate">Ph.D / Doctorate - Faculty Senior Research Specialist</option>
                    </select>
                    <span className="text-[10px] text-slate-400">
                      Validates TRCN pedagogy compliance metrics in kpiSchema.ts.
                    </span>
                  </div>

                  {/* Explicit Dropdown Selector for Employment Classification */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Employment Classification <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={classification}
                      onChange={(e) => {
                        const newClass = e.target.value as StaffClassification;
                        setClassification(newClass);
                        if (newClass === 'Bank/Relief Staff') {
                          setAppointments((prev) =>
                            prev.map((a) => ({ ...a, classification: newClass, isAttendanceExempt: true }))
                          );
                        } else {
                          setAppointments((prev) =>
                            prev.map((a) => ({ ...a, classification: newClass, isAttendanceExempt: false }))
                          );
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-bold border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-indigo-50/40 text-indigo-900"
                    >
                      <option value="Permanent Full-Time">Permanent Full-Time (Full Academic & Appraisal Scrutiny)</option>
                      <option value="Temporary Contract">Temporary Contract (Specific Term or Session Horizon)</option>
                      <option value="Probationary">Probationary (Active 30-Day Evaluation Watchlist)</option>
                      <option value="Bank/Relief Staff">Bank/Relief Staff (Ad-hoc / Attendance Penalty Exempt)</option>
                    </select>
                    <span className="text-[10px] text-slate-500 font-medium">
                      Select official contractual category. Governs observation cadence and attendance rules.
                    </span>
                  </div>
                </div>

                {/* Conditional Classification Controls */}
                {classification === 'Temporary Contract' && (
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-amber-900 block mb-1">Contract Start Date</label>
                      <input
                        type="date"
                        value={contractStartDate}
                        onChange={(e) => setContractStartDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-amber-300 rounded-md bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-amber-900 block mb-1">Contract Expiration Date</label>
                      <input
                        type="date"
                        value={contractEndDate}
                        onChange={(e) => setContractEndDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-amber-300 rounded-md bg-white text-xs"
                      />
                    </div>
                  </div>
                )}

                {classification === 'Probationary' && (
                  <div className="p-3 bg-rose-50/80 rounded-xl border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-rose-900">
                      <Clock className="w-4 h-4 text-rose-600 shrink-0" />
                      <div>
                        <span className="font-bold block">30-Day Probation Watchlist Flag</span>
                        <span className="text-[11px] text-rose-700">Requires Head of School & Executive review within 30 days.</span>
                      </div>
                    </div>
                    <div>
                      <label className="font-bold text-rose-900 block text-[11px] mb-1">Review Due Date</label>
                      <input
                        type="date"
                        value={probationReviewDueDate}
                        onChange={(e) => setProbationReviewDueDate(e.target.value)}
                        className="px-2.5 py-1 border border-rose-300 rounded-md bg-white text-xs"
                      />
                    </div>
                  </div>
                )}

                {classification === 'Bank/Relief Staff' && (
                  <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-blue-900">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="font-bold">Attendance Lateness/Absence Penalty Exemption Active</span>
                    </div>
                    <input
                      type="text"
                      value={reliefDeploymentNote}
                      onChange={(e) => setReliefDeploymentNote(e.target.value)}
                      placeholder="Relief assignment notes (e.g., Sabbatical cover for Physics in Science Dept)"
                      className="w-full px-2.5 py-1.5 border border-blue-300 rounded-md bg-white text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Section 3: Job Description & Target KPI Compliance Floor */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-purple-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      3. Job Description & Appraisal Compliance Floor
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400 font-semibold">Presets:</span>
                    <button
                      type="button"
                      onClick={() => handleSelectPresetJobDescription('science')}
                      className="px-2 py-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100 cursor-pointer"
                    >
                      Science
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPresetJobDescription('primary')}
                      className="px-2 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 cursor-pointer"
                    >
                      Primary
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPresetJobDescription('business')}
                      className="px-2 py-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 cursor-pointer"
                    >
                      Commercial
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectPresetJobDescription('cross-department')}
                      className="px-2 py-0.5 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 rounded hover:bg-purple-100 cursor-pointer"
                    >
                      Cross-Dept STEM
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {/* Primary Department & Designation */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Primary Department</label>
                      <select
                        value={primaryDepartment}
                        onChange={(e) => setPrimaryDepartment(e.target.value as DepartmentName)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {departments.map((dept) => (
                          <option key={dept.name} value={dept.name}>
                            {dept.name} ({dept.hod})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Official Role</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Teacher">Teacher (Academic Faculty)</option>
                        <option value="Academic Lead">Academic Lead / Year Head</option>
                        <option value="Administrative Staff">Administrative Staff</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Position / Designation</label>
                      <input
                        type="text"
                        value={position}
                        onChange={(e) => setPosition(e.target.value)}
                        placeholder="e.g. Senior Chemistry Specialist"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* Core Job Description & Duties (Dynamic Text Area) */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                      <span>Core Job Description & Duties <span className="text-rose-500">*</span></span>
                      <span className="text-[10px] font-normal text-slate-400">
                        Mapped to kpiSchema appraisal rubrics
                      </span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={coreJobDescription}
                      onChange={(e) => setCoreJobDescription(e.target.value)}
                      placeholder="Outline core responsibilities, instructional pacing expectations, and compliance objectives..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 leading-relaxed font-sans bg-slate-50/50"
                    />
                  </div>

                  {/* Base Termly KPI Compliance Floor (Default 85%) */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/90 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Percent className="w-4 h-4 text-indigo-600" />
                          <label className="text-xs font-bold text-slate-800">
                            Base Termly KPI Compliance Floor (Default 85%)
                          </label>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Threshold floor below which academic faculty are placed on pedagogical remediation intervention.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={60}
                          max={100}
                          value={baseTermlyKpiComplianceFloor}
                          onChange={(e) => setBaseTermlyKpiComplianceFloor(Number(e.target.value))}
                          className="w-16 px-2 py-1 text-center font-bold text-sm text-indigo-700 bg-white border border-indigo-300 rounded-lg shadow-2xs"
                        />
                        <span className="text-xs font-bold text-indigo-900">%</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={60}
                        max={100}
                        step={1}
                        value={baseTermlyKpiComplianceFloor}
                        onChange={(e) => setBaseTermlyKpiComplianceFloor(Number(e.target.value))}
                        className="flex-1 accent-indigo-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                      />
                      <span className="text-[11px] font-bold text-slate-600 min-w-16 text-right">
                        {baseTermlyKpiComplianceFloor >= 85
                          ? 'JTIS Standard'
                          : 'Remediation Alert'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Multi-Department Appointment Matrix */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                        4. Multi-Department Appointment Matrix
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Links teacher profile across scoped departmental registers (e.g. Science HOD Sheidu Okehi Mohammed)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddAppointment}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Subject / Dept</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {appointments.map((appt, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Assigned Subject
                          </label>
                          <input
                            type="text"
                            value={appt.subject}
                            onChange={(e) => handleUpdateAppointment(idx, { subject: e.target.value })}
                            placeholder="e.g. Chemistry"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold text-xs"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Section / Division
                          </label>
                          <select
                            value={appt.section}
                            onChange={(e) => handleUpdateAppointment(idx, { section: e.target.value as any })}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-medium"
                          >
                            <option value="Secondary">Secondary School (JSS1 - SSS3)</option>
                            <option value="Primary">Primary School (Year 1 - Year 6)</option>
                            <option value="Nursery">Nursery / Early Years</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Governing Department (HOD)
                          </label>
                          <select
                            value={appt.governingDepartment}
                            onChange={(e) => handleUpdateAppointment(idx, { governingDepartment: e.target.value as DepartmentName })}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs font-semibold text-slate-800"
                          >
                            {departments.map((d) => (
                              <option key={d.name} value={d.name}>
                                {d.name} ({d.hod})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          Slot #{idx + 1}
                        </span>
                        {appointments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveAppointment(idx)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md border border-rose-200 cursor-pointer transition-colors"
                            title="Remove Subject Appointment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live KPI Schema Integration Preview */}
              <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Automatic kpiSchema.ts Alignment & Recipient Dashboard Sync</span>
                </div>
                <p className="text-[11px] text-indigo-900 leading-relaxed">
                  Upon submission, this profile will instantly map into active KPI tracking metrics.
                  Heads of Department (including <strong>Sheidu Okehi Mohammed</strong> for Science) will immediately
                  see this staff member in their scoped registers for <strong>Double-Loop Classroom Observations</strong>,
                  weekly syllabus pacing trackers, and dynamic daily attendance logging.
                </p>
                <div className="flex items-center gap-3 pt-1 flex-wrap text-[11px]">
                  <span className="px-2 py-0.5 bg-white rounded border border-indigo-200 text-indigo-800 font-semibold">
                    Computed KPI Target: {liveKpiMetrics.calculatedMetrics.minimumClassroomObservationScore}%
                  </span>
                  <span className="px-2 py-0.5 bg-white rounded border border-indigo-200 text-indigo-800 font-semibold">
                    Supervisors: {appointments.map((a) => a.governingDepartment.replace(' Department', '')).filter((v, i, a) => a.indexOf(v) === i).join(' + ')}
                  </span>
                  <span className="px-2 py-0.5 bg-white rounded border border-indigo-200 text-indigo-800 font-semibold">
                    Classification: {classification}
                  </span>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    Clear Fields
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 rounded-lg transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Ratifying & Syncing Roster...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Submit & Ratify Staff Profile</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
