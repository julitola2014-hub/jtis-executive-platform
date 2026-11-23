import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import { DepartmentName } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { Award, Plus, X, Search, Mail } from 'lucide-react';

export const AchievementsModule: React.FC = () => {
  const { achievements, addAchievement, departments, currentUser } = useSchool();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<any>('Competition');
  const [department, setDepartment] = useState<DepartmentName>('Science Department');
  const [recipientName, setRecipientName] = useState('');
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    addAchievement({
      title,
      category,
      department,
      date: new Date().toISOString().split('T')[0],
      submittedBy: `${currentUser.name} (${currentUser.role})`,
      recipientName,
      description,
      evidence: evidence || 'Official School Certificate / Trophy Registry',
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'School Achievement',
      subject: `Achievement: ${title} (${category})`,
      name: `${currentUser.name} (${currentUser.role})`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: `School achievement recorded for ${department}.\n\n• Recipient / Honoree: ${recipientName || 'Julitola International Schools'}\n• Category: ${category}\n• Description: ${description}\n• Verifiable Evidence: ${evidence || 'Official certificate registered'}`,
      details: {
        'Achievement Title': title,
        'Academic Department': department,
        'Category': category,
        'Recipient': recipientName || 'Institution / Cohort',
        'Verification Reference': evidence || 'Official register',
      },
    });

    setTitle('');
    setRecipientName('');
    setDescription('');
    setEvidence('');
    setIsModalOpen(false);
  };

  const filtered = achievements.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.department.toLowerCase().includes(search.toLowerCase()) ||
      (a.recipientName && a.recipientName.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6 text-left">
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            School Achievements & Honors Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Academic, student, staff, and institutional excellence across {SCHOOL_INFO.name}
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Record Achievement</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ach) => (
          <div
            key={ach.id}
            className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {ach.category} · {ach.department} · {ach.date}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  {ach.title}
                </h3>
                {ach.recipientName && (
                  <div className="text-xs font-semibold text-emerald-800 mt-1">
                    Honoree: {ach.recipientName}
                  </div>
                )}
              </div>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <Award className="w-5 h-5" />
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              {ach.description}
            </p>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Evidence: <strong className="text-slate-700">{ach.evidence}</strong></span>
              <span>By: {ach.submittedBy}</span>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900">Record School Achievement</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs text-left">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Achievement Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 1st Place in Lagos State Mathematics Olympiad"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Student">Student</option>
                    <option value="Staff">Staff</option>
                    <option value="Department">Department</option>
                    <option value="Competition">Competition</option>
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="School-wide">School-wide</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Department</label>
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
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Recipient / Team Name</label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Master Chinedu Okeke & Year 11 Robotics Team"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed description of the achievement, competition scope, scores..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Evidence / Certificate / Reference</label>
                <input
                  type="text"
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="e.g. Certificate #CERT-2026-081 or trophy in display cabinet"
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
                  Save Achievement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
