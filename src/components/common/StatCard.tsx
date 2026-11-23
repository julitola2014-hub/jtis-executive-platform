import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { Sparkline, SparklinePoint } from './Sparkline';
import { CountUp } from './CountUp';

// Full class names so Tailwind can see them. Keyed by the colour family of iconColor.
const ACCENTS: Record<string, string> = {
  blue: 'from-sky-400 to-blue-600',
  sky: 'from-sky-400 to-blue-500',
  emerald: 'from-emerald-400 to-emerald-600',
  green: 'from-lime-crest to-leaf-600',
  amber: 'from-gold-crest to-ember-crest',
  orange: 'from-gold-crest to-ember-crest',
  rose: 'from-rose-400 to-rose-600',
  red: 'from-rose-400 to-rose-600',
  purple: 'from-indigo-400 to-indigo-600',
  indigo: 'from-indigo-400 to-indigo-600',
  teal: 'from-emerald-400 to-sky-500',
  slate: 'from-leaf-400 to-leaf-700',
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  comparisonText: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  iconColor?: string;
  iconBg?: string;
  onClick?: () => void;
  highlight?: boolean;
  sparklineData?: SparklinePoint[] | number[];
  sparklineColor?: string;
  sparklineLabel?: string;
  sparklineDelta?: string;
  sparklineHeight?: number;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  comparisonText,
  trend = 'up',
  trendValue,
  iconColor = 'text-slate-700',
  iconBg = 'bg-slate-100',
  onClick,
  highlight = false,
  sparklineData,
  sparklineColor,
  sparklineLabel = 'Term Trajectory',
  sparklineDelta,
  sparklineHeight = 26,
}) => {
  const family = (iconColor.match(/text-([a-z]+)-/) || [])[1] || 'slate';
  const accent = ACCENTS[family] || ACCENTS.slate;
  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden bg-white rounded-2xl border p-4 sm:p-5 shadow-xs transition-all duration-200 flex flex-col justify-between ${
        highlight
          ? 'border-indigo-300 ring-2 ring-indigo-200'
          : 'border-slate-200/80 hover:border-slate-300'
      } ${onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''}`}
    >
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} />
      <span aria-hidden="true" className={`absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br ${accent} opacity-10 group-hover:opacity-20 transition-opacity`} />
      <div>
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              {label}
            </span>
            <div className="text-2xl font-display font-bold tracking-tight text-slate-900 tabular-nums">
              <CountUp value={value} />
            </div>
          </div>
          <div className={`relative p-2.5 rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm shrink-0 group-hover:scale-105 transition-transform`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>

        {/* Embedded Mini Sparkline Trajectory (if provided) */}
        {sparklineData && sparklineData.length > 1 && (
          <div className="mt-3 pt-2.5 border-t border-slate-100/90">
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
              <span className="font-semibold text-slate-500">{sparklineLabel}</span>
              {sparklineDelta && (
                <span className={`font-bold tabular-nums ${trend === 'up' ? 'text-emerald-600' : 'text-slate-600'}`}>
                  {sparklineDelta}
                </span>
              )}
            </div>
            <Sparkline
              data={sparklineData}
              color={sparklineColor || (trend === 'up' ? '#4f46e5' : '#059669')}
              height={sparklineHeight}
              strokeWidth={1.8}
              showArea={true}
              showEndpointDot={true}
              showTooltip={true}
            />
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-500">
        {trendValue && (
          <span
            className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${
              trend === 'up'
                ? 'text-emerald-600'
                : trend === 'down'
                ? 'text-rose-600'
                : 'text-slate-600'
            }`}
          >
            {trend === 'up' && <TrendingUp className="w-3.5 h-3.5" />}
            {trend === 'down' && <TrendingDown className="w-3.5 h-3.5" />}
            {trendValue}
          </span>
        )}
        <span>{comparisonText}</span>
      </div>
    </div>
  );
};

