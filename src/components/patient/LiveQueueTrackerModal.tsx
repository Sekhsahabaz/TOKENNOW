import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Users,
  Clock,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Stethoscope,
  RefreshCw,
  Sparkles,
  ArrowRight,
  CreditCard,
  Building2,
  BadgeCheck
} from 'lucide-react';
import type { Token, Doctor, Chamber } from '../../types/index';
import { api } from '../../utils/api';
import { soundEffects } from '../../utils/soundEffects';
import { useApp } from '../../context/AppContext';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import { TokenNowLogo } from '../common/TokenNowLogo';

interface Props {
  tokenIdOrRef: string | null;
  onClose: () => void;
}

export const LiveQueueTrackerModal: React.FC<Props> = ({ tokenIdOrRef, onClose }) => {
  const { adminToken } = useApp();
  const [data, setData] = useState<{
    token: Token;
    doctor: Doctor;
    chamber: Chamber;
    nowServing: string;
    patientsAhead: number;
    estimatedWaitMinutes: number;
    shiftStatus: string;
    delayMinutes: number;
    isAuthorizedOwner?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTrackData = useCallback(async (manual = false) => {
    if (!tokenIdOrRef) return;
    if (manual) setIsRefreshing(true);
    try {
      const res = await api.trackToken(tokenIdOrRef, adminToken || undefined);
      setData(res);
    } catch (err) {
      console.error('Failed to track token', err);
    } finally {
      setLoading(false);
      if (manual) setIsRefreshing(false);
    }
  }, [tokenIdOrRef, adminToken]);

  useEffect(() => {
    fetchTrackData();
    // Poll every 4 seconds for live queue updates
    const interval = setInterval(() => fetchTrackData(false), 4000);
    return () => clearInterval(interval);
  }, [fetchTrackData]);

  if (!tokenIdOrRef) return null;

  const steps = [
    { key: 'booked', label: 'Booked', sub: 'Book Hua' },
    { key: 'waiting', label: 'In Queue', sub: 'Line Me' },
    { key: 'next-in-line', label: 'Next Turn', sub: 'Agla Number' },
    { key: 'in-consultation', label: 'In Room', sub: 'Doctor Ke Paas' },
    { key: 'completed', label: 'Completed', sub: 'Pura Hua' },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'reserved':
      case 'confirmed':
        return 0;
      case 'waiting':
        return 1;
      case 'next-in-line':
        return 2;
      case 'in-consultation':
        return 3;
      case 'completed':
        return 4;
      default:
        return 1;
    }
  };

  const currentStepIdx = data ? getStepIndex(data.token.status) : 0;
  const isTurnNow = data?.token.status === 'in-consultation';
  const isNextTurn = data?.token.status === 'next-in-line' || (data && data.patientsAhead === 1 && data.token.status !== 'completed');
  const isCompleted = data?.token.status === 'completed';

  const handleHearAnnouncement = () => {
    if (data) {
      soundEffects.announceToken(data.token.tokenNumber, data.doctor?.name, data.token.isEmergencyBumped);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm" id="live-queue-tracker-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="live-queue-tracker-card"
        >
          {/* Header Bar */}
          <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between relative border-b border-slate-800">
            <div className="flex items-center gap-3">
              <TokenNowLogo variant="mark" size="md" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] uppercase font-extrabold tracking-wider text-emerald-400">
                    Live Token Tracker
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                  {data?.doctor ? `Dr. ${data.doctor.name.replace(/^Dr\.?\s*/i, '')}` : 'Live OPD Queue'}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchTrackData(true)}
                disabled={isRefreshing}
                className="p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                title="Refresh live queue status"
                id="btn-refresh-tracker"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                id="btn-close-tracker-modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
            {loading && !data ? (
              <div className="py-14 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-700">Connecting to Live OPD Queue...</p>
                <p className="text-xs text-slate-500">Kripya pratiksha karein, live status load ho raha hai...</p>
              </div>
            ) : data ? (
              <>
                {/* Emergency Priority Alert */}
                {data.token.isEmergencyBumped && (
                  <div className="p-3 bg-rose-50 border border-rose-300 rounded-2xl flex items-center gap-3 text-rose-900 shadow-xs">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-black uppercase">Emergency Priority Bumped</h4>
                      <p className="text-[11px] text-rose-700">Is token ko clinic desk se priority emergency turn diya gaya hai.</p>
                    </div>
                  </div>
                )}

                {/* Dynamic Patient Action Banner */}
                {isTurnNow ? (
                  <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-pulse">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5 text-emerald-200" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200 block">
                          Aapka Number Aa Gaya! (Your Turn)
                        </span>
                        <h4 className="text-sm sm:text-base font-black">Doctor Room Ke Andar Jayein</h4>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleHearAnnouncement}
                      className="px-3 py-2 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                      title="Play Voice Announcement"
                    >
                      <Volume2 className="w-4 h-4 text-emerald-700" />
                      <span className="hidden sm:inline">Voice</span>
                    </button>
                  </div>
                ) : isNextTurn ? (
                  <div className="p-3.5 bg-amber-500 text-slate-950 rounded-2xl shadow-md flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-950/10 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5 text-slate-950" />
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-950/80 block">
                          Taiyar Rahein (You are Next)
                        </span>
                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                          Aapka turn agla hai. Cabin ke bahar taiyar rahein.
                        </h4>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleHearAnnouncement}
                      className="p-2 rounded-xl bg-slate-950 text-amber-300 hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                      title="Voice Announcement"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : isCompleted ? (
                  <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-2xl flex items-center gap-3 text-slate-800">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold">Consultation Complete (Ho Gaya)</h4>
                      <p className="text-[11px] text-slate-600">Aapka checkup safalta purvak pura ho chuka hai.</p>
                    </div>
                  </div>
                ) : null}

                {/* Main Tokens Visual Comparison (Your Token vs Now Serving) */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Left: Your Token */}
                  <div className="p-4 bg-blue-50/90 rounded-2xl border-2 border-blue-500/50 text-center shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 block">
                        Aapka Token
                      </span>
                      <span className="text-[10px] font-semibold text-blue-600 block">
                        Your Token
                      </span>
                    </div>

                    <div className="my-1.5">
                      <div className="text-3xl sm:text-4xl font-black font-mono text-blue-700 tracking-tight">
                        {data.token.tokenNumber}
                      </div>
                    </div>

                    <div className="pt-1 border-t border-blue-200/80">
                      <span className="text-xs font-bold text-slate-800 truncate block">
                        {data.token.patientName || 'Patient'}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 flex items-center justify-center gap-1 mt-0.5">
                        <BadgeCheck className="w-3 h-3 text-emerald-600" />
                        <span>Confirmed</span>
                      </span>
                    </div>
                  </div>

                  {/* Right: Now Serving */}
                  <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 text-center shadow-xs flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                        Now Serving
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 block">
                        Abhi Room Me
                      </span>
                    </div>

                    <div className="my-1.5">
                      <div className="text-3xl sm:text-4xl font-black font-mono text-emerald-400 tracking-tight">
                        {data.nowServing || 'None'}
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-800">
                      <span className="text-xs font-bold text-slate-300 block">
                        Inside Doctor Cabin
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {data.nowServing ? 'Consultation in progress' : 'Waiting for next'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Stats: Patients Ahead & Approx Wait */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">
                        Patients Ahead
                      </span>
                      <strong className="text-lg font-black text-slate-900 font-mono leading-none block mt-0.5">
                        {isCompleted ? '0' : data.patientsAhead}
                      </strong>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {isCompleted
                          ? 'Complete'
                          : data.patientsAhead === 0
                          ? 'You are next'
                          : `${data.patientsAhead} log aage hain`}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">
                        Approx. Wait
                      </span>
                      <strong className="text-lg font-black text-slate-900 font-mono leading-none block mt-0.5">
                        {isCompleted
                          ? 'Done'
                          : isTurnNow
                          ? 'Now'
                          : `~${data.estimatedWaitMinutes} mins`}
                      </strong>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {isCompleted ? 'Pura hua' : isTurnNow ? 'Abhi jayein' : 'Sambhavit samay'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Clean 5-Step Progress Bar */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Live Queue Progress (Aapka Sthan)
                    </h4>
                    <span className="text-[11px] font-bold text-blue-700">
                      Step {currentStepIdx + 1} of {steps.length}
                    </span>
                  </div>

                  <div className="relative flex items-center justify-between pt-1">
                    {/* Background line */}
                    <div className="absolute left-3 right-3 top-4 -translate-y-1/2 h-1 bg-slate-200 -z-0" />
                    {/* Active line */}
                    <div
                      className="absolute left-3 top-4 -translate-y-1/2 h-1 bg-blue-600 -z-0 transition-all duration-500"
                      style={{ width: `${(currentStepIdx / (steps.length - 1)) * 90}%` }}
                    />

                    {steps.map((s, idx) => {
                      const isPast = idx < currentStepIdx;
                      const isCurrent = idx === currentStepIdx;
                      return (
                        <div key={s.key} className="flex flex-col items-center gap-1 z-10">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                              isPast
                                ? 'bg-blue-600 text-white'
                                : isCurrent
                                ? 'bg-blue-600 text-white ring-4 ring-blue-100 shadow-sm'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {isPast ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[11px] font-bold tracking-tight text-center leading-tight ${
                              isCurrent ? 'text-blue-700' : isPast ? 'text-slate-800' : 'text-slate-400'
                            }`}
                          >
                            {s.label}
                          </span>
                          <span className="text-[9px] text-slate-500 font-medium text-center hidden sm:block">
                            {s.sub}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Doctor & Chamber Details Card */}
                {data.doctor && (
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
                          <Stethoscope className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-extrabold text-slate-900">
                              Dr. {data.doctor.name.replace(/^Dr\.?\s*/i, '')}
                            </h4>
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {data.doctor.specialty}
                            </span>
                            {data.doctor.experienceYears && (
                              <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                {data.doctor.experienceYears}+ Yrs
                              </span>
                            )}
                          </div>
                          {data.doctor.qualification && (
                            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                              {data.doctor.qualification}
                            </p>
                          )}
                        </div>
                      </div>

                      <DoctorStatusBadge doctor={data.doctor} size="sm" showNote={false} className="shrink-0" />
                    </div>

                    {/* Delay / Absent Note if any */}
                    {(data.doctor.statusNote || (data.doctor.shiftStatus === 'delayed' && data.doctor.delayMinutes) || data.doctor.shiftStatus === 'absent') && (
                      <div
                        className={`p-2.5 rounded-xl border text-xs font-medium flex items-start gap-2 ${
                          data.doctor.shiftStatus === 'absent'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : data.doctor.shiftStatus === 'delayed'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          {data.doctor.statusNote || (data.doctor.shiftStatus === 'absent' ? (data.doctor.absenceReason || 'Doctor is not available today') : `Doctor is running ~${data.doctor.delayMinutes} mins behind schedule`)}
                        </span>
                      </div>
                    )}

                    {/* Chamber Location & Fee Info */}
                    <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-600">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-slate-900 block">{data.chamber?.name || 'Clinic Chamber'}</strong>
                          <span className="text-[11px] text-slate-500 block">{data.chamber?.area || data.chamber?.fullAddress}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 text-slate-600 sm:justify-end">
                        <CreditCard className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-slate-500 text-[11px] block">Doctor Consultation Fee:</span>
                          <strong className="text-slate-900 font-mono text-xs">
                            ₹{data.token.consultationFeeAtBooking || data.doctor?.consultationFee || 0} (Pay at Clinic)
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Voice Announcement Action */}
                <button
                  type="button"
                  onClick={handleHearAnnouncement}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  id="btn-hear-voice-tracker"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Hear Live OPD Voice Announcement (Aawaz Sunein)</span>
                </button>
              </>
            ) : (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">Token nahi mila ya cancel ho gaya hai.</p>
                <p className="text-xs text-slate-500">Kripya sahi reference ID ya mobile number se check karein.</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

