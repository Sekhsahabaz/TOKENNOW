import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Stethoscope,
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Activity,
  CheckCircle2,
  AlertCircle,
  Users,
  Shield,
  ArrowRight,
  Star,
  Award,
  AlertTriangle,
  Lock,
  Sparkles
} from 'lucide-react';
import { ReviewsListSection } from '../common/ReviewsListSection';
import { LeaveFeedbackModal } from '../modals/LeaveFeedbackModal';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Doctor, Chamber, TokenBookingStatusInfo, DoctorSession } from '../../types/index';

interface Props {
  doctor: Doctor | null;
  chamber?: Chamber | null;
  session?: DoctorSession | null;
  onClose: () => void;
  onBookToken: (doctor: Doctor, session?: DoctorSession) => void;
}

export const DoctorDetailsModal: React.FC<Props> = ({ doctor, chamber, session: propSession, onClose, onBookToken }) => {
  const { sessions } = useApp();
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');

  const [authoritativeStatus, setAuthoritativeStatus] = useState<TokenBookingStatusInfo | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false);

  // Find target session
  const activeSession = propSession || (doctor ? (
    sessions.find((s) => s.doctorId === doctor.id && (!chamber || s.chamberId === chamber.id) && s.status !== 'CANCELLED' && s.status !== 'COMPLETED') ||
    sessions.find((s) => s.doctorId === doctor.id && (!chamber || s.chamberId === chamber.id)) ||
    null
  ) : null);

  // Fetch Authoritative token booking status from server
  useEffect(() => {
    let isMounted = true;
    const fetchStatus = async () => {
      if (!activeSession?.id) return;
      try {
        setIsLoadingStatus(true);
        const res = await api.getSessionTokenBookingStatus(activeSession.id);
        if (isMounted && res.success && res.tokenStatus) {
          setAuthoritativeStatus(res.tokenStatus);
        }
      } catch (err) {
        console.error('Failed to fetch session token status:', err);
      } finally {
        if (isMounted) setIsLoadingStatus(false);
      }
    };

    fetchStatus();
    return () => {
      isMounted = false;
    };
  }, [activeSession?.id, activeSession?.manualBookingOverride, activeSession?.tokensIssued, doctor?.id]);

  if (!doctor) return null;

  const isShiftDelayed = doctor.shiftStatus === 'delayed';

  // Booking eligibility strictly driven by server authoritative calculation
  const isBookingActive = authoritativeStatus 
    ? authoritativeStatus.isBookingActive 
    : (doctor.isAvailableToday && doctor.isBookingLive);

  const bookingStatusType = authoritativeStatus?.status || (
    !doctor.isAvailableToday ? 'CANCELLED' : (!doctor.isBookingLive ? 'CLOSED' : 'BOOKING_OPEN')
  );

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="doctor-details-modal-overlay">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
            id="doctor-details-modal"
          >
            {/* Top banner / header */}
            <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white relative">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-black/10 hover:bg-black/20 transition-colors cursor-pointer"
                id="btn-close-doctor-modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white text-blue-700 flex items-center justify-center font-bold text-2xl shadow-lg shrink-0 overflow-hidden border border-white/40">
                  {doctor.photoUrl ? (
                    <img
                      src={doctor.photoUrl}
                      alt={doctor.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    doctor.name.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 pr-8 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-white/20 text-white text-[11px] font-extrabold uppercase rounded-md backdrop-blur border border-white/30">
                      {doctor.specialty}
                    </span>
                    <span className="px-2.5 py-0.5 bg-amber-400/30 text-amber-200 text-[11px] font-extrabold rounded-md backdrop-blur border border-amber-300/40 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                      <span>{doctor.experienceYears || 10}+ Years Exp</span>
                    </span>
                    {doctor.roomNumber && (
                      <span className="text-xs text-blue-100 font-bold bg-white/10 px-2 py-0.5 rounded border border-white/20">
                        Rm #{doctor.roomNumber}
                      </span>
                    )}
                    <div className="flex items-center gap-1 bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-300/30 text-xs font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{doctor.rating || 4.9}</span>
                      <span className="text-blue-100 font-normal">({doctor.totalReviews || 24})</span>
                    </div>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black mt-1.5 truncate">Dr. {doctor.name.replace(/^Dr\.?\s*/i, '')}</h3>
                  <p className="text-xs text-blue-100 mt-0.5 font-medium">{doctor.qualification}</p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/20">
                <button
                  type="button"
                  onClick={() => setActiveTab('info')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'info'
                      ? 'bg-white text-blue-800 shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  Doctor Details & OPD
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'reviews'
                      ? 'bg-white text-blue-800 shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>Patient Reviews</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
                    {doctor.totalReviews || 24}
                  </span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {activeTab === 'info' ? (
                <>
                  {/* Real-time Token Booking Live Status Banner */}
                  {authoritativeStatus && (
                    <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      authoritativeStatus.statusColor === 'green'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : authoritativeStatus.statusColor === 'yellow'
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : authoritativeStatus.statusColor === 'orange'
                        ? 'bg-orange-50 border-orange-300 text-orange-900'
                        : authoritativeStatus.statusColor === 'red'
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : 'bg-slate-100 border-slate-300 text-slate-800'
                    }`}>
                      <div className="flex items-start gap-3">
                        <span className={`w-3 h-3 rounded-full mt-1 shrink-0 ${
                          authoritativeStatus.isBookingActive ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'
                        }`} />
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
                            Token Booking Status
                          </span>
                          <strong className="text-sm font-black block">
                            {authoritativeStatus.statusLabel}
                          </strong>
                          {authoritativeStatus.statusReason && (
                            <p className="text-xs mt-0.5 opacity-90 font-medium">
                              {authoritativeStatus.statusReason}
                            </p>
                          )}
                        </div>
                      </div>

                      {authoritativeStatus.isBookingActive && authoritativeStatus.onlineSlotsRemaining !== undefined && (
                        <span className="px-2.5 py-1 bg-emerald-600 text-white text-xs font-mono font-bold rounded-xl shrink-0 shadow-xs">
                          {authoritativeStatus.onlineSlotsRemaining} slots left
                        </span>
                      )}
                    </div>
                  )}

                  {/* Shift status & real-time ETA notice */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="text-xs text-slate-700 font-medium">Today's OPD Timing:</span>
                      <strong className="text-xs text-slate-900">{doctor.todayTiming}</strong>
                    </div>
                    <DoctorStatusBadge doctor={doctor} size="sm" />
                  </div>

                  {/* Delay / Absent Announcement Callout */}
                  {(doctor.statusNote || (isShiftDelayed && doctor.delayMinutes) || doctor.shiftStatus === 'absent') && (
                    <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
                      doctor.shiftStatus === 'absent'
                        ? 'bg-rose-50 text-rose-900 border-rose-200'
                        : isShiftDelayed
                        ? 'bg-amber-50 text-amber-900 border-amber-200'
                        : 'bg-blue-50 text-blue-900 border-blue-200'
                    }`}>
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-current" />
                      <div>
                        <strong className="block font-bold mb-0.5">
                          {doctor.shiftStatus === 'absent' ? 'Doctor Absent Today' : isShiftDelayed ? 'OPD Running Late' : 'Doctor Update'}
                        </strong>
                        <p>{doctor.statusNote || (doctor.shiftStatus === 'absent' ? (doctor.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${doctor.delayMinutes} mins`)}</p>
                      </div>
                    </div>
                  )}

                  {/* Doctor Bio */}
                  {doctor.bio && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">About Doctor</h4>
                      <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">{doctor.bio}</p>
                    </div>
                  )}

                  {/* Chamber Details Card */}
                  {chamber && (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {chamber.imageUrl ? (
                          <img
                            src={chamber.imageUrl}
                            alt={chamber.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                            <MapPin className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <span className="truncate">{chamber.name} ({chamber.area})</span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">{chamber.fullAddress}</p>
                        </div>
                      </div>

                      {doctor.roomNumber && (
                        <div className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 rounded-xl text-right shrink-0">
                          <span className="text-[9px] uppercase font-bold text-indigo-500 block">Room</span>
                          <span className="text-xs font-extrabold text-indigo-700">#{doctor.roomNumber}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Fee Breakdown Box */}
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Booking & Platform Fee (Pay Online):</span>
                      <span className="font-bold text-emerald-700 font-mono">₹20</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Consultation Fee (Pay at Chamber, Cash):</span>
                      <span className="font-bold text-slate-900 font-mono">₹{doctor.consultationFee}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 border-t border-blue-200/60 pt-2 leading-tight">
                      *TokenNow only collects the ₹20 online confirmation fee. The full ₹{doctor.consultationFee} consultation fee is paid directly to the chamber desk when you arrive.
                    </p>
                  </div>

                  {/* Tokens issued & capacity */}
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-xs text-slate-500 font-semibold block">Tokens Issued</span>
                      <span className="text-lg font-black text-slate-900 font-mono">
                        {authoritativeStatus?.tokensIssued ?? doctor.tokensIssuedToday ?? 0} / {authoritativeStatus?.maxTokens ?? doctor.dailyTokenLimit ?? 40}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                      <span className="text-xs text-slate-500 font-semibold block">Avg. Consultation</span>
                      <span className="text-lg font-black text-slate-900 font-mono">
                        ~{doctor.avgConsultationMinutes || 8} mins
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <ReviewsListSection
                  doctorId={doctor.id}
                  doctor={doctor}
                  chamber={chamber || undefined}
                  onOpenFeedbackModal={() => setShowFeedbackModal(true)}
                  canWriteReview={true}
                />
              )}
            </div>

            {/* Action Footer Driven By Authoritative Status */}
            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200">
              {isBookingActive ? (
                <button
                  onClick={() => {
                    onClose();
                    onBookToken(doctor, activeSession || undefined);
                  }}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  id="btn-confirm-book-doctor"
                >
                  <span>Book Token (Pay ₹20 Online)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="space-y-2">
                  <div className={`p-3 rounded-xl border text-xs font-bold text-center flex items-center justify-center gap-2 ${
                    bookingStatusType === 'BOOKING_NOT_OPEN'
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : bookingStatusType === 'FULL'
                      ? 'bg-orange-50 border-orange-200 text-orange-800'
                      : bookingStatusType === 'PAUSED'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}>
                    {bookingStatusType === 'BOOKING_NOT_OPEN' ? (
                      <Clock className="w-4 h-4 text-amber-600" />
                    ) : (
                      <Lock className="w-4 h-4 text-current" />
                    )}
                    <span>
                      {authoritativeStatus?.statusLabel || 'Booking is currently unavailable for this session'}
                    </span>
                  </div>

                  <button
                    disabled
                    className="w-full py-3.5 bg-slate-200 text-slate-400 font-bold text-sm rounded-2xl cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Booking Not Available</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </AnimatePresence>

      {/* Leave Feedback Modal */}
      {showFeedbackModal && (
        <LeaveFeedbackModal
          isOpen={showFeedbackModal}
          onClose={() => setShowFeedbackModal(false)}
          doctor={doctor}
          chamber={chamber || undefined}
        />
      )}
    </>
  );
};
