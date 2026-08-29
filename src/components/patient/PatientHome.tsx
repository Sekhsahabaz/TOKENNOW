import React from 'react';
import {
  Stethoscope,
  Building2,
  Activity,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Users,
  PlusCircle,
  Phone,
  Calendar,
  AlertCircle,
  Star
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HeroSection } from '../marketing/HeroSection';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import type { Doctor, Chamber, Token } from '../../types/index';


interface Props {
  onSelectDoctor: (doctor: Doctor) => void;
  onSelectChamber: (chamber: Chamber) => void;
  onTrackToken: (token: Token) => void;
}

export const PatientHome: React.FC<Props> = ({ onSelectDoctor, onSelectChamber, onTrackToken }) => {
  const { chambers, doctors, userTokens, setCurrentView, openChamberRegistrationModal, setSearchQuery, t } = useApp();

  const handleHeroSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentView('explore');
  };

  // Find most recent active token for quick pinned tracker card
  const activeToken = userTokens.find((t) =>
    ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  );

  return (
    <div className="space-y-8 pb-16" id="patient-home-view">
      {/* Hero Section with Voice & Symptom Search */}
      <HeroSection onSearch={handleHeroSearch} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Pinned Active Token Live Tracker Card (if user has active appointment) */}
        {activeToken && (
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white shadow-2xl border border-indigo-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0">
                <Activity className="w-7 h-7 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs uppercase font-mono font-bold tracking-wider text-emerald-400">
                    {t('home.activeToken')}
                  </span>
                  <span className="text-xs text-slate-400">
                    • {activeToken.doctor?.name ? `Dr. ${activeToken.doctor.name.replace(/^Dr\.?\s*/i, '')}` : 'OPD'}
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 mt-0.5">
                  {activeToken.tokenNumber}
                </div>
                <p className="text-xs text-slate-300">
                  {activeToken.chamber?.name || 'Clinic'} • Patient: {activeToken.patientName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => onTrackToken(activeToken)}
                className="w-full md:w-auto px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                id="btn-home-track-active-token"
              >
                <span>{t('home.trackQueue')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Featured Doctors Section */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Stethoscope className="w-6 h-6 text-blue-600" />
                <span>{t('home.doctorsOnDuty')}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                {t('home.doctorsSubtitle')}
              </p>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setCurrentView('explore');
              }}
              className="text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>{t('home.viewAll')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {doctors.length === 0 ? (
            /* Sensible Empty State for Empty Database */
            <div className="p-8 sm:p-12 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Stethoscope className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base sm:lg font-bold text-slate-900">No Doctors Registered Yet</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Are you a clinic owner or chamber manager in Purulia? Register your clinic to list doctors and launch online token booking.
                </p>
              </div>
              <button
                onClick={openChamberRegistrationModal}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 inline-flex items-center gap-2 cursor-pointer"
                id="btn-empty-register-chamber"
              >
                <Building2 className="w-4 h-4" />
                <span>Register Your Chamber Now</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {doctors.slice(0, 6).map((doc) => {
                const chamber = chambers.find((c) => c.id === doc.chamberId);
                const isShiftLive = doc.shiftStatus === 'in_session';
                const isDelayed = doc.shiftStatus === 'delayed';

                return (
                  <div
                    key={doc.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xl transition-all flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-lg border border-blue-100 shrink-0 overflow-hidden">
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
                              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 inline-block truncate max-w-full">
                                {doc.specialty}
                              </span>
                              <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                <span>{doc.experienceYears || 10}+ Yrs Exp</span>
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                              Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                            </h3>
                            <p className="text-xs text-slate-600 font-medium truncate">{doc.qualification}</p>
                          </div>
                        </div>

                        {/* Shift & Attendance badge */}
                        <DoctorStatusBadge doctor={doc} size="sm" showNote={false} className="shrink-0" />
                      </div>

                      {/* Doctor Status Note / Delay Announcement if present */}
                      {(doc.statusNote || (doc.shiftStatus === 'delayed' && doc.delayMinutes) || doc.shiftStatus === 'absent') && (
                        <div
                          className={`mt-3 p-2.5 rounded-xl border text-[11px] font-medium flex items-start gap-2 w-full break-words ${
                            doc.shiftStatus === 'absent'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : doc.shiftStatus === 'delayed'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                          <span className="flex-1 break-words">
                            {doc.statusNote || (doc.shiftStatus === 'absent' ? (doc.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${doc.delayMinutes} mins`)}
                          </span>
                        </div>
                      )}

                      {/* Location & timing */}
                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        {chamber && (
                          <p className="flex items-center gap-1.5 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{chamber.name} ({chamber.area})</span>
                          </p>
                        )}
                        <p className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{doc.todayTiming}</span>
                        </p>
                      </div>

                      {/* Fee line & now serving */}
                      <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.consultationFee')}</span>
                          <strong className="text-slate-900 font-mono">₹{doc.consultationFee} {t('home.cashAtChamber')}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.nowServing')}</span>
                          <strong className="text-blue-600 font-mono text-sm">
                            {doc.currentServingToken || t('home.notStarted')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onSelectDoctor(doc)}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                      id={`btn-book-doc-${doc.id}`}
                    >
                      <span>{t('home.bookToken')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Clinic Chambers Section with Embedded Doctor Cards */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Building2 className="w-6 h-6 text-blue-600" />
                <span>{t('home.chambersNetwork')}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                {t('home.chambersSubtitle')}
              </p>
            </div>
          </div>

          {chambers.length === 0 ? (
            <div className="p-8 sm:p-12 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-4">
              <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
              <div>
                <h3 className="text-base font-bold text-slate-900">No Chambers Listed Yet</h3>
                <p className="text-xs text-slate-500 mt-1">Be the first to list your clinic in Purulia.</p>
              </div>
              <button
                onClick={openChamberRegistrationModal}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                + Register Clinic Chamber
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chambers.map((ch) => {
                // Find all doctors practicing in this chamber
                const chamberDocs = doctors.filter(
                  (d) => d.chamberId === ch.id || (d.chamberIds && d.chamberIds.includes(ch.id))
                );

                return (
                  <div
                    key={ch.id}
                    className="p-6 rounded-3xl bg-white border-2 border-slate-200 hover:border-blue-400 hover:shadow-2xl transition-all flex flex-col justify-between space-y-5"
                  >
                    <div>
                      {/* Chamber Top Details Banner */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          {ch.imageUrl || ch.photoUrl ? (
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 shadow-sm">
                              <img
                                src={ch.imageUrl || ch.photoUrl}
                                alt={ch.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20 shrink-0">
                              <Building2 className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                Verified Clinic
                              </span>
                              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                {ch.area}
                              </span>
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1 truncate">
                              {ch.name}
                            </h3>
                          </div>
                        </div>

                        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-black shrink-0 border border-blue-100">
                          {chamberDocs.length} {chamberDocs.length === 1 ? 'Doctor' : 'Doctors'}
                        </span>
                      </div>

                      {/* Address & Timings */}
                      <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                        <p className="flex items-start gap-1.5 font-medium text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{ch.fullAddress || ch.address}</span>
                        </p>
                        <div className="flex items-center justify-between text-slate-500 pt-1 flex-wrap gap-2 text-[11px]">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{ch.openingHours || 'Open Daily'}</span>
                          </span>
                          {ch.phone && (
                            <span className="flex items-center gap-1 font-medium text-slate-600">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{ch.phone}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Embedded Doctor Cards Section */}
                      <div className="mt-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Stethoscope className="w-3.5 h-3.5 text-blue-600" />
                            <span>{t('home.doctorsConsultingHere')}</span>
                          </h4>
                          <span className="text-[11px] text-slate-500 font-medium">
                            Select doctor to book token
                          </span>
                        </div>

                        {chamberDocs.length === 0 ? (
                          <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                            {t('home.noDoctorsInChamber')}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {chamberDocs.map((doc) => {
                              const isShiftLive = doc.shiftStatus === 'in_session';
                              const isDelayed = doc.shiftStatus === 'delayed';

                              return (
                                <div
                                  key={doc.id}
                                  className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                                >
                                  {/* Doctor Info */}
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                                      {doc.photoUrl ? (
                                        <img
                                          src={doc.photoUrl}
                                          alt={doc.name}
                                          className="w-full h-full object-cover rounded-xl"
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        doc.name.charAt(0).toUpperCase()
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h5 className="text-sm font-extrabold text-slate-900 truncate">
                                          Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                                        </h5>
                                        {doc.roomNumber && (
                                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200 shrink-0">
                                            Rm #{doc.roomNumber}
                                          </span>
                                        )}
                                        <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0 flex items-center gap-0.5">
                                          <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                                          <span>{doc.experienceYears || 10}+ Yrs</span>
                                        </span>
                                      </div>
                                      <p className="text-[11px] font-bold text-blue-700 truncate">
                                        {doc.specialty}
                                      </p>
                                      <p className="text-[11px] text-slate-600 font-medium truncate">
                                        {doc.qualification}
                                      </p>
                                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                                        <span className="flex items-center gap-1 font-medium">
                                          <Clock className="w-3 h-3 text-slate-400" />
                                          {doc.todayTiming}
                                        </span>
                                        <span>•</span>
                                        <span className="font-mono font-bold text-slate-700">
                                          ₹{doc.consultationFee} Fee
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Right side: Status + Quick Book Button */}
                                  <div className="flex items-center sm:flex-col items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                        isShiftLive
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : isDelayed
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {isShiftLive
                                        ? `Live (Now #${doc.currentServingToken || '1'})`
                                        : isDelayed
                                        ? `Delayed (${doc.delayMinutes}m)`
                                        : 'Scheduled Today'}
                                    </span>

                                    <button
                                      onClick={() => onSelectDoctor(doc)}
                                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                      id={`btn-chamber-card-book-doc-${doc.id}`}
                                      title={`Book OPD Token with Dr. ${doc.name}`}
                                    >
                                      <span>Book Token</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Chamber Full Details & Navigation */}
                    <button
                      onClick={() => onSelectChamber(ch)}
                      className="w-full py-2.5 bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200 mt-2"
                      id={`btn-view-chamber-modal-${ch.id}`}
                    >
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t('home.viewFullChamber')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

