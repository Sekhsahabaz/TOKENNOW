import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Activity,
  Users,
  Clock,
  Volume2,
  Share2,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Stethoscope,
  RefreshCw,
  Bell
} from 'lucide-react';
import type { Token, Doctor, Chamber } from '../../types/index';
import { api } from '../../utils/api';
import { soundEffects } from '../../utils/soundEffects';
import { pushNotifications } from '../../utils/pushNotifications';
import { useApp } from '../../context/AppContext';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';

interface Props {
  tokenIdOrRef: string | null;
  onClose: () => void;
}

export const LiveQueueTrackerModal: React.FC<Props> = ({ tokenIdOrRef, onClose }) => {
  const { isSoundEnabled } = useApp();
  const [data, setData] = useState<{
    token: Token;
    doctor: Doctor;
    chamber: Chamber;
    nowServing: string;
    patientsAhead: number;
    estimatedWaitMinutes: number;
    shiftStatus: string;
    delayMinutes: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTrackData = useCallback(async () => {
    if (!tokenIdOrRef) return;
    try {
      const res = await api.trackToken(tokenIdOrRef);
      setData(res);
    } catch (err) {
      console.error('Failed to track token', err);
    } finally {
      setLoading(false);
    }
  }, [tokenIdOrRef]);

  useEffect(() => {
    fetchTrackData();
    // Poll every 4 seconds to guarantee smooth live updates
    const interval = setInterval(fetchTrackData, 4000);
    return () => clearInterval(interval);
  }, [fetchTrackData]);

  if (!tokenIdOrRef) return null;

  const steps = [
    { key: 'booked', label: 'Booked' },
    { key: 'waiting', label: 'In Queue' },
    { key: 'next-in-line', label: 'Next In Line' },
    { key: 'in-consultation', label: 'In Room' },
    { key: 'completed', label: 'Completed' },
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
  const isNextTurn = data?.token.status === 'next-in-line';

  const handleHearAnnouncement = () => {
    if (data) {
      soundEffects.announceToken(data.token.tokenNumber, data.doctor?.name, data.token.isEmergencyBumped);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm" id="live-queue-tracker-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="live-queue-tracker-card"
        >
          {/* Top Bar */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              id="btn-close-tracker-modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <Activity className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs uppercase font-bold tracking-wider text-emerald-400">Live Turn Tracker</span>
                </div>
                <h3 className="text-xl font-black">{data?.doctor ? `Dr. ${data.doctor.name.replace(/^Dr\.?\s*/i, '')}` : 'OPD Queue'}</h3>
              </div>
            </div>
          </div>

          <div className="p-6 overflow-y-auto space-y-6">
            {loading && !data ? (
              <div className="py-12 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-600">Connecting to Purulia OPD Live Queue...</p>
              </div>
            ) : data ? (
              <>
                {/* Emergency Bump Alert Banner */}
                {data.token.isEmergencyBumped && (
                  <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-center gap-3 text-rose-900">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-black uppercase">Emergency Priority Bumped</h4>
                      <p className="text-[11px] text-rose-700">This token has been given priority turn by clinic reception.</p>
                    </div>
                  </div>
                )}

                {/* Turn Announcement Banner */}
                {isTurnNow && (
                  <div className="p-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl shadow-lg animate-bounce flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Bell className="w-6 h-6 text-white" />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider block text-emerald-100">It is your turn!</span>
                        <h4 className="text-base font-black">Please Enter Consultation Room</h4>
                      </div>
                    </div>
                    <button
                      onClick={handleHearAnnouncement}
                      className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                      title="Play Chime"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {/* Doctor Attendance & Live Arrival Notice Card */}
                {data.doctor && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 overflow-hidden">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
                        <Stethoscope className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-900 truncate">
                          Dr. {data.doctor.name.replace(/^Dr\.?\s*/i, '')}
                        </span>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 shrink-0">
                          {data.doctor.specialty}
                        </span>
                        {data.doctor.experienceYears && (
                          <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0">
                            {data.doctor.experienceYears}+ Yrs Exp
                          </span>
                        )}
                      </div>
                      <DoctorStatusBadge doctor={data.doctor} size="sm" showNote={false} className="shrink-0" />
                    </div>
                    {data.doctor.qualification && (
                      <p className="text-[11px] text-slate-600 font-medium pl-6 truncate">
                        {data.doctor.qualification}
                      </p>
                    )}
                    {(data.doctor.statusNote || (data.doctor.shiftStatus === 'delayed' && data.doctor.delayMinutes) || data.doctor.shiftStatus === 'absent') && (
                      <div
                        className={`p-2 rounded-xl border text-[11px] font-medium flex items-start gap-1.5 w-full break-words ${
                          data.doctor.shiftStatus === 'absent'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : data.doctor.shiftStatus === 'delayed'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <span className="flex-1 break-words">
                          {data.doctor.statusNote || (data.doctor.shiftStatus === 'absent' ? (data.doctor.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${data.doctor.delayMinutes} mins`)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Main Tokens Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Your Token */}
                  <div className="p-4 bg-blue-50/80 rounded-2xl border-2 border-blue-500/40 text-center">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 block">
                      Your Token
                    </span>
                    <div className="text-3xl sm:text-4xl font-black font-mono text-blue-700 tracking-tight my-1">
                      {data.token.tokenNumber}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 truncate block">
                      {data.token.patientName}
                    </span>
                  </div>

                  {/* Now Serving */}
                  <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 text-center">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                      Now Serving
                    </span>
                    <div className="text-3xl sm:text-4xl font-black font-mono text-white tracking-tight my-1">
                      {data.nowServing || 'None'}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 block">
                      In Doctor's Room
                    </span>
                  </div>
                </div>

                {/* Queue Stats Bar */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Patients Ahead</span>
                      <strong className="text-base font-bold text-slate-900 font-mono">
                        {data.token.status === 'completed' ? '0' : data.patientsAhead}
                      </strong>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Approx. Wait</span>
                      <strong className="text-base font-bold text-slate-900 font-mono">
                        {data.token.status === 'completed'
                          ? 'Done'
                          : isTurnNow
                          ? 'Now'
                          : `~${data.estimatedWaitMinutes} mins`}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* 5-Step Progress Bar */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Turn Progress</h4>
                  <div className="relative flex items-center justify-between">
                    {/* Background track line */}
                    <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 -z-0" />
                    {/* Active track line */}
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-blue-600 -z-0 transition-all duration-500"
                      style={{ width: `${(currentStepIdx / (steps.length - 1)) * 100}%` }}
                    />

                    {steps.map((s, idx) => {
                      const isPast = idx < currentStepIdx;
                      const isCurrent = idx === currentStepIdx;
                      return (
                        <div key={s.key} className="flex flex-col items-center gap-1.5 z-10">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                              isPast
                                ? 'bg-blue-600 text-white'
                                : isCurrent
                                ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {isPast ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[10px] font-bold tracking-tight ${
                              isCurrent ? 'text-blue-700' : isPast ? 'text-slate-800' : 'text-slate-400'
                            }`}
                          >
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Doctor Shift / Delay Info */}
                {data.shiftStatus === 'delayed' && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Doctor is running approx. {data.delayMinutes || 20} mins behind schedule.</span>
                  </div>
                )}

                {/* Turn Proximity Push Notification Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wide text-slate-900">
                          3-Token Turn Proximity Alert
                        </h4>
                        <p className="text-[11px] text-slate-600">
                          We will ring your phone when you are 3 tokens away.
                        </p>
                      </div>
                    </div>

                    <span className="text-[9px] font-black uppercase bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        if (data) {
                          pushNotifications.triggerApproachingAlert({
                            tokenId: data.token.id,
                            tokenNumber: data.token.tokenNumber,
                            patientName: data.token.patientName,
                            doctorName: data.doctor.name,
                            chamberName: data.chamber.name,
                            chamberArea: data.chamber.area,
                            tokensAhead: data.patientsAhead || 3,
                            estimatedMinutes: (data.patientsAhead || 3) * 10
                          });
                        }
                      }}
                      className="flex-1 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      id="btn-test-tracker-push-alert"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Test Push Alert Now</span>
                    </button>

                    <button
                      onClick={handleHearAnnouncement}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1 cursor-pointer"
                      id="btn-hear-voice-tracker"
                      title="Speak Token & Doctor in OPD Voice"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Voice</span>
                    </button>
                  </div>
                </div>

                {/* Location & Cash Note */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <strong className="text-slate-900">{data.chamber?.name}</strong>
                    <span className="text-slate-500 font-mono">{data.chamber?.area}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{data.chamber?.fullAddress}</p>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-bold text-slate-700">
                    <span>Consultation Fee Due at Chamber:</span>
                    <span className="text-slate-900 font-mono">₹{data.token.consultationFeeAtBooking || data.doctor?.consultationFee || 0} (Cash)</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                Token not found or cancelled.
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
