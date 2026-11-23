import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { DepartmentName, Priority } from '../../types';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { X, AlertTriangle, Mail } from 'lucide-react';

interface CreateIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateIssueModal: React.FC<CreateIssueModalProps> = ({ isOpen, onClose }) => {
  const { createIssue, departments, currentUser } = useSchool();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<any>('Infrastructure');
  const [department, setDepartment] = useState<DepartmentName>('Primary School');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [assignedTo, setAssignedTo] = useState('Mr. Shola Samuel Durowaiye');
  const [assignedToDepartment, setAssignedToDepartment] = useState<DepartmentName>('Transport & Fleet Logistics');
  const [dueDate, setDueDate] = useState('2026-10-06');
  const [costEstimate, setCostEstimate] = useState('');
  const [requiresChairman, setRequiresChairman] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    createIssue({
      title,
      description,
      category,
      department,
      reportedBy: `${currentUser.name} (${currentUser.role})`,
      reportedByRole: currentUser.role,
      assignedTo,
      assignedToDepartment,
      priority,
      dateReported: new Date().toISOString().split('T')[0],
      dueDate,
      status: 'New',
      costEstimate: costEstimate ? parseFloat(costEstimate) : undefined,
      requiresChairmanAttention: requiresChairman || priority === 'CRITICAL',
      requiresDirectorAttention: true,
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'Operational Issue',
      subject: `[${priority}] ${title} (${department})`,
      name: `${currentUser.name} (${currentUser.role})`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: description,
      priority,
      details: {
        'Category': category,
        'Affected Department': department,
        'Assigned Officer': `${assignedTo} (${assignedToDepartment})`,
        'Resolution Deadline': dueDate,
        'Estimated Cost': costEstimate ? `₦${parseFloat(costEstimate).toLocaleString()}` : 'None',
        'Executive Attention': requiresChairman || priority === 'CRITICAL' ? 'Chairman & Director Escalation' : 'Standard Routine',
      },
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Log Operational Issue
              </h2>
              <p className="text-xs text-slate-500">
                Create an accountable trackable issue ticket
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-left">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Issue Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science Laboratory Centrifuge Voltage Trip"
              className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:border-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
              >
                <option value="Transportation (mechanical)">Transportation (mechanical)</option>
                <option value="Fleet & Transport">Fleet & Transport</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Academic">Academic</option>
                <option value="Discipline">Discipline</option>
                <option value="Safety & Security">Safety & Security</option>
                <option value="Finance">Finance</option>
                <option value="ICT & Systems">ICT & Systems</option>
                <option value="Parent Complaint">Parent Complaint</option>
                <option value="Staff Welfare">Staff Welfare</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
              >
                {departments.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Priority Level
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none font-medium"
              >
                <option value="CRITICAL">CRITICAL (Direct Board Attention)</option>
                <option value="HIGH">HIGH (Urgent)</option>
                <option value="MEDIUM">MEDIUM (Standard)</option>
                <option value="LOW">LOW (Routine)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
              >
              </input>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Assigned Officer
              </label>
              <input
                type="text"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                placeholder="e.g. Mr. Shola Samuel Durowaiye"
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Cost Estimate (₦ Optional)
              </label>
              <input
                type="number"
                value={costEstimate}
                onChange={(e) => setCostEstimate(e.target.value)}
                placeholder="e.g. 250000"
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Detailed Description & Current Impact *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State what occurred, equipment involved, affected classrooms or pupils, and immediate provisional actions taken..."
              className="w-full text-xs p-3 rounded-lg border border-slate-200 bg-white text-slate-900 outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-rose-50/50 rounded-lg border border-rose-200">
            <input
              type="checkbox"
              id="reqChairman"
              checked={requiresChairman}
              onChange={(e) => setRequiresChairman(e.target.checked)}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <label htmlFor="reqChairman" className="text-xs text-rose-900 font-medium cursor-pointer">
              Flag for Senior Board & Chairman Attention (Critical or high capital implication)
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              Log Issue & Assign
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
