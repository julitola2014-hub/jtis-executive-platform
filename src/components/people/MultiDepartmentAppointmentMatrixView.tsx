import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffMember, TeacherAppointment } from '../../types';
import {
  Layers,
  Search,
  Building,
  GraduationCap,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Filter,
  Eye,
  FileCheck,
  Award,
} from 'lucide-react';

export const MultiDepartmentAppointmentMatrixView: React.FC<{
  onSelectTeacherForObservation?: (teacher: StaffMember, appointment: TeacherAppointment) => void;
}> = ({ onSelectTeacherForObservation }) => {
  const { staff, departments, currentUser, isHOD } = useSchool();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('All');
  const [selectedClassificationFilter, setSelectedClassificationFilter] = useState('All');

  // Flattened appointment records with staff context
  const appointmentRows = useMemo(() => {
    const rows: {
      staff: StaffMember;
      appointment: TeacherAppointment;
      isMultiDept: boolean;
      totalAppointments: number;
    }[] = [];

    staff
      .filter((s) => s.status !== 'LEFT')
      .forEach((member) => {
        const appts = member.appointments && member.appointments.length > 0
          ? member.appointments
          : [
              {
                subject: member.position || 'General Academic Instruction',
                section: (member.department === 'Primary School' ? 'Primary' : 'Secondary') as 'Primary' | 'Secondary',
                governingDepartment: member.department,
                classification: member.classification || 'Permanent Full-Time',
                isAttendanceExempt: member.isAttendanceExempt,
              },
            ];

        appts.forEach((appt) => {
          rows.push({
            staff: member,
            appointment: appt,
            isMultiDept: appts.length > 1,
            totalAppointments: appts.length,
          });
        });
      });

    return rows;
  }, [staff]);

  const filteredRows = useMemo(() => {
    return appointmentRows.filter((row) => {
      const matchSearch =
        row.staff.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.staff.staffId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.appointment.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.appointment.governingDepartment.toLowerCase().includes(searchQuery.toLowerCase());

      const matchDept =
        selectedDeptFilter === 'All' ||
        row.appointment.governingDepartment === selectedDeptFilter ||
        row.staff.department === selectedDeptFilter;

      const matchClassification =
        selectedClassificationFilter === 'All' ||
        (row.appointment.classification || row.staff.classification) === selectedClassificationFilter;

      return matchSearch && matchDept && matchClassification;
    });
  }, [appointmentRows, searchQuery, selectedDeptFilter, selectedClassificationFilter]);

  // Science Department Scoped Count (Sheidu Okehi Mohammed's purview)
  const scienceCount = appointmentRows.filter(
    (r) => r.appointment.governingDepartment.toLowerCase().includes('science')
  ).length;

  return (
    <div className="space-y-6 text-left">
      {/* Overview Metric Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Allocated Appointments
            </span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {appointmentRows.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Across <strong>{staff.filter((s) => s.status !== 'LEFT').length}</strong> active educators
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              HOD Science Register
            </span>
            <Building className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {scienceCount}
          </div>
          <div className="text-[11px] text-blue-600 mt-1 font-medium">
            Sheidu Okehi Mohammed's Queue
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Multi-Dept Educators
            </span>
            <GraduationCap className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-700 mt-1 tabular-nums">
            {new Set(appointmentRows.filter((r) => r.isMultiDept).map((r) => r.staff.id)).size}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Teaching across 2+ departments
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Avg KPI Floor
            </span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            85.0%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Standard institutional benchmark
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teacher, subject, or governing department..."
            className="text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none w-full"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
          >
            <option value="All">All Governing Departments</option>
            <option value="Science Department">Science Department (Sheidu Okehi Mohammed)</option>
            <option value="Business Studies">Business Studies (Olumorin Folashade)</option>
            <option value="Humanities Department">Humanities Department (Akinola Peculiar)</option>
            <option value="Entrepreneurship & Tech">Entrepreneurship & Tech (Durowaiye Shola)</option>
            <option value="Primary School">Primary Block (Aiyejugbagbe Grace)</option>
          </select>

          <select
            value={selectedClassificationFilter}
            onChange={(e) => setSelectedClassificationFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none font-medium"
          >
            <option value="All">All Classifications</option>
            <option value="Permanent Full-Time">Permanent Full-Time</option>
            <option value="Temporary Contract">Temporary Contract</option>
            <option value="Probationary">Probationary</option>
            <option value="Bank/Relief Staff">Bank/Relief Staff</option>
          </select>
        </div>
      </div>

      {/* Appointment Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong>{filteredRows.length}</strong> of <strong>{appointmentRows.length}</strong> academic appointments
          </span>
          <span className="text-[11px] text-indigo-600 font-semibold">
            Double-Loop Classroom Observation Ready
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 font-semibold">Staff ID & Teacher</th>
                <th className="py-3 px-4 font-semibold">Teaching Subject</th>
                <th className="py-3 px-4 font-semibold">Governing Department (HOD)</th>
                <th className="py-3 px-4 font-semibold">Phase / Section</th>
                <th className="py-3 px-4 font-semibold">Classification</th>
                <th className="py-3 px-4 font-semibold text-center">Base KPI Floor</th>
                <th className="py-3 px-4 font-semibold text-right">Observation Clearance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    No appointments match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const isScience = row.appointment.governingDepartment.toLowerCase().includes('science');
                  const classification = row.appointment.classification || row.staff.classification || 'Permanent Full-Time';
                  const kpiFloor = row.staff.baseTermlyKpiComplianceFloor || row.staff.kpiComplianceFloor || 85;

                  return (
                    <tr
                      key={`${row.staff.id}-${row.appointment.subject}-${idx}`}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isScience ? 'bg-blue-50/20' : ''
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="font-semibold text-slate-900">{row.staff.fullName}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {row.staff.staffId} · {row.staff.qualificationLevel || 'B.Sc / B.Ed'}
                            </div>
                          </div>
                          {row.isMultiDept && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              Cross-Dept ({row.totalAppointments})
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-slate-800">
                        {row.appointment.subject}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Building className={`w-3.5 h-3.5 ${isScience ? 'text-blue-600' : 'text-slate-400'}`} />
                          <span className={`font-medium ${isScience ? 'text-blue-900 font-bold' : 'text-slate-700'}`}>
                            {row.appointment.governingDepartment}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {row.appointment.section}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            classification === 'Permanent Full-Time'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : classification === 'Probationary'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : classification === 'Bank/Relief Staff'
                              ? 'bg-purple-50 text-purple-800 border border-purple-200'
                              : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {classification}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-center">
                        <span className="font-mono font-bold text-xs text-indigo-700">
                          {kpiFloor}%
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          Target {((kpiFloor / 100) * 5.0).toFixed(2)}★
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Observance Active</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
