import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { PriorityBadge } from '../common/PriorityBadge';
import { sendWeb3FormNotification } from '../../services/web3forms';
import { ShieldAlert, Plus, X, Search, Clock, MapPin, AlertCircle, Mail } from 'lucide-react';

export const IncidentsModule: React.FC = () => {
  const { incidents, addIncident, departments, currentUser } = useSchool();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('10:30 AM');
  const [location, setLocation] = useState('Senior Secondary Science Wing');
  const [peopleInvolved, setPeopleInvolved] = useState('');
  const [department, setDepartment] = useState<any>('Security & Safety');
  const [severity, setSeverity] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('LOW');
  const [description, setDescription] = useState('');
  const [immediateAction, setImmediateAction] = useState('');
  const [followUpAction, setFollowUpAction] = useState('');
  const [responsibleOfficer, setResponsibleOfficer] = useState('Capt. Daniel Briggs (CSO)');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    addIncident({
      title,
      date: new Date().toISOString().split('T')[0],
      time,
      location,
      peopleInvolved: peopleInvolved || 'Confidential Student Record',
      department,
      severity,
      description,
      immediateAction,
      followUpAction,
      responsibleOfficer,
      status: 'Remediated',
    });

    // Dispatch real-time email notification via Web3Forms API
    sendWeb3FormNotification({
      formType: 'Incident Log',
      subject: `[${severity}] Incident: ${title} (${location})`,
      name: `${currentUser.name} (${currentUser.role})`,
      email: currentUser.email || 'julitola2014@gmail.com',
      message: description,
      priority: severity,
      details: {
        'Location': location,
        'Time of Occurrence': time,
        'Individuals Involved': peopleInvolved || 'Documented internally',
        'Security / Safety Officer': responsibleOfficer,
        'Immediate Action Taken': immediateAction || 'Remediated on site',
        'Follow-up Preventative Action': followUpAction || 'Routine supervision',
      },
    });

    setTitle('');
    setDescription('');
    setImmediateAction('');
    setFollowUpAction('');
    setIsModalOpen(false);
  };

  const filtered = incidents.filter(
    (inc) =>
      inc.title.toLowerCase().includes(search.toLowerCase()) ||
      inc.code.toLowerCase().includes(search.toLowerCase()) ||
      inc.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left">
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Incident Management & Safeguarding Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tracking safety events, disciplinary incidents, and immediate remediation protocols
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-2xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Incident</span>
        </button>
      </div>

      <div className="space-y-4">
        {filtered.map((inc) => (
          <div
            key={inc.id}
            className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                  {inc.code}
                </span>
                <PriorityBadge priority={inc.severity} />
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {inc.date} at {inc.time}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {inc.location}
                </span>
              </div>

              <span className="px-2 py-0.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 rounded border border-emerald-200 self-start sm:self-auto">
                {inc.status}
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900">{inc.title}</h3>

            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/80">
              {inc.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-blue-50/50 rounded-lg border border-blue-100">
                <span className="font-bold text-blue-900 text-[10px] uppercase block">Immediate Action:</span>
                <p className="text-blue-950 mt-0.5">{inc.immediateAction}</p>
              </div>

              <div className="p-2.5 bg-purple-50/50 rounded-lg border border-purple-100">
                <span className="font-bold text-purple-900 text-[10px] uppercase block">Follow-up Action:</span>
                <p className="text-purple-950 mt-0.5">{inc.followUpAction}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Department: <strong>{inc.department}</strong></span>
              <span>Responsible Officer: <strong>{inc.responsibleOfficer}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-2xs animate-in fade-in duration-100">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900">Log Incident & Safeguarding Entry</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-3.5 text-xs text-left">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Incident Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Science Laboratory Chemical Spill or Bus Delay"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What occurred, sequence of events, personnel involved..."
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Immediate Action Taken</label>
                <input
                  type="text"
                  value={immediateAction}
                  onChange={(e) => setImmediateAction(e.target.value)}
                  placeholder="e.g. First aid administered, area isolated"
                  className="w-full p-2 rounded-lg border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Follow-up Action</label>
                <input
                  type="text"
                  value={followUpAction}
                  onChange={(e) => setFollowUpAction(e.target.value)}
                  placeholder="e.g. Parental notification, equipment overhaul"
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
                  Save Incident Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
