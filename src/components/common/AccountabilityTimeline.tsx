import React from 'react';
import { TimelineEvent } from '../../types';
import { CheckCircle2, Clock, AlertCircle, ArrowRight } from 'lucide-react';

interface AccountabilityTimelineProps {
  events: TimelineEvent[];
  isResolved?: boolean;
}

export const AccountabilityTimeline: React.FC<AccountabilityTimelineProps> = ({
  events,
  isResolved = false,
}) => {
  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {events.map((event, index) => {
        const isLatest = index === events.length - 1;
        return (
          <div key={event.id || index} className="relative group">
            {/* Timeline marker */}
            <div
              className={`absolute -left-[27px] top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center bg-white ${
                isLatest && !isResolved
                  ? 'border-amber-500 text-amber-500 ring-4 ring-amber-50'
                  : isResolved && isLatest
                  ? 'border-emerald-500 text-emerald-500 ring-4 ring-emerald-50'
                  : 'border-slate-300 text-slate-400'
              }`}
            >
              {isResolved && isLatest ? (
                <CheckCircle2 className="w-3 h-3 fill-emerald-500 text-white" />
              ) : isLatest ? (
                <Clock className="w-3 h-3" />
              ) : (
                <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              )}
            </div>

            {/* Content box */}
            <div className="bg-slate-50/80 rounded-lg border border-slate-200/80 p-3.5 hover:bg-slate-50 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {event.actor}
                  </span>
                  <span className="text-xs text-slate-500 font-medium px-1.5 py-0.2 bg-white rounded border border-slate-200">
                    {event.role}
                  </span>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {event.timestamp}
                </span>
              </div>

              <p className="text-xs font-medium text-slate-700 mt-1">
                {event.action}
              </p>

              {event.statusChange && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                  <span className="line-through text-slate-400">
                    {event.statusChange.from}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400" />
                  <span className="font-semibold text-slate-800">
                    {event.statusChange.to}
                  </span>
                </div>
              )}

              {event.note && (
                <div className="mt-2 text-xs text-slate-600 bg-white/90 p-2.5 rounded border border-slate-200/60 leading-relaxed">
                  {event.note}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {!isResolved && (
        <div className="relative pl-1 flex items-center gap-2 text-xs font-medium text-amber-700">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          <span>Matter currently pending further operational resolution</span>
        </div>
      )}
    </div>
  );
};
