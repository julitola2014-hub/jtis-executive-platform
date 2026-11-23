import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Crown,
  Building,
  School,
  Cog,
  BookOpen,
  Briefcase,
  Users,
  Shield,
  Heart,
  ChevronDown,
  Info,
  CheckCircle,
} from 'lucide-react';

export const SchoolOrganogram: React.FC = () => {
  const { currentUser, switchRole } = useSchool();
  const [selectedNode, setSelectedNode] = useState<string | null>('Director');

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 rounded border border-purple-200">
              Institutional Governance
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500">Certified by Julitola International Schools Governance Board</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Official School Organogram & Leadership Architecture
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Hierarchical chain of command, reporting lines, and functional advisory relationships.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700">
            <span className="w-3 h-0.5 bg-slate-800 inline-block" />
            <span>Direct Reporting Line</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700">
            <span className="w-3 h-0.5 border-t border-dashed border-slate-500 inline-block" />
            <span>Advisory Relationship</span>
          </span>
        </div>
      </div>

      {/* Organogram Chart Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 overflow-x-auto text-center space-y-8">
        {/* Tier 1: Chairman & Proprietress (Dual Sign-Off Apex) */}
        <div className="relative inline-flex flex-wrap items-center justify-center gap-4 mx-auto">
          {/* Chairman */}
          <div
            onClick={() => setSelectedNode('Chairman')}
            className={`cursor-pointer inline-flex items-center gap-3 px-5 py-3.5 rounded-xl border-2 transition-all ${
              selectedNode === 'Chairman'
                ? 'bg-purple-950 text-white border-purple-500 shadow-md ring-4 ring-purple-100'
                : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
            }`}
          >
            <Crown className="w-6 h-6 text-amber-400 shrink-0" />
            <div className="text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Chairman, Board of Governors
              </div>
              <div className="text-sm font-extrabold">Mr. Ajayi J. Bamidele</div>
              <div className="text-[10px] text-amber-200/80">Dual Sign-Off Authority</div>
            </div>
          </div>

          {/* Proprietress */}
          <div
            onClick={() => setSelectedNode('Proprietress')}
            className={`cursor-pointer inline-flex items-center gap-3 px-5 py-3.5 rounded-xl border-2 transition-all ${
              selectedNode === 'Proprietress'
                ? 'bg-amber-950 text-white border-amber-500 shadow-md ring-4 ring-amber-100'
                : 'bg-amber-900 text-white border-amber-800 hover:bg-amber-800'
            }`}
          >
            <Crown className="w-6 h-6 text-amber-300 shrink-0" />
            <div className="text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Proprietress & Co-Founder
              </div>
              <div className="text-sm font-extrabold">Mrs. Grace T. Bamidele</div>
              <div className="text-[10px] text-amber-200/80">Dual Sign-Off Authority</div>
            </div>
          </div>
        </div>

        {/* Vertical Connector */}
        <div className="w-0.5 h-8 bg-slate-300 mx-auto" />

        {/* Tier 2: Executive Director */}
        <div className="relative inline-block mx-auto">
          <div
            onClick={() => setSelectedNode('Director')}
            className={`cursor-pointer inline-flex items-center gap-3 px-6 py-3.5 rounded-xl border-2 transition-all ${
              selectedNode === 'Director'
                ? 'bg-emerald-900 text-white border-emerald-900 shadow-md ring-4 ring-emerald-50'
                : 'bg-emerald-900 text-white border-emerald-900 hover:bg-emerald-800'
            }`}
          >
            <Building className="w-6 h-6 text-emerald-300 shrink-0" />
            <div className="text-left">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Executive Director
              </div>
              <div className="text-sm font-extrabold">Oluwaseun Bamidele</div>
            </div>
          </div>

          {/* Director Advisory Nodes */}
          <div className="hidden lg:flex absolute left-full top-1/2 -translate-y-1/2 ml-8 items-center gap-4 text-xs text-left">
            <div className="w-8 border-t border-dashed border-slate-400" />
            <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-200 text-blue-900 shadow-2xs">
              <span className="font-bold block text-[10px] uppercase text-blue-700">Advisory</span>
              <span>Year Tutors & Pastoral</span>
            </div>
            <div className="p-2.5 bg-indigo-50 rounded-lg border border-indigo-200 text-indigo-900 shadow-2xs">
              <span className="font-bold block text-[10px] uppercase text-indigo-700">Publicity</span>
              <span>IT / Social Media Team</span>
            </div>
          </div>
        </div>

        {/* Vertical Connector to 3 Main Pillars */}
        <div className="w-0.5 h-8 bg-slate-300 mx-auto" />

        {/* Horizontal Distributor Line across 3 pillars */}
        <div className="relative max-w-4xl mx-auto">
          <div className="h-0.5 bg-slate-300 w-full" />
          <div className="flex justify-between w-full -mt-0.5">
            <div className="w-0.5 h-6 bg-slate-300" />
            <div className="w-0.5 h-6 bg-slate-300" />
            <div className="w-0.5 h-6 bg-slate-300" />
          </div>
        </div>

        {/* Tier 3: The 3 Main Operating Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto text-left">
          {/* Pillar 1: School Administrative Officer */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div
                onClick={() => setSelectedNode('AdminOfficer')}
                className="p-3 bg-blue-900 text-white rounded-lg cursor-pointer hover:bg-blue-800 transition-colors shadow-2xs"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block">
                  Pillar 1
                </span>
                <div className="text-xs font-bold leading-tight mt-0.5">
                  School Administrative Officer (incl. Finance/Bursar)
                </div>
                <div className="text-[11px] text-blue-100 font-semibold mt-1">
                  Ms. Damilola Sikirullahi
                </div>
              </div>

              {/* Subordinate Roles */}
              <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                <div className="p-2 bg-white rounded border border-slate-200/80 flex items-center justify-between">
                  <span>Security Coordinator</span>
                  <Shield className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Store Officer & Property Custodian
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Maintenance Coordinator
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Finance / Bursar Desk
                </div>
                <div className="p-2 bg-amber-50 rounded border border-amber-200 font-medium text-amber-900">
                  Fleet Ops & Data: <strong>Mr. Shola Durowaiye</strong>
                </div>
                <div className="p-2 bg-amber-50 rounded border border-amber-200 font-medium text-amber-900">
                  Fleet Coordinator: <strong>Mrs. Victoria Adeyemi</strong>
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Head of Drivers & Transport Crew
                </div>
              </div>
            </div>
          </div>

          {/* Pillar 2: Head of School (Academic & Students) */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div
                onClick={() => setSelectedNode('HOS')}
                className="p-3 bg-indigo-900 text-white rounded-lg cursor-pointer hover:bg-indigo-800 transition-colors shadow-2xs"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200 block">
                  Pillar 2
                </span>
                <div className="text-xs font-bold leading-tight mt-0.5">
                  Head of School (HOS)
                </div>
                <div className="text-[11px] text-indigo-100 font-semibold mt-1">
                  Adedayo Adewunmi
                </div>
              </div>

              {/* Subordinate Academic Roles */}
              <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                <div className="p-2 bg-white rounded border border-slate-200/80 text-purple-900 font-semibold flex items-center justify-between">
                  <span>Academic Lead (Vacant)</span>
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Guidance & Counseling Coordinator
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Exam & Record Coordinator
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  School Librarian
                </div>
                {/* 4 HODs + Entrepreneur */}
                <div className="p-2.5 bg-indigo-50/70 rounded-lg border border-indigo-200 space-y-1">
                  <span className="font-bold text-[10px] uppercase text-indigo-900 block">Heads of Department (Faculty Leads):</span>
                  <div className="text-[11px]">Primary: <strong>AIYEJUGBAGBE GRACE</strong></div>
                  <div className="text-[11px]">Science: <strong>SHEIDU OKEHI MOHAMMED</strong></div>
                  <div className="text-[11px]">Humanities: <strong>AKINOLA PECULIAR MARY</strong></div>
                  <div className="text-[11px]">Business: <strong>OLUMORIN FOLASHADE ESTHER</strong></div>
                  <div className="text-[11px]">Entrepreneur & Fleet Data: <strong>DUROWAIYE SHOLA SAMUEL</strong></div>
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Subject Teachers & Staff Welfare Coordinator
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Student Development: Activities & Clubs
                </div>
              </div>
            </div>
          </div>

          {/* Pillar 3: Operations & Support Lead */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between">
            <div>
              <div
                onClick={() => setSelectedNode('OpsLead')}
                className="p-3 bg-slate-800 text-white rounded-lg cursor-pointer hover:bg-slate-700 transition-colors shadow-2xs"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 block">
                  Pillar 3
                </span>
                <div className="text-xs font-bold leading-tight mt-0.5">
                  Operations & Support Lead
                </div>
                <div className="text-[11px] text-amber-300 font-semibold mt-1">
                  (Position Vacant - Overseen by Director)
                </div>
              </div>

              {/* Subordinate Non-Academic Support Services */}
              <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                <div className="p-2 bg-white rounded border border-slate-200/80 flex items-center justify-between">
                  <span>Health / Sick Bay Personnel</span>
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Tuckshop Operations & Inventory
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  Caterers & Food Service Staff
                </div>
                <div className="p-2 bg-white rounded border border-slate-200/80">
                  House Parents / Boarding Manager
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Institutional Core Values Banner from Organogram */}
        <div className="pt-6 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-extrabold uppercase tracking-widest text-slate-600">
            <span>EXCELLENCE</span>
            <span>·</span>
            <span>CHARACTER</span>
            <span>·</span>
            <span>PURPOSE</span>
            <span>·</span>
            <span>INTEGRITY</span>
            <span>·</span>
            <span>RESPECT</span>
            <span>·</span>
            <span>SERVICE</span>
          </div>
        </div>
      </div>
    </div>
  );
};
