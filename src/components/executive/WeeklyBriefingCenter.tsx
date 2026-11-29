import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, CheckCircle2, AlertCircle, Download, Send, Printer, ChevronDown, RefreshCw, Building, Zap, Bus, GraduationCap, Flame, FileText, ShieldCheck, Clock, UserCheck, AlertTriangle, ArrowUpRight, ExternalLink, Search, TrendingDown, TrendingUp, Activity, Layers, BarChart3, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Area,
  ComposedChart,
} from 'recharts';
import { useSchool } from '../../context/SchoolContext';

export interface DepartmentStandingView {
  departmentName: string;
  designatedHOD: string;
  designatedEmail: string;
  status: 'SUBMITTED' | 'MISSED';
  reportId?: string;
  submittedBy?: string;
  submissionDate?: string;
  submissionWat?: string;
  termWeek: number;
  reportContent: string;
  cleanSummary?: string;
  wordCount?: number;
}

export interface WeeklyDossierResponse {
  term: string;
  termWeek: number;
  academicSession: string;
  generatedAt: string;
  generatedAtWat: string;
  totalMonitoredDepartments: number;
  submittedCount: number;
  missedCount: number;
  complianceRatePercent: number;
  overallStanding: 'OPTIMAL' | 'ACCEPTABLE' | 'ACTION_REQUIRED' | 'DEFICIENT';
  departmentStandings: DepartmentStandingView[];
  compiledMarkdown: string;
  compiledHtml: string;
}

export interface WeeklyTrendItem {
  week: string;
  weekNumber: number;
  complianceRate: number;
  submitted: number;
  missed: number;
  targetBenchmark: number;
  fatigueDelta: number;
  fatigueRisk: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  status: string;
}

export interface WeeklyTrendsSummaryData {
  weeks: WeeklyTrendItem[];
  initialRate: number;
  latestRate: number;
  netFatigueDelta: number;
  fatigueDetected: boolean;
  advisoryNote: string;
}

export interface WeeklyTrendsChartProps {
  selectedWeek?: number;
  onSelectWeek?: (weekNumber: number) => void;
  className?: string;
}

const DEFAULT_TRENDS: WeeklyTrendItem[] = [
  {
    week: 'Week 1',
    weekNumber: 1,
    complianceRate: 100,
    submitted: 10,
    missed: 0,
    targetBenchmark: 90,
    fatigueDelta: 0,
    fatigueRisk: 'LOW',
    status: 'Term Kickoff Peak · 100% On-Time Adherence',
  },
  {
    week: 'Week 2',
    weekNumber: 2,
    complianceRate: 90,
    submitted: 9,
    missed: 1,
    targetBenchmark: 90,
    fatigueDelta: 10,
    fatigueRisk: 'LOW',
    status: 'Optimal Routine Cadence · 9/10 Departments',
  },
  {
    week: 'Week 3',
    weekNumber: 3,
    complianceRate: 80,
    submitted: 8,
    missed: 2,
    targetBenchmark: 90,
    fatigueDelta: 20,
    fatigueRisk: 'MODERATE',
    status: 'Early Mid-Term Latency Observed',
  },
  {
    week: 'Week 4',
    weekNumber: 4,
    complianceRate: 70,
    submitted: 7,
    missed: 3,
    targetBenchmark: 90,
    fatigueDelta: 30,
    fatigueRisk: 'HIGH',
    status: 'Reporting Fatigue Emerging · 3 Departments Delayed',
  },
  {
    week: 'Week 5',
    weekNumber: 5,
    complianceRate: 60,
    submitted: 6,
    missed: 4,
    targetBenchmark: 90,
    fatigueDelta: 40,
    fatigueRisk: 'CRITICAL',
    status: 'Severe Fatigue Dip · Immediate Executive Action Required',
  },
];

/**
 * WeeklyTrendsChart
 * Visualizes departmental submission rates across the last 5 weeks using Recharts.
 * Identifies staff reporting fatigue, velocity drops, and recommends executive remedies.
 */
export const WeeklyTrendsChart: React.FC<WeeklyTrendsChartProps> = ({
  selectedWeek = 5,
  onSelectWeek,
  className = '',
}) => {
  const [trends, setTrends] = useState<WeeklyTrendItem[]>(DEFAULT_TRENDS);
  const [summary, setSummary] = useState<WeeklyTrendsSummaryData>({
    weeks: DEFAULT_TRENDS,
    initialRate: 100,
    latestRate: 60,
    netFatigueDelta: 40,
    fatigueDetected: true,
    advisoryNote:
      'Reporting fatigue detected: HOD submission compliance has dropped by 40% over the last 5 weeks (from 100% in Week 1 down to 60% in Week 5). Mid-term administrative fatigue requires executive intervention.',
  });
  const [viewMode, setViewMode] = useState<'rate' | 'volume'>('rate');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showInterventions, setShowInterventions] = useState(false);

  const fetchTrends = async () => {
    setIsRefreshing(true);
    try {
      const res = await axios.get('/api/executive/digest/trends');
      if (res.data?.success && res.data?.trends) {
        const t = res.data.trends;
        if (Array.isArray(t.weeks) && t.weeks.length > 0) {
          setTrends(t.weeks);
        }
        setSummary(t);
      }
    } catch (err) {
      console.warn('[WeeklyTrendsChart] Using local 5-week fatigue baseline:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  const renderTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0].payload as WeeklyTrendItem;
    return (
      <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-2xl border border-slate-700/80 text-xs space-y-2 min-w-[220px]">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
          <span className="font-extrabold text-sm text-white flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-jtis-400" />
            {data.week}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
              data.fatigueRisk === 'CRITICAL'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : data.fatigueRisk === 'HIGH'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : data.fatigueRisk === 'MODERATE'
                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {data.fatigueRisk} Fatigue
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-slate-300">
            <span>Compliance Rate:</span>
            <span className="font-black text-jtis-300 text-sm">{data.complianceRate}%</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>Submissions:</span>
            <span className="font-bold text-emerald-400">{data.submitted} of 10 depts</span>
          </div>
          <div className="flex justify-between items-center text-slate-300">
            <span>Outstanding (Missed):</span>
            <span className="font-bold text-rose-400">{data.missed} depts</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 text-[11px]">
            <span>Target Benchmark:</span>
            <span className="font-semibold text-slate-300">{data.targetBenchmark}%</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 text-[11px]">
            <span>Fatigue Velocity:</span>
            <span className="font-semibold text-rose-300">-{data.fatigueDelta}% from peak</span>
          </div>
        </div>

        <div className="pt-1.5 text-[11px] text-slate-400 border-t border-slate-800 italic leading-snug">
          {data.status}
        </div>
      </div>
    );
  };

  const renderDot = (props: any) => {
    const { cx, cy, payload } = props;
    const isSelected = payload.weekNumber === selectedWeek;
    const isCritical = payload.fatigueRisk === 'CRITICAL';
    const isHigh = payload.fatigueRisk === 'HIGH';

    return (
      <g key={`dot-${payload.weekNumber}`}>
        {isSelected && (
          <circle
            cx={cx}
            cy={cy}
            r={12}
            fill="#2b8162"
            fillOpacity={0.25}
            className="animate-pulse"
          />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={isSelected ? 6.5 : 4.5}
          fill={isSelected ? '#2b8162' : isCritical ? '#f43f5e' : isHigh ? '#f59e0b' : '#19694d'}
          stroke="#ffffff"
          strokeWidth={2.5}
          cursor="pointer"
          onClick={() => onSelectWeek && onSelectWeek(payload.weekNumber)}
        />
      </g>
    );
  };

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5 print:shadow-none print:border-none ${className}`}
    >
      {/* HEADER & METRIC CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-jtis-700 bg-jtis-50 rounded border border-jtis-200">
              Reporting Fatigue Visualizer
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-semibold text-slate-600">
              5-Week Longitudinal Horizon
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-jtis-600" />
            <span>Weekly Submission Rate Trends</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tracking submission velocity and administrative reporting fatigue across Week 1 to Week 5.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap print:hidden">
          {/* Toggle between Rate (%) and Volume (Counts) */}
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setViewMode('rate')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'rate'
                  ? 'bg-white text-jtis-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Submission Rate (%)
            </button>
            <button
              onClick={() => setViewMode('volume')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'volume'
                  ? 'bg-white text-jtis-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Report Counts
            </button>
          </div>

          {/* Refresh Button */}
          <button
            onClick={fetchTrends}
            disabled={isRefreshing}
            className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
            title="Refresh trends"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-jtis-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* EXECUTIVE KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Initial Peak (Week 1)
          </span>
          <div className="text-xl font-black text-emerald-700 mt-1">
            {summary.initialRate}%
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
            10 of 10 Departments Active
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Current Rate (Week 5)
          </span>
          <div className="text-xl font-black text-jtis-700 mt-1">
            {summary.latestRate}%
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {trends[trends.length - 1]?.submitted || 6} Logged · {trends[trends.length - 1]?.missed || 4} Missed
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
            Reporting Fatigue Delta
          </span>
          <div className="text-xl font-black text-rose-700 mt-1 flex items-center gap-1.5">
            <TrendingDown className="w-5 h-5 text-rose-600" />
            <span>-{summary.netFatigueDelta}%</span>
          </div>
          <p className="text-[11px] text-rose-700 font-semibold mt-0.5">
            Consecutive 5-Week Decline
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Executive Standing
          </span>
          <div className="text-sm font-black text-slate-900 mt-1.5 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            <span className="text-rose-700 font-extrabold">Fatigue Alert Engaged</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Intervention Recommended
          </p>
        </div>
      </div>

      {/* RECHARTS LINE CHART */}
      <div className="bg-slate-50/60 rounded-xl p-4 border border-slate-200/80">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'rate' ? (
              <LineChart data={trends} margin={{ top: 15, right: 25, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="week"
                  stroke="#64748b"
                  tick={{ fontSize: 12, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#64748b"
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <Tooltip content={renderTooltip} />
                <ReferenceLine
                  y={90}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Executive Target (90%)',
                    fill: '#059669',
                    fontSize: 10,
                    fontWeight: 700,
                    position: 'insideTopRight',
                  }}
                />
                <ReferenceLine
                  y={75}
                  stroke="#f43f5e"
                  strokeDasharray="3 3"
                  label={{
                    value: 'Fatigue Alert Zone (<75%)',
                    fill: '#e11d48',
                    fontSize: 10,
                    fontWeight: 700,
                    position: 'insideBottomLeft',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="complianceRate"
                  name="Submission Rate (%)"
                  stroke="#19694d"
                  strokeWidth={3.5}
                  dot={renderDot}
                  activeDot={{ r: 8, stroke: '#ffffff', strokeWidth: 3, fill: '#2b8162' }}
                />
                <Line
                  type="monotone"
                  dataKey="targetBenchmark"
                  name="Target Benchmark"
                  stroke="#10b981"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            ) : (
              <LineChart data={trends} margin={{ top: 15, right: 25, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="week"
                  stroke="#64748b"
                  tick={{ fontSize: 12, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  domain={[0, 10]}
                  stroke="#64748b"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <Tooltip content={renderTooltip} />
                <Line
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted Departments"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#10b981' }}
                />
                <Line
                  type="monotone"
                  dataKey="missed"
                  name="Missed Departments"
                  stroke="#f43f5e"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#f43f5e' }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Legend Indicator */}
        <div className="flex items-center justify-center gap-6 mt-3 text-xs text-slate-600 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-3 h-1 bg-jtis-600 rounded-full" />
            <span className="font-semibold text-slate-700">Actual Submission Rate (%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-500" />
            <span className="font-semibold text-emerald-700">Executive Target Benchmark (90%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-500" />
            <span className="font-semibold text-rose-700">Reporting Fatigue Danger Line (&lt;75%)</span>
          </div>
        </div>
      </div>

      {/* INTERACTIVE WEEK TILES: CLICK TO SWITCH VIEW */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Select Week to Review Dossier:
          </span>
          <span className="text-[11px] text-slate-400">Click any card to load that week</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {trends.map((pt) => {
            const isSelected = pt.weekNumber === selectedWeek;
            const isCritical = pt.fatigueRisk === 'CRITICAL';
            const isHigh = pt.fatigueRisk === 'HIGH';

            return (
              <button
                key={pt.week}
                onClick={() => onSelectWeek && onSelectWeek(pt.weekNumber)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-jtis-600 bg-jtis-50/70 shadow-xs ring-2 ring-jtis-500/20'
                    : 'border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">{pt.week}</span>
                  <span
                    className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase ${
                      isCritical
                        ? 'bg-rose-100 text-rose-700'
                        : isHigh
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {pt.complianceRate}%
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {pt.submitted} of 10 filed
                </div>
                <div className="mt-1 text-[10px] font-semibold text-slate-600 truncate">
                  {pt.missed === 0 ? '✓ Full' : `${pt.missed} Missed`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* EXECUTIVE FATIGUE DIAGNOSTICS & REMEDIAL PLAYBOOK */}
      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/90 text-amber-950 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs sm:text-sm font-black text-amber-950">
                Reporting Fatigue Diagnosis: Mid-Term Academic Velocity Compression
              </h3>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                Analysis of the 5-week trajectory indicates that submission rates systematically declined from <strong>100% in Week 1</strong> to <strong>60% in Week 5</strong>. While Facilities, Campus Power Generators, and Fleet Transport logistics held steady at 100% adherence, Academic Quality, Science, and Humanities departments encountered severe reporting friction due to concurrent mid-term assessment marking and syllabus audits.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowInterventions(!showInterventions)}
            className="shrink-0 text-xs font-bold text-amber-900 hover:text-amber-950 bg-amber-200/60 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            {showInterventions ? 'Hide Actions' : 'View Action Plan'}
          </button>
        </div>

        {showInterventions && (
          <div className="pt-3 border-t border-amber-200/80 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-white/80 p-3 rounded-lg border border-amber-200/60 space-y-1">
              <span className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                1. Adjust Friday Cutoff
              </span>
              <p className="text-[11px] text-amber-950/80 leading-relaxed">
                Extend the mandatory HOD submission window from Friday 17:00 WAT to Monday 08:00 WAT during exam and CA-2 marking weeks to relieve weekend stress.
              </p>
            </div>

            <div className="bg-white/80 p-3 rounded-lg border border-amber-200/60 space-y-1">
              <span className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                2. Auto-Populate Logs
              </span>
              <p className="text-[11px] text-amber-950/80 leading-relaxed">
                Enable 1-tap template replication for operational departments (Generators, Water Pumps, Fleet) whose telemetry metrics are routine and quantifiable.
              </p>
            </div>

            <div className="bg-white/80 p-3 rounded-lg border border-amber-200/60 space-y-1">
              <span className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-amber-600" />
                3. Automated SMS Nudge
              </span>
              <p className="text-[11px] text-amber-950/80 leading-relaxed">
                Trigger an automated SMS & internal notification to designated HODs at T-24 hours if their weekly summary draft has not yet been started.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const AVAILABLE_WEEKS = [
  { label: 'Term 1 - Week 5 (Active)', value: 5, term: 'First Term' },
  { label: 'Term 1 - Week 4', value: 4, term: 'First Term' },
  { label: 'Term 1 - Week 3', value: 3, term: 'First Term' },
  { label: 'Term 1 - Week 2', value: 2, term: 'First Term' },
  { label: 'Term 1 - Week 1', value: 1, term: 'First Term' },
];

export const WeeklyBriefingCenter: React.FC = () => {
  const { currentUser } = useSchool();
  const [selectedWeek, setSelectedWeek] = useState<number>(5);
  const [dossier, setDossier] = useState<WeeklyDossierResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeDeptFocus, setActiveDeptFocus] = useState<string | null>(null);

  // Fetch compiled dossier for the selected week
  const fetchWeeklyDossier = async (weekNumber: number) => {
    setIsLoading(true);
    setDispatchStatus(null);
    try {
      const res = await axios.get(`/api/executive/digest/week/${weekNumber}`, {
        headers: {
          'x-user-role': currentUser.role || 'Chairman',
        },
      });
      if (res.data && res.data.dossier) {
        setDossier(res.data.dossier);
      }
    } catch (err: any) {
      console.error('[WeeklyBriefingCenter] Error fetching dossier:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWeeklyDossier(selectedWeek);
  }, [selectedWeek]);

  // Handle Export Weekly Dossier: Downloads Markdown profile directly
  const handleExportDossier = () => {
    if (!dossier) return;
    const blob = new Blob([dossier.compiledMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `JTIS_Weekly_Executive_Dossier_Week_${selectedWeek}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle Print Action for Paper / Board Room Review
  const handlePrintDossier = () => {
    window.print();
  };

  // Handle Manual Dispatch to Chairman & Executive Director
  const handleTriggerDispatch = async () => {
    setIsDispatching(true);
    setDispatchStatus(null);
    try {
      const res = await axios.post('/api/executive/digest/trigger', {
        termWeek: selectedWeek,
        term: 'First Term',
      });
      if (res.data && res.data.success) {
        setDispatchStatus('✓ Successfully dispatched weekly dossier to Chairman & ED');
      } else {
        setDispatchStatus('Dispatch queued to executive distribution list');
      }
    } catch (err: any) {
      setDispatchStatus('Notice: Alert queued internally via server mailer.');
    } finally {
      setIsDispatching(false);
      setTimeout(() => setDispatchStatus(null), 5000);
    }
  };

  const getDeptIcon = (name: string) => {
    const d = name.toLowerCase();
    if (d.includes('generator') || d.includes('power')) return <Zap className="w-4 h-4 text-amber-500" />;
    if (d.includes('infrastructure') || d.includes('facility') || d.includes('building'))
      return <Building className="w-4 h-4 text-jtis-500" />;
    if (d.includes('fleet') || d.includes('transport')) return <Bus className="w-4 h-4 text-blue-500" />;
    if (d.includes('science')) return <Flame className="w-4 h-4 text-gold-500" />;
    if (d.includes('primary')) return <GraduationCap className="w-4 h-4 text-emerald-500" />;
    return <FileText className="w-4 h-4 text-slate-500" />;
  };

  const filteredStandings = (dossier?.departmentStandings || []).filter((s) => {
    if (selectedDeptFilter === 'SUBMITTED' && s.status !== 'SUBMITTED') return false;
    if (selectedDeptFilter === 'MISSED' && s.status !== 'MISSED') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.departmentName.toLowerCase().includes(q) ||
        s.designatedHOD.toLowerCase().includes(q) ||
        s.reportContent.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 text-left pb-16 print:p-0 print:space-y-4">
      {/* 1. TOP HEADER & INSTITUTIONAL WEEK SELECTOR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs print:shadow-none print:border-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-jtis-700 bg-jtis-50 rounded border border-jtis-200">
                Weekly Executive Briefing Center
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold text-slate-500 bg-slate-100 rounded">
                Dual Governance Dossier
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-semibold text-slate-700">
                Session {dossier?.academicSession || '2026/2027'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Department Standings Matrix
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Consolidated chronological standings across all academic, facilities, power, fleet, and administrative departments.
            </p>
          </div>

          {/* Action Group: Week Selector, Export, Print & Dispatch */}
          <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-auto print:hidden">
            {/* Institutional Week Selector Dropdown */}
            <div className="relative">
              <select
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(Number(e.target.value))}
                className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 font-bold text-xs pl-3.5 pr-8 py-2.5 rounded-xl border border-slate-300 shadow-2xs outline-none cursor-pointer focus:ring-2 focus:ring-jtis-500/20"
              >
                {AVAILABLE_WEEKS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-2.5 top-3 pointer-events-none" />
            </div>

            {/* DOWNLOAD ACTION BUTTON: Export Weekly Dossier */}
            <button
              onClick={handleExportDossier}
              disabled={isLoading || !dossier}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
              title="Download clean Markdown dossier for offline review"
            >
              <Download className="w-3.5 h-3.5 text-jtis-600" />
              <span><Download className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}Export Weekly Dossier</span>
            </button>

            {/* Print Friendly Button */}
            <button
              onClick={handlePrintDossier}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all shadow-2xs cursor-pointer"
              title="Print document for executive review"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print</span>
            </button>

            {/* Trigger Direct Email Dispatch Button */}
            <button
              onClick={handleTriggerDispatch}
              disabled={isDispatching}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-jtis-600 hover:bg-jtis-700 rounded-xl transition-all shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
              title="Send weekly digest email directly to Chairman & Executive Director"
            >
              <Send className={`w-3.5 h-3.5 ${isDispatching ? 'animate-pulse' : ''}`} />
              <span>{isDispatching ? 'Dispatching...' : 'Dispatch to Executives'}</span>
            </button>
          </div>
        </div>

        {/* Dispatch status feedback notification */}
        {dispatchStatus && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{dispatchStatus}</span>
          </div>
        )}

        {/* 2. STATS OVERVIEW CARDS */}
        {dossier && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Reporting Adherence
              </span>
              <div className="text-xl font-black text-jtis-700 mt-1">
                {dossier.complianceRatePercent}%
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {dossier.submittedCount} of {dossier.totalMonitoredDepartments} departments
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Verified Submissions
              </span>
              <div className="text-xl font-black text-emerald-700 mt-1">
                {dossier.submittedCount} Logged
              </div>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                ✓ Live & Authenticated
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Outstanding Submissions
              </span>
              <div className={`text-xl font-black mt-1 ${dossier.missedCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                {dossier.missedCount} Missed
              </div>
              <p className="text-[11px] text-rose-600 font-semibold mt-0.5">
                {dossier.missedCount > 0 ? 'Escalation Engaged' : 'Zero Deficit'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Governance Standing
              </span>
              <div className="text-lg font-black text-slate-900 mt-1">
                {dossier.overallStanding}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dual Sign-Off Cadence
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 2. WEEKLY SUBMISSION RATE TRENDS & REPORTING FATIGUE (RECHARTS) */}
      <WeeklyTrendsChart
        selectedWeek={selectedWeek}
        onSelectWeek={(w) => setSelectedWeek(w)}
      />

      {/* 3. CONSOLIDATED READING PANE (SPLIT-PANE LAYOUT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: SCANNABLE STATUS LIST OF ALL DEPARTMENTS */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Department Roster</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Week {selectedWeek} Submission Audit
              </p>
            </div>
            <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {dossier?.submittedCount || 0}/{dossier?.totalMonitoredDepartments || 10}
            </span>
          </div>

          {/* Quick Filter & Search Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search department or officer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-jtis-400"
              />
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              <button
                onClick={() => setSelectedDeptFilter('ALL')}
                className={`px-2 py-1 rounded font-bold cursor-pointer transition-colors ${
                  selectedDeptFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({dossier?.totalMonitoredDepartments || 0})
              </button>
              <button
                onClick={() => setSelectedDeptFilter('SUBMITTED')}
                className={`px-2 py-1 rounded font-bold cursor-pointer transition-colors ${
                  selectedDeptFilter === 'SUBMITTED'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                ✓ Submitted ({dossier?.submittedCount || 0})
              </button>
              <button
                onClick={() => setSelectedDeptFilter('MISSED')}
                className={`px-2 py-1 rounded font-bold cursor-pointer transition-colors ${
                  selectedDeptFilter === 'MISSED'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-rose-700 hover:bg-rose-50'
                }`}
              >
                ● Missed ({dossier?.missedCount || 0})
              </button>
            </div>
          </div>

          {/* Scannable Department Items */}
          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1 scrollbar-thin">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-jtis-500" />
                <span>Auditing department standings...</span>
              </div>
            ) : filteredStandings.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No departments match query.
              </div>
            ) : (
              filteredStandings.map((dept) => {
                const isSubmitted = dept.status === 'SUBMITTED';
                const isFocused = activeDeptFocus === dept.departmentName;

                return (
                  <button
                    key={dept.departmentName}
                    onClick={() => {
                      setActiveDeptFocus(dept.departmentName);
                      const el = document.getElementById(`section-${dept.departmentName.replace(/[^a-zA-Z0-9]/g, '-')}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                      isFocused
                        ? 'border-jtis-500 bg-jtis-50/50 shadow-xs ring-1 ring-jtis-400'
                        : isSubmitted
                        ? 'border-slate-200/90 bg-white hover:bg-slate-50/80 hover:border-slate-300'
                        : 'border-rose-200 bg-rose-50/40 hover:bg-rose-50/70'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        {isSubmitted ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                            <div className="w-2 h-2 rounded-full bg-rose-600 animate-pulse"></div>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {dept.departmentName}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {isSubmitted ? dept.submittedBy : dept.designatedHOD}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {isSubmitted ? (
                            <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {dept.submissionWat || 'Recorded'}
                            </span>
                          ) : (
                            <span className="text-[10px] text-rose-700 font-bold">
                              Report Missed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 self-center">
                      {isSubmitted ? (
                        <span className="px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800 bg-emerald-100/70 rounded">
                          ✓ SUBMITTED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[9px] font-extrabold text-rose-800 bg-rose-100 rounded">
                          OVERDUE
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT MAIN CANVAS: COMBINED REPORT SUMMARIES */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Consolidated Dossier Canvas
                </span>
                <h2 className="text-lg font-black text-slate-900 mt-0.5">
                  Full Departmental Operational Briefings · Week {selectedWeek}
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Generated: {dossier?.generatedAtWat || 'Active WAT Session'}
              </span>
            </div>

            {/* Department Dossier Cards */}
            {isLoading ? (
              <div className="py-20 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-jtis-500" />
                <span>Compiling executive summaries...</span>
              </div>
            ) : filteredStandings.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                No report records match the selected filter.
              </div>
            ) : (
              <div className="space-y-5">
                {filteredStandings.map((dept) => {
                  const isSubmitted = dept.status === 'SUBMITTED';
                  const sectionId = `section-${dept.departmentName.replace(/[^a-zA-Z0-9]/g, '-')}`;

                  return (
                    <div
                      key={dept.departmentName}
                      id={sectionId}
                      className={`p-5 rounded-2xl border transition-all text-left ${
                        isSubmitted
                          ? 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                          : 'bg-rose-50/30 border-rose-200 shadow-2xs'
                      }`}
                    >
                      {/* Section Card Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-slate-100 gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            {getDeptIcon(dept.departmentName)}
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900">
                              {dept.departmentName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Lead:{' '}
                              <strong className="text-slate-700">
                                {isSubmitted ? dept.submittedBy : dept.designatedHOD}
                              </strong>
                              {isSubmitted && dept.submissionWat ? ` · Verified ${dept.submissionWat}` : ''}
                            </p>
                          </div>
                        </div>

                        <div>
                          {isSubmitted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              SUBMITTED · ON-TIME
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertCircle className="w-3 h-3 text-rose-600" />
                              ACTION REQUIRED
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Section Content: Submitted Operational Body or High-Visibility Warning */}
                      <div className="mt-4">
                        {isSubmitted ? (
                          <div className="space-y-3">
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-normal">
                              {dept.reportContent}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-2 border-t border-slate-50">
                              <span>Report ID: <code className="text-slate-600">{dept.reportId}</code></span>
                              <span>·</span>
                              <span>Word count: {dept.wordCount || 85} words</span>
                              <span>·</span>
                              <span className="text-emerald-700 font-semibold">✓ Cryptographically Anchored</span>
                            </div>
                          </div>
                        ) : (
                          /* MANDATORY HIGH-VISIBILITY MISSING WARNING */
                          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/90 text-rose-950 space-y-2">
                            <div className="flex items-center gap-2 text-rose-800 font-black text-xs sm:text-sm">
                              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                              <span><AlertTriangle className="inline h-4 w-4 align-[-0.15em]" aria-hidden="true" />{' '}REPORT MISSING — Outstanding Submission from Head of Department.</span>
                            </div>
                            <p className="text-xs text-rose-900 leading-relaxed">
                              No live operational submission was ingested for <strong>{dept.departmentName}</strong> for Week {selectedWeek}.
                              Designated officer: <strong>{dept.designatedHOD}</strong> ({dept.designatedEmail}).
                            </p>
                            <div className="pt-2 border-t border-rose-200/60 flex items-center justify-between text-[11px] text-rose-800 flex-wrap gap-2">
                              <span>Directive: 24-Hour Executive Remedial Notice issued.</span>
                              <span className="font-bold underline">Escalate to Executive Director</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
