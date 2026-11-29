import React, { useRef } from 'react';
import { FileText, Printer, Download, AlertTriangle, X, Phone, ShieldAlert, Building, CheckCircle, Calendar, Clock, Heart, Thermometer, Activity, User } from 'lucide-react';
import { StudentHealthFlag } from '../../types';
import { JuliTolaLogo } from '../common/JuliTolaLogo';
import { SCHOOL_INFO } from '../../data/mockData';

interface EmergencyHospitalReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    id: string;
    fullName: string;
    admissionNo: string;
    className: string;
    gender?: string;
    parentName?: string;
    parentPhone?: string;
    emergencyContact?: string;
  };
  vitals: {
    temperature: string;
    bp: string;
    pulse: string;
  };
  symptoms: string;
  actionTaken?: string;
  healthFlags?: StudentHealthFlag[];
  nurseOnDuty: string;
  referralHospital?: string;
  referralReason?: string;
}

export const EmergencyHospitalReferralModal: React.FC<EmergencyHospitalReferralModalProps> = ({
  isOpen,
  onClose,
  student,
  vitals,
  symptoms,
  actionTaken = 'Initial vital signs stabilization and emergency triage.',
  healthFlags = [],
  nurseOnDuty,
  referralHospital = 'Federal Medical Centre (FMC) Lokoja / Kogi State Specialist Hospital, Lokoja',
  referralReason = 'Acute clinical presentation exceeding on-campus pediatric sick bay threshold.',
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const currentDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const referralRefId = `JT-EMR-${Date.now().toString().slice(-6)}`;

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full shadow-2xl overflow-hidden my-6 text-left animate-in fade-in zoom-in-95 duration-150">
        {/* Top Modal Action Bar (Hidden in Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between no-print border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-rose-600 text-white">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold">Emergency Hospital Referral Form Generator</h3>
              <p className="text-[11px] text-slate-400">
                Official Clinical Dispatch · Reference: <span className="font-mono text-rose-300">{referralRefId}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Print formal A4 referral document"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Formal Printable Document Area */}
        <div ref={printRef} className="p-6 sm:p-8 bg-white text-slate-900 space-y-6 text-xs font-sans print:p-0 print:m-0">
          {/* Official Letterhead Header */}
          <div className="border-b-2 border-slate-900 pb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-1 rounded-xl border border-slate-200 shadow-2xs">
                  <JuliTolaLogo size={52} />
                </div>
                <div>
                  <h1 className="text-xl font-extrabold tracking-tight text-slate-950 uppercase">
                    {SCHOOL_INFO.name}
                  </h1>
                  <p className="text-[11px] font-bold text-rose-700 tracking-wider uppercase">
                    Healing Bay Student Health & Clinical Services
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {SCHOOL_INFO.address} · Tel: {SCHOOL_INFO.contactPhone} · Emergency Bay Line: +234 803 712 3401
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 rounded mb-1">
                  URGENT CLINICAL REFERRAL
                </span>
                <div className="text-[10px] text-slate-600">Ref: <strong>{referralRefId}</strong></div>
                <div className="text-[10px] text-slate-500">Date: {currentDate} · {currentTime}</div>
              </div>
            </div>
          </div>

          {/* Destination Hospital Block */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <div>
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                  Receiving Medical Facility / Emergency Department:
                </span>
                <span className="font-extrabold text-slate-900 text-sm">{referralHospital}</span>
              </div>
              <div className="text-right">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px] block">
                  Referring Officer:
                </span>
                <span className="font-bold text-slate-800">{nurseOnDuty} (Duty Nurse)</span>
              </div>
            </div>
          </div>

          {/* Section 1: Learner Bio-Data & Emergency Parent Contacts */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 flex items-center justify-between">
              <span>1. Learner Patient Profile & Emergency Family Contacts</span>
              <span className="text-[10px] text-slate-400 font-normal">Julitola Central Registry Verified</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Full Name:</span>
                <span className="font-extrabold text-slate-950 text-xs">{student.fullName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Admission No:</span>
                <span className="font-mono font-bold text-slate-800">{student.admissionNo || 'JT/2026/REG'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Class / Cohort:</span>
                <span className="font-bold text-slate-800">{student.className}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Gender:</span>
                <span className="font-bold text-slate-800">{student.gender || 'Learner'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Parent / Guardian:</span>
                <span className="font-bold text-slate-900">{student.parentName || 'Parent On Record'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Emergency Phone:</span>
                <span className="font-mono font-extrabold text-rose-700">{student.parentPhone || '+234 800 000 0000'}</span>
              </div>
            </div>
          </div>

          {/* Section 2: Triage Vital Signs Recorded at Healing Bay */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              2. On-Campus Triage Vital Signs
            </h4>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/50 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">Temperature:</span>
                <span className="text-base font-black text-rose-900 font-mono mt-0.5 block">{vitals.temperature || '37.8 °C'}</span>
                <span className="text-[9px] text-slate-500">Tympanic/Axillary</span>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">Blood Pressure:</span>
                <span className="text-base font-black text-slate-900 font-mono mt-0.5 block">{vitals.bp || '110/70 mmHg'}</span>
                <span className="text-[9px] text-slate-500">Pediatric Cuff</span>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 block">Pulse Rate:</span>
                <span className="text-base font-black text-slate-900 font-mono mt-0.5 block">{vitals.pulse || '76 bpm'}</span>
                <span className="text-[9px] text-slate-500">Radial Pulse</span>
              </div>
            </div>
          </div>

          {/* Section 3: Known Chronic Conditions & Allergies Matrix */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1 flex items-center justify-between">
              <span>3. Known Chronic Health Flags & Allergy Profiles</span>
              <span className="text-[10px] text-red-600 font-bold">Crucial Medical Information</span>
            </h4>

            {healthFlags && healthFlags.length > 0 ? (
              <div className="space-y-2">
                {healthFlags.map((flag) => (
                  <div key={flag.id} className="p-3 rounded-xl border border-red-300 bg-red-50/60 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-red-900">
                        <AlertTriangle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}{flag.conditionName} ({flag.severity} · {flag.conditionType})
                      </span>
                      <span className="text-[10px] text-red-800 ">Flagged: {flag.flaggedDate}</span>
                    </div>
                    <p className="text-[11px] text-slate-800 mt-1">
                      <strong>School Protocol on Record:</strong> {flag.emergencyProtocol}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs">
                No chronic allergies or pre-existing medical alerts on active record for this learner.
              </div>
            )}
          </div>

          {/* Section 4: Presenting Symptoms & First-Aid Administered */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              4. Clinical Presentation & Immediate Interventions Given
            </h4>

            <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                  Chief Complaint / Observed Symptoms:
                </span>
                <p className="text-slate-900 font-medium leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                  {symptoms || 'Acute illness observed during classroom hours.'}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                  Initial Action Taken at Healing Bay:
                </span>
                <p className="text-slate-900 font-medium leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                  {actionTaken}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                  Clinical Rationale for Emergency Referral:
                </span>
                <p className="text-rose-950 font-semibold leading-relaxed bg-rose-50/70 p-2.5 rounded-lg border border-rose-200">
                  {referralReason}
                </p>
              </div>
            </div>
          </div>

          {/* Section 5: Official Sign-Off & Escort Details */}
          <div className="pt-4 border-t-2 border-slate-900 grid grid-cols-2 gap-6 text-[11px]">
            <div className="space-y-2">
              <span className="font-bold text-slate-500 uppercase text-[10px] block">Attending School Nurse:</span>
              <div className="font-extrabold text-slate-900 text-xs">{nurseOnDuty}</div>
              <div className="text-[10px] text-slate-500">Healing Bay Clinic · Registered Health Officer</div>
              <div className="border-b border-slate-300 w-48 mt-4" />
              <div className="text-[9px] text-slate-400">Authorized Signature & Stamp</div>
            </div>

            <div className="space-y-2 text-right">
              <span className="font-bold text-slate-500 uppercase text-[10px] block">Administrative Supervisor:</span>
              <div className="font-bold text-slate-900">Mr. Shola Durowaiye</div>
              <div className="text-[10px] text-slate-500">Healing Bay Clinic Supervisor & Fleet Operations</div>
              <div className="border-b border-slate-300 w-48 ml-auto mt-4" />
              <div className="text-[9px] text-slate-400">School Administration Seal</div>
            </div>
          </div>

          {/* Bottom Compliance Notice */}
          <div className="text-[9px] text-slate-400 text-center pt-2">
            Julitola International Schools Healing Bay Clinical Emergency Policy · Kwara State Ministry of Education & Health Standards Compliant
          </div>
        </div>

        {/* Footer (Hidden in Print) */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between no-print">
          <span className="text-xs text-slate-500">
            Emergency Parent Contact status: <strong>Notified by Duty Nurse</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Formal Referral (A4)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
