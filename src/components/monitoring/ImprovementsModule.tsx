import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentName } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { TrendingUp, Plus, X, CheckCircle, Search, Mail } from 'lucide-react';

export const ImprovementsModule: React.FC = () => {
  const { improvements, addImprovement, departments, currentUser } = useSchool();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('Science Department');
  const [before, setBefore] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [after, setAfter] = useState('');
  const [evidence, setEvidence] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !before.trim() || !actionTaken.trim() || !after.trim()) return;

    addImprovement({
      title,
      department,
      date: new Date().toISOString().split('T')[0],
      before,
      actionTaken,
      after,
      evidence: evidence || 'Direct administrative inspection',
      submittedBy: `${currentUser.name} (${currentUser.role})`,
      status: 'Recorded',
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'Continuous Improvement',
      subject: `Kaizen / Operational Improvement: ${title} (${department})`,
      name: `${currentUser.name} (${currentUser.role})`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: `Daily operational Kaizen improvement recorded for ${department}.\n\n• Baseline / Before: ${before}\n• Intervention Taken: ${actionTaken}\n• Result / After: ${after}\n• Verifiable Evidence: ${evidence || 'Administrative inspection'}`,
      details: {
        'Improvement Area': title,
        'Department': department,
        'Baseline Situation': before,
        'Action Executed': actionTaken,
        'Resulting Outcome': after,
        'Verification Evidence': evidence || 'Direct inspection',
      },
    });

    setTitle('');
    setBefore('');
    setActionTaken('');
    setAfter('');
    setEvidence('');
    setIsModalOpen(false);
  };

  const filtered = improvements.filter(
    (imp) =>
      imp.title.toLowerCase().includes(search.toLowerCase()) ||
      imp.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Daily Operational Improvements & Kaizen Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tracking concrete before/after operational gains, cost savings, and process enhancements.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record Improvement</span>
        </button>
      </div>

      {/* Improvements List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((imp) => (
          <div
            key={imp.id}
            className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {imp.department} · {imp.date}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  {imp.title}
                </h3>
              </div>
              <span className="px-2 py-0.5 text-[10px] font-semibold text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
                {imp.status}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-rose-50/50 border border-rose-100 text-rose-950">
                <span className="font-bold block text-[10px] uppercase text-rose-800">Before:</span>
                <p className="mt-0.5 leading-relaxed">{imp.before}</p>
              </div>

              <div className="p-2.5 rounded-lg bg-blue-50/50 border border-blue-100 text-blue-950">
                <span className="font-bold block text-[10px] uppercase text-blue-800">Action Taken:</span>
                <p className="mt-0.5 leading-relaxed">{imp.actionTaken}</p>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50/50 border border-emerald-100 text-emerald-950">
                <span className="font-bold block text-[10px] uppercase text-emerald-800">Measurable Result:</span>
                <p className="mt-0.5 leading-relaxed font-medium">{imp.after}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Submitted by: <strong>{imp.submittedBy}</strong></span>
              {imp.verifiedBy && <span>Verified: <strong className="text-emerald-700">{imp.verifiedBy}</strong></span>}
            </div>
          </div>
        ))}
      </div>

      {/* Record Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900">Record Operational Improvement</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs text-left">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Improvement Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Laboratory Chemicals Inventory Digitalization"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Department *</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                >
                  {departments.map((d) => (
                    <option key={d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Before Situation *</label>
                <textarea
                  rows={2}
                  required
                  value={before}
                  onChange={(e) => setBefore(e.target.value)}
                  placeholder="Describe previous challenge, bottleneck, or delay..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Action Taken *</label>
                <textarea
                  rows={2}
                  required
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="Specific intervention, policy change, or engineering fix..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Measurable After Outcome *</label>
                <textarea
                  rows={2}
                  required
                  value={after}
                  onChange={(e) => setAfter(e.target.value)}
                  placeholder="Concrete measurable outcome (e.g. reduced from 14 mins to 3 mins)..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Evidence / Reference</label>
                <input
                  type="text"
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="e.g. Log sheet #LOG-2026-99 or registry book entry"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Save Improvement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
