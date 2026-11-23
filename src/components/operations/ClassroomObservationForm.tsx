import React, { useState, useEffect, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentName, DoubleLoopPhaseType, ObservationVectors, TeacherAppointment } from '../../types';
import {
  ClipboardCheck,
  CheckCircle2,
  Lock,
  User,
  Calendar,
  BookOpen,
  Award,
  Sparkles,
  Send,
  AlertTriangle,
  ArrowRight,
  Shield,
  Star,
  RefreshCw,
  Clock,
  TrendingUp,
  Layers,
  HelpCircle,
  FileText,
  BadgeAlert,
  ChevronRight,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';

interface ClassroomObservationFormProps {
  onSuccess?: (appraisalId?: string) => void;
}

export const ClassroomObservationForm: React.FC<ClassroomObservationFormProps> = ({ onSuccess }) => {
  const {
    currentUser,
    staff,
    addClassroomObservation,
    addAuditLog,
    academicSession,
    academicTerm,
    createAppraisalFromObservation,
    doubleLoopScorecards,
    submitDoubleLoopObservation,
  } = useSchool();

  // Role resolution
  const isExecutive = [
    'Admin',
    'Administrator',
    'Admin Officer',
    'Executive Director',
    'Director',
    'Chairman',
    'Proprietress',
    'Head of School',
  ].some((r) => currentUser.role.includes(r));

  const isHOD =
    currentUser.role.startsWith('HOD') ||
    currentUser.role === 'Head of Primary' ||
    currentUser.id.startsWith('usr-hod-') ||
    isExecutive;

  // Department normalization
  const userDept = currentUser.department || 'Business Studies';

  // State: Observation Phase Selection
  const [activePhase, setActivePhase] = useState<DoubleLoopPhaseType>(
    'Phase 1: Initial Observation'
  );

  // Filter teachers holding active appointments, prioritizing supervisor's department
  const eligibleTeachers = useMemo(() => {
    const activeStaff = staff.filter((s) => s.status !== 'LEFT');
    if (!userDept || isExecutive) return activeStaff;
    const normDept = userDept.toLowerCase().trim();
    return [...activeStaff].sort((a, b) => {
      const aMatches =
        a.department.toLowerCase().trim() === normDept ||
        (a.appointments || []).some((appt) => appt.governingDepartment.toLowerCase().trim() === normDept);
      const bMatches =
        b.department.toLowerCase().trim() === normDept ||
        (b.appointments || []).some((appt) => appt.governingDepartment.toLowerCase().trim() === normDept);
      if (aMatches && !bMatches) return -1;
      if (!aMatches && bMatches) return 1;
      return 0;
    });
  }, [staff, userDept, isExecutive]);

  // Selected Teacher
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    eligibleTeachers[0]?.id || 'staff-business-chidinma'
  );

  // Sync selectedTeacherId if teacher list changes or current selection invalid
  useEffect(() => {
    if (eligibleTeachers.length > 0 && !eligibleTeachers.some((t) => t.id === selectedTeacherId)) {
      setSelectedTeacherId(eligibleTeachers[0].id);
    }
  }, [eligibleTeachers, selectedTeacherId]);

  const selectedTeacher = useMemo(() => {
    return (
      eligibleTeachers.find((t) => t.id === selectedTeacherId) || eligibleTeachers[0]
    );
  }, [eligibleTeachers, selectedTeacherId]);

  // Available appointments for selected teacher
  const teacherAppointments: TeacherAppointment[] = useMemo(() => {
    if (selectedTeacher && selectedTeacher.appointments && selectedTeacher.appointments.length > 0) {
      return selectedTeacher.appointments;
    }
    // Fallback if not populated
    return [
      {
        subject: selectedTeacher?.position?.includes('Math') ? 'Mathematics' : 'General Studies',
        section: 'Secondary',
        governingDepartment: selectedTeacher?.department || userDept,
      },
    ];
  }, [selectedTeacher, userDept]);

  // Selected appointment
  const [selectedSubject, setSelectedSubject] = useState<string>(
    teacherAppointments[0]?.subject || 'Financial Accounting'
  );

  // Sync selected subject when teacher changes
  useEffect(() => {
    if (teacherAppointments.length > 0) {
      // Prefer an appointment matching supervisor's department if HOD
      const matching = teacherAppointments.find(
        (a) => a.governingDepartment.toLowerCase().trim() === userDept.toLowerCase().trim()
      );
      setSelectedSubject(matching ? matching.subject : teacherAppointments[0].subject);
    }
  }, [selectedTeacherId, teacherAppointments, userDept]);

  const activeAppointment = useMemo(() => {
    return (
      teacherAppointments.find(
        (a) => a.subject.toLowerCase().trim() === selectedSubject.toLowerCase().trim()
      ) || teacherAppointments[0]
    );
  }, [teacherAppointments, selectedSubject]);

  // Contextual Hard Compliance Lock Check:
  // An HOD can ONLY initialize classroom observations for subjects whose governingDepartment matches the HOD's department.
  const isAuthorizedToObserve = useMemo(() => {
    if (isExecutive) return true;
    if (!activeAppointment) return false;
    const apptDept = activeAppointment.governingDepartment.toLowerCase().trim();
    const supDept = userDept.toLowerCase().trim();
    return apptDept === supDept || apptDept.includes(supDept) || supDept.includes(apptDept);
  }, [isExecutive, activeAppointment, userDept]);

  // Form Fields
  const [className, setClassName] = useState('SS2 Silver');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // 4 Explicit Concrete Vectors (1 - 5 Stars)
  const [vectors, setVectors] = useState<ObservationVectors>({
    timeManagement: 4,
    instructionalRigour: 4,
    assessmentFeedback: 4,
    classroomControl: 4,
  });

  // Qualitative notes
  const [strengths, setStrengths] = useState('');
  const [areasForImprovement, setAreasForImprovement] = useState('');
  const [qualitativeNotes, setQualitativeNotes] = useState('');

  // Feedback/Correction Window fields
  const [coachingDirectives, setCoachingDirectives] = useState(
    'Implement timed digital stop-clock drills and broaden question distribution to all learner rows.'
  );
  const [agreedMilestones, setAgreedMilestones] = useState(
    '1. Lesson pacing adherence (40 mins)\n2. Formative check-ins with rear rows\n3. Structured homework review'
  );
  const [targetReObservationDate, setTargetReObservationDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );

  // Submitting state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverVerificationNotice, setServerVerificationNotice] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<boolean>(false);
  const [growthDeltaResult, setGrowthDeltaResult] = useState<{
    p1: number;
    p2: number;
    delta: number;
    status: string;
  } | null>(null);

  // Check if there is an existing Phase 1 record for this teacher and subject
  const existingDoubleLoopRecord = useMemo(() => {
    return doubleLoopScorecards.find(
      (sc) =>
        sc.subject.toLowerCase().trim() === selectedSubject.toLowerCase().trim() &&
        sc.governingDepartment.toLowerCase().trim() ===
          (activeAppointment?.governingDepartment || '').toLowerCase().trim()
    );
  }, [doubleLoopScorecards, selectedSubject, activeAppointment]);

  // Live Composite Score
  const currentCompositeScore = useMemo(() => {
    const total =
      vectors.timeManagement +
      vectors.instructionalRigour +
      vectors.assessmentFeedback +
      vectors.classroomControl;
    return +(total / 4).toFixed(2);
  }, [vectors]);

  // Live Growth Delta Preview (when in Phase 2)
  const growthDeltaPreview = useMemo(() => {
    if (activePhase !== 'Phase 2: Tail-End Re-observation' || !existingDoubleLoopRecord) {
      return null;
    }
    const p1Score = existingDoubleLoopRecord.phase1?.compositeScore || 3.5;
    const delta = +(currentCompositeScore - p1Score).toFixed(2);
    let status = 'MAINTAINED_BASELINE';
    if (delta >= 0.75) status = 'EXEMPLARY_ACCELERATION';
    else if (delta >= 0.25) status = 'SUSTAINED_GROWTH';
    else if (delta <= -0.25) status = 'TARGETED_COACHING_REQUIRED';

    return {
      p1Score,
      p2Score: currentCompositeScore,
      delta,
      status,
    };
  }, [activePhase, existingDoubleLoopRecord, currentCompositeScore]);

  // If user is not an HOD or Executive, restrict entire view
  if (!isHOD) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center max-w-lg mx-auto my-8 space-y-3 shadow-xs">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto border border-rose-200">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Restricted Supervisory Observation Portal</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          The Classroom Observation & Double-Loop Appraisal System is strictly restricted to designated Heads of Department (HODs) and Academic Supervisors evaluating teachers in their assigned faculties.
        </p>
      </div>
    );
  }

  const handleVectorChange = (field: keyof ObservationVectors, value: number) => {
    setVectors((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher || !selectedSubject) return;

    if (!isAuthorizedToObserve) {
      setServerVerificationNotice(
        `Contextual Hard Compliance Lock Error: You are locked to the "${userDept}" domain and cannot submit observations for "${activeAppointment?.governingDepartment}".`
      );
      return;
    }

    setIsSubmitting(true);
    setServerVerificationNotice(null);

    try {
      // 1. First verify server-side compliance endpoint
      const verifyRes = await appFetch('/api/observations/verify-appointment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
          'x-user-department': currentUser.department || userDept,
        },
        body: JSON.stringify({
          teacherId: selectedTeacher.id,
          teacherName: selectedTeacher.fullName,
          subject: selectedSubject,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.authorized) {
        setServerVerificationNotice(
          verifyData.error ||
            'Server-side compliance check rejected observation authorization.'
        );
        setIsSubmitting(false);
        return;
      }

      // 2. Submit Double-Loop observation to client Context and Server
      const result = await submitDoubleLoopObservation({
        teacherId: selectedTeacher.id,
        teacherName: selectedTeacher.fullName,
        subject: selectedSubject,
        section: activeAppointment?.section || 'Secondary',
        governingDepartment: activeAppointment?.governingDepartment || userDept,
        phase: activePhase,
        vectors,
        strengths:
          strengths ||
          'Strong pedagogical domain authority with structured lesson flow and pupil responsiveness.',
        areasForImprovement:
          areasForImprovement ||
          'Continue reinforcing time-boxed interactive questions across all seating rows.',
        qualitativeNotes:
          qualitativeNotes ||
          `${activePhase} conducted on ${date} for ${selectedTeacher.fullName}.`,
        feedbackCorrectionWindow: {
          dateOpened: date,
          agreedMilestones: agreedMilestones
            .split('\n')
            .filter((m) => m.trim().length > 0),
          coachingDirectives,
          targetReObservationDate,
          resolved: activePhase === 'Phase 2: Tail-End Re-observation',
          verifiedByHOD: currentUser.name,
        },
      });

      // 3. Post to backend double-loop API
      try {
        await appFetch('/api/appraisal/double-loop', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-role': currentUser.role,
            'x-user-department': currentUser.department || userDept,
          },
          body: JSON.stringify({
            teacherId: selectedTeacher.id,
            teacherName: selectedTeacher.fullName,
            subject: selectedSubject,
            section: activeAppointment?.section || 'Secondary',
            governingDepartment: activeAppointment?.governingDepartment || userDept,
            phase: activePhase,
            vectors,
            strengths,
            areasForImprovement,
            qualitativeNotes,
          }),
        });
      } catch (srvErr) {
        console.warn('Backend server double-loop persist notice:', srvErr);
      }

      // 4. Create standard baseline appraisal record in legacy store if Phase 1
      let createdAppraisalId: string | undefined;
      if (activePhase === 'Phase 1: Initial Observation') {
        const appRecord = createAppraisalFromObservation({
          teacherName: selectedTeacher.fullName,
          department: (activeAppointment?.governingDepartment as DepartmentName) || (userDept as DepartmentName),
          subject: selectedSubject,
          session: academicSession,
          term: academicTerm,
          baselineObservation: {
            id: `OBS-${Date.now()}`,
            date,
            lessonObjectiveClarity: vectors.instructionalRigour,
            studentEngagement: vectors.classroomControl,
            masteryOfSubjectMatter: vectors.instructionalRigour,
            useOfTeachingAids: vectors.assessmentFeedback,
            classroomManagement: vectors.classroomControl,
            observerName: `${currentUser.name} (${currentUser.title})`,
            strengths,
            areasForImprovement,
          },
        });
        createdAppraisalId = appRecord.id;
      }

      if (activePhase === 'Phase 2: Tail-End Re-observation' && growthDeltaPreview) {
        setGrowthDeltaResult({
          p1: growthDeltaPreview.p1Score,
          p2: growthDeltaPreview.p2Score,
          delta: growthDeltaPreview.delta,
          status: growthDeltaPreview.status,
        });
      }

      setSubmissionSuccess(true);
      setIsSubmitting(false);

      if (onSuccess) {
        setTimeout(() => {
          onSuccess(createdAppraisalId);
        }, 1500);
      }
    } catch (err: any) {
      console.error('Error submitting double loop observation:', err);
      setServerVerificationNotice(err.message || 'Submission error occurred.');
      setIsSubmitting(false);
    }
  };

  const renderRatingStars = (
    field: keyof ObservationVectors,
    label: string,
    sublabel: string,
    value: number
  ) => {
    return (
      <div className="p-4 rounded-xl border border-slate-200 bg-white hover:border-purple-300 transition-all space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-900">{label}</div>
            <div className="text-[11px] text-slate-500 leading-tight mt-0.5">{sublabel}</div>
          </div>
          <span className="font-mono text-xs font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 shrink-0">
            {value} / 5 Stars
          </span>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => handleVectorChange(field, star)}
              className={`p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
                star <= value
                  ? 'bg-amber-50 text-amber-500 border border-amber-300 hover:bg-amber-100'
                  : 'bg-slate-50 text-slate-300 border border-slate-200 hover:bg-slate-100 hover:text-slate-400'
              }`}
              title={`${star} Star - ${
                star === 5
                  ? 'Exemplary Mastery'
                  : star === 4
                  ? 'Commendable Practice'
                  : star === 3
                  ? 'Satisfactory Alignment'
                  : star === 2
                  ? 'Needs Targeted Coaching'
                  : 'Critical Deficit'
              }`}
            >
              <Star className={`w-5 h-5 ${star <= value ? 'fill-amber-400 text-amber-500' : ''}`} />
            </button>
          ))}
          <span className="text-[11px] text-slate-600 font-medium pl-1">
            {value === 5
              ? 'Exemplary (Distinction)'
              : value === 4
              ? 'Commendable'
              : value === 3
              ? 'Satisfactory'
              : value === 2
              ? 'Needs Coaching'
              : 'Critical Deficit'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      {/* 1. Header & Tracking Pipeline Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200">
                Double-Loop Teacher Appraisal System
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-slate-500">
                Termly Diagnostic & Re-observation Pipeline
              </span>
              {!isExecutive && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-indigo-600" />
                  <span>HOD Scope: {userDept}</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-6 h-6 text-purple-700" />
              <span>Multi-Phase Classroom Observation & 4-Vector Matrix</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
              Standardized pedagogical evaluation across four concrete vectors: <strong>Time Management</strong> (pacing & punctuality), <strong>Instructional Rigour</strong>, <strong>Assessment & Feedback</strong>, and <strong>Classroom Control</strong>. Evaluates teacher appointment matrices with automated Growth Delta Index calculation.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-center gap-4 shrink-0">
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Composite Matrix Score</div>
              <div className="text-2xl font-extrabold font-mono text-purple-800 tabular-nums">
                {currentCompositeScore} <span className="text-xs text-slate-400 font-sans">/ 5.00</span>
              </div>
            </div>
            <div className="h-9 w-px bg-slate-200" />
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Evaluation Mode</div>
              <div className="text-xs font-bold text-slate-700">
                {activePhase === 'Phase 1: Initial Observation' ? 'Phase 1 Diagnostic' : 'Phase 2 Re-observation'}
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Phase Pipeline Indicator */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Termly Double-Loop Observation Tracking Pipeline
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Phase 1 Tab */}
            <div
              onClick={() => setActivePhase('Phase 1: Initial Observation')}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                activePhase === 'Phase 1: Initial Observation'
                  ? 'bg-purple-50/70 border-purple-500 ring-2 ring-purple-200'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900">1. Phase 1: Initial Observation</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-200/80 text-purple-900 font-bold font-mono">
                  Diagnostic
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                Early-term baseline assessment establishing rubric benchmark scores across all 4 vectors.
              </p>
            </div>

            {/* Feedback / Correction Window Tab */}
            <div
              onClick={() => setActivePhase('Feedback/Correction Window')}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                activePhase === 'Feedback/Correction Window'
                  ? 'bg-amber-50/70 border-amber-500 ring-2 ring-amber-200'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">2. Feedback & Coaching Window</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900 font-bold font-mono">
                  14-Day Interv.
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                Coaching directives, peer observations, and milestone action plan agreed between teacher & HOD.
              </p>
            </div>

            {/* Phase 2 Tab */}
            <div
              onClick={() => setActivePhase('Phase 2: Tail-End Re-observation')}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                activePhase === 'Phase 2: Tail-End Re-observation'
                  ? 'bg-emerald-50/70 border-emerald-500 ring-2 ring-emerald-200'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">3. Phase 2: Tail-End Re-observation</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-900 font-bold font-mono">
                  Growth Delta
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                Verifies implementation of feedback; calculates final quantitative Growth Delta Index.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Submission Success Alert */}
      {submissionSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-emerald-950 flex items-start gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-emerald-900">
              Observation Successfully Committed to Double-Loop Matrix!
            </h4>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Observation scorecard for <strong>{selectedTeacher?.fullName}</strong> ({selectedSubject}) has been recorded.
              {growthDeltaResult && (
                <span className="block mt-1 font-semibold">
                  Growth Delta Index: {growthDeltaResult.delta >= 0 ? `+${growthDeltaResult.delta}` : growthDeltaResult.delta} · Status: {growthDeltaResult.status.replace(/_/g, ' ')}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* 2. Contextual Hard Compliance Lock Notice Banner (When Unauthorized) */}
      {!isAuthorizedToObserve && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-5 text-rose-950 flex items-start gap-4 shadow-sm">
          <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
            <BadgeAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h4 className="text-sm font-bold text-rose-900 flex items-center gap-2">
              <span>Contextual Hard Compliance Lock Triggered</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-rose-200 text-rose-900 font-mono font-bold">
                AUTH RESTRICTED
              </span>
            </h4>
            <p className="text-xs text-rose-800 leading-relaxed">
              Supervisor <strong>{currentUser.name}</strong> ({currentUser.role} · {userDept}) is locked to the <strong>"{userDept}"</strong> faculty domain. You are not authorized to initialize classroom observations for <strong>{selectedTeacher?.fullName}</strong> in <strong>"{selectedSubject}"</strong> because this subject is governed by <strong>"{activeAppointment?.governingDepartment}"</strong>.
            </p>
            <p className="text-xs text-rose-700/90 italic">
              Teacher appointments span multiple faculties. Observation for this subject must be initialized by the supervising HOD for {activeAppointment?.governingDepartment}, or by whole-school executive supervisors (Head of School / Executive Director).
            </p>
          </div>
        </div>
      )}

      {/* Server Notice Error */}
      {serverVerificationNotice && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{serverVerificationNotice}</span>
        </div>
      )}

      {/* 3. Observation Setup & Appointment Matrix Selector */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-700" />
            <span>Teacher Selection & Multi-Department Appointment Matrix</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Teacher Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Observed Educator (Institutional Roster)
              </label>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-purple-600"
              >
                {eligibleTeachers.map((t) => {
                  const norm = userDept.toLowerCase().trim();
                  const matchesDept =
                    t.department.toLowerCase().trim() === norm ||
                    (t.appointments || []).some(
                      (a) => a.governingDepartment.toLowerCase().trim() === norm
                    );
                  return (
                    <option key={t.id} value={t.id}>
                      {t.fullName} · {t.position || t.department} {matchesDept ? `[${userDept}]` : ''} ({t.classification || 'Permanent'})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Subject Selection (Dynamically populated from Teacher Appointment Matrix) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Assigned Subject (from Appointment Matrix)
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-purple-600"
              >
                {teacherAppointments.map((appt, idx) => (
                  <option key={idx} value={appt.subject}>
                    {appt.subject} ({appt.section} · {appt.governingDepartment})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Appointment Badge Preview */}
          {activeAppointment && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-700">Active Appointment Scope:</span>
                <span className="px-2 py-0.5 rounded font-mono font-bold bg-purple-100 text-purple-800 border border-purple-200">
                  {activeAppointment.subject}
                </span>
                <span className="px-2 py-0.5 rounded font-medium bg-slate-200 text-slate-800">
                  {activeAppointment.section} Section
                </span>
                <span className="px-2 py-0.5 rounded font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Gov. Dept: {activeAppointment.governingDepartment}
                </span>
              </div>

              {selectedTeacher?.appointments && selectedTeacher.appointments.length > 1 && (
                <span className="text-[11px] text-purple-700 font-semibold bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
                  Multi-Faculty Tutor: Spans {selectedTeacher.appointments.length} Departments
                </span>
              )}
            </div>
          )}

          {/* Class, Date, Observer info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Classroom / Cohort
              </label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. SS2 Silver"
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Observation Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Designated Observer
              </label>
              <input
                type="text"
                readOnly
                value={`${currentUser.name} (${currentUser.title || currentUser.role})`}
                className="w-full text-xs px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* 4. The 4 Concrete Quantitative Vectors (1 - 5 Stars) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>4-Vector Pedagogical Scoring Matrix (Absolute 5-Star Standard)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Score each domain strictly on institutional evidence from lesson execution.
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-slate-500">Live Composite:</span>{' '}
              <span className="font-mono text-sm font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                {currentCompositeScore} / 5.00
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Vector 1: Time Management */}
            {renderRatingStars(
              'timeManagement',
              '1. Time Management & Session Pacing',
              'Lesson punctuality, start-to-finish pacing, and adherence to 40-minute curriculum timetable breakdown.',
              vectors.timeManagement
            )}

            {/* Vector 2: Instructional Rigour */}
            {renderRatingStars(
              'instructionalRigour',
              '2. Instructional Rigour & Mastery',
              'Curriculum fidelity, depth of concept mastery, clarity of explanations, and academic challenge level.',
              vectors.instructionalRigour
            )}

            {/* Vector 3: Assessment & Feedback */}
            {renderRatingStars(
              'assessmentFeedback',
              '3. Assessment & Formative Feedback',
              'Ongoing checks for understanding, question distribution across rows, and constructive correction of errors.',
              vectors.assessmentFeedback
            )}

            {/* Vector 4: Classroom Control */}
            {renderRatingStars(
              'classroomControl',
              '4. Classroom Control & Engagement',
              'Learner attentiveness, behavioral order, positive reinforcement, and high active pupil participation.',
              vectors.classroomControl
            )}
          </div>
        </div>

        {/* 5. Phase 2 Growth Delta Index Preview (if in Phase 2) */}
        {activePhase === 'Phase 2: Tail-End Re-observation' && growthDeltaPreview && (
          <div className="bg-purple-900 text-white rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <h4 className="text-sm font-bold">Quantitative Growth Delta Index Calculation</h4>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-purple-800 text-purple-200 border border-purple-700">
                Double-Loop Verification
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-center">
              <div className="bg-purple-950/60 p-4 rounded-xl border border-purple-800">
                <div className="text-[11px] uppercase font-bold text-purple-300">Phase 1 Baseline</div>
                <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
                  {growthDeltaPreview.p1Score} / 5.00
                </div>
                <div className="text-[10px] text-purple-300 mt-1">Initial diagnostic score</div>
              </div>

              <div className="bg-purple-950/60 p-4 rounded-xl border border-purple-800">
                <div className="text-[11px] uppercase font-bold text-purple-300">Phase 2 Re-Observation</div>
                <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
                  {growthDeltaPreview.p2Score} / 5.00
                </div>
                <div className="text-[10px] text-purple-300 mt-1">Current tail-end score</div>
              </div>

              <div className="bg-purple-950/60 p-4 rounded-xl border border-purple-800">
                <div className="text-[11px] uppercase font-bold text-purple-300">Growth Delta Index</div>
                <div
                  className={`text-2xl font-extrabold font-mono mt-1 tabular-nums ${
                    growthDeltaPreview.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {growthDeltaPreview.delta >= 0 ? `+${growthDeltaPreview.delta}` : growthDeltaPreview.delta}
                </div>
                <div className="text-[10px] text-emerald-300 mt-1 font-semibold">
                  {growthDeltaPreview.status.replace(/_/g, ' ')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. Feedback & Coaching Window Fields */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-700" />
            <span>Feedback, Coaching Directives & Action Milestones</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Key Observed Strengths
              </label>
              <textarea
                rows={3}
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                placeholder="e.g. Lucid conceptual exposition of double-entry rules; confident classroom presence."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Areas for Targeted Improvement
              </label>
              <textarea
                rows={3}
                value={areasForImprovement}
                onChange={(e) => setAreasForImprovement(e.target.value)}
                placeholder="e.g. Session pacing ran over 40-minute bell; question distribution needs spreading to back rows."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                HOD Coaching Directives & Remedial Actions
              </label>
              <textarea
                rows={2}
                value={coachingDirectives}
                onChange={(e) => setCoachingDirectives(e.target.value)}
                placeholder="Actionable steps for teacher to implement during 14-day window."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Agreed Action Milestones (1 per line)
              </label>
              <textarea
                rows={2}
                value={agreedMilestones}
                onChange={(e) => setAgreedMilestones(e.target.value)}
                placeholder="Milestones agreed with tutor."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </div>
        </div>

        {/* 7. Action Button Strip */}
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500">
            {isAuthorizedToObserve ? (
              <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Authorized supervisor clearance confirmed for this department appointment.</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-rose-600 font-medium">
                <Lock className="w-4 h-4" />
                <span>Contextual compliance lock prevents observation submission.</span>
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!isAuthorizedToObserve || isSubmitting}
            className="px-6 py-3 rounded-xl font-bold text-xs text-white bg-purple-700 hover:bg-purple-800 transition-all flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Committing Scorecard...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Commit {activePhase} Scorecard</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
