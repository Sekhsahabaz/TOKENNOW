import React, { useState } from 'react';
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
  Award
} from 'lucide-react';
import { ReviewsListSection } from '../common/ReviewsListSection';
import { LeaveFeedbackModal } from '../modals/LeaveFeedbackModal';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import type { Doctor, Chamber } from '../../types/index';

interface Props {
  doctor: Doctor | null;
  chamber?: Chamber | null;
  onClose: () => void;
  onBookToken: (doctor: Doctor) => void;
}

export const DoctorDetailsModal: React.FC<Props> = ({ doctor, chamber, onClose, onBookToken }) => {
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');

  if (!doctor) return null;

  const isShiftDelayed = doctor.shiftStatus === 'delayed';
  const isShiftBreak = doctor.shiftStatus === 'on_break';
  const isShiftLive = doctor.shiftStatus === 'in_session';
  const isFullyBooked = (doctor.tokensIssuedToday || 0) >= (doctor.dailyTokenLimit || 40);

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
                    <span className="px-2 py-0.5 bg-amber-400/30 text-amber-200 text-[11px] font-extrabold rounded-md backdrop-blur border border-amber-300/40 flex items-center gap-1">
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
                  id="tab-doctor-reviews"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>Ratings & Reviews ({doctor.totalReviews || 0})</span>
                </button>
              </div>
            </div>

            {/* Body content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {activeTab === 'info' ? (
                <>
                  {/* Doctor Professional Experience & Qualifications Summary */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/90 to-indigo-50/70 border border-blue-100/80 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-blue-600 text-white rounded-lg">
                        <Award className="w-4 h-4" />
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-blue-900">
                        Doctor Credentials & Experience
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="p-3 bg-white/90 rounded-xl border border-blue-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Total Experience
                        </span>
                        <p className="text-sm font-black text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <span className="text-amber-600 font-mono text-base">{doctor.experienceYears || 10}+</span>
                          <span>Years Practice</span>
                        </p>
                      </div>

                      <div className="p-3 bg-white/90 rounded-xl border border-blue-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Specialization
                        </span>
                        <p className="text-sm font-black text-blue-700 mt-0.5 truncate">
                          {doctor.specialty}
                        </p>
                      </div>

                      <div className="p-3 bg-white/90 rounded-xl border border-blue-100">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Qualifications
                        </span>
                        <p className="text-xs font-bold text-slate-800 mt-0.5 line-clamp-2">
                          {doctor.qualification}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Live OPD & Attendance Status Badge */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Doctor Attendance & Arrival
                        </span>
                        <div className="mt-1">
                          <DoctorStatusBadge doctor={doctor} size="sm" showNote={false} />
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] font-semibold text-slate-500 block">Now Serving in Room</span>
                        <span className="text-base font-black font-mono text-blue-600">
                          {doctor.currentServingToken || 'Yet to Start'}
                        </span>
                      </div>
                    </div>

                    {(doctor.statusNote || (doctor.shiftStatus === 'delayed' && doctor.delayMinutes) || doctor.shiftStatus === 'absent') && (
                      <div
                        className={`p-2.5 rounded-xl border text-[11px] font-medium flex items-start gap-2 ${
                          doctor.shiftStatus === 'absent'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : doctor.shiftStatus === 'delayed'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                        <span className="flex-1 break-words">
                          {doctor.statusNote || (doctor.shiftStatus === 'absent' ? (doctor.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${doctor.delayMinutes} mins`)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/60">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Scheduled: {doctor.todayTiming}</span>
                      </span>
                      {doctor.expectedArrivalTime && doctor.shiftStatus === 'delayed' && (
                        <span className="text-amber-700 font-bold">
                          Expected: ~{doctor.expectedArrivalTime}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Chamber Location */}
                  {chamber && (
                    <div className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {chamber.imageUrl || chamber.photoUrl ? (
                          <img
                            src={chamber.imageUrl || chamber.photoUrl}
                            alt={chamber.name}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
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
                      <span className="text-xs text-slate-500 font-semibold block">Tokens Issued Today</span>
                      <span className="text-lg font-black text-slate-900 font-mono">
                        {doctor.tokensIssuedToday || 0} / {doctor.dailyTokenLimit || 40}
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

            {/* Action Footer */}
            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-200">
              {!doctor.isAvailableToday ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-bold text-center flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>Doctor is not available today. Please check back next session.</span>
                </div>
              ) : !doctor.isBookingLive ? (
                <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 text-xs font-bold text-center">
                  Booking Closed for Today's Session
                </div>
              ) : isFullyBooked ? (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold text-center">
                  Fully Booked for Today (Limit {doctor.dailyTokenLimit} reached)
                </div>
              ) : (
                <button
                  onClick={() => {
                    onClose();
                    onBookToken(doctor);
                  }}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  id="btn-confirm-book-doctor"
                >
                  <span>Book Token (Pay ₹20 Online)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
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
