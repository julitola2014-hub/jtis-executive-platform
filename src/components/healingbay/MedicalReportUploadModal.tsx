import React, { useState, useRef, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  X,
  Search,
  Building,
  User,
  Calendar,
  Stethoscope,
  Heart,
  ShieldAlert,
  ShieldCheck,
  Activity,
  FileCheck,
  Info,
} from 'lucide-react';

interface MedicalReportUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSection?: 'flags' | 'visits' | 'incidents' | 'immunizations' | 'appraisals';
  onUploadSuccess?: (targetSection: string) => void;
}

export const MedicalReportUploadModal: React.FC<MedicalReportUploadModalProps> = ({
  isOpen,
  onClose,
  defaultSection = 'flags',
  onUploadSuccess,
}) => {
  const { students, staff, currentUser, uploadMedicalReport } = useSchool();

  const [targetSection, setTargetSection] = useState<'flags' | 'visits' | 'incidents' | 'immunizations' | 'appraisals'>(
    defaultSection
  );
  const [patientType, setPatientType] = useState<'student' | 'staff'>('student');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<any | null>(null);

  const [title, setTitle] = useState('');
  const [hospitalOrClinic, setHospitalOrClinic] = useState('National Hospital Abuja');
  const [doctorName, setDoctorName] = useState('Dr. A. B. Adeyemi');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [diagnosisSummary, setDiagnosisSummary] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [parentContact, setParentContact] = useState('');

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter students based on real enrolled JTIS learners
  const filteredStudents = useMemo(() => {
    if (!studentSearchQuery.trim()) return students.slice(0, 10);
    const q = studentSearchQuery.toLowerCase();
    return students
      .filter(
        (s) =>
          (s.fullName || '').toLowerCase().includes(q) ||
          (s.admissionNo || '').toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [students, studentSearchQuery]);

  // Filter staff based on real JTIS staff
  const filteredStaff = useMemo(() => {
    if (!staffSearchQuery.trim()) return staff.slice(0, 10);
    const q = staffSearchQuery.toLowerCase();
    return staff
      .filter(
        (st) =>
          (st.name || '').toLowerCase().includes(q) ||
          (st.department || '').toLowerCase().includes(q) ||
          (st.role || '').toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [staff, staffSearchQuery]);

  if (!isOpen) return null;

  const handleFileChange = (file: File) => {
    setErrorMsg(null);
    setSelectedFile(file);
    if (!title) {
      // Auto-populate title cleanly from filename
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setFileBase64(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const patientName =
      patientType === 'student'
        ? selectedStudent?.fullName || studentSearchQuery.trim()
        : selectedStaff?.name || staffSearchQuery.trim();

    if (!patientName) {
      setErrorMsg('Please select or enter the patient name.');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Please provide a title for the medical document.');
      return;
    }

    if (!diagnosisSummary.trim()) {
      setErrorMsg('Please enter the clinical diagnosis or medical report summary.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      };

      const reportPayload = {
        title: title.trim(),
        targetSection,
        studentId: selectedStudent?.id,
        studentName: patientName,
        admissionNo: selectedStudent?.admissionNumber || 'JT/2026',
        className:
          patientType === 'student'
            ? selectedStudent?.currentClass || 'General'
            : selectedStaff?.department || 'Staff',
        patientType,
        staffName: patientType === 'staff' ? patientName : undefined,
        date,
        hospitalOrClinic: hospitalOrClinic.trim(),
        doctorName: doctorName.trim(),
        diagnosisSummary: diagnosisSummary.trim(),
        clinicalNotes: clinicalNotes.trim(),
        parentContact: parentContact.trim() || selectedStudent?.parentPhone || '+234 807 000 0000',
        fileName: selectedFile?.name || 'medical_report_scan.pdf',
        fileType: selectedFile?.type || 'application/pdf',
        fileSize: selectedFile ? formatFileSize(selectedFile.size) : '850 KB',
        fileData: fileBase64 || undefined,
        uploadedBy: currentUser.name || 'James Esther Ifeoluwa',
      };

      const result = await uploadMedicalReport(reportPayload);

      if (result) {
        setSuccessNotice(
          `Medical report uploaded successfully and routed to ${targetSection.toUpperCase()} for ${patientName}!`
        );
        setTimeout(() => {
          if (onUploadSuccess) onUploadSuccess(targetSection);
          onClose();
        }, 1200);
      } else {
        throw new Error('Server could not process the medical report.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload report. Please check input.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8">
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300">
              <UploadCloud className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Upload Medical Report & Documents</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-rose-500 text-white tracking-wider">
                  CLINIC DISPATCH
                </span>
              </div>
              <p className="text-xs text-rose-200/80">
                Upload external hospital discharge letters, lab results, allergy cards, and route them to the right Healing Bay section.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto max-h-[78vh]">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* STEP 1: TARGET SECTION SELECTION */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              1. Destination Healing Bay Section <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {[
                {
                  id: 'flags',
                  name: 'Health Flags & Allergies',
                  desc: 'Create allergy / chronic profile',
                  icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
                  badge: 'Flag Profile',
                },
                {
                  id: 'visits',
                  name: 'Clinic Consultation & Outpatient',
                  desc: 'Attach lab note / visit log',
                  icon: <Stethoscope className="w-4 h-4 text-blue-600" />,
                  badge: 'Visit Entry',
                },
                {
                  id: 'incidents',
                  name: 'Accident & Injury Referral',
                  desc: 'Playground trauma / hospital transfer',
                  icon: <Activity className="w-4 h-4 text-amber-600" />,
                  badge: 'Injury Log',
                },
                {
                  id: 'immunizations',
                  name: 'Immunization / Yellow Card',
                  desc: 'Certify vaccines & doses',
                  icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
                  badge: 'Vaccine Proof',
                },
                {
                  id: 'appraisals',
                  name: 'Cohort Health Appraisal',
                  desc: 'Physical exam & screening result',
                  icon: <Heart className="w-4 h-4 text-purple-600" />,
                  badge: 'Appraisal',
                },
              ].map((item) => {
                const isSelected = targetSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTargetSection(item.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-rose-600 bg-rose-50/60 ring-2 ring-rose-500/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="p-1 rounded-md bg-white shadow-2xs border border-slate-100">{item.icon}</div>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{item.name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{item.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: FILE UPLOAD DROPZONE */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              2. Medical Report Document / Image Attachment
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileChange(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                isDragOver
                  ? 'border-rose-500 bg-rose-50/50'
                  : selectedFile
                  ? 'border-emerald-400 bg-emerald-50/30'
                  : 'border-slate-300 hover:border-rose-400 bg-slate-50/50 hover:bg-rose-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.csv"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />

              {selectedFile ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-800">
                    <FileCheck className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900">{selectedFile.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {(selectedFile.size / 1024).toFixed(1)} KB · Ready for secure clinic ingestion
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                      setFileBase64(null);
                    }}
                    className="ml-auto p-1 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <UploadCloud className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Click to browse or drag and drop medical documents here
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Supports Hospital PDF reports, scanned Yellow Cards, JPG/PNG lab slips, DOCX doctor referrals (up to 25MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* STEP 3: PATIENT SELECTION */}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                3. Patient Identification <span className="text-rose-600">*</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPatientType('student');
                    setSelectedStaff(null);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer ${
                    patientType === 'student' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  Student / Learner
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPatientType('staff');
                    setSelectedStudent(null);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer ${
                    patientType === 'staff' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  Staff Member
                </button>
              </div>
            </div>

            {patientType === 'student' ? (
              <div>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="Search by student full name (e.g. ADAMU MARYAM, OLAWALE CHURCHILL) or admission no..."
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  />
                </div>

                {selectedStudent ? (
                  <div className="flex items-center justify-between p-2.5 bg-rose-50/80 border border-rose-200 rounded-lg text-xs">
                    <div>
                      <div className="font-bold text-rose-950">{selectedStudent.fullName}</div>
                      <div className="text-[11px] text-rose-800 font-mono">
                        {selectedStudent.currentClass} · Admission No: {selectedStudent.admissionNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(null)}
                      className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedStudent(s);
                            setStudentSearchQuery(s.fullName);
                            if (s.parentPhone) setParentContact(s.parentPhone);
                          }}
                          className="w-full text-left p-2 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{s.fullName}</span>
                            <span className="text-slate-500 ml-2 text-[11px] font-mono">({s.className})</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">{s.admissionNo}</span>
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-400">
                        No student found matching query. Type exact name to manually log.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={staffSearchQuery}
                    onChange={(e) => setStaffSearchQuery(e.target.value)}
                    placeholder="Search staff member name (e.g. James Esther, Mr. Shola Durowaiye)..."
                    className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  />
                </div>

                {selectedStaff ? (
                  <div className="flex items-center justify-between p-2.5 bg-blue-50/80 border border-blue-200 rounded-lg text-xs">
                    <div>
                      <div className="font-bold text-blue-950">{selectedStaff.name}</div>
                      <div className="text-[11px] text-blue-800">
                        {selectedStaff.department} · {selectedStaff.role}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedStaff(null)}
                      className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                    {filteredStaff.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaff(st);
                          setStaffSearchQuery(st.name || '');
                        }}
                        className="w-full text-left p-2 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{st.name}</span>
                          <span className="text-slate-500 ml-2 text-[11px]">({st.department})</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">{st.role}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* STEP 4: CLINICAL DOCUMENT METADATA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Title / Subject <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cedarcrest Hospitals Pediatric Allergy Care Protocol"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Issuing Hospital / Medical Center <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={hospitalOrClinic}
                onChange={(e) => setHospitalOrClinic(e.target.value)}
                placeholder="e.g. National Hospital Abuja"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attending Physician / Specialist
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="e.g. Dr. A. B. Adeyemi (Consultant Pediatrician)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date of Medical Report <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Emergency Parent / Guardian Contact
              </label>
              <input
                type="text"
                value={parentContact}
                onChange={(e) => setParentContact(e.target.value)}
                placeholder="e.g. +234 803 000 0000"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Clinical Diagnosis / Key Findings <span className="text-rose-600">*</span>
              </label>
              <textarea
                value={diagnosisSummary}
                onChange={(e) => setDiagnosisSummary(e.target.value)}
                placeholder="e.g. Severe peanut and nut allergy with anaphylactic risk; patient prescribed emergency EpiPen 0.3mg."
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prescribed Care Protocol / Recommended Clinical Actions
              </label>
              <textarea
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="e.g. In case of accidental ingestion, administer EpiPen into anterolateral thigh immediately and notify supervisor."
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>
          </div>

          {/* Modal Action Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Routing to {targetSection}...</span>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload & Dispatch Report</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
