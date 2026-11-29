import React from 'react';
import { AlertTriangle, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import type { LensOverview, OverviewMetric } from '../../../shared/executiveOverview';

/** The wording used everywhere a figure has no records behind it. */
export const NO_RECORDS = 'No records synced yet';

export function formatMetricValue(m: OverviewMetric): string {
  if (m.value == null) return '—';
  return m.unit === 'percent' ? `${m.value}%` : String(m.value);
}

const Ring: React.FC<{ value: number; size?: number }> = ({ value, size = 96 }) => {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(100, Math.max(0, value));
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-200" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (v / 100) * c}
        className="stroke-jtis-700"
      />
    </svg>
  );
};

export const StatusPill: React.FC<{ status: OverviewMetric['status'] }> = ({ status }) => {
  if (status === 'MET')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-jtis-50 px-2.5 py-0.5 text-xs font-semibold text-jtis-800 ring-1 ring-jtis-200">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> On target
      </span>
    );
  if (status === 'MISSED')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800 ring-1 ring-rose-200">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Below target
      </span>
    );
  if (status === 'RESTRICTED')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Restricted
      </span>
    );
  if (status === 'AWAITING')
    return (
      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
        Awaiting data
      </span>
    );
  return null;
};

/** A lens tile: ring for rates, a large figure for counts, an explicit empty state when there is nothing to compute. */
export const MetricTile: React.FC<{ metric: OverviewMetric; onInspect: (m: OverviewMetric) => void }> = ({
  metric,
  onInspect,
}) => {
  const empty = metric.value == null;
  return (
    <button
      type="button"
      onClick={() => onInspect(metric)}
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-jtis-500 focus-visible:outline-2 focus-visible:outline-jtis-600"
    >
      <span className="text-sm font-semibold text-slate-700">{metric.label}</span>
      <span className="mt-4 flex items-center gap-4">
        {!empty && metric.unit === 'percent' ? (
          <span className="relative grid place-items-center">
            <Ring value={metric.value as number} />
            <span className="absolute font-display text-xl font-semibold tabular-nums text-jtis-900">
              {metric.value}%
            </span>
          </span>
        ) : (
          <span
            className={`font-display text-5xl font-semibold tabular-nums ${empty ? 'text-slate-300' : 'text-jtis-900'}`}
            aria-label={empty ? 'No value yet' : undefined}
          >
            {formatMetricValue(metric)}
          </span>
        )}
        <span className="min-w-0">
          <StatusPill status={metric.status} />
        </span>
      </span>
      <span className="mt-3 text-sm leading-snug text-slate-600">{metric.caption}</span>
      {metric.target && <span className="mt-1 text-sm text-slate-500">Target: {metric.target}</span>}
      <span className="mt-auto pt-3 text-sm font-semibold text-jtis-700 group-hover:underline">
        How this is calculated
      </span>
    </button>
  );
};

const DetailTile: React.FC<{ metric: OverviewMetric }> = ({ metric }) => {
  const empty = metric.value == null;
  return (
    <div className="p-5">
      <p className="text-sm font-semibold text-slate-700">{metric.label}</p>
      <p
        className={`mt-1 font-display text-4xl font-semibold tabular-nums ${empty ? 'text-slate-300' : 'text-jtis-900'}`}
        aria-label={empty ? 'No value yet' : undefined}
      >
        {formatMetricValue(metric)}
      </p>
      <p className="mt-1 text-sm leading-snug text-slate-600">{metric.caption}</p>
    </div>
  );
};

export const LensPanel: React.FC<{
  lens: LensOverview | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onInspect: (m: OverviewMetric) => void;
  detailsTitle: string;
  detailsIcon: React.ReactNode;
}> = ({ lens, loading, error, onRetry, onInspect, detailsTitle, detailsIcon }) => {
  if (loading && !lens) {
    return (
      <div
        className="grid grid-cols-1 gap-5 md:grid-cols-3"
        role="status"
        aria-busy="true"
        aria-label="Loading figures"
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-slate-100" />
        ))}
      </div>
    );
  }
  if (error && !lens) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-5 text-sm text-rose-900"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-300 bg-white px-3 font-semibold text-rose-900 hover:bg-rose-100"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }
  if (!lens) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {lens.tiles.map((m) => (
          <MetricTile key={m.id} metric={m} onInspect={onInspect} />
        ))}
      </div>

      {lens.details.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <h3 className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 font-display text-lg font-semibold text-jtis-900">
            {detailsIcon}
            {detailsTitle}
          </h3>
          <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
            {lens.details.map((m) => (
              <DetailTile key={m.id} metric={m} />
            ))}
          </div>
        </section>
      )}

      {lens.notConnected.length > 0 && (
        <section className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">Not connected yet</h3>
          <p className="mt-1 text-sm text-slate-600">
            {NO_RECORDS}. These were shown with fixed placeholder figures before; they appear again once there is data
            behind them.
          </p>
          <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
            {lens.notConnected.map((n) => (
              <li key={n.label} className="text-slate-700">
                <span className="font-semibold text-slate-900">{n.label}</span>
                <span className="text-slate-600"> · {n.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
