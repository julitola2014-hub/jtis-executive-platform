import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffClassification, TeacherAppointment, DepartmentName } from '../../types';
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
} from 'lucide-react';

interface StaffOnboardingFormProps {
  onSuccess?: (createdStaff: any) => void;
  onCancel?: () => void;
  isModal?: boolean;
}

export const StaffOnboardingForm: React.FC<StaffOnboardingFormProps> = ({
  onSuccess,
  onCancel,
  isModal = false,
}) => {
  const {
    currentUser,
    departments,
    addStaffMember,
    addAuditLog,
  } = useSchool();

  // Executive Clearance Verification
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

  // Calculate live mapping to kpiSchema.ts metrics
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

      // 1. Commit to SchoolContext client state & localStorage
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

  // If unauthorized, render administrative clearance gate
  if (!isExecutiveAuthorized) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 max-w-xl mx-auto shadow-2xs">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 rounded-full border border-amber-200">
            Executive Governance Clearance Required
          </span>
          <h2 className="text-lg font-bold text-slate-900">
            Administrative Staff Onboarding Form
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            The Interactive Onboarding Form is strictly restricted to Executive Authority:
            <strong className="text-slate-900 block mt-1">
              Executive Director (Oluwaseun Bamidele), Chairman (Mr. Ajayi J. Bamidele), and Proprietress (Mrs. Grace T. Bamidele).
            </strong>
          </p>
          <p className="text-[11px] text-slate-400">
            Current Session Account: <strong>{currentUser.name}</strong> ({currentUser.role} · {currentUser.department || 'All Faculties'}).
            Heads of Department maintain read-only access to faculty rosters within their scoped departmental registers.
          </p>
        </div>
        {onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Return to Staff Directory
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${isModal ? 'p-1' : 'bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs'}`}>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 rounded border border-indigo-200">
              Executive Entry Gateway
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">Session 2026/2027</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <span>Interactive Staff & Faculty Onboarding</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create an authenticated institutional personnel profile. Real-time mapping into active <code className="text-indigo-600 font-mono text-[11px]">kpiSchema.ts</code> metrics and instantaneous cross-departmental register alignment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Executive Authority: {currentUser.role}</span>
          </div>
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-xs px-3 py-1.5 font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Preset Quick Starters */}
      <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200/80">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Fast-Track Template Presets</span>
          </span>
          <span className="text-[10px] text-slate-400">Pre-populates job duties & appointment matrix</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectPresetJobDescription('science')}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Building className="w-3 h-3 text-blue-600" />
            <span>Science Faculty (Sheidu Okehi Mohammed)</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectPresetJobDescription('cross-department')}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Layers className="w-3 h-3 text-purple-600" />
            <span>Cross-Dept: Science & Tech / Drawing</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectPresetJobDescription('primary')}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <BookOpen className="w-3 h-3 text-emerald-600" />
            <span>Primary Block Tutor (Grace Aiyejugbagbe)</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectPresetJobDescription('business')}
            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <TrendingUp className="w-3 h-3 text-amber-600" />
            <span>Commercial Lead (Olumorin Folashade)</span>
          </button>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Legal Identity & Verified Contacts */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[11px] font-bold">1</span>
            <span>Legal Personnel Identity & Verified Credentials</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Full Legal Name */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>Full Legal Name *</span>
                <span className="text-[10px] text-slate-400">Uppercase Standard</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value.toUpperCase())}
                placeholder="e.g. MR. GABRIEL O. SULAIMAN"
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none font-semibold text-slate-900"
              />
            </div>

            {/* Gender */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Gender *</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-medium"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>

            {/* Staff Qualification Level */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>Staff Qualification Level *</span>
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              </label>
              <select
                value={qualificationLevel}
                onChange={(e) => setQualificationLevel(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-medium text-slate-800"
              >
                <option value="Ph.D (Doctor of Philosophy / Education)">Ph.D (Doctor of Philosophy / Education)</option>
                <option value="M.Ed (Master of Education)">M.Ed (Master of Education)</option>
                <option value="M.Sc (Master of Science)">M.Sc (Master of Science)</option>
                <option value="B.Sc + PGDE (TRCN Certified)">B.Sc + PGDE (TRCN Certified)</option>
                <option value="B.Ed (Bachelor of Education)">B.Ed (Bachelor of Education)</option>
                <option value="B.Sc (Bachelor of Science)">B.Sc (Bachelor of Science)</option>
                <option value="B.A. Ed (Bachelor of Arts in Education)">B.A. Ed (Bachelor of Arts in Education)</option>
                <option value="B.A. (Bachelor of Arts)">B.A. (Bachelor of Arts)</option>
                <option value="HND + PGDE (Higher National Diploma + Education)">HND + PGDE (Higher National Diploma + Education)</option>
                <option value="NCE (Nigeria Certificate in Education)">NCE (Nigeria Certificate in Education)</option>
                <option value="Advanced Professional Diploma">Advanced Professional Diploma</option>
              </select>
            </div>

            {/* Phone Number */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Phone Number (+234) *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 123 4567"
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-mono text-slate-800"
              />
            </div>

            {/* Verified Email Address */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>Verified Email Address *</span>
                <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">Verified</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher.name@julitola.edu.ng"
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-medium text-slate-800"
              />
            </div>

            {/* Net Monthly Salary */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>Net Monthly Disbursement (₦)</span>
                <span className="text-[10px] text-slate-400">Payroll Ledger</span>
              </label>
              <input
                type="number"
                min="50000"
                step="5000"
                value={netMonthlySalary}
                onChange={(e) => setNetMonthlySalary(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-mono font-semibold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Explicit Employment Classification Selector */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[11px] font-bold">2</span>
              <span>Explicit Employment Classification & Terms</span>
            </h3>
            <span className="text-[10px] text-slate-400 font-medium">Statutory Compliance Gates</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Classification Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-700">
                Employment Classification *
              </label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value as StaffClassification)}
                className="w-full text-xs px-3 py-2.5 rounded-lg border-2 border-indigo-200 bg-indigo-50/30 focus:border-indigo-600 outline-none font-bold text-indigo-950"
              >
                <option value="Permanent Full-Time">Permanent Full-Time (Standard Tenured Faculty)</option>
                <option value="Temporary Contract">Temporary Contract (Defined Fixed-Term)</option>
                <option value="Probationary">Probationary (Mandatory 30-Day Appraisal Review)</option>
                <option value="Bank/Relief Staff">Bank/Relief Staff (Statutorily Attendance-Exempt)</option>
              </select>
            </div>

            {/* Contextual Notice & Classification Parameters */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs flex flex-col justify-center">
              {classification === 'Permanent Full-Time' && (
                <div className="space-y-1">
                  <span className="font-bold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Permanent Tenured Status</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Subject to standard annual appraisals, comprehensive pension disbursements, and full termly KPI compliance tracking.
                  </p>
                </div>
              )}

              {classification === 'Temporary Contract' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-800 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      <span>Fixed-Term Duration</span>
                    </span>
                    <span className="text-[10px] text-blue-600 font-bold">1-Year Tenancy</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Commencement</span>
                      <input
                        type="date"
                        value={contractStartDate}
                        onChange={(e) => setContractStartDate(e.target.value)}
                        className="text-[11px] w-full px-2 py-1 rounded border border-slate-200 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Expiration</span>
                      <input
                        type="date"
                        value={contractEndDate}
                        onChange={(e) => setContractEndDate(e.target.value)}
                        className="text-[11px] w-full px-2 py-1 rounded border border-slate-200 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {classification === 'Probationary' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-800 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>30-Day Mandatory Review Flagged</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                      Watchlist Active
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Probation Appraisal Due Date</span>
                    <input
                      type="date"
                      value={probationReviewDueDate}
                      onChange={(e) => setProbationReviewDueDate(e.target.value)}
                      className="text-[11px] w-full px-2 py-1 rounded border border-amber-300 bg-white font-mono font-semibold text-amber-950"
                    />
                  </div>
                </div>
              )}

              {classification === 'Bank/Relief Staff' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                      <span>Statutory Attendance Exemption</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-900">
                      Exempt from Baseline Averages
                    </span>
                  </div>
                  <div>
                    <input
                      type="text"
                      value={reliefDeploymentNote}
                      onChange={(e) => setReliefDeploymentNote(e.target.value)}
                      placeholder="e.g. On-call STEM lab demonstrator during examination sessions"
                      className="text-[11px] w-full px-2 py-1 rounded border border-purple-200 bg-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Job Description & Target KPI Compliance Floor */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[11px] font-bold">3</span>
            <span>Job Description & KPI Appraisal Compliance Floor</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Primary Department & Role */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Primary Department *</label>
                <select
                  value={primaryDepartment}
                  onChange={(e) => setPrimaryDepartment(e.target.value as DepartmentName)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-semibold text-slate-900"
                >
                  {departments.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Official Position Title *</label>
                <input
                  type="text"
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Senior Chemistry & Physics Specialist"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none font-medium text-slate-800"
                />
              </div>

              {/* Base Termly KPI Compliance Floor (Default 85%) */}
              <div className="bg-indigo-50/60 rounded-xl p-3 border border-indigo-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-indigo-950 flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-indigo-700" />
                    <span>Base Termly KPI Compliance Floor</span>
                  </label>
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-indigo-600 text-white shadow-2xs">
                    {baseTermlyKpiComplianceFloor}%
                  </span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="100"
                  step="1"
                  value={baseTermlyKpiComplianceFloor}
                  onChange={(e) => setBaseTermlyKpiComplianceFloor(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>70% (Acceptable)</span>
                  <span className="font-bold text-indigo-700">85% (Institutional Floor)</span>
                  <span>100% (Maximum)</span>
                </div>
                <div className="text-[10px] text-indigo-900/90 leading-tight">
                  Automatically drives the Double-Loop observation threshold (<strong>{((baseTermlyKpiComplianceFloor / 100) * 5.0).toFixed(2)} / 5.00 Stars</strong>) and Master Performance Index weighting.
                </div>
              </div>
            </div>

            {/* Core Job Description & Duties (Dynamic Text Area) */}
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                <span>Core Job Description & Duties *</span>
                <span className="text-[10px] text-slate-400">Directly mapped to active kpiSchema.ts</span>
              </label>
              <textarea
                required
                rows={7}
                value={coreJobDescription}
                onChange={(e) => setCoreJobDescription(e.target.value)}
                placeholder="Enter detailed pedagogical responsibilities, laboratory supervision rules, weekly scheme of work delivery targets, and reporting obligations..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none leading-relaxed text-slate-800"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                <span>Character Count: {coreJobDescription.length}</span>
                <span>Active Appraisal Anchor for HOD Term Assessments</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Multi-Department Appointment Matrix */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[11px] font-bold">4</span>
                <span>Multi-Department Appointment Matrix & Cross-Phase Allocation</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Allocate subjects across faculties. Links the educator directly to HOD observation registers (e.g. HOD Sheidu Okehi Mohammed's Science view).
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddAppointment}
              className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1 self-start sm:self-auto cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Cross-Department Appointment</span>
            </button>
          </div>

          <div className="space-y-2">
            {appointments.map((appt, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-wrap items-center gap-3"
              >
                <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-mono font-bold shrink-0">
                  #{idx + 1}
                </div>

                {/* Subject Name */}
                <div className="flex-1 min-w-[140px]">
                  <label className="text-[9px] font-bold uppercase text-slate-400 block">Teaching Subject</label>
                  <input
                    type="text"
                    required
                    value={appt.subject}
                    onChange={(e) => handleUpdateAppointment(idx, { subject: e.target.value })}
                    placeholder="e.g. Chemistry, Physics, Biology"
                    className="text-xs w-full px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 font-semibold text-slate-900 outline-none"
                  />
                </div>

                {/* Academic Section */}
                <div className="w-28">
                  <label className="text-[9px] font-bold uppercase text-slate-400 block">Academic Section</label>
                  <select
                    value={appt.section}
                    onChange={(e) => handleUpdateAppointment(idx, { section: e.target.value as 'Primary' | 'Secondary' })}
                    className="text-xs w-full px-2 py-1.5 rounded border border-slate-200 bg-slate-50 font-medium outline-none"
                  >
                    <option value="Secondary">Secondary</option>
                    <option value="Primary">Primary</option>
                  </select>
                </div>

                {/* Governing Department */}
                <div className="flex-1 min-w-[180px]">
                  <label className="text-[9px] font-bold uppercase text-slate-400 block">Governing Department (HOD)</label>
                  <select
                    value={appt.governingDepartment}
                    onChange={(e) => handleUpdateAppointment(idx, { governingDepartment: e.target.value })}
                    className="text-xs w-full px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 font-semibold text-indigo-950 outline-none"
                  >
                    <option value="Science Department">Science Department (HOD Sheidu Okehi Mohammed)</option>
                    <option value="Business Studies">Business Studies (HOD Olumorin Folashade Esther)</option>
                    <option value="Humanities Department">Humanities Department (HOD Akinola Peculiar Mary)</option>
                    <option value="Entrepreneurship & Tech">Entrepreneurship & Tech (HOD Durowaiye Shola Samuel)</option>
                    <option value="Primary School">Primary Block (Head Primary Grace Aiyejugbagbe)</option>
                    <option value="Administrative & Secretarial">Administrative & Secretarial</option>
                  </select>
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  disabled={appointments.length <= 1}
                  onClick={() => handleRemoveAppointment(idx)}
                  className={`p-2 rounded-lg transition-colors ${
                    appointments.length <= 1
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer'
                  }`}
                  title="Remove this appointment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Real-Time Active kpiSchema.ts Metrics Preview */}
        <div className="bg-indigo-50/50 rounded-xl p-4 border border-indigo-200/90 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-700" />
              <span>Active kpiSchema.ts Tracking Metrics Alignment</span>
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              Synchronized Live
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Observation Target</span>
              <span className="text-sm font-bold text-indigo-950 font-mono">
                {liveKpiMetrics.calculatedMetrics.minimumClassroomObservationScore} / 5.00
              </span>
              <span className="text-[10px] text-slate-500 block">Double-Loop Floor</span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Pedagogical Rigor</span>
              <span className="text-sm font-bold text-indigo-950 font-mono">
                {Math.round(liveKpiMetrics.calculatedMetrics.pedagogicalRigorTarget * 100)}%
              </span>
              <span className="text-[10px] text-slate-500 block">Syllabus delivery</span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Attendance Punctuality</span>
              <span className="text-sm font-bold text-indigo-950 font-mono">
                {classification === 'Bank/Relief Staff' ? 'EXEMPT' : `${Math.round(liveKpiMetrics.calculatedMetrics.attendancePunctualityFloor * 100)}%`}
              </span>
              <span className="text-[10px] text-slate-500 block">Baseline average</span>
            </div>

            <div className="bg-white p-2.5 rounded-lg border border-indigo-100 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">HOD Scoped Visibility</span>
              <span className="text-xs font-bold text-emerald-700 block truncate">
                {appointments.some((a) => a.governingDepartment.includes('Science')) ? 'Sheidu Okehi Active' : 'Departmental Lead'}
              </span>
              <span className="text-[10px] text-slate-500 block">Instant alignment</span>
            </div>
          </div>
        </div>

        {/* Feedback Message */}
        {submissionFeedback && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
              submissionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            {submissionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <span className="font-bold block">
                {submissionFeedback.type === 'success' ? 'Personnel Record Successfully Ratified!' : 'Submission Notice'}
              </span>
              <p className="leading-relaxed">{submissionFeedback.message}</p>
            </div>
          </div>
        )}

        {/* Form Action Controls */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Authorized by {currentUser.name} ({currentUser.role})</span>
          </div>

          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-60 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Ratifying Personnel File...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Submit & Save Staff Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
