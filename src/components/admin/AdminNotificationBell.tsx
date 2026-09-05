import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, CheckCheck, Trash2, X, Sparkles, Building2, CreditCard, Clock, AlertTriangle, Megaphone } from 'lucide-react';
import { api } from '../../utils/api';
import { soundEffects } from '../../utils/soundEffects';
import type { ChamberNotification } from '../../types/index';

export const AdminNotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ChamberNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await api.getAdminNotifications();
      if (res.success) {
        setNotifications(res.notifications || []);
        const unread = (res.notifications || []).filter((n) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch {
      // ignore network errors
    }
  };

  useEffect(() => {
    fetchNotifications();

    // SSE Realtime connection
    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (
          ['CHAMBER_NOTIFICATION', 'TOKEN_BOOKED', 'NEW_CHAMBER_REGISTERED', 'STATE_CHANGED', 'TOKEN_CALLED'].includes(
            data.type
          )
        ) {
          fetchNotifications();
          soundEffects.playHospitalChime();
        }
      } catch {
        // ignore parsing error
      }
    };

    // Close on outside click
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      eventSource.close();
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleMarkOneRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.markAdminNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAdminNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const getRelativeTime = (dateStr: string) => {
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return 'Just now';
      if (mins === 1) return '1 min ago';
      if (mins < 60) return `${mins} min ago`;
      const hrs = Math.floor(mins / 60);
      if (hrs === 1) return '1 hr ago';
      if (hrs < 24) return `${hrs} hrs ago`;
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return 'Recent';
    }
  };

  const getNotificationIcon = (notif: ChamberNotification) => {
    const type = notif.eventType as string;
    if (type === 'NEW_CHAMBER_REGISTERED') {
      return <span className="text-base">🏥</span>;
    }
    if (type === 'TOKEN_BOOKED' || notif.title.includes('Booking') || notif.title.includes('Payment')) {
      return <span className="text-base">💳</span>;
    }
    if (type === 'DOCTOR_DELAYED' || type === 'QUEUE_DELAY') {
      return <span className="text-base">⚠️</span>;
    }
    if (type === 'TOKEN_CALLED') {
      return <span className="text-base">📢</span>;
    }
    return <span className="text-base">🔔</span>;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        className="p-2 sm:p-2.5 rounded-xl border border-purple-800/80 bg-purple-950/60 hover:bg-purple-900/60 text-purple-200 hover:text-white transition-colors cursor-pointer relative shadow-sm min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
        title="Admin Notifications"
        id="btn-admin-notifications-bell"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center shadow-md animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:mt-2 w-[calc(100vw-24px)] sm:w-96 bg-slate-900 rounded-3xl shadow-2xl border border-purple-800 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[85vh] flex flex-col"
          id="admin-notification-popup"
        >
          {/* Header */}
          <div className="p-4 bg-slate-950/90 border-b border-purple-900/60 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-purple-300 hover:text-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  id="btn-admin-mark-all-read"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-purple-400" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                id="btn-close-admin-notifications"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto divide-y divide-slate-800/80 p-2 flex-1 space-y-1.5">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Bell className="w-8 h-8 mx-auto text-slate-600" />
                <p className="text-xs font-bold text-slate-300">No platform alerts yet</p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  New chamber signups, verified token payments, and OPD status changes will appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl transition-colors ${
                    item.isRead
                      ? 'bg-slate-900/60 hover:bg-slate-800/60 text-slate-300'
                      : 'bg-purple-950/40 hover:bg-purple-950/60 text-white border border-purple-800/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-slate-800 border border-purple-900/50 flex items-center justify-center shrink-0">
                      {getNotificationIcon(item)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-white truncate">
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                          {getRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 mt-1 leading-relaxed line-clamp-2">
                        {item.message}
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-800/50">
                        <span className="text-[10px] text-purple-400 font-mono">
                          {item.tokenNumber ? `Token ${item.tokenNumber}` : item.doctorName || 'Platform Event'}
                        </span>

                        {!item.isRead && (
                          <button
                            onClick={(e) => handleMarkOneRead(item.id, e)}
                            className="text-[10px] text-purple-300 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3 text-purple-400" />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-slate-950 border-t border-purple-950 text-center text-[10px] text-slate-500">
            Realtime Super Admin Telemetry • TokenNow Network
          </div>
        </div>
      )}
    </div>
  );
};
