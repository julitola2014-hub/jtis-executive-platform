import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  FileText,
  CalendarCheck,
  CheckCircle2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  HrPersonnelItem,
  SchoolPolicyDoc,
  PolicyAckRecord,
  buildHrHeaders,
  formatNaira,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrSelfServiceTabProps {
  personnel: HrPersonnelItem[];
  currentUser: { id: string; name: string; role: string };
  onRefreshParent: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const HrSelfServiceTab: React.FC<HrSelfServiceTabProps> = ({
  personnel,
  currentUser,
  onRefreshParent,
  onNotify,
}) => {
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [loading, setLoading] = useState(false);
  const [portalData, setPortalData] = useState<any | null>(null);

  // Personal info update state
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [emergName, setEmergName] = useState('');
  const [emergRel, setEmergRel] = useState('');
  const [emergPhone, setEmergPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [isSavingInfo, setIsSavingInfo] = useState(false);

  // Self-service leave request state
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [suggestedSubId, setSuggestedSubId] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  useEffect(() => {
    if (!selectedStaffId && personnel.length > 0) {
      const upperUser = (currentUser.name || '').toUpperCase();
      const match = personnel.find((p) => p.fullName.toUpperCase().includes(upperUser));
      setSelectedStaffId((match || personnel[0]).staffId);
    }
  }, [personnel, currentUser.name, selectedStaffId]);

  const fetchSelfService = useCallback(async () => {
    if (!selectedStaffId) return;
    setLoading(true);
    try {
      const res = await appFetch(`/api/hr/self-service?staffId=${encodeURIComponent(selectedStaffId)}`, {
        headers: buildHrHeaders(currentUser),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPortalData(data);
        setPhone(data.staff?.phone || '');
        setEmail(data.staff?.email || '');
        setHomeAddress(data.dossier?.personalDetails?.homeAddress || '');
        setEmergName(data.dossier?.emergencyContact?.name || '');
        setEmergRel(data.dossier?.emergencyContact?.relationship || '');
        setEmergPhone(data.dossier?.emergencyContact?.phone || '');
        setBankName(data.dossier?.payConfig?.bankName || '');
        setAccountNumber(data.dossier?.payConfig?.accountNumber || '');
      }
    } finally {
      setLoading(false);
    }
  }, [selectedStaffId, currentUser]);

  useEffect(() => {
    fetchSelfService();
  }, [fetchSelfService]);

  const handleSavePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) return;
    setIsSavingInfo(true);
    try {
      const res = await appFetch('/api/hr/self-service/profile', {
        method: 'PUT',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          staffId: selectedStaffId,
          phone,
          email,
          bankName,
          accountNumber,
          personalDetails: { homeAddress },
          emergencyContact: { name: emergName, relationship: emergRel, phone: emergPhone },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Update failed.');
      onNotify('success', data.message || 'Personal info & emergency contacts saved.');
      await fetchSelfService();
      await onRefreshParent();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleRequestTimeOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portalData?.staff) return;
    const sub = personnel.find((p) => p.staffId === suggestedSubId);
    setIsSubmittingLeave(true);
    try {
      const res = await appFetch('/api/staff-leave', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          staffId: portalData.staff.staffId,
          staffName: portalData.staff.fullName,
          department: portalData.staff.department,
          leaveType,
          startDate,
          endDate,
          substituteStaffId: suggestedSubId || '',
          substituteStaffName: sub?.fullName || '',
          reason: reason.trim() || 'Employee Self-Service time-off request',
          approvalStatus: 'PENDING',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Leave submission failed.');
      setReason('');
      onNotify('success', 'Time-off request submitted for Executive / HOD approval.');
      await fetchSelfService();
      await onRefreshParent();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const handleAckPolicy = async (policy: SchoolPolicyDoc) => {
    if (!portalData?.staff) return;
    try {
      const res = await appFetch('/api/hr/self-service/acknowledge-policy', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          policyId: policy.id,
          staffId: portalData.staff.staffId,
          staffName: portalData.staff.fullName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not sign policy.');
      onNotify('success', `Digitally acknowledged ${policy.code}: ${policy.title}`);
      await fetchSelfService();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const slip = portalData?.liveProjectedPayslip;
  const policies: SchoolPolicyDoc[] = portalData?.policies || [];
  const acks: PolicyAckRecord[] = portalData?.acknowledgments || [];

  return (
    <div className="space-y-5 text-xs">
      {/* Staff Portal Switcher Header */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <User className="w-4 h-4 text-slate-700" />
          <div>
            <h3 className="text-xs font-bold text-slate-900">Employee Self-Service (ESS) Portal</h3>
            <p className="text-[11px] text-slate-500">
              View live/historical payslips, request calendar-aware leave, update contact details, and acknowledge policies
            </p>
          </div>
        </div>

        <select
          value={selectedStaffId}
          onChange={(e) => setSelectedStaffId(e.target.value)}
          className="px-3 py-1.5 border border-slate-300 rounded-md font-semibold text-slate-900 max-w-xs"
        >
          {personnel.map((p) => (
            <option key={p.staffId} value={p.staffId}>
              {p.fullName} ({p.staffId})
            </option>
          ))}
        </select>
      </div>

      {loading || !portalData?.staff ? (
        <div className="p-8 text-center text-slate-400 bg-white rounded-lg border border-slate-200">
          {loading ? 'Loading employee self-service profile...' : 'Select an active staff member above.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* My Current & Historical Payslips */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-700" />
                  <h4 className="font-bold text-slate-900">My Payslip &amp; Statutory Breakdown</h4>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3 h-3" />
                  <span>Print</span>
                </button>
              </div>

              {slip ? (
                <div className="space-y-2 font-mono">
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Period / Pay Structure</span>
                    <span className="font-bold text-slate-900">
                      {slip.periodMonth} · {slip.payStructure}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Gross Earnings (Basic + Allow + Stipends)</span>
                    <span className="text-slate-900">{formatNaira(slip.grossEarnings)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">PAYE Tax &amp; 8% Pension</span>
                    <span className="text-rose-700">
                      -{formatNaira(slip.payeTax + slip.employeePension + slip.nhfDeduction)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Attendance / Unpaid Leave Adjustments</span>
                    <span className="text-rose-700">
                      -{formatNaira(
                        slip.attendanceAndLatenessDeduction +
                          slip.missedCoverageDeduction +
                          slip.unpaidLeaveDeduction
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold">
                    <span className="font-sans text-slate-900">Net Take-Home Pay</span>
                    <span className="text-emerald-700">{formatNaira(slip.netPayable)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-slate-400">No payslip projection available.</p>
              )}

              {portalData.historicalPayslips?.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-slate-500">
                    Archived Finalized Payslips
                  </div>
                  {portalData.historicalPayslips.map((hs: any) => (
                    <div
                      key={hs.runId}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 font-mono text-[11px]"
                    >
                      <span>{hs.periodLabel}</span>
                      <span className="font-bold text-emerald-700">{formatNaira(hs.netPayable)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Request Time Off */}
            <form onSubmit={handleRequestTimeOff} className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <CalendarCheck className="w-4 h-4 text-slate-700" />
                <h4 className="font-bold text-slate-900">Request Time Off (Self-Service)</h4>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Leave Type</label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  >
                    <option value="CASUAL">Casual Leave</option>
                    <option value="SICK_LEAVE">Sick Leave</option>
                    <option value="ANNUAL">Annual Leave</option>
                    <option value="COMPASSIONATE">Compassionate Leave</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
                    Nominate Substitute Cover
                  </label>
                  <select
                    value={suggestedSubId}
                    onChange={(e) => setSuggestedSubId(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  >
                    <option value="">-- Optional --</option>
                    {personnel
                      .filter((p) => p.staffId !== selectedStaffId)
                      .map((p) => (
                        <option key={p.staffId} value={p.staffId}>
                          {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Reason & lesson handover details..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <button
                  type="submit"
                  disabled={isSubmittingLeave}
                  className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer whitespace-nowrap"
                >
                  {isSubmittingLeave ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Personal Info & Emergency Contact Update */}
            <form onSubmit={handleSavePersonalInfo} className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2">
                Update Personal Contact, Bank &amp; Emergency Next-of-Kin
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Home Address"
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md col-span-2"
                />
                <input
                  type="text"
                  placeholder="Emergency Contact Name"
                  value={emergName}
                  onChange={(e) => setEmergName(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Relationship (e.g. Spouse)"
                  value={emergRel}
                  onChange={(e) => setEmergRel(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Emergency Contact Phone"
                  value={emergPhone}
                  onChange={(e) => setEmergPhone(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                />
                <input
                  type="text"
                  placeholder="Bank Account Number"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingInfo}
                  className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                >
                  {isSavingInfo ? 'Saving...' : 'Save My Details'}
                </button>
              </div>
            </form>

            {/* School Policy Hub & Digital Acknowledgment */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <ShieldCheck className="w-4 h-4 text-slate-700" />
                <h4 className="font-bold text-slate-900">School Policies &amp; Digital Acknowledgment</h4>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {policies.map((pol) => {
                  const ack = acks.find((a) => a.policyId === pol.id);
                  return (
                    <div
                      key={pol.id}
                      className="p-2.5 rounded border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {pol.code} · {pol.title}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{pol.summary}</p>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {pol.version} · Effective {pol.effectiveDate}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {ack ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10.5px] whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Signed</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAckPolicy(pol)}
                            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10.5px] cursor-pointer whitespace-nowrap"
                          >
                            Acknowledge
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
