import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  Heart,
  Utensils,
  Store,
  Home,
  CheckCircle,
  AlertTriangle,
  Clock,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

export const StudentSupportModule: React.FC = () => {
  const { currentUser, addAuditLog } = useSchool();
  const [activeTab, setActiveTab] = useState<'boarding' | 'health' | 'catering' | 'tuckshop'>('boarding');

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 rounded border border-rose-200">
              Operations & Student Support
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-amber-700 font-semibold">
              Lead Position Vacant (Overseen by Executive Director Oluwaseun Bamidele)
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Student Support, Health Services & Auxiliary Operations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Boarding welfare, sick bay health response, catering hygiene standards, and tuckshop inventory control.
          </p>
        </div>
      </div>

      {/* KPI Cards for Support Services */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-400 uppercase font-bold text-[10px] block">Sick Bay Response Time</span>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">4.2 mins</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Target: &lt; 10 minutes</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-400 uppercase font-bold text-[10px] block">Kitchen Inspection Score</span>
          <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">98.5%</div>
          <span className="text-[10px] text-emerald-700 font-semibold">Target: ≥ 95% compliance</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-400 uppercase font-bold text-[10px] block">Meal Service Punctuality</span>
          <div className="text-xl font-bold text-blue-700 mt-1 tabular-nums">99.2%</div>
          <span className="text-[10px] text-blue-700 font-semibold">Target: ≥ 98% on-time</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-slate-400 uppercase font-bold text-[10px] block">Boarding Satisfaction</span>
          <div className="text-xl font-bold text-purple-700 mt-1 tabular-nums">94%</div>
          <span className="text-[10px] text-purple-700 font-semibold">Target: ≥ 90% score</span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 flex items-center gap-1 text-xs">
        {[
          { id: 'boarding', label: 'Boarding Welfare & Residential Inspection', icon: Home },
          { id: 'health', label: 'Health & Sick Bay Emergency Logs', icon: Heart },
          { id: 'catering', label: 'Catering Services & Meal Punctuality', icon: Utensils },
          { id: 'tuckshop', label: 'Tuckshop Inventory & Sales', icon: Store },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeTab === t.id
                  ? 'bg-slate-900 text-white font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      {activeTab === 'boarding' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Boarding Welfare & Accommodation Inspection Logs
              </h3>
              <p className="text-xs text-slate-500">
                Supervised by House Parents & Resident Boarding Masters
              </p>
            </div>
            <span className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded border border-emerald-200">
              100% Dormitory Safeguarding Audited
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="font-bold text-slate-900 block text-sm">Boys Residential Hall Alpha</span>
              <div className="text-slate-600">Resident Boarders: <strong>84 Students</strong> (Years 7–12)</div>
              <div className="text-slate-600">House Masters: <strong>Moses Monday</strong> & <strong>Oyelabi Peter Olawale</strong></div>
              <div className="text-slate-600">Supervising HOD: <strong>Sheidu Okehi Mohammed</strong></div>
              <div className="text-slate-600">Inspection Status: <strong>Passed (100% compliance)</strong></div>
              <div className="p-2 rounded bg-white border border-slate-200 text-slate-700">
                Tidy dorm rooms, emergency fire exits clear, evening prep study supervised on schedule.
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <span className="font-bold text-slate-900 block text-sm">Girls Residential Hall Beta</span>
              <div className="text-slate-600">Resident Boarders: <strong>96 Students</strong> (Years 7–12)</div>
              <div className="text-slate-600">Boarding Housemistress: <strong>Medulu Deborah Oluwaseyi</strong></div>
              <div className="text-slate-600">Resident Matrons: <strong>Omotola Kehinde</strong> & <strong>Adeoye Dotun</strong></div>
              <div className="text-slate-600">Inspection Status: <strong>Passed (98% compliance)</strong></div>
              <div className="p-2 rounded bg-white border border-slate-200 text-slate-700">
                Water supply auxiliary bowser verified; sanitary reserves stocked; prep rooms audited.
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'health' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Sick Bay Health Incident & Vital Signs Log
              </h3>
              <p className="text-xs text-slate-500">
                Staffed by 3 Registered Nurses: <strong>Yusuf Blessing Adomu</strong>, <strong>James Esther Ifeoluwa</strong>, <strong>Suleiman Queen Esther</strong>
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700">
              Average Emergency Dwell Time: 4.2 mins
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">Master Solomon Olukaye Korede (Year 2 Boarder)</div>
                <div className="text-slate-500 text-[11px]">Routine vital signs check & mild nasal decongestion · Nurse James Esther on duty · Parents notified</div>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Discharged to Class
              </span>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900">Miss Nathaniel Agnes Similoluwa (Year 12 Boarder)</div>
                <div className="text-slate-500 text-[11px]">Mild headache during evening prep · Paracetamol administered with resting observation · Senior Nurse Yusuf Blessing</div>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                Resolved
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'catering' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Catering Services Management & Dietary Compliance
            </h3>
            <p className="text-xs text-slate-500">
              Headed by <strong>Rebecca Sunday</strong> with 7 kitchen staff (Susan Moses, Ibileye Ife, Samuel Mary, Roseline Otitoju, Audu Falilat, Deborah Ayo, Driver Shittu Abiodun). Target: Kitchen score ≥ 95%.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800 block">Morning Breakfast (Boarders)</span>
              <span className="text-slate-500 mt-1 block">Oatmeal, boiled eggs, wholewheat toast</span>
              <span className="text-emerald-700 font-semibold text-[11px] mt-2 block">Punctuality: 06:45 AM (100% on time)</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800 block">School Lunch (All Students)</span>
              <span className="text-slate-500 mt-1 block">Jollof rice with grilled chicken, vegetable salad</span>
              <span className="text-emerald-700 font-semibold text-[11px] mt-2 block">Punctuality: 12:30 PM (100% on time)</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-800 block">Boarders Dinner</span>
              <span className="text-slate-500 mt-1 block">Pounded yam with egusi soup, fish and fruit</span>
              <span className="text-emerald-700 font-semibold text-[11px] mt-2 block">Punctuality: 06:30 PM (100% on time)</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tuckshop' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tuckshop Operations & Inventory Reconciliation
              </h3>
              <p className="text-xs text-slate-500">
                Sales reports, hygiene checks, and cash/smart-card reconciliation
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-700">
              Monthly Sales Surplus: +₦380,000
            </span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            All tuckshop food items are sourced from certified NAFDAC-registered suppliers. Smart-tag cashless cards are 100% active, preventing cash mishandling and ensuring parents receive automated daily spending SMS digests.
          </p>
        </div>
      )}
    </div>
  );
};
