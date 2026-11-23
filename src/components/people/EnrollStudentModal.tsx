import React, { useState, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentName } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import {
  UserPlus,
  X,
  GraduationCap,
  Bus,
  Home,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  User,
  ShieldCheck,
  Lock,
} from 'lucide-react';

interface EnrollStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDivision?: 'Primary School' | 'Secondary School';
  defaultClass?: string;
}

export const EnrollStudentModal: React.FC<EnrollStudentModalProps> = ({
  isOpen,
  onClose,
  defaultDivision = 'Primary School',
  defaultClass = 'YEAR 1',
}) => {
  const { students, enrollStudent, canEnrollStudents, currentUser, switchUser } = useSchool();

  // Next suggested admission number
  const nextAdmissionNo = React.useMemo(() => {
    let maxNum = 287;
    students.forEach((s) => {
      const match = s.admissionNo?.match(/STU(\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return `STU${String(maxNum + 1).padStart(4, '0')}`;
  }, [students]);

  const [fullName, setFullName] = useState('');
  const [admissionNo, setAdmissionNo] = useState(nextAdmissionNo);
  const [gender, setGender] = useState<'Male' | 'Female'>('Female');
  const [division, setDivision] = useState<'Primary School' | 'Secondary School'>(defaultDivision);
  const [className, setClassName] = useState(defaultClass);
  const [section, setSection] = useState('A');
  const [learnerType, setLearnerType] = useState<'Transport' | 'Boarding' | 'Day'>('Transport');
  const [location, setLocation] = useState('Lokoja (Town)');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+234 ');
  const [parentEmail, setParentEmail] = useState('');
  const [academicAverage, setAcademicAverage] = useState(78);
  const [attendanceRate, setAttendanceRate] = useState(95);
  const [conduct, setConduct] = useState<'Excellent' | 'Good' | 'Fair'>('Excellent');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [enrolledName, setEnrolledName] = useState('');

  // Update admission number when nextAdmissionNo updates or modal opens
  useEffect(() => {
    if (isOpen) {
      setAdmissionNo(nextAdmissionNo);
      setIsSuccess(false);
      setErrorMsg(null);
    }
  }, [isOpen, nextAdmissionNo]);

  // Adjust available classes based on selected division
  const primaryClasses = [
    'RECEPTION',
    'NURSERY 1',
    'NURSERY 2',
    'YEAR 1',
    'YEAR 2',
    'YEAR 3',
    'YEAR 4',
    'YEAR 5',
    'YEAR 6',
  ];

  const secondaryClasses = [
    'YEAR 7',
    'YEAR 8',
    'YEAR 9',
    'YEAR 10',
    'YEAR 11',
    'YEAR 12',
  ];

  const handleDivisionChange = (newDiv: 'Primary School' | 'Secondary School') => {
    setDivision(newDiv);
    if (newDiv === 'Primary School') {
      setClassName('YEAR 1');
    } else {
      setClassName('YEAR 7');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Please enter the student or pupil full name.');
      return;
    }

    const dept: DepartmentName =
      division === 'Primary School' ? 'Primary School' : 'Secondary School';

    try {
      const newStudent = await enrollStudent({
        admissionNo: admissionNo.trim() || nextAdmissionNo,
        fullName: fullName.trim(),
        gender,
        className,
        section,
        learnerType,
        department: dept,
        location: location.trim() || 'Lokoja (Town)',
        parentName: parentName.trim() || 'Parent/Guardian',
        parentPhone: parentPhone.trim(),
        parentEmail: parentEmail.trim(),
        attendanceRate,
        academicAverage,
        conduct,
        activeIncidentsCount: 0,
        achievementsCount: 0,
        status: 'ACTIVE',
        notes: notes.trim(),
      });

      setEnrolledName(newStudent.fullName);
      setIsSuccess(true);

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'Student Enrollment',
      subject: `New Student Enrolled: ${newStudent.fullName} (${newStudent.className})`,
      name: parentName.trim() || newStudent.fullName,
      email: parentEmail.trim() || 'julitola2014@gmail.com',
      message: `A new student has been successfully enrolled into Julitola International Schools.\n\n• Admission No: ${newStudent.admissionNo}\n• Full Name: ${newStudent.fullName}\n• Division: ${division}\n• Class: ${newStudent.className} (${newStudent.section || 'A'})\n• Learner Type: ${newStudent.learnerType || 'Transport'}\n• Parent / Guardian: ${newStudent.parentName} (${newStudent.parentPhone || 'N/A'})\n• Academic Average: ${newStudent.academicAverage}%\n• Attendance Baseline: ${newStudent.attendanceRate}%\n• Conduct: ${newStudent.conduct}\n• Notes: ${notes.trim() || 'Standard enrollment'}`,
      details: {
        'Admission Number': newStudent.admissionNo,
        'Student Full Name': newStudent.fullName,
        'Assigned Class': `${newStudent.className} (${newStudent.section || 'A'})`,
        'Division': division,
        'Transit / Accommodation': newStudent.learnerType,
        'Parent Name': newStudent.parentName,
        'Parent Phone': newStudent.parentPhone,
        'Parent Email': newStudent.parentEmail,
        'Academic Baseline': `${newStudent.academicAverage}%`,
      },
    });

    setTimeout(() => {
      onClose();
      // Reset form
      setFullName('');
      setParentName('');
      setNotes('');
      setIsSuccess(false);
    }, 1800);
    } catch (err: any) {
      console.error('Enrollment error:', err);
      setErrorMsg(err?.message || 'Failed to enroll student. Please try again.');
    }
  };

  if (!isOpen) return null;

  if (!canEnrollStudents) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-left p-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Enrollment Restricted to Administration
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Student and pupil admissions are partitioned to <strong>School Administration</strong> (Ms. Damilola Sikirullahi) and <strong>Executive Directorate</strong> (Oluwaseun Bamidele).
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Your active session profile ({currentUser.name} · {currentUser.role}) does not have permission to register new learners.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                switchUser('usr-admin-officer');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
            >
              Switch to Admin
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden text-left my-8">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300">
              <UserPlus className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-white">
                  Enroll New Student / Pupil
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded uppercase font-mono">
                  Admissions
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Register a new continuing learner into Primary or Secondary rosters for Session 2026/2027.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Banner */}
        {isSuccess && (
          <div className="m-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3 animate-in zoom-in-95">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <div className="font-bold text-sm">Successfully Enrolled {enrolledName}!</div>
              <div className="text-xs text-emerald-700 mt-0.5">
                Assigned Admission #{admissionNo} into {className} ({division}). School roster and registers updated.
              </div>
              <div className="text-[11px] text-indigo-700 font-semibold mt-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                <span>Web3Forms email notification dispatched to administrator inbox!</span>
              </div>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Section 1: Academic Identity */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              <span>1. Student Identity & Admission</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name (Surname First or Given Name) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Favour Bamidele"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admission No. (ID)
                </label>
                <input
                  type="text"
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value)}
                  placeholder={nextAdmissionNo}
                  className="w-full px-3 py-2 text-xs font-mono font-bold text-slate-800 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Division
                </label>
                <select
                  value={division}
                  onChange={(e) =>
                    handleDivisionChange(e.target.value as 'Primary School' | 'Secondary School')
                  }
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="Primary School">Primary School</option>
                  <option value="Secondary School">Secondary School</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Class Cohort
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-bold text-slate-900 border border-slate-200 rounded-lg bg-indigo-50/50 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  {(division === 'Primary School' ? primaryClasses : secondaryClasses).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Class Section
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Logistics & Learner Classification */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Bus className="w-3.5 h-3.5 text-blue-600" />
              <span>2. Learner Type & Logistics</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label
                onClick={() => setLearnerType('Transport')}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                  learnerType === 'Transport'
                    ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Bus className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Bus Commuter</div>
                  <div className="text-[11px] text-slate-500">Uses official school bus shuttle</div>
                </div>
              </label>

              <label
                onClick={() => setLearnerType('Boarding')}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                  learnerType === 'Boarding'
                    ? 'border-purple-500 bg-purple-50/60 ring-2 ring-purple-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Home className="w-4 h-4 text-purple-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Boarding Learner</div>
                  <div className="text-[11px] text-slate-500">Boarding accommodation</div>
                </div>
              </label>

              <label
                onClick={() => setLearnerType('Day')}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-2.5 ${
                  learnerType === 'Day'
                    ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <User className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">Day Student</div>
                  <div className="text-[11px] text-slate-500">Parent drop-off / pick-up</div>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Residential Location / Neighborhood (Lokoja Area) *
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-medium text-slate-800"
              >
                <option value="Lokoja (Town)">Lokoja (Town)</option>
                <option value="Lokoja (GRA)">Lokoja (GRA)</option>
                <option value="Lokoja (Ganaja Road)">Lokoja (Ganaja Road)</option>
                <option value="Lokoja (Phase 1)">Lokoja (Phase 1)</option>
                <option value="Lokoja (Phase 2)">Lokoja (Phase 2)</option>
                <option value="Lokoja (Adankolo)">Lokoja (Adankolo)</option>
                <option value="Lokoja (Felele)">Lokoja (Felele)</option>
                <option value="Lokoja (Lokongoma)">Lokoja (Lokongoma)</option>
                <option value="Lokoja (Barracks Road)">Lokoja (Barracks Road)</option>
                <option value="Lokoja (Natako)">Lokoja (Natako)</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Institutional location is anchored in Lokoja, Kogi State. All learners default to Lokoja residency unless otherwise specified.
              </p>
            </div>
          </div>

          {/* Section 3: Parent & Contact Details */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>3. Parent / Guardian Contact</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent / Guardian Name
                </label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="e.g. Mr. & Mrs. Bamidele"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Initial Baseline & Notes */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Conduct Evaluation
                </label>
                <select
                  value={conduct}
                  onChange={(e) => setConduct(e.target.value as any)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admissions Notes / Health & Special Instructions
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Sibling in Year 4; Morning shuttle pickup at Berger bus stop"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Automatically syncs with retention forecast & class census</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSuccess}
                className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Confirm & Enroll Pupil</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
