import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  ShieldCheck,
  Activity,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Save,
  Users,
  Calendar,
  Eye,
  Check,
  ChevronRight,
  Sparkles,
  FileText,
  UserCheck,
} from 'lucide-react';
import { StudentImmunizationRecord, HealthAppraisalRecord } from '../../types';

interface StudentRegistryItem {
  id: string;
  admissionNo: string;
  fullName: string;
  className: string;
  gender: string;
}

interface HealthAppraisalsTabProps {
  studentRegistry: StudentRegistryItem[];
}

export const HealthAppraisalsTab: React.FC<HealthAppraisalsTabProps> = ({
  studentRegistry,
}) => {
  const {
    studentImmunizations,
    healthAppraisals,
    currentUser,
    batchLogHealthAppraisals,
    updateStudentImmunization,
  } = useSchool();

  const [activeSubTab, setActiveSubTab] = useState<'immunizations' | 'batch_screening' | 'screening_history'>('immunizations');

  // Immunization state
  const [immunizationSearch, setImmunizationSearch] = useState('');
  const [selectedImmunizationClass, setSelectedImmunizationClass] = useState<string>('All');
  const [editingImmunization, setEditingImmunization] = useState<StudentImmunizationRecord | null>(null);

  // Batch Screening state
  const [selectedCohortClass, setSelectedCohortClass] = useState<string>('Year 8');
  const [batchData, setBatchData] = useState<
    Record<
      string,
      {
        heightCm: string;
        weightKg: string;
        visionLeft: string;
        visionRight: string;
        postureHearingRemarks: string;
      }
    >
  >({});
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [batchSuccessMessage, setBatchSuccessMessage] = useState<string | null>(null);

  const classList = [
    'Preschool',
    'Nursery 1',
    'Nursery 2',
    'Reception',
    'Year 1',
    'Year 2',
    'Year 3',
    'Year 4',
    'Year 5',
    'Year 6',
    'Year 7',
    'Year 8',
    'Year 9',
    'Year 10',
    'Year 11',
    'Year 12',
  ];

  // Students in selected cohort for batch screening
  const cohortStudents = useMemo(() => {
    return studentRegistry.filter(
      (s) => (s.className || '').toLowerCase() === (selectedCohortClass || '').toLowerCase()
    );
  }, [studentRegistry, selectedCohortClass]);

  // Handle batch input change
  const handleBatchInputChange = (studentId: string, field: string, val: string) => {
    setBatchData((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {
          heightCm: '145',
          weightKg: '42',
          visionLeft: '6/6',
          visionRight: '6/6',
          postureHearingRemarks: 'Normal posture & hearing responsive',
        }),
        [field]: val,
      },
    }));
  };

  // Calculate BMI and Category helper
  const calculateBmi = (heightCmStr: string, weightKgStr: string) => {
    const h = parseFloat(heightCmStr);
    const w = parseFloat(weightKgStr);
    if (!h || !w || h <= 0 || w <= 0) return { bmi: 0, category: 'Normal' as const };
    const heightM = h / 100;
    const bmiVal = Number((w / (heightM * heightM)).toFixed(1));
    let cat: 'Underweight' | 'Normal' | 'Overweight' | 'Obese' = 'Normal';
    if (bmiVal < 18.5) cat = 'Underweight';
    else if (bmiVal <= 24.9) cat = 'Normal';
    else if (bmiVal <= 29.9) cat = 'Overweight';
    else cat = 'Obese';
    return { bmi: bmiVal, category: cat };
  };

  // Submit Batch Screenings
  const handleSubmitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cohortStudents.length === 0) return;

    setIsSubmittingBatch(true);
    setBatchSuccessMessage(null);

    const payloadAppraisals = cohortStudents.map((st) => {
      const entry = batchData[st.id] || {
        heightCm: '145',
        weightKg: '42',
        visionLeft: '6/6',
        visionRight: '6/6',
        postureHearingRemarks: 'Normal posture & responsive',
      };
      const { bmi, category } = calculateBmi(entry.heightCm, entry.weightKg);

      return {
        id: `appr-${st.id}-${Date.now().toString().slice(-4)}`,
        studentId: st.id,
        studentName: st.fullName,
        admissionNo: st.admissionNo || 'JT/2026',
        className: st.className,
        date: new Date().toISOString().split('T')[0],
        heightCm: Number(entry.heightCm) || 145,
        weightKg: Number(entry.weightKg) || 42,
        bmi,
        bmiCategory: category,
        visionLeft: entry.visionLeft || '6/6',
        visionRight: entry.visionRight || '6/6',
        postureHearingRemarks: entry.postureHearingRemarks || 'Screened Normal',
        screenedByNurse: currentUser.name || 'James Esther Ifeoluwa',
      };
    });

    try {
      await batchLogHealthAppraisals(selectedCohortClass, payloadAppraisals);
      setBatchSuccessMessage(
        `Successfully logged routine screening metrics for ${payloadAppraisals.length} students in ${selectedCohortClass}!`
      );
      setTimeout(() => setBatchSuccessMessage(null), 5000);
    } catch (err) {
      console.error('Batch screening failed:', err);
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  // Filtered Immunizations
  const filteredImmunizations = useMemo(() => {
    return studentImmunizations.filter((rec) => {
      if (
        selectedImmunizationClass !== 'All' &&
        (rec.className || '').toLowerCase() !== (selectedImmunizationClass || '').toLowerCase()
      ) {
        return false;
      }
      if (immunizationSearch.trim()) {
        const q = immunizationSearch.toLowerCase();
        return (
          (rec.studentName || '').toLowerCase().includes(q) ||
          (rec.admissionNo || '').toLowerCase().includes(q) ||
          (rec.className || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [studentImmunizations, selectedImmunizationClass, immunizationSearch]);

  const handleSaveImmunization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImmunization) return;
    await updateStudentImmunization(editingImmunization);
    setEditingImmunization(null);
  };

  return (
    <div className="space-y-4 text-left">
      {/* Tab Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase bg-teal-100 text-teal-800 border border-teal-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              Preventive Child Health
            </span>
            <span className="text-xs text-slate-400">·</span>
            <h2 className="text-base font-bold text-slate-900">
              Student Health Appraisals & Immunization Registry
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Verification status for core student vaccinations and rapid batch-entry layout for routine pediatric height, weight, BMI, and vision screenings.
          </p>
        </div>

        {/* Sub-tab switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs gap-1 self-start sm:self-auto">
          <button
            onClick={() => setActiveSubTab('immunizations')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              activeSubTab === 'immunizations'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vaccination Cards ({studentImmunizations.length})
          </button>
          <button
            onClick={() => setActiveSubTab('batch_screening')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              activeSubTab === 'batch_screening'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Rapid Batch Screening
          </button>
          <button
            onClick={() => setActiveSubTab('screening_history')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
              activeSubTab === 'screening_history'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Screening Logs ({healthAppraisals.length})
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: VACCINATION CARDS & CORE IMMUNIZATIONS */}
      {/* ========================================================================= */}
      {activeSubTab === 'immunizations' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          {/* Filters Bar */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search learner name or admission no..."
                  value={immunizationSearch}
                  onChange={(e) => setImmunizationSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:border-teal-500 outline-none bg-white"
                />
              </div>

              <select
                value={selectedImmunizationClass}
                onChange={(e) => setSelectedImmunizationClass(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-700 outline-none"
              >
                <option value="All">All Classes</option>
                {classList.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">7 Core Vaccines Monitored:</span>
              <span className="hidden md:inline font-mono">BCG · OPV/Polio · Pentavalent · Measles · Yellow Fever · Meningococcal · Tetanus</span>
            </div>
          </div>

          {/* Immunizations Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Student & Class</th>
                  <th className="py-3 px-2 text-center">BCG</th>
                  <th className="py-3 px-2 text-center">Polio</th>
                  <th className="py-3 px-2 text-center">Penta</th>
                  <th className="py-3 px-2 text-center">Measles</th>
                  <th className="py-3 px-2 text-center">Y. Fever</th>
                  <th className="py-3 px-2 text-center">Mening.</th>
                  <th className="py-3 px-2 text-center">Tetanus</th>
                  <th className="py-3 px-4">Verification Status</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredImmunizations.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{rec.studentName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {rec.className} · {rec.admissionNo}
                      </div>
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.bcg ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.opvPolio ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.pentavalent ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.measles ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.yellowFever ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.meningococcal ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-2 text-center">
                      {rec.vaccines.tetanusToxoid ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-300 mx-auto" />
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                        rec.verificationStatus === 'Fully Verified'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : rec.verificationStatus === 'Partially Verified'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : rec.verificationStatus === 'Medical Exemption'
                          ? 'bg-purple-100 text-purple-800 border border-purple-300'
                          : 'bg-blue-100 text-blue-800 border border-blue-300'
                      }`}>
                        {rec.verificationStatus}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        onClick={() => setEditingImmunization(rec)}
                        className="px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Update Card
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: RAPID BATCH SCREENING FORM (Select whole class cohort) */}
      {/* ========================================================================= */}
      {activeSubTab === 'batch_screening' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Rapid Cohort Health Screening Batch-Entry
              </h3>
              <p className="text-xs text-slate-500">
                Log routine height, weight, BMI, and visual acuity (Snellen 6/6) metrics for an entire class cohort at once.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
                Select Year/Class Cohort:
              </label>
              <select
                value={selectedCohortClass}
                onChange={(e) => {
                  setSelectedCohortClass(e.target.value);
                  setBatchSuccessMessage(null);
                }}
                className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-slate-50 text-slate-900 outline-none"
              >
                {classList.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {batchSuccessMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{batchSuccessMessage}</span>
            </div>
          )}

          {cohortStudents.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No students found in {selectedCohortClass} from the active central registry.
            </div>
          ) : (
            <form onSubmit={handleSubmitBatch} className="space-y-4">
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Adm No</th>
                      <th className="py-2.5 px-3 w-28">Height (cm)</th>
                      <th className="py-2.5 px-3 w-28">Weight (kg)</th>
                      <th className="py-2.5 px-3 w-28">Calculated BMI</th>
                      <th className="py-2.5 px-3 w-24">Vision L</th>
                      <th className="py-2.5 px-3 w-24">Vision R</th>
                      <th className="py-2.5 px-3">Posture / Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cohortStudents.map((st) => {
                      const entry = batchData[st.id] || {
                        heightCm: '148',
                        weightKg: '44',
                        visionLeft: '6/6',
                        visionRight: '6/6',
                        postureHearingRemarks: 'Normal posture & speech response',
                      };
                      const { bmi, category } = calculateBmi(entry.heightCm, entry.weightKg);

                      return (
                        <tr key={st.id} className="hover:bg-slate-50/60">
                          <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {st.fullName}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                            {st.admissionNo || 'JT/2026'}
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={entry.heightCm}
                              onChange={(e) => handleBatchInputChange(st.id, 'heightCm', e.target.value)}
                              className="w-full p-1.5 border border-slate-200 rounded text-xs font-mono font-bold text-center"
                              placeholder="145"
                              min={60}
                              max={220}
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={entry.weightKg}
                              onChange={(e) => handleBatchInputChange(st.id, 'weightKg', e.target.value)}
                              className="w-full p-1.5 border border-slate-200 rounded text-xs font-mono font-bold text-center"
                              placeholder="42"
                              min={10}
                              max={150}
                            />
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <span className="font-mono font-extrabold text-slate-900">{bmi}</span>
                            <span className={`ml-1.5 px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              category === 'Normal'
                                ? 'bg-emerald-100 text-emerald-800'
                                : category === 'Underweight'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {category}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={entry.visionLeft}
                              onChange={(e) => handleBatchInputChange(st.id, 'visionLeft', e.target.value)}
                              className="w-full p-1.5 border border-slate-200 rounded text-xs font-mono text-center"
                              placeholder="6/6"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={entry.visionRight}
                              onChange={(e) => handleBatchInputChange(st.id, 'visionRight', e.target.value)}
                              className="w-full p-1.5 border border-slate-200 rounded text-xs font-mono text-center"
                              placeholder="6/6"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={entry.postureHearingRemarks}
                              onChange={(e) =>
                                handleBatchInputChange(st.id, 'postureHearingRemarks', e.target.value)
                              }
                              className="w-full p-1.5 border border-slate-200 rounded text-xs"
                              placeholder="Normal posture / remarks"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  Ready to log screening metrics for <strong>{cohortStudents.length} learners</strong> in {selectedCohortClass}. Attending Nurse: <strong>{currentUser.name}</strong>
                </span>

                <button
                  type="submit"
                  disabled={isSubmittingBatch}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSubmittingBatch ? 'Saving Batch...' : `Batch Commit ${selectedCohortClass} Screening`}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: SCREENING LOGS HISTORY */}
      {/* ========================================================================= */}
      {activeSubTab === 'screening_history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Logged Health Appraisal Records
              </h3>
              <p className="text-[10px] text-slate-500">Historical pediatric screening metrics</p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              Total Recorded: {healthAppraisals.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-4">Student Name</th>
                  <th className="py-2.5 px-4">Class</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Height / Weight</th>
                  <th className="py-2.5 px-4">BMI & Status</th>
                  <th className="py-2.5 px-4">Vision (L/R)</th>
                  <th className="py-2.5 px-4">Remarks</th>
                  <th className="py-2.5 px-4">Screened By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {healthAppraisals.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-bold text-slate-900">{h.studentName}</td>
                    <td className="py-2.5 px-4 text-slate-600 font-medium">{h.className}</td>
                    <td className="py-2.5 px-4 text-slate-500 font-mono text-[11px]">{h.date}</td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-800">
                      {h.heightCm} cm · {h.weightKg} kg
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono font-bold text-slate-900 mr-1">{h.bmi}</span>
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                        h.bmiCategory === 'Normal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {h.bmiCategory}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-700">
                      L: {h.visionLeft} · R: {h.visionRight}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 text-[11px]">
                      {h.postureHearingRemarks || 'Normal'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 text-[11px]">{h.screenedByNurse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: UPDATE VACCINATION CARD VERIFICATION */}
      {editingImmunization && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 my-8 text-left animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  Vaccination Card Review
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {editingImmunization.studentName} ({editingImmunization.className})
                </h3>
              </div>
              <button
                onClick={() => setEditingImmunization(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveImmunization} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Verification Status:</label>
                <select
                  value={editingImmunization.verificationStatus}
                  onChange={(e) =>
                    setEditingImmunization({
                      ...editingImmunization,
                      verificationStatus: e.target.value as any,
                    })
                  }
                  className="w-full p-2 rounded-lg border border-slate-200 font-bold bg-white"
                >
                  <option value="Fully Verified">Fully Verified (Complete Yellow Card / Roster)</option>
                  <option value="Partially Verified">Partially Verified (1 or more pending doses)</option>
                  <option value="Pending Card Review">Pending Card Review (Awaiting card submission)</option>
                  <option value="Medical Exemption">Medical Exemption (Physician Certified)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-2">Verified Core Doses:</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {[
                    { key: 'bcg', label: 'BCG (Tuberculosis)' },
                    { key: 'opvPolio', label: 'OPV / Polio (Oral/IPV)' },
                    { key: 'pentavalent', label: 'Pentavalent (DTP-HepB-Hib)' },
                    { key: 'measles', label: 'Measles (1st & 2nd Dose)' },
                    { key: 'yellowFever', label: 'Yellow Fever' },
                    { key: 'meningococcal', label: 'Meningococcal Conjugate' },
                    { key: 'tetanusToxoid', label: 'Tetanus Toxoid (TT)' },
                  ].map((v) => (
                    <label key={v.key} className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={(editingImmunization.vaccines as any)[v.key]}
                        onChange={(e) =>
                          setEditingImmunization({
                            ...editingImmunization,
                            vaccines: {
                              ...editingImmunization.vaccines,
                              [v.key]: e.target.checked,
                            },
                          })
                        }
                        className="w-3.5 h-3.5 text-teal-600 rounded"
                      />
                      <span>{v.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nurse Clinical Remarks:</label>
                <input
                  type="text"
                  placeholder="e.g. Yellow card verified by Nurse James Esther Ifeoluwa"
                  value={editingImmunization.remarks || ''}
                  onChange={(e) =>
                    setEditingImmunization({ ...editingImmunization, remarks: e.target.value })
                  }
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingImmunization(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
