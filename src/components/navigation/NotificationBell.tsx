import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Bell, Check, AlertCircle, X, Sparkles, RefreshCw, Briefcase } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { appFetch, openAuthenticatedEventSource } from '../../utils/apiResolution';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  createdAt?: string;
  read: boolean;
  readAt?: string;
  type?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  targetId?: string;
  targetType?:
    | 'issue'
    | 'report'
    | 'staff'
    | 'student'
    | 'complaint'
    | 'medical'
    | 'voucher'
    | 'task'
    | 'fleet'
    | 'leave'
    | 'attendance'
    | 'approval'
    | 'general';
  ownerRole?: string;
  actorName?: string;
  department?: string;
}

interface NotificationBellProps {
  onNotificationSelect?: (notification: NotificationItem) => void;
  className?: string;
}

const STREAM_REFRESH_EVENTS = new Set([
  'NOTIFICATION_CREATED',
  'NOTIFICATION_SYNCED',
  'REPORT_SUBMITTED',
  'REPORT_UPDATED',
  'DAILY_REPORT_INGESTED',
  'HOD_REPORT_UPLOADED',
  'STAFF_REPORT_UPLOADED',
  'VOUCHER_MUTATION',
  'FLEET_LOG_CREATED',
  'FLEET_LOG_MUTATED',
  'STAFF_LEAVE_CREATED',
  'STAFF_LEAVE_UPDATED',
  'ATTENDANCE_LOGGED',
  'ISSUE_MUTATION',
  'COMPLAINT_MUTATION',
  'SUBMISSION_RESOLVED',
]);

function formatNotificationTime(notif: NotificationItem): string {
  const iso = notif.createdAt;
  if (!iso) return notif.timestamp || 'Just now';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return notif.timestamp || iso;

  const diffMs = Date.now() - ts;
  if (diffMs >= 0 && diffMs < 60 * 1000) return 'Just now';
  if (diffMs >= 0 && diffMs < 60 * 60 * 1000) {
    return `${Math.max(1, Math.floor(diffMs / 60000))}m ago`;
  }
  if (diffMs >= 0 && diffMs < 24 * 60 * 60 * 1000) {
    return `${Math.max(1, Math.floor(diffMs / 3600000))}h ago`;
  }

  try {
    return new Intl.DateTimeFormat('en-NG', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return notif.timestamp || iso;
  }
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  onNotificationSelect,
  className = '',
}) => {
  const {
    currentUser,
    setSelectedIssueId,
    setSelectedReportId,
    setActiveTab,
  } = useSchool();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');

  const menuRef = useRef<HTMLDivElement>(null);

  const fetchActiveNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await appFetch('/api/notifications', {
        headers: {
          'x-user-role': currentUser.role || '',
          'x-user-id': currentUser.id || '',
          'x-user-name': currentUser.name || '',
          'x-user-department': currentUser.department || '',
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch notifications: HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
        setSyncError(null);
      }
    } catch (err: any) {
      console.warn('Notification bell server fetch warning:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser.role, currentUser.id, currentUser.name, currentUser.department]);

  const handleSyncStaffWork = async () => {
    setIsLoading(true);
    try {
      const res = await appFetch('/api/notifications/sync-staff-work', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role || '',
          'x-user-id': currentUser.id || '',
          'x-user-name': currentUser.name || '',
          'x-user-department': currentUser.department || '',
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
          setSyncError(null);
          return;
        }
      }
      await fetchActiveNotifications();
    } catch {
      await fetchActiveNotifications();
    } finally {
      setIsLoading(false);
    }
  };

  // Initial fetch, periodic sync, and real-time SSE stream listener
  useEffect(() => {
    fetchActiveNotifications();

    const interval = setInterval(fetchActiveNotifications, 30000);

    let eventSource: EventSource | null = null;
    let disposed = false;
    if (typeof EventSource !== 'undefined') {
      // EventSource cannot send headers, so the stream carries the Supabase token as ?access_token= (server allows this for the stream route only).
      openAuthenticatedEventSource('/api/realtime/stream')
        .then((es) => {
          if (!es) return;
          if (disposed) {
            es.close();
            return;
          }
          eventSource = es;
          es.onmessage = (event) => {
            try {
              const parsed = JSON.parse(event.data);
              if (parsed?.type && STREAM_REFRESH_EVENTS.has(parsed.type)) {
                fetchActiveNotifications();
              }
            } catch {
              // ignore keepalive/unparsed lines
            }
          };
        })
        .catch(() => {
          // non-fatal if SSE unsupported
        });
    }

    return () => {
      disposed = true;
      clearInterval(interval);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [fetchActiveNotifications]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const handleMarkAsRead = async (notif: NotificationItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (notif.read) {
      handleItemNavigation(notif);
      return;
    }

    const previousState = [...notifications];
    setNotifications((prev) =>
      prev.map((item) => (item.id === notif.id ? { ...item, read: true } : item))
    );
    setSyncError(null);

    try {
      const res = await appFetch(`/api/notifications/${encodeURIComponent(notif.id)}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role || '',
          'x-user-id': currentUser.id || '',
          'x-user-name': currentUser.name || '',
        },
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Server rejected read update');
      }

      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch (err: any) {
      console.error('Failed to sync read status:', err);
      setNotifications(previousState);
      setSyncError('Failed to sync read status. Please try again.');
      setTimeout(() => {
        setSyncError((curr) =>
          curr === 'Failed to sync read status. Please try again.' ? null : curr
        );
      }, 4000);
      return;
    }

    handleItemNavigation(notif);
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    const previousState = [...notifications];
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    setSyncError(null);

    try {
      const res = await appFetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role || '',
          'x-user-id': currentUser.id || '',
          'x-user-name': currentUser.name || '',
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch (err: any) {
      console.error('Failed to sync mark all read:', err);
      setNotifications(previousState);
      setSyncError('Failed to sync read status. Please try again.');
      setTimeout(() => setSyncError(null), 4000);
    }
  };

  const handleItemNavigation = (notif: NotificationItem) => {
    if (onNotificationSelect) {
      onNotificationSelect(notif);
    }

    switch (notif.targetType) {
      case 'issue':
        if (notif.targetId) setSelectedIssueId(notif.targetId);
        setActiveTab('issues');
        break;
      case 'report':
        if (notif.targetId) setSelectedReportId(notif.targetId);
        setActiveTab('hod-reports');
        break;
      case 'voucher':
        setActiveTab('budget-requisitions');
        break;
      case 'task':
      case 'approval':
        setActiveTab('unified-approvals');
        break;
      case 'fleet':
        setActiveTab('fleet-ops');
        break;
      case 'leave':
        setActiveTab('hr-suite');
        break;
      case 'attendance':
        setActiveTab('daily-roster');
        break;
      case 'staff':
        setActiveTab('staff');
        break;
      case 'student':
        setActiveTab('students');
        break;
      case 'complaint':
        setActiveTab('complaints');
        break;
      case 'medical':
        setActiveTab('healing-bay');
        break;
      default:
        setActiveTab('unified-approvals');
        break;
    }

    setIsOpen(false);
  };

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'unread') {
      return notifications.filter((n) => !n.read);
    }
    return notifications;
  }, [notifications, activeFilter]);

  return (
    <div className={`relative ${className}`} ref={menuRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            fetchActiveNotifications();
          }
        }}
        aria-label="Notifications"
        title="Live Staff Work & Institutional Notifications"
        className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" />

        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center border-2 border-white tabular-nums shadow-xs animate-in zoom-in-75 duration-150">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden text-left animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                Staff Activity & Alerts
              </span>
              {unreadCount > 0 ? (
                <span className="px-2 py-0.5 text-[10.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-full tabular-nums">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full">
                  All caught up
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold transition-colors cursor-pointer"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={handleSyncStaffWork}
                title="Sync latest staff work notifications"
                className="text-slate-400 hover:text-slate-700 p-1 rounded transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </div>
          </div>

          {syncError && (
            <div className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{syncError}</span>
              </div>
              <button
                onClick={() => setSyncError(null)}
                className="text-amber-700 hover:text-amber-950 p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="px-3.5 py-2 border-b border-slate-100 flex items-center gap-1.5 text-xs bg-white">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-2.5 py-1 rounded-md font-semibold text-[11px] transition-colors cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveFilter('unread')}
              className={`px-2.5 py-1 rounded-md font-semibold text-[11px] transition-colors cursor-pointer ${
                activeFilter === 'unread'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-1">
                <Sparkles className="w-5 h-5 mx-auto text-slate-300 mb-1" />
                <div className="font-semibold text-slate-600">No notifications</div>
                <p className="text-[11px]">
                  {activeFilter === 'unread'
                    ? 'You have cleared all unread staff work notifications.'
                    : 'Live staff reports, vouchers, leave requests, and fleet activity will appear here.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={(e) => handleMarkAsRead(notif, e)}
                  className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer text-left relative group ${
                    !notif.read ? 'bg-indigo-50/30' : 'bg-white'
                  }`}
                >
                  {!notif.read && (
                    <span className="absolute left-0 top-3 bottom-3 w-1 bg-indigo-600 rounded-r" />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {notif.priority === 'CRITICAL' && (
                        <span className="px-1.5 py-0.2 text-[9.5px] font-black bg-rose-100 text-rose-800 rounded uppercase tracking-wider shrink-0">
                          CRITICAL
                        </span>
                      )}
                      {notif.priority === 'HIGH' && (
                        <span className="px-1.5 py-0.2 text-[9.5px] font-black bg-amber-100 text-amber-800 rounded uppercase tracking-wider shrink-0">
                          HIGH
                        </span>
                      )}
                      <span
                        className={`text-xs truncate ${
                          !notif.read ? 'font-bold text-slate-950' : 'font-medium text-slate-700'
                        }`}
                      >
                        {notif.title}
                      </span>
                    </div>

                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {formatNotificationTime(notif)}
                    </span>
                  </div>

                  <p
                    className={`text-xs mt-1 line-clamp-2 ${
                      !notif.read ? 'text-slate-700' : 'text-slate-500'
                    }`}
                  >
                    {notif.message}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      {notif.department && (
                        <span className="inline-flex items-center gap-1 text-slate-600 font-medium truncate">
                          <Briefcase className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                          <span className="truncate">{notif.department}</span>
                        </span>
                      )}
                      {!notif.department && (
                        <span className="capitalize">{notif.type?.replace(/_/g, ' ') || 'Staff Activity'}</span>
                      )}
                    </div>

                    {!notif.read ? (
                      <span className="text-indigo-600 font-semibold group-hover:underline shrink-0">
                        Open & mark read
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3 text-emerald-600" /> Read
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-2.5 border-t border-slate-100 bg-slate-50/50 text-center text-[11px] text-slate-500">
            <span>© 2026 Julitola International Schools · Real-Time Staff Work Feed</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
