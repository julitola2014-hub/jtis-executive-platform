import React from 'react';
import { Sparkline, SparklinePoint } from './Sparkline';
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';

export interface MetricTrendIndicatorProps {
  title?: string;
  currentValue: string | number;
  trajectoryLabel?: string;
  trajectoryDelta?: string;
  trajectoryDirection?: 'up' | 'down' | 'neutral';
  data: SparklinePoint[];
  color?: string;
  height?: number;
  compact?: boolean;
  baselineLabel?: string;
  targetLabel?: string;
  className?: string;
}

export const MetricTrendIndicator: React.FC<MetricTrendIndicatorProps> = ({
  title,
  currentValue,
  trajectoryLabel = 'Term Trajectory',
  trajectoryDelta,
  trajectoryDirection = 'up',
  data,
  color = '#19694d',
  height = 36,
  compact = false,
  baselineLabel,
  targetLabel,
  className = '',
}) => {
  const values = data.map((d) => d.value);
  const firstVal = values[0] || 0;
  const lastVal = values[values.length - 1] || 0;
  const calculatedDelta = trajectoryDelta || `${lastVal >= firstVal ? '+' : ''}${(lastVal - firstVal).toFixed(1)}%`;
  const isPositive = trajectoryDirection === 'up' || (trajectoryDirection !== 'down' && lastVal >= firstVal);

  if (compact) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-500 font-medium">{trajectoryLabel}</span>
          <span
            className={`inline-flex items-center gap-0.5 font-bold tabular-nums px-1.5 py-0.5 rounded text-[10px] ${
              isPositive
                ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                : 'text-rose-700 bg-rose-50 border border-rose-200'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-2.5 h-2.5" />
            ) : (
              <TrendingDown className="w-2.5 h-2.5" />
            )}
            <span>{calculatedDelta}</span>
          </span>
        </div>
        <div className="py-0.5">
          <Sparkline
            data={data}
            color={color}
            height={height}
            strokeWidth={1.8}
            showArea={true}
            showEndpointDot={true}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
          <span>{data[0]?.label || 'Wk 1'}</span>
          <span>{data[data.length - 1]?.label || 'Latest'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          {title && <div className="text-xs font-bold text-slate-800">{title}</div>}
          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
            <span>{trajectoryLabel}</span>
            {baselineLabel && (
              <span className="text-slate-400">· Baseline: {baselineLabel}</span>
            )}
          </div>
        </div>

        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1 font-bold text-xs px-2 py-0.5 rounded-full ${
              isPositive
                ? 'text-emerald-700 bg-emerald-100 border border-emerald-200'
                : 'text-rose-700 bg-rose-100 border border-rose-200'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            <span>{calculatedDelta}</span>
          </span>
          {targetLabel && (
            <div className="text-[10px] text-slate-400 mt-0.5">
              Target: {targetLabel}
            </div>
          )}
        </div>
      </div>

      {/* Sparkline Visualization */}
      <div className="py-1">
        <Sparkline
          data={data}
          color={color}
          height={height}
          strokeWidth={2}
          showArea={true}
          showEndpointDot={true}
          showTooltip={true}
        />
      </div>

      {/* Timeline Milestones Row */}
      <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-between text-[10px] text-slate-500 font-medium">
        {data.map((point, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span className="text-slate-400 text-[9px]">{point.label}</span>
            <span className="font-semibold text-slate-700 tabular-nums">{point.formattedValue || `${point.value}%`}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ========================================================
// Pre-configured Term Trajectory Datasets for Julitola
// ========================================================

/**
 * Retention Forecast Trajectory across Term 1:
 * Begins with audited 97.3% resumption census and traces weekly cohort observations
 * to current 95.8% EOY forecast (within the 94.9% - 96.5% corridor).
 */
export const RETENTION_FORECAST_TRAJECTORY: SparklinePoint[] = [
  { label: 'Wk 1', value: 97.3, formattedValue: '97.3%', note: 'Term 1 Resumption (248/255 continuing)' },
  { label: 'Wk 2', value: 97.1, formattedValue: '97.1%', note: 'Intake reconciliation (+2 arrivals)' },
  { label: 'Wk 3', value: 96.8, formattedValue: '96.8%', note: 'Mid-term census stability' },
  { label: 'Wk 4', value: 96.4, formattedValue: '96.4%', note: 'Commute corridor adjustment' },
  { label: 'Wk 5', value: 96.0, formattedValue: '96.0%', note: 'Current term observed retainment' },
  { label: 'Forecast', value: 95.8, formattedValue: '95.8%', note: 'Projected EOY Baseline (Opt: 97.6%)' },
];

/**
 * Staff Attendance Trajectory across Term 1:
 * Traces staff on-duty compliance across the term milestones.
 */
export const STAFF_ATTENDANCE_TRAJECTORY: SparklinePoint[] = [
  { label: 'Wk 1', value: 97.1, formattedValue: '97.1%', note: 'Term opening faculty on duty' },
  { label: 'Wk 2', value: 94.3, formattedValue: '94.3%', note: 'Mid-term rotation duty' },
  { label: 'Wk 3', value: 97.1, formattedValue: '97.1%', note: 'Departmental faculty on duty' },
  { label: 'Wk 4', value: 100.0, formattedValue: '100.0%', note: 'Full register duty' },
  { label: 'Wk 5', value: 96.5, formattedValue: '96.5%', note: 'Verified duty register' },
];
