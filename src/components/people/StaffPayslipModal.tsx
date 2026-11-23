import React from 'react';
import { StaffMember } from '../../types';
import { useSchool } from '../../context/SchoolContext';
import { X, Printer, DollarSign, Building, CheckCircle2 } from 'lucide-react';

interface StaffPayslipModalProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StaffPayslipModal: React.FC<StaffPayslipModalProps> = ({
  staff,
  isOpen,
  onClose,
}) => {
  const { academicSession } = useSchool();

  if (!isOpen || !staff) return null;

  const netSalary = staff.netMonthlySalary || 165000;
  // Compute realistic breakdown
  const basic = Math.round(netSalary * 0.5);
  const housing = Math.round(netSalary * 0.25);
  const transport = Math.round(netSalary * 0.15);
  const allowance = Math.round(netSalary * 0.1);
  const gross = basic + housing + transport + allowance;

  const tax = Math.round(gross * 0.05);
  const pension = Math.round(gross * 0.04);
  const welfare = 2500;
  const totalDeductions = tax + pension + welfare;
  const calculatedNet = gross - totalDeductions;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-300 text-left space-y-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Controls Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Official Payroll Slip
            </span>
            <span className="text-xs text-slate-500 font-medium">Month of October 2026</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Payslip</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Payslip Body */}
        <div className="border border-slate-300 rounded-xl p-6 space-y-6 bg-slate-50/40 text-slate-900">
          {/* Header */}
          <div className="text-center pb-4 border-b border-slate-200">
            <h1 className="text-xl font-black uppercase tracking-wider text-emerald-950 font-sans">
              JULITOLA INTERNATIONAL SCHOOLS
            </h1>
            <p className="text-[11px] uppercase tracking-widest text-slate-500 font-semibold mt-0.5">
              Confidential Employee Remuneration Advice & Salary Voucher
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
              Pay Period: 01/10/2026 - 31/10/2026 · {academicSession}
            </p>
          </div>

          {/* Employee Info Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs bg-white p-4 rounded-lg border border-slate-200">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">Employee Name</div>
              <div className="font-bold text-sm text-slate-900 mt-0.5">{staff.fullName}</div>
              <div className="text-slate-500 mt-1">{staff.position || staff.role}</div>
            </div>

            <div className="space-y-1 text-right sm:text-left">
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase mr-2">Staff ID:</span>
                <span className="font-mono font-bold text-slate-800">{staff.staffId}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase mr-2">Department:</span>
                <span className="font-semibold text-slate-800">{staff.department}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] font-bold uppercase mr-2">Classification:</span>
                <span className="font-medium text-slate-700">{staff.classification || 'Permanent Full-Time'}</span>
              </div>
            </div>
          </div>

          {/* Earnings & Deductions Tables */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Earnings */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="p-2.5 bg-emerald-50 border-b border-emerald-100 font-bold text-emerald-900 text-[11px] uppercase tracking-wider flex justify-between">
                <span>Earnings & Allowances</span>
                <span>Amount (₦)</span>
              </div>
              <div className="divide-y divide-slate-100 p-2 space-y-1">
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Basic Salary</span>
                  <span className="font-mono font-medium">₦{basic.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Housing Allowance</span>
                  <span className="font-mono font-medium">₦{housing.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Transport Subsidy</span>
                  <span className="font-mono font-medium">₦{transport.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Responsibility Allowance</span>
                  <span className="font-mono font-medium">₦{allowance.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-slate-900 border-t border-slate-200">
                  <span>Gross Earnings</span>
                  <span className="font-mono text-emerald-800">₦{gross.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Deductions */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="p-2.5 bg-rose-50 border-b border-rose-100 font-bold text-rose-900 text-[11px] uppercase tracking-wider flex justify-between">
                <span>Statutory Deductions</span>
                <span>Amount (₦)</span>
              </div>
              <div className="divide-y divide-slate-100 p-2 space-y-1">
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">PAYE Income Tax</span>
                  <span className="font-mono font-medium">₦{tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Pension Scheme (8%)</span>
                  <span className="font-mono font-medium">₦{pension.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Staff Welfare Union</span>
                  <span className="font-mono font-medium">₦{welfare.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-400 italic">
                  <span>Loan / Surcharges</span>
                  <span className="font-mono">₦0</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-slate-900 border-t border-slate-200">
                  <span>Total Deductions</span>
                  <span className="font-mono text-rose-700">₦{totalDeductions.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Net Pay Callout */}
          <div className="p-4 bg-emerald-900 text-white rounded-xl flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-widest text-emerald-300">
                Net Salary Payable Into Bank
              </div>
              <div className="text-xs text-emerald-200 mt-0.5">
                Bank Transfer Reference: JTIS-PAY-2026-10-{staff.staffId.replace(/[^0-9]/g, '') || '01'}
              </div>
            </div>
            <div className="text-2xl font-black font-mono tracking-tight text-white">
              ₦{calculatedNet.toLocaleString()}
            </div>
          </div>

          {/* Stamp & Sign-off Block */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <div>
              <div className="font-serif italic font-bold text-slate-800 text-sm">
                Oluwaseun Bamidele
              </div>
              <div className="font-semibold text-slate-700">Executive Director</div>
              <div>Julitola International Schools</div>
            </div>

            <div className="border border-emerald-300 rounded-lg p-2 text-center bg-emerald-50 text-[10px] text-emerald-800 font-bold uppercase">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto mb-0.5" />
              <span>Certified Paid & Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
