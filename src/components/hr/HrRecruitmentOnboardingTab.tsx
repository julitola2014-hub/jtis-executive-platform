import React, { useState } from 'react';
import {
  UserPlus,
  Briefcase,
  ShieldCheck,
  CheckSquare,
  Square,
  Plus,
} from 'lucide-react';
import {
  RecruitmentRequisition,
  RecruitmentCandidate,
  PayStructureType,
  ClearanceStatus,
  buildHrHeaders,
  formatNaira,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrRecruitmentOnboardingTabProps {
  requisitions: RecruitmentRequisition[];
  candidates: RecruitmentCandidate[];
  currentUser: { id: string; name: string; role: string };
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const HrRecruitmentOnboardingTab: React.FC<HrRecruitmentOnboardingTabProps> = ({
  requisitions,
  candidates,
  currentUser,
  onRefresh,
  onNotify,
}) => {
  // Requisition form
  const [reqTitle, setReqTitle] = useState('');
  const [reqDept, setReqDept] = useState('Science Department');
  const [reqPay, setReqPay] = useState<PayStructureType>('SALARIED');
  const [reqQual, setReqQual] = useState('B.Sc / B.Ed + TRCN');
  const [isAddingReq, setIsAddingReq] = useState(false);

  // Candidate form
  const [candName, setCandName] = useState('');
  const [candRole, setCandRole] = useState('');
  const [candDept, setCandDept] = useState('Science Department');
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candQual, setCandQual] = useState('B.Sc / B.Ed');
  const [candSalary, setCandSalary] = useState(195000);
  const [candPayStructure, setCandPayStructure] = useState<PayStructureType>('SALARIED');
  const [isAddingCand, setIsAddingCand] = useState(false);
  const [onboardingId, setOnboardingId] = useState<string | null>(null);

  const handleAddRequisition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    setIsAddingReq(true);
    try {
      const res = await appFetch('/api/hr/recruitment/requisitions', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          jobTitle: reqTitle.trim(),
          department: reqDept,
          payStructure: reqPay,
          minimumQualification: reqQual,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to add requisition.');
      setReqTitle('');
      onNotify('success', `Requisition opened: ${data.requisition.jobTitle}`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsAddingReq(false);
    }
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !candRole.trim()) {
      onNotify('error', 'Candidate full name and role applied are required.');
      return;
    }
    setIsAddingCand(true);
    try {
      const res = await appFetch('/api/hr/recruitment/candidates', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          fullName: candName.trim(),
          roleApplied: candRole.trim(),
          department: candDept,
          email: candEmail.trim(),
          phone: candPhone.trim(),
          qualification: candQual.trim(),
          proposedMonthlySalary: Number(candSalary || 195000),
          payStructure: candPayStructure,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to add candidate.');
      setCandName('');
      setCandRole('');
      setCandEmail('');
      setCandPhone('');
      onNotify('success', `Added ${data.candidate.fullName} to onboarding & safeguarding pipeline.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsAddingCand(false);
    }
  };

  const patchCandidate = async (id: string, patch: any) => {
    try {
      const res = await appFetch(`/api/hr/recruitment/candidates/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Update failed');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  const handleCompleteOnboard = async (cand: RecruitmentCandidate) => {
    setOnboardingId(cand.id);
    try {
      const res = await appFetch(`/api/hr/recruitment/candidates/${encodeURIComponent(cand.id)}/onboard`, {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Onboarding failed.');
      onNotify('success', data.message || `${cand.fullName} is now an active staff member.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setOnboardingId(null);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Open Job Requisitions */}
        <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <Briefcase className="w-4 h-4 text-slate-700" />
            <div>
              <h4 className="text-xs font-bold text-slate-900">Faculty &amp; Support Requisitions</h4>
              <p className="text-[11px] text-slate-500">Approved vacancies awaiting vetted hire</p>
            </div>
          </div>

          <form onSubmit={handleAddRequisition} className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Role Title (e.g. Further Maths Teacher)"
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md col-span-2"
            />
            <input
              type="text"
              placeholder="Department"
              value={reqDept}
              onChange={(e) => setReqDept(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <select
              value={reqPay}
              onChange={(e) => setReqPay(e.target.value as PayStructureType)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            >
              <option value="SALARIED">Salaried Full-Time</option>
              <option value="HOURLY">Hourly Support</option>
              <option value="PART_TIME_COACH">Part-Time Coach</option>
              <option value="SUBSTITUTE">Substitute Pool</option>
            </select>
            <input
              type="text"
              placeholder="Required Qualification"
              value={reqQual}
              onChange={(e) => setReqQual(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              disabled={isAddingReq}
              className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Open Requisition</span>
            </button>
          </form>

          <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
            {requisitions.length === 0 ? (
              <div className="p-3 text-center text-slate-400 bg-slate-50 rounded border border-slate-100">
                No active hiring requisitions recorded.
              </div>
            ) : (
              requisitions.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded border border-slate-200 bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900">{r.jobTitle}</div>
                    <div className="text-[10.5px] text-slate-500">
                      {r.department} · {r.minimumQualification} · {r.payStructure}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-700">{r.status}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add Candidate for Background Checks & Onboarding */}
        <form onSubmit={handleAddCandidate} className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <UserPlus className="w-4 h-4 text-slate-700" />
            <div>
              <h4 className="text-xs font-bold text-slate-900">New Candidate Screening &amp; Clearance</h4>
              <p className="text-[11px] text-slate-500">
                Track document collection, references, and DBS/Police safeguarding before staff activation
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Candidate Full Name"
              value={candName}
              onChange={(e) => setCandName(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="text"
              placeholder="Role Applied (e.g. Physics Teacher)"
              value={candRole}
              onChange={(e) => setCandRole(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="text"
              placeholder="Department"
              value={candDept}
              onChange={(e) => setCandDept(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="text"
              placeholder="Highest Qualification"
              value={candQual}
              onChange={(e) => setCandQual(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={candEmail}
              onChange={(e) => setCandEmail(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <input
              type="text"
              placeholder="Phone Number"
              value={candPhone}
              onChange={(e) => setCandPhone(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
            />
            <select
              value={candPayStructure}
              onChange={(e) => setCandPayStructure(e.target.value as PayStructureType)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md"
            >
              <option value="SALARIED">Salaried Full-Time</option>
              <option value="HOURLY">Hourly Support</option>
              <option value="PART_TIME_COACH">Part-Time Coach</option>
              <option value="SUBSTITUTE">Substitute Rate</option>
            </select>
            <input
              type="number"
              placeholder="Proposed Monthly Pay (₦)"
              value={candSalary}
              onChange={(e) => setCandSalary(Number(e.target.value || 0))}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isAddingCand}
              className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {isAddingCand ? 'Adding...' : 'Register Candidate'}
            </button>
          </div>
        </form>
      </div>

      {/* Candidate Compliance & Safeguarding Pipeline */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h4 className="text-xs font-bold text-slate-900">
              Candidate Compliance, Safeguarding &amp; Onboarding Activation
            </h4>
          </div>
          <span className="font-mono text-[11px] text-slate-500">{candidates.length} Candidate(s)</span>
        </div>

        <div className="divide-y divide-slate-100">
          {candidates.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No candidates currently in the screening pipeline.
            </div>
          ) : (
            candidates.map((cand) => {
              const docEntries: Array<[keyof RecruitmentCandidate['documentsCollected'], string]> = [
                ['cvAndApplication', 'CV & App'],
                ['academicCertificates', 'Degree Certs'],
                ['trcnOrTradeLicense', 'TRCN / License'],
                ['governmentId', 'Gov ID'],
                ['medicalFitnessCert', 'Medical Fitness'],
              ];

              return (
                <div key={cand.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{cand.fullName}</span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {cand.roleApplied} · {cand.department} · {formatNaira(cand.proposedMonthlySalary)}/mo
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {cand.stage.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Document Checklist Toggles */}
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      {docEntries.map(([key, label]) => {
                        const checked = cand.documentsCollected[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              patchCandidate(cand.id, {
                                documentsCollected: { [key]: !checked },
                              })
                            }
                            className={`px-2 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                              checked
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                          >
                            {checked ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" />}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Safeguarding Controls */}
                    <div className="flex items-center gap-3 flex-wrap pt-1 text-[11px]">
                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-600 font-semibold">DBS Check:</span>
                        <select
                          value={cand.safeguardingClearance.dbsStatus}
                          onChange={(e) =>
                            patchCandidate(cand.id, {
                              safeguardingClearance: { dbsStatus: e.target.value as ClearanceStatus },
                            })
                          }
                          className="px-1.5 py-0.5 border border-slate-300 rounded font-semibold"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="CLEARED">CLEARED</option>
                          <option value="NOT_SUBMITTED">NOT SUBMITTED</option>
                        </select>
                      </label>

                      <label className="flex items-center gap-1.5">
                        <span className="text-slate-600 font-semibold">Police Clearance:</span>
                        <select
                          value={cand.safeguardingClearance.policeClearanceStatus}
                          onChange={(e) =>
                            patchCandidate(cand.id, {
                              safeguardingClearance: {
                                policeClearanceStatus: e.target.value as ClearanceStatus,
                              },
                            })
                          }
                          className="px-1.5 py-0.5 border border-slate-300 rounded font-semibold"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="CLEARED">CLEARED</option>
                          <option value="NOT_SUBMITTED">NOT SUBMITTED</option>
                        </select>
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          patchCandidate(cand.id, {
                            safeguardingClearance: {
                              childSafeguardingSigned: !cand.safeguardingClearance.childSafeguardingSigned,
                            },
                          })
                        }
                        className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                          cand.safeguardingClearance.childSafeguardingSigned
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        {cand.safeguardingClearance.childSafeguardingSigned
                          ? 'Safeguarding Code Signed'
                          : 'Sign Safeguarding Code'}
                      </button>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {cand.stage === 'ONBOARDED' ? (
                      <div className="px-3 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]">
                        Onboarded ({cand.onboardedStaffId})
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={onboardingId === cand.id}
                        onClick={() => handleCompleteOnboard(cand)}
                        className="px-3.5 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {onboardingId === cand.id ? 'Activating...' : 'Complete Onboarding & Hire'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
