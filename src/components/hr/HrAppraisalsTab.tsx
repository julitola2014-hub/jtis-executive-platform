import React, { useState, useEffect } from 'react';
import { Award, Plus, CheckCircle2, Star } from 'lucide-react';
import {
  HrPerformanceReview,
  HrPersonnelItem,
  buildHrHeaders,
} from './hrTypes';
import { appFetch } from '../../utils/apiResolution';

interface HrAppraisalsTabProps {
  personnel: HrPersonnelItem[];
  appraisals: HrPerformanceReview[];
  currentUser: { id: string; name: string; role: string };
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const HrAppraisalsTab: React.FC<HrAppraisalsTabProps> = ({
  personnel,
  appraisals,
  currentUser,
  onRefresh,
  onNotify,
}) => {
  const [staffId, setStaffId] = useState('');
  const [reviewCycle, setReviewCycle] = useState('First Term 2026/2027');
  const [pedagogyScore, setPedagogyScore] = useState(4.5);
  const [attendanceScore, setAttendanceScore] = useState(4.5);
  const [safeguardingScore, setSafeguardingScore] = useState(5);
  const [pdHours, setPdHours] = useState(12);
  const [pdTarget, setPdTarget] = useState(20);
  const [milestoneTitle, setMilestoneTitle] = useState('100% Scheme of Work & WAEC Syllabus Delivery');
  const [strengths, setStrengths] = useState('');
  const [developmentPlan, setDevelopmentPlan] = useState('');
  const [meritRec, setMeritRec] = useState<HrPerformanceReview['meritRecommendation']>('STANDARD_RETENTION');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!staffId && personnel.length > 0) {
      setStaffId(personnel[0].staffId);
    }
  }, [personnel, staffId]);

  const handleSubmitAppraisal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId) return;
    setIsSaving(true);
    try {
      const res = await appFetch('/api/hr/appraisals', {
        method: 'POST',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({
          staffId,
          reviewCycle,
          pedagogicalOrOperationalScore: Number(pedagogyScore),
          punctualityAndAttendanceScore: Number(attendanceScore),
          safeguardingAndComplianceScore: Number(safeguardingScore),
          pdHoursCompleted: Number(pdHours),
          pdHoursTarget: Number(pdTarget),
          milestones: milestoneTitle.trim()
            ? [
                {
                  id: `MS-${Date.now().toString().slice(-4)}`,
                  title: milestoneTitle.trim(),
                  targetDate: new Date().toISOString().split('T')[0],
                  progressPct: 100,
                  status: 'ON_TRACK',
                },
              ]
            : [],
          strengths: strengths.trim(),
          developmentPlan: developmentPlan.trim(),
          meritRecommendation: meritRec,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save appraisal.');
      setStrengths('');
      setDevelopmentPlan('');
      onNotify('success', `Saved performance appraisal for ${data.appraisal.staffName}.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRatify = async (appraisal: HrPerformanceReview) => {
    try {
      const res = await appFetch(`/api/hr/appraisals/${encodeURIComponent(appraisal.id)}`, {
        method: 'PUT',
        headers: buildHrHeaders(currentUser),
        body: JSON.stringify({ status: 'RATIFIED' }),
      });
      if (!res.ok) throw new Error('Ratification failed.');
      onNotify('success', `Ratified appraisal for ${appraisal.staffName}.`);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err.message);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <form onSubmit={handleSubmitAppraisal} className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Award className="w-4 h-4 text-slate-700" />
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              Record Academic Milestone Review &amp; Professional Development Evaluation
            </h4>
            <p className="text-[11px] text-slate-500">
              Scores link classroom accountability, punctuality, safeguarding compliance, and PD hours
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Staff Member</label>
            <select
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
            >
              {personnel.map((p) => (
                <option key={p.staffId} value={p.staffId}>
                  {p.fullName} ({p.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Review Cycle</label>
            <input
              type="text"
              value={reviewCycle}
              onChange={(e) => setReviewCycle(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              PD Hours Completed / Target
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={pdHours}
                onChange={(e) => setPdHours(Number(e.target.value || 0))}
                className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
              />
              <input
                type="number"
                value={pdTarget}
                onChange={(e) => setPdTarget(Number(e.target.value || 20))}
                className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">Merit Outcome</label>
            <select
              value={meritRec}
              onChange={(e) => setMeritRec(e.target.value as any)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-semibold"
            >
              <option value="STANDARD_RETENTION">Standard Retention</option>
              <option value="MERIT_INCREMENT">Merit Pay Increment</option>
              <option value="PROMOTION_ELIGIBLE">Promotion Eligible</option>
              <option value="PERFORMANCE_SUPPORT_PLAN">Performance Support Plan</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              Pedagogy / Operational Quality (1–5)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              step={0.1}
              value={pedagogyScore}
              onChange={(e) => setPedagogyScore(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              Punctuality &amp; Attendance (1–5)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              step={0.1}
              value={attendanceScore}
              onChange={(e) => setAttendanceScore(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-slate-600 mb-1">
              Safeguarding &amp; Policy Compliance (1–5)
            </label>
            <input
              type="number"
              min={1}
              max={5}
              step={0.1}
              value={safeguardingScore}
              onChange={(e) => setSafeguardingScore(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            placeholder="Key Academic Milestone / Target..."
            value={milestoneTitle}
            onChange={(e) => setMilestoneTitle(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-md"
          />
          <input
            type="text"
            placeholder="Observed Strengths..."
            value={strengths}
            onChange={(e) => setStrengths(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Development Plan / Next Milestone..."
              value={developmentPlan}
              onChange={(e) => setDevelopmentPlan(e.target.value)}
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              disabled={isSaving}
              className="px-3.5 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Review</span>
            </button>
          </div>
        </div>
      </form>

      {/* Recorded Appraisals Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900">
            Staff Performance Evaluations &amp; Academic Milestone Ledger
          </h4>
          <span className="font-mono text-[11px] text-slate-500">{appraisals.length} Evaluation(s)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Staff Member</th>
                <th className="py-2.5 px-3">Cycle &amp; Reviewer</th>
                <th className="py-2.5 px-3">Vector Ratings</th>
                <th className="py-2.5 px-3">PD Hours &amp; Milestones</th>
                <th className="py-2.5 px-3">Merit &amp; Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appraisals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No appraisals recorded yet. Submit a staff performance review above.
                  </td>
                </tr>
              ) : (
                appraisals.map((apr) => (
                  <tr key={apr.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{apr.staffName}</div>
                      <div className="text-[10.5px] font-mono text-slate-500">
                        {apr.staffId} · {apr.department}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{apr.reviewCycle}</div>
                      <div className="text-[10.5px] text-slate-500">
                        By {apr.reviewerName} · {apr.reviewDate}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      <div className="font-bold text-slate-900 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>{apr.overallRating.toFixed(2)} / 5.00</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Ped {apr.pedagogicalOrOperationalScore} · Att {apr.punctualityAndAttendanceScore} · SG{' '}
                        {apr.safeguardingAndComplianceScore}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-mono text-slate-800">
                        {apr.pdHoursCompleted} / {apr.pdHoursTarget} PD hrs
                      </div>
                      {apr.milestones?.[0] && (
                        <div className="text-[10.5px] text-slate-500 truncate max-w-[220px]">
                          {apr.milestones[0].title}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">
                        {apr.meritRecommendation.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">{apr.status}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {apr.status !== 'RATIFIED' ? (
                        <button
                          type="button"
                          onClick={() => handleRatify(apr)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap"
                        >
                          Ratify
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Ratified</span>
                        </span>
                      )}
                    </td>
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
