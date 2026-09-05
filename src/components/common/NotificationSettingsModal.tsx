import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Bell,
  BellRing,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Clock,
  Sparkles,
  Smartphone,
  Check,
  CheckCheck,
  Trash2,
  Send,
  Sliders,
  Radio,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pushNotifications, type NotificationLog } from '../../utils/pushNotifications';
import { api } from '../../utils/api';
import type { ChamberNotification } from '../../types/index';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const {
    isSoundEnabled,
    toggleSound,
    isSpeechEnabled,
    toggleSpeech,
    showToast,
    userTokens,
    currentUser,
    setActiveTrackTokenId,
    setIsTrackerOpen,
  } = useApp();

  // Default to inbox (Notification list) per prompt spec #13
  const [activeTab, setActiveTab] = useState<'inbox' | 'settings'>('inbox');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');
  const [prefs, setPrefs] = useState(pushNotifications.getPreferences());
  const [localHistory, setLocalHistory] = useState<NotificationLog[]>([]);
  const [serverNotifs, setServerNotifs] = useState<ChamberNotification[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  const fetchServerNotifications = async () => {
    try {
      const res = await api.getPatientNotifications(currentUser?.id, currentUser?.phone);
      if (res.success) {
        setServerNotifs(res.notifications || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      setPermissionStatus(pushNotifications.getPermissionStatus());
      setPrefs(pushNotifications.getPreferences());
      setLocalHistory(pushNotifications.getNotificationHistory());
      fetchServerNotifications();
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    const granted = await pushNotifications.requestPermission();
    setPermissionStatus(pushNotifications.getPermissionStatus());
    if (granted) {
      showToast('Push Notifications Enabled', 'You will receive alerts when your token is approaching.', 'success');
      pushNotifications.triggerTestNotification();
    } else {
      showToast('Permission Not Granted', 'You can still receive in-app audio & banner alerts.', 'warning');
    }
  };

  const handleUpdateThreshold = (tokens: number) => {
    const updated = pushNotifications.savePreferences({ alertThresholdTokens: tokens });
    setPrefs(updated);
    showToast('Alert Threshold Updated', `You will be alerted when ${tokens} tokens away from your turn.`, 'info');
  };

  const handleSendTest = () => {
    setIsTesting(true);
    pushNotifications.triggerTestNotification();
    setTimeout(() => {
      setLocalHistory(pushNotifications.getNotificationHistory());
      setIsTesting(false);
      showToast('Test Alert Sent', 'Check your screen and listen for the audio chime.', 'success');
    }, 400);
  };

  const handleClearHistory = () => {
    pushNotifications.clearHistory();
    setLocalHistory([]);
    showToast('History Cleared', 'Notification history has been cleared.', 'info');
  };

  const handleMarkOneRead = async (id: string, isServer: boolean) => {
    if (isServer) {
      try {
        await api.markPatientNotificationRead(id);
        setServerNotifs((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      } catch {
        // ignore
      }
    } else {
      pushNotifications.markAsRead(id);
      setLocalHistory(pushNotifications.getNotificationHistory());
    }
  };

  const handleMarkAllRead = async () => {
    pushNotifications.markAllAsRead();
    setLocalHistory(pushNotifications.getNotificationHistory());

    try {
      await api.markAllPatientNotificationsRead(currentUser?.id, currentUser?.phone);
      setServerNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const handleTrackToken = (tokenId?: string) => {
    if (!tokenId) return;
    setActiveTrackTokenId(tokenId);
    setIsTrackerOpen(true);
    onClose();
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

  // Build Unified Display List
  interface UnifiedItem {
    id: string;
    isServer: boolean;
    type: 'token_confirmed' | 'approaching' | 'called' | 'delayed' | 'general';
    title: string;
    message: string;
    doctorName?: string;
    tokenNumber?: string;
    tokenId?: string;
    timestamp: string;
    isRead: boolean;
    tokensAhead?: number;
  }

  const items: UnifiedItem[] = [];

  // 1. Add server-side notifications
  serverNotifs.forEach((sn) => {
    let type: UnifiedItem['type'] = 'general';
    const ev = sn.eventType as string;
    if (ev === 'TOKEN_BOOKED') type = 'token_confirmed';
    else if (ev === 'TOKEN_APPROACHING') type = 'approaching';
    else if (ev === 'TOKEN_CALLED') type = 'called';
    else if (ev === 'DOCTOR_DELAYED' || ev === 'QUEUE_DELAY') type = 'delayed';

    items.push({
      id: sn.id,
      isServer: true,
      type,
      title: sn.title,
      message: sn.message,
      doctorName: sn.doctorName,
      tokenNumber: sn.tokenNumber,
      tokenId: sn.tokenId,
      timestamp: sn.createdAt,
      isRead: sn.isRead,
      tokensAhead: (sn.metadata?.tokensAhead as number) || undefined,
    });
  });

  // 2. Add local push notification history
  localHistory.forEach((lh) => {
    // avoid duplicates if already present in server items
    if (!items.some((it) => it.tokenNumber === lh.tokenNumber && Math.abs(new Date(it.timestamp).getTime() - new Date(lh.timestamp).getTime()) < 10000)) {
      items.push({
        id: lh.id,
        isServer: false,
        type: lh.type === 'called' ? 'called' : lh.type === 'delayed' ? 'delayed' : 'approaching',
        title: lh.type === 'called' ? '📢 Turn Called' : '🔔 Your turn is approaching',
        message: lh.message,
        doctorName: lh.doctorName,
        tokenNumber: lh.tokenNumber,
        tokenId: lh.tokenId,
        timestamp: lh.timestamp,
        isRead: lh.read,
        tokensAhead: lh.tokensAhead,
      });
    }
  });

  // 3. Synthesize entries for confirmed active tokens if history is currently sparse
  userTokens.forEach((tok) => {
    if (['confirmed', 'waiting', 'next-in-line'].includes(tok.status)) {
      const alreadyHas = items.some((it) => it.tokenId === tok.id && it.type === 'token_confirmed');
      if (!alreadyHas) {
        items.push({
          id: `synth_conf_${tok.id}`,
          isServer: false,
          type: 'token_confirmed',
          title: `🎟️ Token ${tok.tokenNumber} Confirmed`,
          message: `Token ${tok.tokenNumber} confirmed for ${tok.patientName}. Advance ₹20 platform fee verified.`,
          doctorName: tok.doctorName,
          tokenNumber: tok.tokenNumber,
          tokenId: tok.id,
          timestamp: tok.createdAt,
          isRead: true,
        });
      }
    }
  });

  // Sort newest first
  items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const unreadCount = items.filter((it) => !it.isRead).length;

  const thresholdOptions = [
    { value: 5, label: '5 Tokens Away', desc: '~45-50 mins before', tag: 'Early Advance' },
    { value: 3, label: '3 Tokens Away', desc: '~25-30 mins before', tag: 'Recommended' },
    { value: 2, label: '2 Tokens Away', desc: '~15-20 mins before', tag: 'Moderate' },
    { value: 1, label: '1 Token Away', desc: 'Next in line (~10 mins)', tag: 'Urgent' },
  ];

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs"
        id="notification-modal-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="w-[calc(100vw-24px)] max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col mx-auto"
          id="notification-modal-card"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between relative shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-400/20">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black leading-tight">Notifications</h3>
                <span className="text-[10px] font-bold text-amber-400">
                  {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                id="btn-close-notification-modal"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 px-3 pt-2 shrink-0">
            <button
              onClick={() => setActiveTab('inbox')}
              className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'inbox'
                  ? 'border-blue-600 text-blue-700 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Inbox</span>
              {unreadCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-blue-600 text-blue-700 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Chimes & Alerts</span>
            </button>
          </div>

          {/* Body Content */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            {activeTab === 'inbox' ? (
              <div className="space-y-3">
                {/* Actions Row */}
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Recent OPD Dispatches
                  </span>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                    {items.length > 0 && (
                      <button
                        onClick={handleClearHistory}
                        className="text-xs font-bold text-slate-400 hover:text-rose-600 cursor-pointer flex items-center gap-1"
                        title="Clear history"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Notifications List */}
                {items.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 space-y-2">
                    <Bell className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-bold text-slate-700">No notifications yet</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      When your OPD token approaches its turn (3 tokens away), alerts will appear right here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {items.map((item) => {
                      const isApproaching = item.type === 'approaching';
                      const isCalled = item.type === 'called';
                      const isConfirmed = item.type === 'token_confirmed';
                      const isDelayed = item.type === 'delayed';

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (!item.isRead) handleMarkOneRead(item.id, item.isServer);
                          }}
                          className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                            item.isRead
                              ? 'bg-white border-slate-200 hover:border-slate-300'
                              : isApproaching || isCalled
                              ? 'bg-amber-50/70 border-amber-300 shadow-xs'
                              : 'bg-blue-50/50 border-blue-200 shadow-xs'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-base">
                                {isConfirmed
                                  ? '🎟️'
                                  : isCalled
                                  ? '📢'
                                  : isApproaching
                                  ? '🔔'
                                  : isDelayed
                                  ? '🕒'
                                  : '💬'}
                              </span>
                              <div>
                                <h4 className="text-xs font-black text-slate-900 leading-tight">
                                  {item.title}
                                </h4>
                                {item.doctorName && (
                                  <span className="text-[11px] font-bold text-slate-500 block">
                                    {item.doctorName}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap shrink-0">
                              {getRelativeTime(item.timestamp)}
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                            {item.message}
                          </p>

                          {/* Footer Action Buttons */}
                          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            {item.tokenNumber && (
                              <span className="px-2 py-0.5 bg-slate-900 text-amber-400 font-mono font-black text-[11px] rounded-md">
                                Token #{item.tokenNumber}
                              </span>
                            )}

                            <div className="flex items-center gap-2 ml-auto">
                              {item.tokenId && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleTrackToken(item.tokenId);
                                  }}
                                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                                >
                                  <Radio className="w-3 h-3 animate-pulse" />
                                  <span>Track Live</span>
                                </button>
                              )}

                              {!item.isRead && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMarkOneRead(item.id, item.isServer);
                                  }}
                                  className="text-[11px] text-slate-400 hover:text-slate-700 font-bold flex items-center gap-0.5 cursor-pointer"
                                  title="Mark read"
                                >
                                  <Check className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Mark read</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Settings Tab */
              <div className="space-y-4">
                {/* System Web Push Permission Card */}
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
                      <h4 className="text-xs font-black text-blue-900">Background Push Alerts</h4>
                    </div>
                    {permissionStatus === 'granted' ? (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-600" /> Active
                      </span>
                    ) : (
                      <button
                        onClick={handleRequestPermission}
                        className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-lg cursor-pointer hover:bg-blue-700 transition-colors"
                      >
                        Enable
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    Receive lock screen vibration & popups on Android/iOS when you are 3 tokens away.
                  </p>
                </div>

                {/* Threshold Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                    Alert Advance Distance
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {thresholdOptions.map((opt) => {
                      const isSelected = prefs.alertThresholdTokens === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleUpdateThreshold(opt.value)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                            isSelected
                              ? 'bg-blue-50/80 border-blue-600 ring-2 ring-blue-500/20'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {opt.tag === 'Recommended' && (
                            <span className="absolute top-0 right-0 bg-amber-400 text-slate-950 font-black text-[8px] uppercase px-1.5 py-0.5 rounded-bl-lg">
                              Best
                            </span>
                          )}
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-black ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                              {opt.label}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </div>
                          <p className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Audio & Chime Controls */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Audio & Voice Announcements
                  </h4>

                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <Volume2 className="w-4 h-4 text-emerald-600" />
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">Hospital OPD Chimes</span>
                        <span className="text-[10px] text-slate-500">Play bell chime on approaching turns</span>
                      </div>
                    </div>
                    <button
                      onClick={toggleSound}
                      className={`w-10 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                        isSoundEnabled ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                      }`}
                      id="toggle-audio-chime"
                    >
                      <div className="w-4 h-4 bg-white rounded-full shadow-md" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">Voice Token Speech</span>
                        <span className="text-[10px] text-slate-500">Announces token and doctor name</span>
                      </div>
                    </div>
                    <button
                      onClick={toggleSpeech}
                      className={`w-10 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                        isSpeechEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
                      }`}
                      id="toggle-speech-voice"
                    >
                      <div className="w-4 h-4 bg-white rounded-full shadow-md" />
                    </button>
                  </div>
                </div>

                {/* Send Test Notification Button */}
                <div className="pt-2">
                  <button
                    onClick={handleSendTest}
                    disabled={isTesting}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer border border-slate-800 shadow-md"
                    id="btn-test-proximity-alert"
                  >
                    <Send className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>Send Test 3-Token Approaching Alert Now</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom tip */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 text-center shrink-0">
            <p className="text-[11px] text-slate-500">
              💡 <strong>Zero Queue Waiting:</strong> Arrive when you are 3 tokens away to walk in right as your turn begins.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
