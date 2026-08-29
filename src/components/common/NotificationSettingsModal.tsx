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
  Trash2,
  Send,
  MessageSquare,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pushNotifications, type NotificationLog } from '../../utils/pushNotifications';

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
    setCurrentView,
    setActiveTrackTokenId,
    t,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'settings' | 'inbox'>('settings');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');
  const [prefs, setPrefs] = useState(pushNotifications.getPreferences());
  const [history, setHistory] = useState<NotificationLog[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPermissionStatus(pushNotifications.getPermissionStatus());
      setPrefs(pushNotifications.getPreferences());
      setHistory(pushNotifications.getNotificationHistory());
    }
  }, [isOpen]);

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
      setHistory(pushNotifications.getNotificationHistory());
      setIsTesting(false);
      showToast('Test Alert Sent', 'Check your screen and listen for the audio chime.', 'success');
    }, 400);
  };

  const handleClearHistory = () => {
    pushNotifications.clearHistory();
    setHistory([]);
    showToast('History Cleared', 'Notification history has been cleared.', 'info');
  };

  const handleMarkAllRead = () => {
    pushNotifications.markAllAsRead();
    setHistory(pushNotifications.getNotificationHistory());
  };

  const thresholdOptions = [
    { value: 5, label: '5 Tokens Away', desc: '~45-50 mins before', tag: 'Early Advance' },
    { value: 3, label: '3 Tokens Away', desc: '~25-30 mins before', tag: 'Recommended' },
    { value: 2, label: '2 Tokens Away', desc: '~15-20 mins before', tag: 'Moderate' },
    { value: 1, label: '1 Token Away', desc: 'Next in line (~10 mins)', tag: 'Urgent' },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" id="notification-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          id="notification-modal-card"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between relative">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 block">
                  TokenNow Smart Alert System
                </span>
                <h3 className="text-lg sm:text-xl font-black">Turn Proximity & Push Alerts</h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-white/70 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              id="btn-close-notification-modal"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2">
            <button
              onClick={() => setActiveTab('settings')}
              className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-blue-600 text-blue-700 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>Notification Settings</span>
            </button>

            <button
              onClick={() => setActiveTab('inbox')}
              className={`pb-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'inbox'
                  ? 'border-blue-600 text-blue-700 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Alert Inbox ({history.filter((h) => !h.read).length})</span>
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {activeTab === 'settings' ? (
              <>
                {/* Browser Push Permission Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/80 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Browser Push Notifications</h4>
                        <p className="text-xs text-slate-600">
                          Receive background alerts even when switching tabs or locking your phone.
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                        permissionStatus === 'granted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : permissionStatus === 'denied'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {permissionStatus === 'granted'
                        ? 'Granted'
                        : permissionStatus === 'denied'
                        ? 'Blocked'
                        : 'Action Needed'}
                    </span>
                  </div>

                  {permissionStatus !== 'granted' ? (
                    <button
                      onClick={handleRequestPermission}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                      id="btn-enable-browser-push"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Allow Push Notifications on this Device</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Push notifications are active. You will be alerted when your turn nears!</span>
                    </div>
                  )}
                </div>

                {/* Proximity Threshold Selector */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-blue-600" />
                      <span>When to Alert You (Turn Proximity)</span>
                    </label>
                    <span className="text-xs font-bold text-blue-600 font-mono">
                      Current: {prefs.alertThresholdTokens} Tokens Away
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Choose how early you want to be alerted before your token is called by the doctor:
                  </p>

                  <div className="grid grid-cols-2 gap-2.5">
                    {thresholdOptions.map((opt) => {
                      const isSelected = prefs.alertThresholdTokens === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleUpdateThreshold(opt.value)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                            isSelected
                              ? 'bg-blue-50/90 border-blue-500 shadow-sm ring-2 ring-blue-500/20'
                              : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {opt.tag === 'Recommended' && (
                            <span className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-black text-[9px] uppercase px-2 py-0.5 rounded-bl-lg">
                              Recommended
                            </span>
                          )}
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-black ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                              {opt.label}
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Audio & Chime Controls */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                    Audio & Voice Announcements
                  </h4>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      <div className="flex items-center gap-2.5">
                        <Volume2 className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">Hospital OPD Chimes</span>
                          <span className="text-[11px] text-slate-500">Play bell chime on approaching turns</span>
                        </div>
                      </div>
                      <button
                        onClick={toggleSound}
                        className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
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
                          <span className="text-[11px] text-slate-500">Speaks token number and doctor name</span>
                        </div>
                      </div>
                      <button
                        onClick={toggleSpeech}
                        className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                          isSpeechEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
                        }`}
                        id="toggle-speech-voice"
                      >
                        <div className="w-4 h-4 bg-white rounded-full shadow-md" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Send Test Notification Button */}
                <div className="pt-2">
                  <button
                    onClick={handleSendTest}
                    disabled={isTesting}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs sm:text-sm font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer border border-slate-800 shadow-md"
                    id="btn-test-proximity-alert"
                  >
                    <Send className={`w-4 h-4 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>Send Test 3-Token Approaching Alert Now</span>
                  </button>
                </div>
              </>
            ) : (
              /* Notification History / Inbox */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Recent Alerts & Turn Dispatches
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                    <span>•</span>
                    <button
                      onClick={handleClearHistory}
                      className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                </div>

                {history.length === 0 ? (
                  <div className="py-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 space-y-2">
                    <Bell className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-bold text-slate-600">No notifications yet</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      When your OPD token approaches its turn (3 tokens away), alerts will appear right here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          item.read
                            ? 'bg-white border-slate-200 opacity-80'
                            : 'bg-amber-50/60 border-amber-300 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-slate-900 text-amber-400 font-mono font-black text-xs rounded-md">
                              {item.tokenNumber}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {item.tokensAhead ? `${item.tokensAhead} Tokens Away` : 'Turn Alert'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5">{item.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-200 text-center">
            <p className="text-[11px] text-slate-500">
              💡 <strong>Zero Queue Waiting:</strong> Arrive when you are 3 tokens away to walk in right as your turn begins.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
