import React from 'react';
import { Priority, IssueStatus, ReportStatus } from '../../types';

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const styles: Record<Priority, { dot: string; text: string; label: string }> = {
    CRITICAL: {
      dot: 'bg-rose-500',
      text: 'text-rose-700 font-semibold',
      label: 'Critical',
    },
    HIGH: {
      dot: 'bg-amber-500',
      text: 'text-amber-700 font-medium',
      label: 'High',
    },
    MEDIUM: {
      dot: 'bg-yellow-500',
      text: 'text-yellow-800 font-normal',
      label: 'Medium',
    },
    LOW: {
      dot: 'bg-slate-400',
      text: 'text-slate-600 font-normal',
      label: 'Low',
    },
  };

  const current = styles[priority] || styles.LOW;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${current.text} tracking-tight whitespace-nowrap`}>
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} aria-hidden="true" />
      <span>{current.label}</span>
    </span>
  );
};

export const StatusBadge: React.FC<{ status: IssueStatus | ReportStatus | string }> = ({ status }) => {
  const getBadgeStyle = (st: string) => {
    switch (st) {
      case 'Approved':
      case 'Resolved':
      case 'Closed':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
        };
      case 'In Progress':
      case 'Assigned':
      case 'Investigating':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
        };
      case 'Escalated':
      case 'Critical':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
        };
      case 'Submitted':
      case 'Under Review':
      case 'Waiting for Action':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
        };
      case 'Returned for Correction':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
        };
      default:
        return {
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          dot: 'bg-slate-400',
        };
    }
  };

  const style = getBadgeStyle(status);

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs rounded border ${style.bg} font-medium whitespace-nowrap`}>
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
