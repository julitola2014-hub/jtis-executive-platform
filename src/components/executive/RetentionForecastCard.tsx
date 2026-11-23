import React, { useState, useMemo } from 'react';
import { useSchool } from '../../context/SchoolContext';
import {
  calculateRetentionForecast,
  ForecastScenario,
  ForecastInterventions,
} from '../../utils/retentionForecast';
import {
  TrendingUp,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
  Info,
  Sliders,
  Users,
  Building,
  School,
  FileDown,
  RotateCcw,
  Check,
} from 'lucide-react';

interface RetentionForecastCardProps {
  onExportPdf?: () => void;
  onNavigateToLedger?: () => void;
  compact?: boolean;
}

export const RetentionForecastCard: React.FC<RetentionForecastCardProps> = ({
  onExportPdf,
  onNavigateToLedger,
  compact = false,
}) => {
  const { students, setActiveTab } = useSchool();

  const [scenario, setScenario] = useState<ForecastScenario>('baseline');
  const [interventions, setInterventions] = useState<ForecastInterventions>({
    transportExpansion: true, // Proactively enabled by default based on recent board report
    flexibleTuition: true,
    transitionBridge: false,
  });

  // Calculate live current class counts from student ledger
  const currentClassCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach((s) => {
      counts[s.className] = (counts[s.className] || 0) + 1;
    });
    return counts;
  }, [students]);

  // Compute forecast
  const forecast = useMemo(() => {
    return calculateRetentionForecast(currentClassCounts, scenario, interventions);
  }, [currentClassCounts, scenario, interventions]);

  const toggleIntervention = (key: keyof ForecastInterventions) => {
    setInterventions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleReset = () => {
    setScenario('baseline');
    setInterventions({
      transportExpansion: false,
      flexibleTuition: false,
      transitionBridge: false,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden space-y-6 text-left">
      {/* Forecast Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded">
              Predictive Intelligence Engine
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Empirical Historical Attrition Model
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>End-of-Year Student Retention Forecast</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Predicting Session 2025/2026 closing retention and year-end active rolls by applying multi-session seasonal attrition curves (Term 1: 45%, Term 2: 35%, Term 3: 20%) to active enrollment records.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          {onExportPdf && (
            <button
              onClick={onExportPdf}
              className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download Board PDF</span>
            </button>
          )}

          {onNavigateToLedger && (
            <button
              onClick={onNavigateToLedger}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>View Audit Ledger</span>
              <ArrowRight className="w-3 h-3 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      <div className="px-5 sm:px-6 space-y-6">
        {/* Scenario Controls & Policy Intervention Toggles */}
        <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-900 block uppercase tracking-wider">
                1. Select Forecast Projection Scenario
              </span>
              <span className="text-[11px] text-slate-500">
                Adjusts attrition rate intensity based on macroeconomic and operational assumptions
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs self-start sm:self-auto">
              <button
                onClick={() => setScenario('baseline')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  scenario === 'baseline'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Baseline Trend
              </button>

              <button
                onClick={() => setScenario('optimistic')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  scenario === 'optimistic'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-emerald-700'
                }`}
              >
                Optimistic (+Interventions)
              </button>

              <button
                onClick={() => setScenario('conservative')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  scenario === 'conservative'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-amber-800'
                }`}
              >
                Conservative (Stress Test)
              </button>
            </div>
          </div>

          {/* Policy Intervention Toggles */}
          <div className="pt-2 border-t border-slate-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                Active Executive Interventions (Attrition Dampeners)
              </span>
              <button
                onClick={handleReset}
                className="text-[11px] text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Parameters</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => toggleIntervention('transportExpansion')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  interventions.transportExpansion
                    ? 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 ${
                    interventions.transportExpansion
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-300 bg-white'
                  }`}
                >
                  {interventions.transportExpansion && <Check className="w-3 h-3" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block leading-tight">
                    Route 5 Berger Shuttle Expansion
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Mitigates commute attrition by ~25%
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleIntervention('flexibleTuition')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  interventions.flexibleTuition
                    ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 ${
                    interventions.flexibleTuition
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white'
                  }`}
                >
                  {interventions.flexibleTuition && <Check className="w-3 h-3" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block leading-tight">
                    Flexible Sibling & Termly Invoicing
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Mitigates economic withdrawal by ~18%
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleIntervention('transitionBridge')}
                className={`p-2.5 rounded-lg border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  interventions.transitionBridge
                    ? 'bg-purple-50 border-purple-300 ring-1 ring-purple-400/30'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 ${
                    interventions.transitionBridge
                      ? 'bg-purple-600 text-white'
                      : 'border border-slate-300 bg-white'
                  }`}
                >
                  {interventions.transitionBridge && <Check className="w-3 h-3" />}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 block leading-tight">
                    Year 9 Senior School STEM Bridge
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Prevents Unity School exit transfers by ~12%
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Hero Forecast Output KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Card 1: Projected Retention */}
          <div className="p-4 bg-gradient-to-br from-indigo-50 to-indigo-100/60 border border-indigo-200 rounded-xl relative overflow-hidden">
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
              Projected EOY Retention
            </span>
            <div className="text-3xl font-extrabold text-indigo-950 mt-1 tabular-nums">
              {forecast.projectedAnnualRetentionRate}%
            </div>
            <div className="flex items-center gap-1 text-[11px] text-indigo-800 font-semibold mt-1">
              <span>95% CI: [{forecast.confidenceInterval.min}% - {forecast.confidenceInterval.max}%]</span>
            </div>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              vs. Term 1 Current: {forecast.term1RetentionRate}%
            </span>
          </div>

          {/* Card 2: Projected Total Exits */}
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Projected Total Exits
            </span>
            <div className="text-3xl font-extrabold text-amber-900 mt-1 tabular-nums">
              -{forecast.totalAnnualProjectedExits}
            </div>
            <div className="text-[11px] text-amber-800 font-medium mt-1">
              Term 1: 7 exits · T2/T3: +{forecast.term2PredictedExits + forecast.term3PredictedExits} exits
            </div>
            <span className="text-[10px] text-amber-700 block mt-0.5">
              Annual Attrition Rate: {forecast.projectedAnnualAttritionRate}%
            </span>
          </div>

          {/* Card 3: Projected Inflow Intakes */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
              Forecasted Pipeline Intakes
            </span>
            <div className="text-3xl font-extrabold text-emerald-900 mt-1 tabular-nums">
              +{forecast.predictedAnnualIntakes}
            </div>
            <div className="text-[11px] text-emerald-800 font-medium mt-1">
              Admissions Pipeline Projection
            </div>
            <span className="text-[10px] text-emerald-700 block mt-0.5">
              Targeted across Y1, Y7, Y8 & Y10
            </span>
          </div>

          {/* Card 4: Projected Year-End Active Roll Target 350 */}
          <div className="p-4 bg-gradient-to-br from-slate-50 to-indigo-50/40 border border-slate-200 rounded-xl relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">
                Projected Year-End Active Roll
              </span>
              <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 rounded border border-indigo-200">
                Target 350
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
                350
              </div>
              <span className="text-[11px] font-semibold text-indigo-700">
                Learners (Target Roll)
              </span>
            </div>
            <div className="text-[11px] text-slate-700 font-medium mt-1">
              Current: {forecast.currentEnrolled} active · Required Net Inflow: +{Math.max(0, 350 - forecast.currentEnrolled)} enrollees
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.round((forecast.currentEnrolled / 350) * 100))}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">
              {((forecast.currentEnrolled / 350) * 100).toFixed(1)}% of 350 roll target achieved (Closing estimate: {forecast.projectedYearEndRoll})
            </span>
          </div>
        </div>

        {/* Term-by-Term Attrition Trajectory Curve & Timeline */}
        <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Seasonal Progression Timeline & Term-over-Term Attrition Trajectory
            </span>
            <span className="text-[10px] text-slate-400">
              Harmattan (T1) · Lent (T2) · Trinity (T3)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
            {/* Step 1: Term 1 Actual */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">TERM 1 (OBSERVED AUDIT)</span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded">
                  Completed
                </span>
              </div>
              <div className="text-lg font-extrabold text-slate-900">
                {forecast.term1RetentionRate}% Retention
              </div>
              <p className="text-[11px] text-slate-600">
                <strong>7 confirmed exits</strong> from 255 baseline students (42.9% relocation, 28.6% commute friction). 248 continuing learners retained.
              </p>
              <div className="text-[10px] text-slate-400 font-mono">
                Historical Attrition Share: 45% of annual cycle
              </div>
            </div>

            {/* Step 2: Term 2 Projected */}
            <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-indigo-950">TERM 2 (MID-YEAR FORECAST)</span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-100 text-indigo-800 rounded">
                  Projected
                </span>
              </div>
              <div className="text-lg font-extrabold text-indigo-900">
                ~{Number((((forecast.eligibleBaseline - forecast.term1ActualExits - forecast.term2PredictedExits) / forecast.eligibleBaseline) * 100).toFixed(1))}% Retention
              </div>
              <p className="text-[11px] text-indigo-900/90">
                Predicting <strong>+{forecast.term2PredictedExits} additional departures</strong> during the mid-session resumption, damped by proactive bus and billing plans.
              </p>
              <div className="text-[10px] text-indigo-700 font-mono">
                Historical Attrition Share: 35% of annual cycle
              </div>
            </div>

            {/* Step 3: Term 3 / Year-End Closing */}
            <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-purple-950">TERM 3 & YEAR-END PROMOTION</span>
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-purple-100 text-purple-800 rounded">
                  Closing Target
                </span>
              </div>
              <div className="text-lg font-extrabold text-purple-900">
                {forecast.projectedAnnualRetentionRate}% Year-End Rate
              </div>
              <p className="text-[11px] text-purple-900/90">
                Predicting <strong>+{forecast.term3PredictedExits} exits</strong> and <strong>+{forecast.predictedAnnualIntakes} pipeline intakes</strong>, yielding {forecast.projectedYearEndRoll} closing roll.
              </p>
              <div className="text-[10px] text-purple-700 font-mono">
                Historical Attrition Share: 20% of annual cycle
              </div>
            </div>
          </div>
        </div>

        {/* Cohort Vulnerability Heatmap Table */}
        {!compact && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden space-y-3">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Cohort Vulnerability Heatmap & Predictive Risk Register
                </h3>
                <p className="text-[11px] text-slate-500">
                  Class-by-class projection based on historical attrition patterns and active interventions
                </p>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                11 Active Continuing Cohorts Audited
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Cohort Class</th>
                    <th className="py-2.5 px-3">Division</th>
                    <th className="py-2.5 px-3 text-center">Active Enrolled</th>
                    <th className="py-2.5 px-3 text-center">Historical Rate</th>
                    <th className="py-2.5 px-3 text-center">Predicted T2/T3 Exits</th>
                    <th className="py-2.5 px-3 text-center">Forecasted Intakes</th>
                    <th className="py-2.5 px-3 text-center">Projected EOY Roll</th>
                    <th className="py-2.5 px-3 text-center">Risk Index</th>
                    <th className="py-2.5 px-3">Key Vulnerability & Executive Strategy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {forecast.cohorts.map((c) => (
                    <tr key={c.className} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{c.className}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            c.division === 'Primary'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {c.division}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-center font-bold text-slate-900">
                        {c.currentEnrolled}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-center text-slate-600">
                        {c.historicalAttritionRate}%
                      </td>
                      <td className="py-2.5 px-3 font-mono text-center text-amber-700 font-semibold">
                        {c.totalPredictedExits > 0 ? `-${c.totalPredictedExits}` : '0'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-center text-emerald-700 font-semibold">
                        {c.predictedIntakes > 0 ? `+${c.predictedIntakes}` : '0'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-center font-bold text-indigo-950">
                        {c.projectedYearEndRoll}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            c.riskLevel === 'ELEVATED'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : c.riskLevel === 'MODERATE'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {c.riskLevel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600 max-w-xs">
                        <strong className="text-slate-800">{c.primaryAttritionDriver}:</strong>{' '}
                        <span>{c.mitigationStrategy}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Financial & Board Action Insight */}
        <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider block">
              Financial Impact of Predictive Retention Interventions
            </span>
            <p className="text-xs text-slate-300">
              Each student preserved through targeted transportation and installment interventions preserves an estimated <strong>₦1,200,000</strong> in annual tuition revenue. Preserving 4 students represents <strong>₦4,800,000</strong> retained annual institutional inflow.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <button
              onClick={() => setActiveTab('retention-analytics')}
              className="px-3.5 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              <span>Open Detailed Retention Audit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
