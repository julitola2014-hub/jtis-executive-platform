import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Clock,
  Download,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  X,
  Lock,
} from 'lucide-react';
import {
  HrPersonnelItem,
  PayrollLineItem,
  PayrollRunRecord,
  TimeAndStipendAdjustment,
  buildHrHeaders,
  formatNaira,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrPayrollAndAttendanceTabProps {
  periodMonth: string;
  onChangePeriodMonth: (month: string) => void;
  personnel: HrPersonnelItem[];
  payrollPreview: {
    periodMonth: string;
    logsAnalyzed: number;
    items: PayrollLineItem[];
    totals: {
      totalStaffCount: number;
      totalGrossPay: number;
      totalPayeTax: number;
      totalEmployeePension: number;
      totalEmployerPension: number;
      totalNhf: number;
      totalAttendanceDeductions: number;
      totalStipendsPaid: number;
      totalNetPayable: number;
    };
  };
  payrollRuns: PayrollRunRecord[];
  timeAdjustments: TimeAndStipendAdjustment[];
  isPayrollAuthorized: boolean;
  currentUser: { id: string; name: string; role: string };
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const HrPayrollAndAttendanceTab: React.FC<HrPayrollAndAttendanceTabProps> = ({
  periodMonth,
  onChangePeriodMonth,
  personnel,
  payrollPreview,
  payrollRuns,
  timeAdjustments,
  isPayrollAuthorized,
  currentUser,
  onRefresh,
  onNotify,
}) => {
  const [adjStaffId, setAdjStaffId] = useState('');
  const [adjType, setAdjType] = useState<TimeAndStipendAdjustment['type']>('EXTRA_CURRICULAR_STIPEND');
  const [adjHoursOrDays, setAdjHoursOrDays] = useState(1);
  const [adjAmount, setAdjAmount] = useState(10000);
  const [adjReason, setAdjReason] = useState('');
  const [isLoggingAdj, setIsLoggingAdj] = useState(false);
  const [isFinalizingRun, setIsFinalizingRun] = useState(false);
  const [payslipPreview, setPayslipPreview] = useState<PayrollLineItem | null>(null);

  useEffect(() => {
    if (!adjStaffId && personnel.length > 0) {
      setAdjStaffId(personnel[0].staffId);
    }
  }, [personnel, adjStaffId]);

  if (!isPayrollAuthorized) {
    return (
      <div className="p-8 bg-white rounded-lg border border-slate-200 text-center max-w-lg mx-auto space-y-2">
        <Lock className="w-7 h-7 text-rose-600 mx-auto" />
        <h4 className="text-sm font-bold text-slate-900">Payroll &amp; Tax Ledger Restricted</h4>
        <p className="text-xs text-slate-600">
          Payroll computation, PAYE tax schedules, and bank remittance exports are restricted to Admin, Executive Director, Chairman, and Proprietress. Staff members can view their personal payslips in the Self-Service tab.
        </p>
      </div>
    );
  }

  const periodAdjustments = timeAdjustments.filter((a) => a.periodMonth === periodMonth);

  const handleLogAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjStaffId) return;
    setIsLoggingAdj(true);
    try {
      const res = await appFetch('/api/hr/time-adjustments', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          staffId: adjStaffId,
          periodMonth,
          type: adjType,
          hoursOrDays: Number(adjHoursOrDays || 1),
          amountNaira: Number(adjAmount || 0),
          reason: adjReason.trim() || adjType.replace(/_/g, ' '),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to log adjustment.');
      setAdjReason('');
      onNotify('success', 'Time/stipend adjustment linked into monthly payroll.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsLoggingAdj(false);
    }
  };

  const handleDeleteAdjustment = async (id: string) => {
    try {
      await appFetch(`/api/hr/time-adjustments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: buildHrHeaders(currentUser),
      });
      onNotify('info', 'Adjustment removed and payroll recalculated.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleFinalizePayrollRun = async () => {
    setIsFinalizingRun(true);
    try {
      const res = await appFetch('/api/hr/payroll/run', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          periodMonth,
          periodLabel: `Julitola Payroll Cycle (${periodMonth})`,
          finalize: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Payroll run failed.');
      onNotify('success', `Finalized payroll run ${data.run.id} for ${data.run.totalStaffCount} staff.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsFinalizingRun(false);
    }
  };

  const handleDownloadBankCsv = () => {
    const headers = [
      'Staff ID',
      'Full Name',
      'Department',
      'Pay Structure',
      'Present Days',
      'Late Marks',
      'Paid Leave Days',
      'Unpaid Leave Days',
      'Sub Cover Days',
      'Gross Earnings (NGN)',
      'PAYE Tax (NGN)',
      'Employee Pension 8% (NGN)',
      'Employer Pension 10% (NGN)',
      'Attendance & Leave Deductions (NGN)',
      'Net Payable (NGN)',
      'Bank Name',
      'Account Number',
      'Tax ID',
    ];
    const rows = payrollPreview.items.map((item) => [
      item.staffId,
      `"${item.staffName}"`,
      `"${item.department}"`,
      item.payStructure,
      item.attendanceDaysPresent,
      item.lateArrivalsCount,
      item.paidLeaveDays,
      item.unpaidLeaveDays,
      item.substituteCoverageDays,
      item.grossEarnings,
      item.payeTax,
      item.employeePension,
      item.employerPension,
      item.attendanceAndLatenessDeduction + item.missedCoverageDeduction + item.unpaidLeaveDeduction,
      item.netPayable,
      `"${item.bankName}"`,
      `"${item.accountNumber}"`,
      `"${item.taxId}"`,
    ]);

    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `JTIS_Payroll_Tax_Schedule_${periodMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Period Selector & Summary Strip */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500">
              Payroll Computation Month
            </label>
            <input
              type="month"
              value={periodMonth}
              onChange={(e) => onChangePeriodMonth(e.target.value)}
              className="mt-1 px-2.5 py-1.5 border border-slate-300 rounded-md font-mono font-semibold text-slate-900"
            />
          </div>
          <div className="text-[11px] text-slate-500 border-l border-slate-200 pl-3">
            Linked to <strong className="font-mono text-slate-900">{payrollPreview.logsAnalyzed}</strong> daily biometric/roll-call attendance ledger(s) &amp; approved substitute coverage records.
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleDownloadBankCsv}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Bank &amp; PAYE CSV</span>
          </button>

          <button
            type="button"
            disabled={isFinalizingRun}
            onClick={handleFinalizePayrollRun}
            className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isFinalizingRun ? 'Finalizing...' : 'Finalize & Archive Run'}</span>
          </button>
        </div>
      </div>

      {/* KPI Totals Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Gross Wage Bill</span>
          <span className="text-lg font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {formatNaira(payrollPreview.totals.totalGrossPay)}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Net Payable</span>
          <span className="text-lg font-extrabold text-emerald-700 font-mono tabular-nums mt-0.5 block">
            {formatNaira(payrollPreview.totals.totalNetPayable)}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Monthly PAYE Tax</span>
          <span className="text-lg font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {formatNaira(payrollPreview.totals.totalPayeTax)}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">
            Pension (8% Emp / 10% Sch)
          </span>
          <span className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-1 block">
            {formatNaira(payrollPreview.totals.totalEmployeePension)} /{' '}
            {formatNaira(payrollPreview.totals.totalEmployerPension)}
          </span>
        </div>
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">
            Attendance Ded. / Stipends
          </span>
          <span className="text-sm font-extrabold font-mono tabular-nums mt-1 block">
            <span className="text-rose-700">-{formatNaira(payrollPreview.totals.totalAttendanceDeductions)}</span>{' '}
            /{' '}
            <span className="text-emerald-700">+{formatNaira(payrollPreview.totals.totalStipendsPaid)}</span>
          </span>
        </div>
      </div>

      {/* Attendance / Stipend Adjustment Logger */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Clock className="w-4 h-4 text-slate-700" />
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              Time Tracking, Extra-Curricular Stipends &amp; Missed Coverage Adjustments
            </h4>
            <p className="text-[11px] text-slate-500">
              Directly adjusts payroll for late arrivals, missed classroom coverage, overtime hours, or club stipends
            </p>
          </div>
        </div>

        <form onSubmit={handleLogAdjustment} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Staff Member</label>
            <select
              value={adjStaffId}
              onChange={(e) => setAdjStaffId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
            >
              {personnel.map((p) => (
                <option key={p.staffId} value={p.staffId}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Adjustment Type</label>
            <select
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as any)}
              className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
            >
              <option value="EXTRA_CURRICULAR_STIPEND">+ Extra-Curricular Stipend</option>
              <option value="SUBSTITUTE_COVERAGE_BONUS">+ Substitute Cover Bonus</option>
              <option value="OVERTIME_HOURS">+ Overtime / Coaching Hours</option>
              <option value="LATE_ARRIVAL_DEDUCTION">- Late Arrival Deduction</option>
              <option value="MISSED_COVERAGE_DEDUCTION">- Missed Coverage Penalty</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Amount (₦)</label>
            <input
              type="number"
              value={adjAmount}
              onChange={(e) => setAdjAmount(Number(e.target.value || 0))}
              className="w-full px-2 py-1.5 border border-slate-300 rounded-md font-mono"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Reason / Note</label>
            <input
              type="text"
              placeholder="e.g. Robotics Club Stipend"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              className="w-full px-2 py-1.5 border border-slate-300 rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={isLoggingAdj}
            className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Entry</span>
          </button>
        </form>

        {periodAdjustments.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
            {periodAdjustments.map((adj) => (
              <div
                key={adj.id}
                className="px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 flex items-center gap-2 text-[11px]"
              >
                <span className="font-bold text-slate-900">{adj.staffName}</span>
                <span className="font-mono text-slate-600">
                  {adj.type.includes('DEDUCTION') ? '-' : '+'}
                  {formatNaira(adj.amountNaira)}
                </span>
                <span className="text-slate-500">({adj.reason})</span>
                <button
                  type="button"
                  onClick={() => handleDeleteAdjustment(adj.id)}
                  className="text-rose-600 hover:text-rose-800 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Computed Payroll & Attendance Reconciliation Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-slate-700" />
            <h4 className="text-xs font-bold text-slate-900">
              Computed Monthly Payroll, Attendance Deductions &amp; Statutory Tax Ledger ({periodMonth})
            </h4>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            {payrollPreview.items.length} Active Staff
          </span>
        </div>

        <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3">Staff &amp; Structure</th>
                <th className="py-2.5 px-3">Attendance &amp; Coverage</th>
                <th className="py-2.5 px-3 text-right">Basic + Allow.</th>
                <th className="py-2.5 px-3 text-right">Stipends</th>
                <th className="py-2.5 px-3 text-right">PAYE &amp; Pension</th>
                <th className="py-2.5 px-3 text-right">Att./Leave Ded.</th>
                <th className="py-2.5 px-3 text-right">Net Payable</th>
                <th className="py-2.5 px-3 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrollPreview.items.map((item) => {
                const attDed =
                  item.attendanceAndLatenessDeduction +
                  item.missedCoverageDeduction +
                  item.unpaidLeaveDeduction;
                const stipends = item.extraCurricularStipends + item.substituteCoverageStipends;
                return (
                  <tr key={item.staffId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{item.staffName}</div>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        {item.staffId} · {item.payStructure.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      <div className="text-slate-800">
                        Present: {item.attendanceDaysPresent}/{item.attendanceDaysExpected}d
                        {item.lateArrivalsCount > 0 && (
                          <span className="text-amber-700 ml-1">({item.lateArrivalsCount} late)</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Paid Lv: {item.paidLeaveDays}d · Sub Cover: {item.substituteCoverageDays}d
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      {formatNaira(item.basicPay + item.allowances)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                      {stipends > 0 ? `+${formatNaira(stipends)}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      <div>-{formatNaira(item.payeTax + item.employeePension + item.nhfDeduction)}</div>
                      <div className="text-[10px] text-slate-400">
                        PAYE {formatNaira(item.payeTax)} · Pen {formatNaira(item.employeePension)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-700">
                      {attDed > 0 ? `-${formatNaira(attDed)}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                      {formatNaira(item.netPayable)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPayslipPreview(item)}
                        className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                      >
                        View Slip
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Finalized Runs */}
      {payrollRuns.length > 0 && (
        <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
          <h4 className="text-xs font-bold text-slate-900">Archived Payroll Runs</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {payrollRuns.map((run) => (
              <div key={run.id} className="p-3 rounded-md border border-slate-200 bg-slate-50 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{run.periodLabel}</span>
                  <span className="text-[10px] font-mono font-bold text-emerald-700">{run.status}</span>
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  Net: {formatNaira(run.totalNetPayable)} · Tax: {formatNaira(run.totalPayeTax)}
                </div>
                <div className="text-[10px] text-slate-400">
                  {run.totalStaffCount} staff · {run.finalizedBy || 'Directorate'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Individual Payslip Modal */}
      {payslipPreview && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/65 flex items-center justify-center p-4"
          onClick={() => setPayslipPreview(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Julitola Int'l School · Official Payslip ({periodMonth})
                </div>
                <h4 className="text-sm font-bold text-slate-900 mt-0.5">{payslipPreview.staffName}</h4>
                <div className="text-[11px] font-mono text-slate-500">
                  {payslipPreview.staffId} · {payslipPreview.department} · {payslipPreview.position}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPayslipPreview(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-800 uppercase text-[10px]">Earnings</div>
                <div className="flex justify-between">
                  <span>Basic Salary</span>
                  <span className="font-mono">{formatNaira(payslipPreview.basicPay)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Allowances</span>
                  <span className="font-mono">{formatNaira(payslipPreview.allowances)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Extra-Curricular Stipend</span>
                  <span className="font-mono">{formatNaira(payslipPreview.extraCurricularStipends)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Substitute Coverage ({payslipPreview.substituteCoverageDays}d)</span>
                  <span className="font-mono">{formatNaira(payslipPreview.substituteCoverageStipends)}</span>
                </div>
                <div className="flex justify-between font-bold border-t border-slate-100 pt-1">
                  <span>Gross Earnings</span>
                  <span className="font-mono">{formatNaira(payslipPreview.grossEarnings)}</span>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-800 uppercase text-[10px]">Statutory &amp; Attendance</div>
                <div className="flex justify-between">
                  <span>PAYE Income Tax</span>
                  <span className="font-mono text-rose-700">-{formatNaira(payslipPreview.payeTax)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Employee Pension (8%)</span>
                  <span className="font-mono text-rose-700">-{formatNaira(payslipPreview.employeePension)}</span>
                </div>
                <div className="flex justify-between">
                  <span>NHF Deduction</span>
                  <span className="font-mono text-rose-700">-{formatNaira(payslipPreview.nhfDeduction)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Attendance / Unpaid Leave</span>
                  <span className="font-mono text-rose-700">
                    -{formatNaira(
                      payslipPreview.attendanceAndLatenessDeduction +
                        payslipPreview.missedCoverageDeduction +
                        payslipPreview.unpaidLeaveDeduction
                    )}
                  </span>
                </div>
                <div className="flex justify-between font-bold border-t border-slate-100 pt-1">
                  <span>Net Payable</span>
                  <span className="font-mono text-emerald-700">{formatNaira(payslipPreview.netPayable)}</span>
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 flex flex-wrap justify-between gap-2">
              <span>Bank: {payslipPreview.bankName} ({payslipPreview.accountNumber})</span>
              <span>Employer 10% Pension: {formatNaira(payslipPreview.employerPension)}</span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-md bg-slate-900 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Payslip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
