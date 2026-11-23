import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffMember } from '../../types';
import {
  CreditCard,
  FileText,
  Printer,
  Download,
  CheckCircle2,
  ShieldCheck,
  Building,
  User,
  Phone,
  Mail,
  Award,
  QrCode,
} from 'lucide-react';

export const StaffIdAndLetterStudio: React.FC = () => {
  const { staff, academicSession } = useSchool();

  const [selectedStaffId, setSelectedStaffId] = useState<string>(staff[0]?.id || '');
  const [studioMode, setStudioMode] = useState<'ID_BADGE' | 'APPOINTMENT_LETTER' | 'COMMENDATION_LETTER'>('ID_BADGE');

  const selectedStaff = staff.find((s) => s.id === selectedStaffId || s.staffId === selectedStaffId) || staff[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 text-left">
      {/* Studio Header & Staff Selector */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 rounded border border-indigo-200">
              Identity & Institutional Documentation
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 font-medium">{academicSession}</span>
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Staff ID Badge & Appointment Letter Studio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate printable standard staff identity credentials and official institutional letters.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Staff Selector */}
          <select
            value={selectedStaff?.id || ''}
            onChange={(e) => setSelectedStaffId(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 min-w-[240px]"
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.staffId})
              </option>
            ))}
          </select>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Document</span>
          </button>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          onClick={() => setStudioMode('ID_BADGE')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            studioMode === 'ID_BADGE'
              ? 'bg-slate-900 text-white font-bold shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Official Staff ID Badge</span>
        </button>

        <button
          onClick={() => setStudioMode('APPOINTMENT_LETTER')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            studioMode === 'APPOINTMENT_LETTER'
              ? 'bg-indigo-600 text-white font-bold shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Official Appointment Letter</span>
        </button>

        <button
          onClick={() => setStudioMode('COMMENDATION_LETTER')}
          className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            studioMode === 'COMMENDATION_LETTER'
              ? 'bg-emerald-600 text-white font-bold shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Executive Commendation Letter</span>
        </button>
      </div>

      {/* Preview Area */}
      {selectedStaff && studioMode === 'ID_BADGE' && (
        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 py-8 bg-slate-100 rounded-2xl border border-slate-200/80 p-6">
          {/* Front of ID Card */}
          <div className="w-[320px] h-[480px] bg-white rounded-2xl shadow-xl border border-slate-300 overflow-hidden flex flex-col justify-between relative text-left">
            {/* Top Header Banner */}
            <div className="bg-emerald-900 text-white p-4 text-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-8 -mt-8" />
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center p-1 shadow-sm">
                  <span className="text-[10px] font-black text-emerald-900">JTIS</span>
                </div>
              </div>
              <div className="text-[11px] font-black tracking-wider uppercase text-emerald-100">
                Julitola International Schools
              </div>
              <div className="text-[8px] uppercase tracking-widest text-emerald-300 font-semibold mt-0.5">
                Staff Identity Card
              </div>
            </div>

            {/* Photo & Identity Core */}
            <div className="p-5 flex flex-col items-center text-center -mt-2">
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg bg-indigo-50 text-indigo-700 flex items-center justify-center text-2xl font-black mb-3 overflow-hidden">
                {selectedStaff.avatarUrl ? (
                  <img src={selectedStaff.avatarUrl} alt={selectedStaff.fullName} className="w-full h-full object-cover" />
                ) : (
                  <span>{selectedStaff.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('')}</span>
                )}
              </div>

              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                {selectedStaff.fullName}
              </h3>
              <p className="text-[11px] font-bold text-emerald-800 mt-1 uppercase tracking-wide">
                {selectedStaff.position || selectedStaff.role}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {selectedStaff.department}
              </p>

              {/* ID Badge Pill */}
              <div className="mt-3 px-3 py-1 bg-slate-100 rounded-full border border-slate-300 text-slate-800 font-mono text-[11px] font-bold">
                ID: {selectedStaff.staffId}
              </div>
            </div>

            {/* Bottom Bar with Barcode */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 text-center">
              <div className="flex items-center justify-between text-[9px] text-slate-500 font-semibold mb-2">
                <span>Blood: O+</span>
                <span>Session: {academicSession.split(' ')[0]}</span>
                <span>Status: ACTIVE</span>
              </div>
              {/* Mock Barcode Graphic */}
              <div className="h-6 w-full flex items-center justify-center gap-0.5">
                {[4, 2, 6, 1, 3, 5, 2, 4, 1, 7, 3, 2, 5, 1, 6, 2, 4, 3, 1, 5, 2, 6, 3, 4].map((h, i) => (
                  <div
                    key={i}
                    className="bg-slate-800"
                    style={{ width: `${(i % 3) + 1}px`, height: `${h * 3.5}px` }}
                  />
                ))}
              </div>
              <div className="text-[8px] font-mono text-slate-400 mt-1">
                AUTH-KEY: {selectedStaff.staffId}-2026-JTIS-SECURE
              </div>
            </div>
          </div>

          {/* Back of ID Card */}
          <div className="w-[320px] h-[480px] bg-white rounded-2xl shadow-xl border border-slate-300 overflow-hidden flex flex-col justify-between p-6 text-left">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Cardholder Terms & Emergency Directives
              </div>
              <p className="text-[9px] text-slate-600 leading-relaxed mb-4">
                This card certifies that the named holder is an official faculty/staff member of Julitola International Schools. If found, please return to:
              </p>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[10px] space-y-1 text-slate-700">
                <div className="font-bold text-slate-900">Julitola International Schools</div>
                <div>Campus Administration Block, Ado-Ekiti Highway</div>
                <div>Helpline: +234 803 441 9922 · +234 805 771 8822</div>
                <div>Email: registry@julitolagroup.org</div>
              </div>

              <div className="mt-4 space-y-2 text-[10px]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Emergency Phone:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedStaff.phone || '+234 803 000 0000'}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Classification:</span>
                  <span className="font-bold text-slate-800">{selectedStaff.classification || 'Permanent Full-Time'}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="text-slate-500">TRCN Status:</span>
                  <span className="font-bold text-emerald-700">Certified Educator</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-[8px] font-mono text-slate-400">AUTHORIZED SIGNATURE</div>
                <div className="font-serif italic text-xs font-bold text-slate-800">Oluwaseun Bamidele</div>
                <div className="text-[7px] uppercase tracking-wider text-slate-400">Executive Director</div>
              </div>
              <div className="w-12 h-12 bg-slate-100 border border-slate-300 rounded-lg flex items-center justify-center p-1">
                <QrCode className="w-full h-full text-slate-700" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Appointment Letter View */}
      {selectedStaff && studioMode === 'APPOINTMENT_LETTER' && (
        <div className="bg-white rounded-2xl border border-slate-300 p-10 max-w-3xl mx-auto shadow-lg text-slate-900 text-left font-serif space-y-6">
          {/* Formal Letterhead */}
          <div className="text-center pb-6 border-b-2 border-emerald-900">
            <h1 className="text-2xl font-black uppercase tracking-wider text-emerald-950 font-sans">
              JULITOLA INTERNATIONAL SCHOOLS
            </h1>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-sans font-semibold mt-1">
              Primary & Secondary Divisions · Excellence & Divine Discipline
            </p>
            <p className="text-xs text-slate-600 mt-1 font-sans">
              Km 4, Institutional Boulevard, Ado-Ekiti / Ilesa Expressway · Phone: +234 803 200 1199 · Email: registry@julitolagroup.org
            </p>
          </div>

          <div className="flex justify-between items-center text-xs font-sans text-slate-600">
            <div>Ref: JTIS/HR/APPT/2026/{selectedStaff.staffId.replace(/[^0-9]/g, '') || '088'}</div>
            <div>Date: 1st September 2026</div>
          </div>

          <div className="space-y-1 font-sans text-xs">
            <div className="font-bold text-sm text-slate-900">{selectedStaff.fullName}</div>
            <div>Staff ID: {selectedStaff.staffId}</div>
            <div>Department: {selectedStaff.department}</div>
            <div>Phone: {selectedStaff.phone}</div>
          </div>

          <div className="text-center py-2">
            <h2 className="text-sm font-bold uppercase tracking-wider underline text-slate-900 font-sans">
              OFFICIAL APPOINTMENT AS {selectedStaff.position?.toUpperCase() || selectedStaff.role?.toUpperCase()}
            </h2>
          </div>

          <div className="space-y-4 text-xs leading-relaxed text-slate-800">
            <p>
              Dear <strong>{selectedStaff.fullName}</strong>,
            </p>
            <p>
              On behalf of the Governing Board and Executive Management of Julitola International Schools, we are pleased to confirm your appointment as <strong>{selectedStaff.position || selectedStaff.role}</strong> under the <strong>{selectedStaff.department}</strong>, effective for the <strong>{academicSession}</strong>.
            </p>
            <p>
              Your duties shall encompass comprehensive lesson delivery, instructional leadership in your specialized subjects, adherence to the institutional Double-Loop teacher appraisal criteria, student moral guardianship, and active participation in campus supervision duties.
            </p>
            <p>
              Your monthly emolument has been structured in alignment with the Approved Institutional Salary Scale for {selectedStaff.classification || 'Permanent Full-Time'} educators, with standard statutory pension and health provisions.
            </p>
            <p>
              We look forward to your dedication, integrity, and exceptional service in upholding Julitola International Schools' academic benchmarks.
            </p>
          </div>

          {/* Signatures */}
          <div className="pt-8 grid grid-cols-2 gap-8 font-sans text-xs">
            <div>
              <div className="font-serif italic text-base font-bold text-slate-900 mb-1">
                Oluwaseun Bamidele
              </div>
              <div className="font-bold text-slate-800">Executive Director</div>
              <div className="text-slate-500 text-[11px]">For: Management & Board</div>
            </div>

            <div>
              <div className="font-serif italic text-base font-bold text-slate-900 mb-1">
                ADEDAYO ADEWUNMI
              </div>
              <div className="font-bold text-slate-800">Head of School</div>
              <div className="text-slate-500 text-[11px]">Julitola International Schools</div>
            </div>
          </div>
        </div>
      )}

      {/* Commendation Letter View */}
      {selectedStaff && studioMode === 'COMMENDATION_LETTER' && (
        <div className="bg-white rounded-2xl border border-slate-300 p-10 max-w-3xl mx-auto shadow-lg text-slate-900 text-left font-serif space-y-6">
          <div className="text-center pb-6 border-b-2 border-indigo-900">
            <h1 className="text-2xl font-black uppercase tracking-wider text-indigo-950 font-sans">
              JULITOLA INTERNATIONAL SCHOOLS
            </h1>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-sans font-semibold mt-1">
              Office of the Executive Director & Board of Governors
            </p>
          </div>

          <div className="flex justify-between items-center text-xs font-sans text-slate-600">
            <div>Ref: JTIS/EXEC/COMM/2026/041</div>
            <div>Date: October 2026</div>
          </div>

          <div className="space-y-1 font-sans text-xs">
            <div className="font-bold text-sm text-slate-900">{selectedStaff.fullName}</div>
            <div>{selectedStaff.position || selectedStaff.role} · {selectedStaff.department}</div>
          </div>

          <div className="text-center py-2">
            <h2 className="text-sm font-bold uppercase tracking-wider underline text-indigo-900 font-sans">
              OFFICIAL LETTER OF COMMENDATION & EXEMPLARY MERIT CITATION
            </h2>
          </div>

          <div className="space-y-4 text-xs leading-relaxed text-slate-800">
            <p>
              Dear <strong>{selectedStaff.fullName}</strong>,
            </p>
            <p>
              The Executive Management and Academic Directorate write to officially commend your outstanding dedication, professional excellence, and punctual execution of instructional duties during the First Term of the <strong>{academicSession}</strong>.
            </p>
            <p>
              Your proactive classroom stewardship, unwavering adherence to student safety protocols, and exemplary double-loop evaluation ratings have set an inspiring standard across your department.
            </p>
            <p>
              This official commendation is permanently entered into your institutional personnel file and carries the congratulations and gratitude of the Board of Governors.
            </p>
          </div>

          <div className="pt-8 grid grid-cols-2 gap-8 font-sans text-xs">
            <div>
              <div className="font-serif italic text-base font-bold text-slate-900 mb-1">
                Mr. Ajayi J. Bamidele
              </div>
              <div className="font-bold text-slate-800">Chairman, Board of Governors</div>
              <div className="text-slate-500 text-[11px]">Julitola International Schools</div>
            </div>

            <div>
              <div className="font-serif italic text-base font-bold text-slate-900 mb-1">
                Mrs. Grace T. Bamidele
              </div>
              <div className="font-bold text-slate-800">Proprietress</div>
              <div className="text-slate-500 text-[11px]">Julitola International Schools</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
