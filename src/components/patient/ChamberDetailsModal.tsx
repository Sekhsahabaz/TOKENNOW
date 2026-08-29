import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Building2,
  MapPin,
  Phone,
  Clock,
  ExternalLink,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
  CheckCircle2,
  Star
} from 'lucide-react';
import { ReviewsListSection } from '../common/ReviewsListSection';
import { LeaveFeedbackModal } from '../modals/LeaveFeedbackModal';
import type { Chamber, Doctor } from '../../types/index';

interface Props {
  chamber: Chamber | null;
  doctors: Doctor[];
  onClose: () => void;
  onSelectDoctor: (doctor: Doctor) => void;
}

export const ChamberDetailsModal: React.FC<Props> = ({ chamber, doctors, onClose, onSelectDoctor }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'reviews'>('info');
  const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);

  if (!chamber) return null;

  const chamberDoctors = doctors.filter(
    (d) => d.chamberId === chamber.id || (d.chamberIds && d.chamberIds.includes(chamber.id))
  );
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    chamber.name + ', ' + chamber.fullAddress + ', Purulia'
  )}`;

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="chamber-details-modal-overlay">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
            id="chamber-details-modal"
          >
            {/* Header with Photo Banner if available */}
            {chamber.imageUrl || chamber.photoUrl ? (
              <div className="relative h-48 sm:h-56 w-full bg-slate-900 overflow-hidden shrink-0">
                <img
                  src={chamber.imageUrl || chamber.photoUrl}
                  alt={chamber.name}
                  className="w-full h-full object-cover opacity-90"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 text-white/90 hover:text-white rounded-full bg-slate-900/60 hover:bg-slate-900/90 backdrop-blur-sm transition-colors cursor-pointer z-10"
                  id="btn-close-chamber-modal"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="absolute bottom-4 left-6 right-6 text-white">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-emerald-500/90 text-slate-950 text-[10px] font-black uppercase rounded-md">
                      Verified Chamber
                    </span>
                    <span className="text-xs text-slate-300 font-semibold">{chamber.area}, Purulia</span>
                    <div className="flex items-center gap-1 bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-300/30 text-xs font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{chamber.rating || 4.8}</span>
                      <span className="text-slate-300 font-normal">({chamber.reviewCount || 28})</span>
                    </div>
                  </div>
                  <h3 className="text-2xl font-black text-white">{chamber.name}</h3>
                  <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>{chamber.fullAddress}</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-900 text-white relative">
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
                  id="btn-close-chamber-modal"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="px-2.5 py-0.5 bg-blue-500/20 border border-blue-400/30 text-blue-300 text-[11px] font-bold uppercase rounded-md">
                    Verified Chamber
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">{chamber.area}, Purulia</span>
                  <div className="flex items-center gap-1 bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-300/30 text-xs font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{chamber.rating || 4.8}</span>
                    <span className="text-slate-300 font-normal">({chamber.reviewCount || 28})</span>
                  </div>
                </div>

                <h3 className="text-2xl font-black">{chamber.name}</h3>
                <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{chamber.fullAddress}</span>
                </p>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="px-6 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'info'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chamber Info & Doctors ({chamberDoctors.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'reviews'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                id="tab-chamber-reviews"
              >
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>Patient Reviews & Feedback ({chamber.reviewCount || 0})</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {activeTab === 'info' ? (
                <>
                  {/* Quick meta grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase block">Opening Hours</span>
                        <span className="text-xs font-bold text-slate-900">{chamber.openingHours}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-start gap-2.5">
                      <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase block">Reception Desk</span>
                        <span className="text-xs font-bold text-slate-900 font-mono">+91 {chamber.contactPhone}</span>
                      </div>
                    </div>
                  </div>

                  {/* Google Maps Button */}
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200 text-blue-800 transition-colors cursor-pointer"
                    id="btn-open-chamber-maps"
                  >
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold">Open Chamber in Google Maps</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-blue-600" />
                  </a>

                  {/* Facilities */}
                  {chamber.facilities && chamber.facilities.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Facilities Available
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {chamber.facilities.map((fac) => (
                          <span
                            key={fac}
                            className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{fac}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Doctors at this chamber */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                        <Stethoscope className="w-4 h-4 text-blue-600" />
                        <span>Doctors at this Chamber ({chamberDoctors.length})</span>
                      </h4>
                    </div>

                    {chamberDoctors.length === 0 ? (
                      <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                        <p className="text-xs font-bold text-slate-600">No doctors registered yet at this chamber.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Check back soon as clinic updates schedules.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {chamberDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            className="p-4 rounded-2xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base shrink-0 overflow-hidden">
                                {doc.photoUrl ? (
                                  <img
                                    src={doc.photoUrl}
                                    alt={doc.name}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  doc.name.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h5 className="text-sm sm:text-base font-black text-slate-900">Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}</h5>
                                  {doc.roomNumber && (
                                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 shrink-0">
                                      Rm #{doc.roomNumber}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 shrink-0">
                                    {doc.specialty}
                                  </span>
                                  <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 shrink-0 flex items-center gap-1">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                                    <span>{doc.experienceYears || 10}+ Yrs Exp</span>
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 font-medium truncate mt-0.5">
                                  {doc.qualification}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 flex-wrap">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    <span>{doc.todayTiming}</span>
                                  </span>
                                  <span>•</span>
                                  <span className="font-semibold text-slate-700">
                                    Cash Fee: ₹{doc.consultationFee}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                onClose();
                                onSelectDoctor(doc);
                              }}
                              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                            >
                              <span>Book</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <ReviewsListSection
                  chamberId={chamber.id}
                  chamber={chamber}
                  onOpenFeedbackModal={() => setShowFeedbackModal(true)}
                  canWriteReview={true}
                />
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
          chamber={chamber}
          doctor={chamberDoctors[0] || undefined}
        />
      )}
    </>
  );
};
