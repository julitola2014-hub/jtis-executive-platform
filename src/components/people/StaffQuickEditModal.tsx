import React, { useState, useEffect } from 'react';
import { StaffMember, DepartmentName, StaffClassification } from '../../types';
import { useSchool } from '../../context/SchoolContext';
import { UserCheck, X, Save, ShieldAlert, DollarSign, Phone, Mail, Award, Briefcase } from 'lucide-react';

interface StaffQuickEditModalProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StaffQuickEditModal: React.FC<StaffQuickEditModalProps> = ({
  staff,
  isOpen,
  onClose,
}) => {
  const { updateStaffMember, currentUser, departments } = useSchool();

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('Administrative & Secretarial');
  const [qualificationLevel, setQualificationLevel] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [coreJobDescription, setCoreJobDescription] = useState('');
  const [classification, setClassification] = useState<StaffClassification>('Permanent Full-Time');
  const [status, setStatus] = useState<StaffMember['status']>('ACTIVE');
  const [netMonthlySalary, setNetMonthlySalary] = useState<number>(0);
  const [trcnStatus, setTrcnStatus] = useState<'Certified' | 'In-Progress' | 'Exempt' | 'Uncertified'>('Certified');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (staff) {
      setFullName(staff.fullName || '');
      setRole(staff.role || '');
      setPosition(staff.position || staff.role || '');
      setDepartment((staff.department as DepartmentName) || 'Administrative & Secretarial');
      setQualificationLevel(staff.qualificationLevel || 'B.Sc / B.Ed');
      setPhone(staff.phone || '');
      setEmail(staff.email || '');
      setCoreJobDescription(staff.coreJobDescription || '');
      setClassification((staff.classification as StaffClassification) || 'Permanent Full-Time');
      setStatus(staff.status || 'ACTIVE');
      setNetMonthlySalary(staff.netMonthlySalary || 0);
      setTrcnStatus(
        staff.qualificationLevel?.toUpperCase().includes('B.ED') || staff.qualificationLevel?.toUpperCase().includes('M.ED')
          ? 'Certified'
          : 'In-Progress'
      );
      setFeedback(null);
    }
  }, [staff]);

  if (!isOpen || !staff) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const updates: Partial<StaffMember> = {
        fullName: fullName.trim(),
        role: role.trim(),
        position: position.trim(),
        department,
        qualificationLevel: qualificationLevel.trim(),
        phone: phone.trim(),
        email: email.trim(),
        coreJobDescription: coreJobDescription.trim(),
        classification,
        status: status as any,
        netMonthlySalary: Number(netMonthlySalary) || 0,
      };

      const res = await updateStaffMember(staff.id, updates);
      if (res.success) {
        setFeedback(res.message);
        setTimeout(() => {
          onClose();
        }, 600);
      } else {
        setFeedback('Error saving updates');
      }
    } catch (err: any) {
      setFeedback(err.message || 'Failed to save staff updates');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 text-left space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Quick-Edit Staff Record
              </h2>
              <p className="text-xs text-slate-500">
                Staff ID: <span className="font-mono font-semibold text-slate-700">{staff.staffId}</span> · {staff.fullName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedback && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
            {feedback}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-900"
              />
            </div>

            {/* Position / Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Designation / Position <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={position}
                onChange={(e) => {
                  setPosition(e.target.value);
                  setRole(e.target.value);
                }}
                required
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Governing Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
              >
                {departments.map((dept) => {
                  const dName = typeof dept === 'string' ? dept : dept.name;
                  return (
                    <option key={dName} value={dName}>
                      {dName}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Qualification Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Qualification & Degrees
              </label>
              <input
                type="text"
                value={qualificationLevel}
                onChange={(e) => setQualificationLevel(e.target.value)}
                placeholder="e.g. B.Sc (Ed) Physics, M.Sc Education"
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone Contact
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono text-slate-900"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Email
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900"
                />
              </div>
            </div>

            {/* Employment Classification */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Employment Classification
              </label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value as StaffClassification)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
              >
                <option value="Permanent Full-Time">Permanent Full-Time</option>
                <option value="Probationary">Probationary (New Hire)</option>
                <option value="Temporary Contract">Temporary Contract</option>
                <option value="Bank/Relief Staff">Bank / Relief Staff (On-Call)</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Active Employment Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white font-semibold text-slate-900"
              >
                <option value="ACTIVE">ACTIVE (On Duty)</option>
                <option value="On Leave">On Leave (Approved Absence)</option>
                <option value="Suspended">Suspended (Pending Disciplinary)</option>
                <option value="LEFT">LEFT (Relieved / Resigned)</option>
              </select>
            </div>

            {/* Net Monthly Salary */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Net Monthly Remuneration (NGN)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">₦</span>
                <input
                  type="number"
                  value={netMonthlySalary}
                  onChange={(e) => setNetMonthlySalary(Number(e.target.value))}
                  className="w-full text-xs pl-7 pr-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono text-slate-900"
                />
              </div>
            </div>

            {/* TRCN Status */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                TRCN Licensing Verification
              </label>
              <select
                value={trcnStatus}
                onChange={(e) => setTrcnStatus(e.target.value as any)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 bg-white text-slate-900"
              >
                <option value="Certified">TRCN Certified Educator</option>
                <option value="In-Progress">TRCN Registration In-Progress</option>
                <option value="Exempt">Exempt (Administrative / Operations)</option>
                <option value="Uncertified">Uncertified</option>
              </select>
            </div>
          </div>

          {/* Core Job Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Core Responsibilities & Job Description
            </label>
            <textarea
              rows={3}
              value={coreJobDescription}
              onChange={(e) => setCoreJobDescription(e.target.value)}
              placeholder="Primary teaching subjects, co-curricular duties, safety assignments, and departmental obligations..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-900 resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-500">
              Changes are immediately broadcast across institutional rosters and payroll calculations.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-2xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
