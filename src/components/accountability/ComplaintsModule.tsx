import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { PriorityBadge, StatusBadge } from '../common/PriorityBadge';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { isExecutiveDeleteAuthorized } from '../../utils/authVisibility';
import {
  MessageSquareWarning,
  Plus,
  X,
  Search,
  CheckCircle,
  Phone,
  Mail,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const ComplaintsModule: React.FC = () => {
  const {
    complaints,
    addComplaint,
    deleteComplaint,
    purgeMockupComplaints,
    isMockupComplaintsPurgedState,
    departments,
    currentUser,
  } = useSchool();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Purge Modal States
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [purgeMode, setPurgeMode] = useState<'mock-only' | 'clear-all'>('mock-only');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeMessage, setPurgeMessage] = useState<string | null>(null);

  // Individual Delete confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<any>('Parent');
  const [submittedBy, setSubmittedBy] = useState('');
  const [complainantContact, setComplainantContact] = useState('');
  const [department, setDepartment] = useState<any>('Administration');
  const [assignedPerson, setAssignedPerson] = useState('Mr. Ibrahim Garba (Admin Manager)');
  const [priority, setPriority] = useState<any>('MEDIUM');
  const [description, setDescription] = useState('');

  const handlePurge = async () => {
    setIsPurging(true);
    setPurgeMessage(null);
    try {
      const res = await purgeMockupComplaints(purgeMode === 'clear-all');
      setPurgeMessage(res.message);
      setTimeout(() => {
        setIsPurgeModalOpen(false);
        setPurgeMessage(null);
      }, 1500);
    } catch (e: any) {
      setPurgeMessage(e.message || 'Error purging complaints');
    } finally {
      setIsPurging(false);
    }
  };

  const handleDeleteSingle = async (id: string) => {
    await deleteComplaint(id);
    setDeletingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    addComplaint({
      title,
      category,
      submittedBy,
      complainantContact,
      date: new Date().toISOString().split('T')[0],
      department,
      assignedPerson,
      priority,
      description,
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'Parent Complaint',
      subject: `[${priority}] Complaint: ${title} (${category})`,
      name: submittedBy || 'Complainant',
      email: complainantContact.includes('@') ? complainantContact : 'julitola2014@gmail.com',
      message: description,
      priority,
      details: {
        'Complainant Name': submittedBy,
        'Complainant Phone/Email': complainantContact,
        'Complaint Classification': category,
        'Department Assigned': department,
        'Investigating Officer': assignedPerson,
      },
    });

    setTitle('');
    setSubmittedBy('');
    setComplainantContact('');
    setDescription('');
    setIsModalOpen(false);
  };

  const q = (search || '').toLowerCase();
  const filtered = complaints.filter((c) => {
    const matchSearch =
      (c.title || '').toLowerCase().includes(q) ||
      (c.code || '').toLowerCase().includes(q) ||
      (c.submittedBy || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q);
    const matchCategory = categoryFilter === 'All' || c.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Complaints & Grievance Registry
            </h1>
            <span className="px-2 py-0.5 text-xs font-bold text-slate-700 bg-slate-100 rounded-full tabular-nums">
              {filtered.length} of {complaints.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tracking parent, student, and staff feedback with logged actions and verifiable resolutions
          </p>

          {isMockupComplaintsPurgedState && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pure Production Mode: Mockup complaints purged. Tracking authentic records only.</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Purge Mockup Complaints Button */}
          <button
            onClick={() => setIsPurgeModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shadow-2xs cursor-pointer"
            title="Permanently remove demo/mockup complaints"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>Purge Mockup Complaints</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Complaint</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, title, complainant, description..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 outline-none focus:border-slate-400"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 outline-none font-medium w-full sm:w-auto"
        >
          <option value="All">All Categories</option>
          <option value="Parent">Parent</option>
          <option value="Fleet & Bus Delay">Fleet & Bus Delay</option>
          <option value="Student">Student</option>
          <option value="Staff">Staff</option>
          <option value="Academic">Academic</option>
          <option value="Administrative">Administrative</option>
          <option value="Infrastructure">Infrastructure</option>
          <option value="Discipline">Discipline</option>
        </select>
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200/90 p-12 text-center shadow-2xs">
            <MessageSquareWarning className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">No Complaints Found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {complaints.length === 0
                ? 'The registry is completely empty (pure production slate). New complaints will appear here.'
                : 'No complaints match the current filter criteria.'}
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Log New Complaint</span>
            </button>
          </div>
        ) : (
          filtered.map((comp) => (
            <div
              key={comp.id}
              className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-3 relative group"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {comp.code}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    {comp.category} Complaint
                  </span>
                  <span className="text-slate-300">·</span>
                  <PriorityBadge priority={comp.priority} />
                  <span className="text-xs text-slate-500">{comp.date}</span>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <StatusBadge status={comp.status} />

                  {/* Individual Delete Action - Restricted strictly to ED, Chairman, Proprietress */}
                  {isExecutiveDeleteAuthorized(currentUser.role, currentUser.id) && (
                    deletingId === comp.id ? (
                      <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                        <span className="text-[10px] font-bold text-rose-700 pl-1">Delete?</span>
                        <button
                          onClick={() => handleDeleteSingle(comp.id)}
                          className="px-2 py-0.5 text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setDeletingId(null)}
                          className="px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(comp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Permanently delete this complaint (Executive Authority only)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )
                  )}
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900">{comp.title}</h3>

              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/80">
                {comp.description}
              </p>

              {comp.actionTaken && (
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-xs">
                  <span className="font-bold text-blue-900 block text-[10px] uppercase">Action Taken:</span>
                  <p className="text-blue-950 mt-0.5">{comp.actionTaken}</p>
                </div>
              )}

              {comp.resolution && (
                <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-900 block text-[10px] uppercase">Resolution Notes:</span>
                  <p className="text-emerald-950 mt-0.5">{comp.resolution}</p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
                <div>
                  <span>Complainant: <strong>{comp.submittedBy}</strong></span>
                  {comp.complainantContact && (
                    <span className="ml-2 font-mono">({comp.complainantContact})</span>
                  )}
                </div>
                <div>Assigned: <strong>{comp.assignedPerson}</strong> ({comp.department})</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Purge Confirmation Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Purge Complaints Registry
                  </h3>
                  <p className="text-xs text-slate-500">
                    Clean up demo complaints for pure production monitoring
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPurgeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <label
                onClick={() => setPurgeMode('mock-only')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'mock-only'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeModeComplaints"
                  checked={purgeMode === 'mock-only'}
                  onChange={() => setPurgeMode('mock-only')}
                  className="mt-0.5 text-indigo-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Purge Demo / Mockup Complaints Only (Recommended)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Deletes initial demonstration grievances. Any authentic complaints entered by parents or staff will be strictly preserved.
                  </span>
                </div>
              </label>

              <label
                onClick={() => setPurgeMode('clear-all')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  purgeMode === 'clear-all'
                    ? 'border-rose-600 bg-rose-50/50 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="purgeModeComplaints"
                  checked={purgeMode === 'clear-all'}
                  onChange={() => setPurgeMode('clear-all')}
                  className="mt-0.5 text-rose-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-rose-900 block">
                    100% Clean Slate (Delete All Complaints)
                  </span>
                  <span className="text-slate-500 block mt-0.5">
                    Removes all current records and resets the complaints registry to 0 items.
                  </span>
                </div>
              </label>
            </div>

            {purgeMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{purgeMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                disabled={isPurging}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePurge}
                disabled={isPurging}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isPurging ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Purging...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm & Purge</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Complaint Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900">Log Complaint</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs text-left">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Complaint Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. School Bus Route 4 Air Conditioning Defect"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  >
                    <option value="Parent">Parent</option>
                    <option value="Fleet & Bus Delay">Fleet & Bus Delay</option>
                    <option value="Student">Student</option>
                    <option value="Staff">Staff</option>
                    <option value="Academic">Academic</option>
                    <option value="Administrative">Administrative</option>
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="Discipline">Discipline</option>
                    <option value="Communication">Communication</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Complainant Name *</label>
                  <input
                    type="text"
                    required
                    value={submittedBy}
                    onChange={(e) => setSubmittedBy(e.target.value)}
                    placeholder="e.g. Barrister (Mrs.) Ngozi Okeke"
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone / Contact</label>
                  <input
                    type="text"
                    value={complainantContact}
                    onChange={(e) => setComplainantContact(e.target.value)}
                    placeholder="e.g. +234 803 445 6789"
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Officer</label>
                <input
                  type="text"
                  value={assignedPerson}
                  onChange={(e) => setAssignedPerson(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Complaint Details *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detail the issue reported, date of occurrence, expectations..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Register Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
