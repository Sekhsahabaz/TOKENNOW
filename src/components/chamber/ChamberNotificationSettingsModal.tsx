import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Bell,
  Play,
  Check,
  X,
  Sparkles,
  Sliders,
  ShieldCheck,
  Radio,
  Music,
  Smartphone
} from 'lucide-react';
import { api } from '../../utils/api';
import { soundAlert } from '../../utils/soundAlert';
import type { ChamberNotificationSettings, NotificationEventType } from '../../types/index';

interface ChamberNotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  chamberId: string;
  onSettingsSaved?: (settings: ChamberNotificationSettings) => void;
}

const AUDIO_TRACKS = [
  { id: 'chime', name: 'Melodic Chime (Default)', description: 'Clean 3-tone harmonic chime, ideal for front-desk clinics' },
  { id: 'bell', name: 'Reception Bell', description: 'Traditional brass counter bell chime' },
  { id: 'soft', name: 'Soft Harmonic', description: 'Gentle low-frequency chord for quiet consultation rooms' },
  { id: 'beep', name: 'Digital Alert', description: 'Crisp, modern electronic chime' },
  { id: 'urgent', name: 'High Attention Alert', description: 'Two-stage distinct beep for busy reception desks' },
];

const EVENT_TYPE_OPTIONS: { type: NotificationEventType; label: string; desc: string }[] = [
  { type: 'TOKEN_BOOKED', label: 'New Online Token Booked', desc: 'When a patient completes online payment & slot reservation' },
  { type: 'WALK_IN_TOKEN', label: 'Walk-in Token Issued', desc: 'When reception issues a walk-in token at the desk' },
  { type: 'TOKEN_CANCELLED', label: 'Token Cancellation', desc: 'When an active booking is cancelled or refunded' },
  { type: 'DOCTOR_STATUS_CHANGED', label: 'Doctor Shift Update', desc: 'When a doctor checks in, goes on break, or departs' },
  { type: 'SESSION_DELAY_ANNOUNCED', label: 'Session Delay Alert', desc: 'When OPD timing is adjusted or delayed' },
];

export const ChamberNotificationSettingsModal: React.FC<ChamberNotificationSettingsModalProps> = ({
  isOpen,
  onClose,
  chamberId,
  onSettingsSaved,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioTrack, setAudioTrack] = useState('chime');
  const [volume, setVolume] = useState(80);
  const [desktopAlertsEnabled, setDesktopAlertsEnabled] = useState(true);
  const [repeatAlerts, setRepeatAlerts] = useState(false);
  const [repeatCount, setRepeatCount] = useState(2);
  const [enabledEventTypes, setEnabledEventTypes] = useState<NotificationEventType[]>([
    'TOKEN_BOOKED',
    'WALK_IN_TOKEN',
    'TOKEN_CANCELLED',
    'DOCTOR_STATUS_CHANGED',
    'SESSION_DELAY_ANNOUNCED'
  ]);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && chamberId) {
      loadSettings();
    }
  }, [isOpen, chamberId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getChamberNotificationSettings(chamberId);
      if (res.settings) {
        setSoundEnabled(res.settings.soundEnabled);
        setAudioTrack(res.settings.audioTrack || 'chime');
        setVolume(res.settings.volume ?? 80);
        setDesktopAlertsEnabled(res.settings.desktopAlertsEnabled);
        setRepeatAlerts(res.settings.repeatAlerts);
        setRepeatCount(res.settings.repeatCount || 2);
        if (Array.isArray(res.settings.enabledEventTypes)) {
          setEnabledEventTypes(res.settings.enabledEventTypes);
        }
      }
    } catch (err) {
      console.warn('Failed to load chamber notification settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestSound = (trackId = audioTrack, vol = volume) => {
    soundAlert.play(trackId, vol);
  };

  const handleToggleEventType = (type: NotificationEventType) => {
    if (enabledEventTypes.includes(type)) {
      setEnabledEventTypes(enabledEventTypes.filter((t) => t !== type));
    } else {
      setEnabledEventTypes([...enabledEventTypes, type]);
    }
  };

  const handleRequestBrowserPermission = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setDesktopAlertsEnabled(true);
        new Notification('TokenNow Notifications Enabled', {
          body: 'You will receive real-time audio and visual alerts for new tokens.',
          icon: '/favicon.ico'
        });
      }
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload: Partial<ChamberNotificationSettings> = {
        soundEnabled,
        audioTrack,
        volume,
        desktopAlertsEnabled,
        repeatAlerts,
        repeatCount,
        enabledEventTypes,
      };
      const res = await api.updateChamberNotificationSettings(chamberId, payload);
      setSavedSuccess(true);
      if (onSettingsSaved && res.settings) {
        onSettingsSaved(res.settings);
      }
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      console.error('Failed to save notification settings:', err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100/60 shadow-sm">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Chamber Notification & Audio Alerts</h3>
              <p className="text-xs text-slate-500">Configure sound chimes and instant alerts for reception desk</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          {/* Main Sound Switch */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg ${soundEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </div>
              <div>
                <div className="font-semibold text-sm text-slate-900">Audio Chime on Events</div>
                <div className="text-xs text-slate-500">Play instant audible chime when a new token is booked or called</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {/* Sound Track Selector */}
          {soundEnabled && (
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Notification Chime Sound
              </label>
              <div className="grid grid-cols-1 gap-2">
                {AUDIO_TRACKS.map((track) => {
                  const isSelected = audioTrack === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        setAudioTrack(track.id);
                        handleTestSound(track.id, volume);
                      }}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'}`}>
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                        <div>
                          <div className={`text-sm font-semibold ${isSelected ? 'text-emerald-950' : 'text-slate-800'}`}>
                            {track.name}
                          </div>
                          <div className="text-xs text-slate-500">{track.description}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTestSound(track.id, volume);
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 flex items-center gap-1 shadow-2xs"
                      >
                        <Play className="w-3 h-3 text-emerald-600" />
                        Preview
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Volume Slider */}
          {soundEnabled && (
            <div className="space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex justify-between items-center text-sm font-semibold text-slate-800">
                <span className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-slate-500" /> Alert Volume
                </span>
                <span className="text-emerald-600 font-mono font-bold">{volume}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                onMouseUp={() => handleTestSound(audioTrack, volume)}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
            </div>
          )}

          {/* Event Types Subscription */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Trigger Alerts For
            </label>
            <div className="space-y-2">
              {EVENT_TYPE_OPTIONS.map((ev) => {
                const isChecked = enabledEventTypes.includes(ev.type);
                return (
                  <label
                    key={ev.type}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleEventType(ev.type)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-slate-800">{ev.label}</span>
                      <p className="text-slate-500 mt-0.5">{ev.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Desktop Push Alert */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="font-semibold text-sm text-emerald-950">Desktop Push Notifications</div>
                <div className="text-xs text-emerald-700/80">Receive system popups even if the tab is in background</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestBrowserPermission}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
            >
              Enable Browser Alerts
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/80">
          <button
            type="button"
            onClick={() => handleTestSound()}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 shadow-2xs"
          >
            <Play className="w-3.5 h-3.5 text-emerald-600" />
            Test Sound Alert
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={`px-5 py-2 text-xs font-semibold rounded-xl text-white shadow-md flex items-center gap-1.5 transition-all ${
                savedSuccess
                  ? 'bg-emerald-600'
                  : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50'
              }`}
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4" /> Saved!
                </>
              ) : saving ? (
                'Saving...'
              ) : (
                'Save Settings'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
