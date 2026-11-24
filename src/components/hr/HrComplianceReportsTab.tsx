import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Download, Printer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { buildHrHeaders, formatNaira } from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrComplianceReportsTabProps {
  periodMonth: string;
  currentUser: { id: string; name: string; role: string };
}

export const HrComplianceReportsTab: React.FC<HrComplianceReportsTabProps> = ({
  periodMonth,
  currentUser,
}) => {
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appFetch(`/api/hr/compliance-report?periodMonth=${encodeURIComponent(periodMonth)}`, {
        headers: buildHrHeaders(currentUser),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setReport(data);
      }
    } finally {
      setLoading(false);
    }
  }, [periodMonth, currentUser]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportComplianceCsv = () => {
    if (!report) return;
    const headers = ['Staff ID', 'Full Name', 'Department', 'Compliance Exceptions'];
    const rows = (report.complianceExceptions || []).map((ex: any) => [
      ex.staffId,
      `"${ex.staffName}"`,
      `"${ex.department}"`,
      `"${(ex.issues || []).join('; ')}"`,
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r: any) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `JTIS_HR_Compliance_Audit_${periodMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading || !report) {
    return (
      <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-lg border border-slate-200">
        Generating audit-ready institutional compliance report...
      </div>
    );
  }

  const m = report.metrics;

  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-slate-700" />
          <div>
            <h3 className="text-xs font-bold text-slate-900">
              Audit-Ready School Inspection, Labor &amp; Accreditation Compliance Report
            </h3>
            <p className="text-[11px] text-slate-500 font-mono">
              Period: {report.periodMonth} · Generated {new Date(report.generatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportComplianceCsv}
            className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Audit CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Inspection Pack</span>
          </button>
        </div>
      </div>

      {/* Key Compliance Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">DBS Safeguarding Clearance</span>
          <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {m.dbsCompliancePct}%
          </span>
          <span className="text-[11px] text-slate-500">
            {m.dbsClearedCount} of {m.totalActiveStaff} cleared
          </span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Police Character Clearance</span>
          <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {m.policeCompliancePct}%
          </span>
          <span className="text-[11px] text-slate-500">
            {m.policeClearedCount} of {m.totalActiveStaff} verified
          </span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Emergency Contacts</span>
          <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {m.emergencyContactPct}%
          </span>
          <span className="text-[11px] text-slate-500">
            {m.trcnRecordedCount} TRCN numbers on file
          </span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Substitute Coverage Rate</span>
          <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5 block">
            {m.substituteCoveredCount} / {m.approvedLeavesCount}
          </span>
          <span className="text-[11px] text-rose-700 font-semibold">
            {m.uncoveredLeavesCount} uncovered leave(s)
          </span>
        </div>
      </div>

      {/* Statutory Payroll Remittance Summary */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 grid grid-cols-2 md:grid-cols-4 gap-3 font-mono">
        <div>
          <div className="text-[10px] font-sans font-bold uppercase text-slate-500">Monthly PAYE Tax</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">{formatNaira(m.totalMonthlyPayeTax)}</div>
        </div>
        <div>
          <div className="text-[10px] font-sans font-bold uppercase text-slate-500">Employee Pension (8%)</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">{formatNaira(m.totalEmployeePension)}</div>
        </div>
        <div>
          <div className="text-[10px] font-sans font-bold uppercase text-slate-500">Employer Pension (10%)</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">{formatNaira(m.totalEmployerPension)}</div>
        </div>
        <div>
          <div className="text-[10px] font-sans font-bold uppercase text-slate-500">Attendance Deductions</div>
          <div className="text-sm font-bold text-rose-700 mt-0.5">{formatNaira(m.totalAttendanceDeductions)}</div>
        </div>
      </div>

      {/* Compliance Exceptions Watchlist */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h4 className="font-bold text-slate-900">
              Personnel File Compliance Gaps Requiring Remediation ({report.complianceExceptions.length})
            </h4>
          </div>
          <span className="text-[11px] text-slate-500">Update in Personnel Directory → Personnel File</span>
        </div>

        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
              <tr>
                <th className="py-2.5 px-3">Staff ID</th>
                <th className="py-2.5 px-3">Full Name</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Outstanding Audit Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.complianceExceptions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4 inline mr-1.5" />
                    100% Inspection Ready — Zero personnel file compliance exceptions!
                  </td>
                </tr>
              ) : (
                report.complianceExceptions.map((ex: any) => (
                  <tr key={ex.staffId} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono text-slate-600">{ex.staffId}</td>
                    <td className="py-2 px-3 font-bold text-slate-900">{ex.staffName}</td>
                    <td className="py-2 px-3 text-slate-600">{ex.department}</td>
                    <td className="py-2 px-3 text-amber-800">{ex.issues.join(' · ')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
