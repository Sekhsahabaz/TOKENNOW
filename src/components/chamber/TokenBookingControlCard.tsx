import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Power,
  Play,
  RotateCcw,
  Clock,
  Users,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Info,
  ChevronRight
} from 'lucide-react';
import { api } from '../../utils/api';
import { useApp } from '../../context/AppContext';
import { TokenBookingSettingsModal } from './TokenBookingSettingsModal';
import type { DoctorSession, Chamber, Doctor, TokenBookingStatusInfo } from '../../types/index';

interface TokenBookingControlCardProps {
  session: DoctorSession | null;
  chamber: Chamber | null;
  doctor: Doctor | null;
  className?: string;
  onStatusChanged?: () => void;
}

export const TokenBookingControlCard: React.FC<TokenBookingControlCardProps> = ({
  session,
  chamber,
  doctor,
  className = '',
  onStatusChanged
}) => {
  const { showToast, refreshData, tokens } = useApp();

  const [liveStatus, setLiveStatus] = useState<TokenBookingStatusInfo | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isActionPending, setIsActionPending] = useState<boolean>(false);
  
  // Custom Emergency Reason Modal / Input
  const [showReasonInput, setShowReasonInput] = useState<boolean>(false);
  const [manualOffReason, setManualOffReason] = useState<string>('Doctor delayed / Emergency pause');

  // Fetch Authoritative Live Status
  const fetchTokenStatus = async () => {
    if (!session?.id) return;
    try {
      setIsLoadingStatus(true);
      const res = await api.getSessionTokenBookingStatus(session.id);
      if (res.success && res.tokenStatus) {
        setLiveStatus(res.tokenStatus);
      }
    } catch (err) {
      console.error('Failed to fetch session token status:', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchTokenStatus();
  }, [session?.id, session?.updatedAt, session?.manualBookingOverride, session?.tokensIssued, tokens.length]);

  if (!session) {
    return (
      <div className={`p-5 bg-slate-50 rounded-3xl border border-slate-200 text-center ${className}`}>
        <p className="text-xs text-slate-500 font-medium">No active doctor session selected for token booking control.</p>
      </div>
    );
  }

  // Handle Manual Override
  const handleOverride = async (override: 'MANUAL_ON' | 'MANUAL_OFF' | 'AUTO', reason?: string) => {
    try {
      setIsActionPending(true);
      const res = await api.overrideSessionTokenBooking(session.id, {
        chamberId: chamber?.id,
        override,
        reason: override === 'MANUAL_OFF' ? (reason || manualOffReason) : undefined,
        actor: 'Chamber Receptionist'
      });

      if (res.success) {
        setLiveStatus(res.tokenStatus);
        showToast(res.message, 'success');
        setShowReasonInput(false);
        await refreshData();
        onStatusChanged?.();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update token booking override', 'error');
    } finally {
      setIsActionPending(false);
    }
  };

  // Handle Toggle Online Booking or Walkins
  const handleToggleChannel = async (channel: 'online' | 'walkin', currentVal: boolean) => {
    try {
      setIsActionPending(true);
      const payload: any = {
        chamberId: chamber?.id
      };
      if (channel === 'online') payload.allowOnlineBooking = !currentVal;
      if (channel === 'walkin') payload.allowWalkins = !currentVal;

      const res = await api.updateSessionTokenSettings(session.id, payload);
      if (res.success) {
        setLiveStatus(res.tokenStatus);
        showToast(
          channel === 'online'
            ? `Online Token Booking turned ${!currentVal ? 'ON' : 'OFF'}`
            : `Walk-in Token Issuance turned ${!currentVal ? 'ON' : 'OFF'}`,
          'success'
        );
        await refreshData();
        onStatusChanged?.();
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to update channel setting', 'error');
    } finally {
      setIsActionPending(false);
    }
  };

  // Derive display status
  const currentOverride = session.manualBookingOverride || null;
  const isAutoMode = (session.bookingMode || 'AUTOMATIC') === 'AUTOMATIC';
  const isBookingActive = liveStatus?.isBookingActive ?? false;
  const statusColor = liveStatus?.statusColor || 'gray';
  const statusLabel = liveStatus?.statusLabel || 'Checking status...';

  // Format Status Badge Styles
  const badgeStyle = () => {
    switch (statusColor) {
      case 'green':
        return 'bg-emerald-500/15 text-emerald-700 border-emerald-400/40 ring-emerald-500/20';
      case 'yellow':
        return 'bg-amber-500/15 text-amber-800 border-amber-400/40 ring-amber-500/20';
      case 'orange':
        return 'bg-orange-500/15 text-orange-800 border-orange-400/40 ring-orange-500/20';
      case 'red':
        return 'bg-rose-500/15 text-rose-800 border-rose-400/40 ring-rose-500/20';
      default:
        return 'bg-slate-200 text-slate-700 border-slate-300 ring-slate-400/20';
    }
  };

  return (
    <div className={`p-5 sm:p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5 ${className}`}>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold shrink-0 shadow-xs ${
            isBookingActive ? 'bg-emerald-600 text-white shadow-emerald-500/20' : 'bg-slate-800 text-white'
          }`}>
            <Power className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {isAutoMode ? '⚡ Automatic Schedule Mode' : '✋ Manual Control Mode'}
              </span>
              {currentOverride && (
                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  currentOverride === 'MANUAL_ON' 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : 'bg-rose-100 text-rose-800 border border-rose-300 animate-pulse'
                }`}>
                  {currentOverride === 'MANUAL_ON' ? 'Manual Override: ON' : 'Emergency Override: OFF'}
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
              Token Booking Control Center
            </h3>
            <p className="text-xs text-slate-500">
              Chamber-authoritative token opening, advance booking window, and instant emergency stop.
            </p>
          </div>
        </div>

        {/* Configure Windows Trigger Button */}
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all border border-slate-200 flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
          title="Configure Advance Booking Windows & Quotas"
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-600" />
          <span>Configure Windows & Limits</span>
        </button>
      </div>

      {/* Real-time Status Card Banner */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${badgeStyle()}`}>
        <div className="flex items-center gap-3">
          <span className={`w-3 h-3 rounded-full shrink-0 ${
            isBookingActive ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'
          }`} />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider opacity-80">
              Live Patient Booking Status
            </div>
            <div className="text-sm sm:text-base font-black flex items-center gap-2">
              <span>{statusLabel}</span>
              {isLoadingStatus && (
                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              )}
            </div>
          </div>
        </div>

        {/* Quota breakdown pill */}
        {liveStatus && (
          <div className="flex items-center gap-2 self-start sm:self-center bg-white/70 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-black/5 text-xs font-mono font-bold text-slate-800">
            <span>Online: {liveStatus.onlineTokensCount}/{liveStatus.onlineTokenLimit}</span>
            <span className="text-slate-300">|</span>
            <span>Walk-in: {liveStatus.offlineTokensCount}/{liveStatus.offlineTokenLimit}</span>
            <span className="text-slate-300">|</span>
            <span>Total: {liveStatus.tokensIssued}/{liveStatus.maxTokens}</span>
          </div>
        )}
      </div>

      {/* Manual Override Reason Notice if present */}
      {session.manualOverrideReason && currentOverride === 'MANUAL_OFF' && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-900">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Pause Reason Broadcasted to Patients: </span>
            <span>"{session.manualOverrideReason}"</span>
            {session.manualOverrideUpdatedAt && (
              <span className="text-[10px] text-rose-700 block mt-0.5">
                Set at {new Date(session.manualOverrideUpdatedAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} by {session.manualOverrideActor || 'Reception Desk'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Control Action Buttons Bar */}
      <div className="space-y-3">
        <div className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
          <span>Quick Manual Controls</span>
          <span className="text-[11px] text-slate-400 font-normal">Immediate effect on patient booking app</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Turn ON Button */}
          <button
            type="button"
            disabled={isActionPending || currentOverride === 'MANUAL_ON'}
            onClick={() => handleOverride('MANUAL_ON')}
            className={`py-2.5 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
              currentOverride === 'MANUAL_ON'
                ? 'bg-emerald-700 text-white ring-2 ring-emerald-400 opacity-90'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
            }`}
            title="Force booking open regardless of time schedule"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Turn ON (Force Open)</span>
          </button>

          {/* Emergency Turn OFF Button */}
          <button
            type="button"
            disabled={isActionPending}
            onClick={() => {
              if (showReasonInput) {
                handleOverride('MANUAL_OFF', manualOffReason);
              } else {
                setShowReasonInput(true);
              }
            }}
            className={`py-2.5 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
              currentOverride === 'MANUAL_OFF'
                ? 'bg-rose-700 text-white ring-2 ring-rose-400'
                : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20'
            }`}
            title="Emergency pause - stops all new patient token generation instantly"
          >
            <Power className="w-3.5 h-3.5" />
            <span>{showReasonInput ? 'Confirm Turn OFF' : 'Emergency Turn OFF'}</span>
          </button>

          {/* Resume Automatic Window */}
          <button
            type="button"
            disabled={isActionPending || currentOverride === null}
            onClick={() => handleOverride('AUTO')}
            className={`py-2.5 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
              currentOverride === null
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                : 'bg-white hover:bg-slate-50 text-indigo-700 border-indigo-200 hover:border-indigo-300 shadow-xs'
            }`}
            title="Remove manual override and restore automatic schedule timing"
          >
            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
            <span>Resume Automatic</span>
          </button>
        </div>

        {/* Emergency Reason Dropdown / Input (if opened) */}
        {showReasonInput && (
          <div className="p-3.5 bg-rose-50/80 rounded-2xl border border-rose-200 space-y-2 animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center justify-between text-xs font-bold text-rose-950">
              <span>Select or Enter Emergency Pause Reason:</span>
              <button
                type="button"
                onClick={() => setShowReasonInput(false)}
                className="text-rose-600 hover:text-rose-800 text-[11px]"
              >
                Cancel
              </button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {[
                'Doctor delayed / Emergency delay',
                'OPD room maintenance',
                'Emergency OT case in progress',
                'Token booking full for today'
              ].map((quickR) => (
                <button
                  key={quickR}
                  type="button"
                  onClick={() => setManualOffReason(quickR)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    manualOffReason === quickR
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-rose-900 border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  {quickR}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={manualOffReason}
                onChange={(e) => setManualOffReason(e.target.value)}
                placeholder="Type custom reason for patients..."
                className="flex-1 px-3 py-1.5 bg-white border border-rose-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-rose-500"
              />
              <button
                type="button"
                onClick={() => handleOverride('MANUAL_OFF', manualOffReason)}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Apply OFF
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Channel Toggles & Advance Booking Window Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {/* Online Booking Channel Toggle */}
        <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
          session.allowOnlineBooking !== false ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-100 border-slate-200'
        }`}>
          <div>
            <div className="text-xs font-bold text-slate-900">Online Token Booking</div>
            <div className="text-[11px] text-slate-500">
              {session.allowOnlineBooking !== false ? 'Patients can book via app/web' : 'Online booking disabled (Walkin only)'}
            </div>
          </div>
          <button
            type="button"
            disabled={isActionPending}
            onClick={() => handleToggleChannel('online', session.allowOnlineBooking !== false)}
            className="cursor-pointer transition-transform active:scale-95"
            title="Toggle Online Token Booking"
          >
            {session.allowOnlineBooking !== false ? (
              <ToggleRight className="w-8 h-8 text-emerald-600" />
            ) : (
              <ToggleLeft className="w-8 h-8 text-slate-400" />
            )}
          </button>
        </div>

        {/* Walk-in Token Channel Toggle */}
        <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
          session.allowWalkins !== false ? 'bg-blue-50/50 border-blue-200' : 'bg-slate-100 border-slate-200'
        }`}>
          <div>
            <div className="text-xs font-bold text-slate-900">Walk-in Slip Issuance</div>
            <div className="text-[11px] text-slate-500">
              {session.allowWalkins !== false ? 'Reception desk can issue slips' : 'Walk-in slips currently paused'}
            </div>
          </div>
          <button
            type="button"
            disabled={isActionPending}
            onClick={() => handleToggleChannel('walkin', session.allowWalkins !== false)}
            className="cursor-pointer transition-transform active:scale-95"
            title="Toggle Walk-in Token Issuance"
          >
            {session.allowWalkins !== false ? (
              <ToggleRight className="w-8 h-8 text-blue-600" />
            ) : (
              <ToggleLeft className="w-8 h-8 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {/* Advance Booking Timing Summary Footer */}
      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            Advance window: <strong className="text-slate-900">{Math.round((session.advanceBookingMinutes || 1440) / 60)} Hours</strong> before OPD
          </span>
          <span className="text-slate-300">•</span>
          <span>
            Auto close: <strong className="text-slate-900">{session.autoCloseMinutesBefore || 0} mins</strong> before start
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer self-end sm:self-auto"
        >
          <span>Adjust Timing</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Settings Modal */}
      <TokenBookingSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        session={session}
        chamber={chamber}
        doctor={doctor}
        onSaved={fetchTokenStatus}
      />
    </div>
  );
};
