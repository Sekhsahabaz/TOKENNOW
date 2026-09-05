import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  Clock,
  CheckCircle2,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Shield,
  Save,
  Users,
  Calendar,
  Info
} from 'lucide-react';
import { api } from '../../utils/api';
import { useApp } from '../../context/AppContext';
import type { DoctorSession, Chamber, Doctor } from '../../types/index';

interface TokenBookingSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: DoctorSession | null;
  chamber: Chamber | null;
  doctor: Doctor | null;
  onSaved?: () => void;
}

export const TokenBookingSettingsModal: React.FC<TokenBookingSettingsModalProps> = ({
  isOpen,
  onClose,
  session,
  chamber,
  doctor,
  onSaved
}) => {
  const { showToast, refreshData } = useApp();

  const [bookingMode, setBookingMode] = useState<'AUTOMATIC' | 'MANUAL'>('AUTOMATIC');
  const [advanceBookingMinutes, setAdvanceBookingMinutes] = useState<number>(1440);
  const [autoCloseMinutesBefore, setAutoCloseMinutesBefore] = useState<number>(0);
  const [maxTokens, setMaxTokens] = useState<number>(30);
  const [onlineTokenLimit, setOnlineTokenLimit] = useState<number>(20);
  const [offlineTokenLimit, setOfflineTokenLimit] = useState<number>(10);
  const [allowWalkins, setAllowWalkins] = useState<boolean>(true);
  const [allowOnlineBooking, setAllowOnlineBooking] = useState<boolean>(true);
  const [saveAsChamberDefault, setSaveAsChamberDefault] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (session) {
      setBookingMode(session.bookingMode || chamber?.bookingSettings?.defaultMode || 'AUTOMATIC');
      setAdvanceBookingMinutes(session.advanceBookingMinutes ?? chamber?.bookingSettings?.advanceBookingMinutes ?? 1440);
      setAutoCloseMinutesBefore(session.autoCloseMinutesBefore ?? chamber?.bookingSettings?.autoCloseMinutesBefore ?? 0);
      
      const max = session.maxTokens || doctor?.dailyTokenLimit || 30;
      const online = session.onlineTokenLimit || Math.floor(max * 0.7);
      const offline = session.offlineTokenLimit || (max - online);
      
      setMaxTokens(max);
      setOnlineTokenLimit(online);
      setOfflineTokenLimit(offline);
      setAllowWalkins(session.allowWalkins ?? chamber?.bookingSettings?.allowWalkins ?? true);
      setAllowOnlineBooking(session.allowOnlineBooking ?? chamber?.bookingSettings?.allowOnlineBooking ?? true);
    }
  }, [session, chamber, doctor]);

  if (!isOpen || !session) return null;

  const handleMaxTokensChange = (val: number) => {
    const safeVal = Math.max(1, val);
    setMaxTokens(safeVal);
    const newOnline = Math.min(onlineTokenLimit, safeVal);
    setOnlineTokenLimit(newOnline);
    setOfflineTokenLimit(safeVal - newOnline);
  };

  const handleOnlineLimitChange = (val: number) => {
    const safeOnline = Math.min(maxTokens, Math.max(0, val));
    setOnlineTokenLimit(safeOnline);
    setOfflineTokenLimit(maxTokens - safeOnline);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateSessionTokenSettings(session.id, {
        chamberId: chamber?.id,
        bookingMode,
        advanceBookingMinutes,
        autoCloseMinutesBefore,
        maxTokens,
        onlineTokenLimit,
        offlineTokenLimit,
        allowWalkins,
        allowOnlineBooking,
        saveAsChamberDefault
      });

      showToast(
        saveAsChamberDefault
          ? 'Session & Chamber default booking settings updated!'
          : 'Session booking settings saved successfully!',
        'success'
      );
      await refreshData();
      onSaved?.();
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Failed to save booking settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                  Authoritative Window Control
                </span>
              </div>
              <h3 className="text-base font-black text-white mt-0.5">
                Token Booking Controls & Timing
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Doctor & Session Context Strip */}
        <div className="px-6 py-3 bg-indigo-50/60 border-b border-indigo-100 flex items-center justify-between text-xs text-slate-700">
          <div className="flex items-center gap-2 font-medium">
            <span className="font-bold text-indigo-950">Dr. {doctor?.name.replace(/^Dr\.?\s*/i, '')}</span>
            <span className="text-indigo-400">•</span>
            <span className="text-slate-600">{session.sessionDate}</span>
            <span className="text-indigo-400">•</span>
            <span className="font-mono text-indigo-900">{session.startTime} - {session.endTime}</span>
          </div>
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
            {chamber?.name}
          </span>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* 1. Operating Booking Mode */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>Token Booking Operating Mode</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBookingMode('AUTOMATIC')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                  bookingMode === 'AUTOMATIC'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Automatic Mode
                  </span>
                  {bookingMode === 'AUTOMATIC' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Tokens open & close automatically based on configured advance and cutoff windows.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setBookingMode('MANUAL')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                  bookingMode === 'MANUAL'
                    ? 'bg-blue-50 border-blue-500 text-blue-950 ring-2 ring-blue-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Manual Control
                  </span>
                  {bookingMode === 'MANUAL' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Receptionist manually toggles Token Booking ON or OFF from the chamber dashboard.
                </p>
              </button>
            </div>
          </div>

          {/* 2. Advance Booking Window & Auto Close */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Advance Booking Window & Automatic Cutoff</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Advance Booking Window */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Booking Opens Before Session
                </label>
                <select
                  value={advanceBookingMinutes}
                  onChange={(e) => setAdvanceBookingMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value={15}>15 Minutes Before</option>
                  <option value={30}>30 Minutes Before</option>
                  <option value={60}>1 Hour Before</option>
                  <option value={120}>2 Hours Before</option>
                  <option value={240}>4 Hours Before</option>
                  <option value={360}>6 Hours Before</option>
                  <option value={720}>12 Hours Before</option>
                  <option value={1440}>24 Hours (1 Day) Before</option>
                  <option value={2880}>48 Hours (2 Days) Before</option>
                  <option value={4320}>72 Hours (3 Days) Before</option>
                  <option value={10080}>7 Days (1 Week) Before</option>
                </select>
                <p className="text-[10px] text-slate-500">
                  Patients cannot book before this window opens.
                </p>
              </div>

              {/* Auto Close Cutoff */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Booking Automatically Closes
                </label>
                <select
                  value={autoCloseMinutesBefore}
                  onChange={(e) => setAutoCloseMinutesBefore(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value={0}>At Session Start Time (0 mins)</option>
                  <option value={15}>15 Minutes Before Session Starts</option>
                  <option value={30}>30 Minutes Before Session Starts</option>
                  <option value={60}>1 Hour Before Session Starts</option>
                  <option value={120}>2 Hours Before Session Starts</option>
                </select>
                <p className="text-[10px] text-slate-500">
                  Online token generation stops when cutoff is reached.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Online vs Walk-in Channels Enablement */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>Channel Availability Controls</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Online Token Booking Switch */}
              <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                allowOnlineBooking ? 'bg-emerald-50/60 border-emerald-300' : 'bg-slate-100 border-slate-300'
              }`}>
                <div>
                  <div className="text-xs font-bold text-slate-900">Online Token Booking</div>
                  <div className="text-[10px] text-slate-500">Patients booking via TokenNow website / app</div>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowOnlineBooking(!allowOnlineBooking)}
                  className="text-2xl cursor-pointer text-indigo-600 transition-transform active:scale-95"
                >
                  {allowOnlineBooking ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>

              {/* Walk-in Token Issuance Switch */}
              <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                allowWalkins ? 'bg-blue-50/60 border-blue-300' : 'bg-slate-100 border-slate-300'
              }`}>
                <div>
                  <div className="text-xs font-bold text-slate-900">Walk-in Token Issuance</div>
                  <div className="text-[10px] text-slate-500">Reception desk manual print slips</div>
                </div>
                <button
                  type="button"
                  onClick={() => setAllowWalkins(!allowWalkins)}
                  className="text-2xl cursor-pointer text-indigo-600 transition-transform active:scale-95"
                >
                  {allowWalkins ? (
                    <ToggleRight className="w-8 h-8 text-blue-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 4. Capacity & Quota Partitioning */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Token Limits & Quotas</span>
              </h4>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                Total Max: {maxTokens}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  Total Max Tokens
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={maxTokens}
                  onChange={(e) => handleMaxTokensChange(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold font-mono text-slate-900 text-center"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-emerald-700 block mb-1">
                  Online Limit
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxTokens}
                  value={onlineTokenLimit}
                  onChange={(e) => handleOnlineLimitChange(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold font-mono text-emerald-800 text-center"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-blue-700 block mb-1">
                  Walk-in Limit
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxTokens}
                  value={offlineTokenLimit}
                  onChange={(e) => {
                    const newOff = Math.max(0, Number(e.target.value));
                    setOfflineTokenLimit(newOff);
                    setMaxTokens(onlineTokenLimit + newOff);
                  }}
                  className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs font-bold font-mono text-blue-800 text-center"
                />
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              When online tokens reach {onlineTokenLimit}, online booking automatically pauses as 'Capacity Full'.
            </p>
          </div>

          {/* 5. Save as Chamber Default checkbox */}
          <div className="p-3.5 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-start gap-3">
            <input
              type="checkbox"
              id="saveAsDefault"
              checked={saveAsChamberDefault}
              onChange={(e) => setSaveAsChamberDefault(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
            />
            <label htmlFor="saveAsDefault" className="text-xs text-slate-700 cursor-pointer">
              <span className="font-bold text-slate-900 block">Apply as Chamber Default for Future Sessions</span>
              <span className="text-[11px] text-slate-500">
                All newly generated sessions for {chamber?.name} will inherit these booking rules automatically.
              </span>
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Booking Settings</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
