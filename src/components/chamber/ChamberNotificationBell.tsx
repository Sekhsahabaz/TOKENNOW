import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Settings,
  Check,
  CheckCheck,
  Clock,
  User,
  AlertTriangle,
  Stethoscope,
  X,
  ExternalLink,
  Sparkles,
  Zap
} from 'lucide-react';
import { api } from '../../utils/api';
import { soundAlert } from '../../utils/soundAlert';
import { ChamberNotificationSettingsModal } from './ChamberNotificationSettingsModal';
import type { ChamberNotification, ChamberNotificationSettings } from '../../types/index';

interface ChamberNotificationBellProps {
  chamberId: string;
  onNotificationClick?: (notification: ChamberNotification) => void;
}

export const ChamberNotificationBell: React.FC<ChamberNotificationBellProps> = ({
  chamberId,
  onNotificationClick,
}) => {
  const [notifications, setNotifications] = useState<ChamberNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [settings, setSettings] = useState<ChamberNotificationSettings | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [lastNotificationId, setLastNotificationId] = useState<string | null>(null);
  const [recentPopup, setRecentPopup] = useState<ChamberNotification | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch notifications and settings
  const fetchNotifications = async () => {
    try {
      const res = await api.getChamberNotifications(chamberId);
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
        if (res.settings) {
          setSettings(res.settings);
        }

        // Check for newly arrived notification
        const newest = res.notifications?.[0];
        if (newest && lastNotificationId && newest.id !== lastNotificationId && !newest.isRead) {
          handleIncomingNotification(newest, res.settings);
        }
        if (newest) {
          setLastNotificationId(newest.id);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    if (chamberId) {
      fetchNotifications();
    }
  }, [chamberId]);

  // Handle new incoming notification event
  const handleIncomingNotification = (notif: ChamberNotification, notifSettings: ChamberNotificationSettings | null) => {
    const curSettings = notifSettings || settings;
    if (curSettings && curSettings.soundEnabled) {
      soundAlert.play(curSettings.audioTrack || 'chime', curSettings.volume ?? 80);
      if (curSettings.repeatAlerts && (curSettings.repeatCount || 2) > 1) {
        setTimeout(() => {
          soundAlert.play(curSettings.audioTrack || 'chime', curSettings.volume ?? 80);
        }, 1200);
      }
    }

    if (curSettings && curSettings.desktopAlertsEnabled && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(notif.title, {
          body: notif.message,
          icon: '/favicon.ico'
        });
      } catch (e) {
        console.warn('Desktop notification error:', e);
      }
    }

    setRecentPopup(notif);
    setTimeout(() => {
      setRecentPopup(null);
    }, 6000);
  };

  // Real-Time SSE Listener
  useEffect(() => {
    const eventSource = new EventSource('/api/events');

    eventSource.addEventListener('CHAMBER_NOTIFICATION', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data.chamberId === chamberId) {
          fetchNotifications();
          if (data.notification) {
            handleIncomingNotification(data.notification, settings);
          }
        }
      } catch (err) {
        console.error('Error handling CHAMBER_NOTIFICATION SSE:', err);
      }
    });

    eventSource.addEventListener('STATE_CHANGED', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (!data.chamberId || data.chamberId === chamberId) {
          fetchNotifications();
        }
      } catch (err) {
        console.error('Error handling STATE_CHANGED SSE:', err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [chamberId, settings]);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await api.markChamberNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllChamberNotificationsRead(chamberId);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const formatRelativeTime = (isoString: string) => {
    try {
      const now = Date.now();
      const time = new Date(isoString).getTime();
      const diffSec = Math.floor((now - time) / 1000);
      if (diffSec < 60) return 'Just now';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHours = Math.floor(diffMin / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return new Date(isoString).toLocaleDateString();
    } catch {
      return '';
    }
  };

  const getEventBadge = (type: string) => {
    switch (type) {
      case 'TOKEN_BOOKED':
        return { label: 'Online Booking', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60' };
      case 'WALK_IN_TOKEN':
        return { label: 'Desk Walk-in', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/60' };
      case 'TOKEN_CANCELLED':
        return { label: 'Cancelled', bg: 'bg-rose-50 text-rose-700 border-rose-200/60' };
      case 'SESSION_DELAY_ANNOUNCED':
        return { label: 'Delay Notice', bg: 'bg-amber-50 text-amber-700 border-amber-200/60' };
      case 'DOCTOR_STATUS_CHANGED':
        return { label: 'Shift Update', bg: 'bg-blue-50 text-blue-700 border-blue-200/60' };
      default:
        return { label: 'Chamber Alert', bg: 'bg-slate-50 text-slate-700 border-slate-200/60' };
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-xl bg-white/90 border border-slate-200 text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 hover:border-emerald-200 transition-all shadow-2xs flex items-center justify-center group"
        title="Chamber Notifications"
      >
        <Bell className={`w-5 h-5 transition-transform group-hover:scale-110 ${unreadCount > 0 ? 'text-emerald-600 animate-pulse' : 'text-slate-600'}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-emerald-600 text-[11px] font-bold text-white shadow-sm ring-2 ring-white animate-bounce">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Instant Popup Toast for Desk Reception */}
      {recentPopup && (
        <div className="fixed top-16 left-3 right-3 sm:left-auto sm:right-6 sm:w-96 sm:max-w-sm z-[100] bg-white rounded-2xl p-4 shadow-2xl border-2 border-emerald-500 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="font-bold text-xs uppercase tracking-wider text-emerald-700">
                New Reception Alert
              </span>
            </div>
            <button
              onClick={() => setRecentPopup(null)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2 font-bold text-slate-900 text-sm">{recentPopup.title}</div>
          <div className="text-xs text-slate-600 mt-1 leading-relaxed">{recentPopup.message}</div>
          {recentPopup.tokenNumber && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-mono font-bold border border-emerald-200">
              Token #{recentPopup.tokenNumber}
            </div>
          )}
        </div>
      )}

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute top-16 sm:top-auto left-3 right-3 sm:left-auto sm:right-0 sm:mt-2 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50/90">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-600" />
              <h4 className="font-bold text-slate-900 text-sm">Chamber Alerts</h4>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold bg-emerald-100 text-emerald-800 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsSettingsOpen(true);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
                title="Audio and Notification Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-12 px-6 text-center text-slate-400">
                <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-1" />
                <p className="text-xs font-semibold text-slate-600">No notifications yet</p>
                <p className="text-[11px] text-slate-400 mt-1">Real-time alerts for bookings and walk-ins will appear here.</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const badge = getEventBadge(notif.eventType);
                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.isRead) handleMarkAsRead(notif.id);
                      if (onNotificationClick) onNotificationClick(notif);
                    }}
                    className={`p-3.5 transition-colors cursor-pointer flex gap-3 items-start ${
                      notif.isRead ? 'bg-white hover:bg-slate-50/70 opacity-80' : 'bg-emerald-50/30 hover:bg-emerald-50/60'
                    }`}
                  >
                    <div className="mt-0.5">
                      <div className={`w-2 h-2 rounded-full mt-1.5 ${notif.isRead ? 'bg-transparent' : 'bg-emerald-600 ring-2 ring-emerald-200'}`} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${badge.bg}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 leading-tight">
                        {notif.title}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </div>

                      {(notif.tokenNumber || notif.patientName) && (
                        <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-500">
                          {notif.tokenNumber && (
                            <span className="font-mono font-bold text-emerald-700 bg-emerald-50/80 px-1.5 py-0.5 rounded border border-emerald-200/50">
                              #{notif.tokenNumber}
                            </span>
                          )}
                          {notif.patientName && (
                            <span className="truncate flex items-center gap-1">
                              <User className="w-3 h-3 text-slate-400" />
                              {notif.patientName}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Controls */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              {settings?.soundEnabled ? (
                <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <Volume2 className="w-3.5 h-3.5" /> Sound Active ({settings.audioTrack || 'chime'})
                </span>
              ) : (
                <span className="flex items-center gap-1 text-slate-400">
                  <VolumeX className="w-3.5 h-3.5" /> Sound Muted
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setIsSettingsOpen(true);
              }}
              className="text-emerald-700 font-bold hover:text-emerald-800"
            >
              Sound Settings
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <ChamberNotificationSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        chamberId={chamberId}
        onSettingsSaved={(newSettings) => setSettings(newSettings)}
      />
    </div>
  );
};
