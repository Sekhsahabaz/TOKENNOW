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
  Phone,
  Calendar,
  AlertCircle,
  Star,
  Heart,
  Baby,
  Eye,
  Smile,
  Pill,
  Tv,
  Smartphone,
  CreditCard,
  TrendingUp,
  Shield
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
  const [docFilter, setDocFilter] = React.useState<'all' | 'present' | 'today' | 'budget'>('all');

  const handleHeroSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentView('explore');
  };

  const handleSpecialtyClick = (specialtyName: string) => {
    setSearchQuery(specialtyName);
    setCurrentView('explore');
  };

  // Find most recent active token for quick pinned tracker card
  const activeToken = userTokens.find((t) =>
    ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  );

  // Active verified chambers only (ignore non-active/suspended/rejected)
  const activeChambers = chambers.filter((c) => c.status === 'active');
  const activeChamberIds = new Set(activeChambers.map((c) => c.id));

  // Active doctors practicing in active chambers
  const activeDoctors = doctors.filter(
    (d) => d.status !== 'inactive' && (activeChamberIds.has(d.chamberId) || (d.chamberIds && d.chamberIds.some(id => activeChamberIds.has(id))))
  );

  // Filtered doctors based on user pill selection
  const filteredDoctors = activeDoctors.filter((doc) => {
    if (docFilter === 'present') {
      return doc.shiftStatus === 'present' || doc.shiftStatus === 'consulting';
    }
    if (docFilter === 'today') {
      return doc.shiftStatus !== 'absent';
    }
    if (docFilter === 'budget') {
      return doc.consultationFee <= 300;
    }
    return true;
  });

  const topSpecialties = [
    { name: 'General Physician', icon: Stethoscope, label: 'General Medicine', color: 'bg-blue-50 text-blue-600 border-blue-200' },
    { name: 'Pediatrics', icon: Baby, label: 'Child Specialist', color: 'bg-amber-50 text-amber-600 border-amber-200' },
    { name: 'Cardiology', icon: Heart, label: 'Cardiology (Heart)', color: 'bg-rose-50 text-rose-600 border-rose-200' },
    { name: 'Orthopedics', icon: Activity, label: 'Orthopedics (Bone)', color: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
    { name: 'Gynecology', icon: Users, label: 'Women & Maternity', color: 'bg-purple-50 text-purple-600 border-purple-200' },
    { name: 'Dermatology', icon: Sparkles, label: 'Skin & Hair', color: 'bg-teal-50 text-teal-600 border-teal-200' },
    { name: 'Dentistry', icon: Smile, label: 'Dental Care', color: 'bg-cyan-50 text-cyan-600 border-cyan-200' },
    { name: 'Ophthalmology', icon: Eye, label: 'Eye Specialist', color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
  ];

  return (
    <div className="space-y-10 sm:space-y-14 pb-20 bg-slate-50/50" id="patient-home-view">
      {/* Hero Section with Voice & Symptom Search */}
      <HeroSection onSearch={handleHeroSearch} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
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

        {/* Popular Medical Specialties Quick Finder */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <span>Browse by Doctor Specialty</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                Find the right doctor for your specific health symptoms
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
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Horizontal Carousel (Zomato-style) */}
          <div className="flex sm:hidden overflow-x-auto no-scrollbar gap-2.5 pb-2 -mx-4 px-4 snap-x">
            {topSpecialties.map((spec) => {
              const Icon = spec.icon;
              return (
                <button
                  key={spec.name}
                  onClick={() => handleSpecialtyClick(spec.name)}
                  className="snap-start shrink-0 w-24 p-3 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400 active:scale-95 transition-all text-center flex flex-col items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-xs ${spec.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight">
                    {spec.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Responsive Grid */}
          <div className="hidden sm:grid sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {topSpecialties.map((spec) => {
              const Icon = spec.icon;
              return (
                <button
                  key={spec.name}
                  onClick={() => handleSpecialtyClick(spec.name)}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-md hover:-translate-y-0.5 transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 border ${spec.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 group-hover:text-blue-600 line-clamp-1">
                    {spec.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Featured Doctors Section */}
        <section className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Stethoscope className="w-6 h-6 text-blue-600" />
                <span>{t('home.doctorsOnDuty')}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                {t('home.doctorsSubtitle')}
              </p>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setCurrentView('explore');
              }}
              className="text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer self-start sm:self-auto shrink-0"
            >
              <span>{t('home.viewAll')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Zomato-style Quick Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setDocFilter('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                docFilter === 'all'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              All Doctors ({activeDoctors.length})
            </button>
            <button
              type="button"
              onClick={() => setDocFilter('present')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 border ${
                docFilter === 'present'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>In OPD Now</span>
            </button>
            <button
              type="button"
              onClick={() => setDocFilter('today')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                docFilter === 'today'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Available Today
            </button>
            <button
              type="button"
              onClick={() => setDocFilter('budget')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                docFilter === 'budget'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Under ₹300 Fee
            </button>
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="p-8 sm:p-12 text-center rounded-3xl bg-white border-2 border-dashed border-slate-200 space-y-4 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                <Stethoscope className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base sm:text-lg font-bold text-slate-900">No Doctors Match Current Filter</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Try switching back to "All Doctors" or browse through our clinic chambers below.
                </p>
              </div>
              <button
                onClick={() => setDocFilter('all')}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Show All Doctors</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDoctors.slice(0, 6).map((doc) => {
                const chamber = activeChambers.find((c) => c.id === doc.chamberId);
                const isDoctorOnline = doc.shiftStatus === 'present' || doc.shiftStatus === 'consulting';

                return (
                  <div
                    key={doc.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-xl transition-all flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="relative shrink-0">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-lg border border-blue-100 overflow-hidden shadow-xs">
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
                            {isDoctorOnline && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse" title="Doctor in OPD" />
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
                      <div className="mt-4 space-y-1.5 text-xs text-slate-600 bg-slate-50/60 p-2.5 rounded-2xl border border-slate-100">
                        {chamber && (
                          <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                            <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{chamber.name} ({chamber.area})</span>
                          </p>
                        )}
                        <p className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{doc.todayTiming || 'Available for consultation'}</span>
                        </p>
                      </div>

                      {/* Fee line & now serving */}
                      <div className="mt-3 p-3 bg-blue-50/40 rounded-2xl border border-blue-100 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.consultationFee')}</span>
                          <strong className="text-slate-900 font-mono">₹{doc.consultationFee} <span className="text-[10px] font-normal text-slate-500">({t('home.cashAtChamber')})</span></strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.nowServing')}</span>
                          <strong className="text-blue-600 font-mono text-sm">
                            {doc.currentServingToken ? `#${doc.currentServingToken}` : t('home.notStarted')}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onSelectDoctor(doc)}
                      className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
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
        </section>

        {/* How TokenNow Works (3-Step Professional Visual Flow) */}
        <section className="p-6 sm:p-10 rounded-3xl bg-gradient-to-b from-white to-slate-50 border border-slate-200/90 shadow-sm space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              Simple 3-Step Process
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              How TokenNow Saves Your OPD Time
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Zero standing in long lines. Arrive at the clinic only when your token is ready.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Step 1 */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col items-start space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-lg border border-blue-100 shadow-xs">
                1
              </div>
              <h3 className="text-base font-bold text-slate-900">Find Doctor & Chamber</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Choose your specialist doctor by ailment or select your preferred clinic chamber across Purulia town.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col items-start space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-lg border border-emerald-100 shadow-xs">
                2
              </div>
              <h3 className="text-base font-bold text-slate-900">Book Token (₹20 Fixed)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Reserve your confirmed queue slot with a fixed ₹20 online platform fee. Receive instant SMS & WhatsApp pass.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col items-start space-y-3 relative">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-black text-lg border border-purple-100 shadow-xs">
                3
              </div>
              <h3 className="text-base font-bold text-slate-900">Track Live & Pay at Chamber</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Watch the live token number on your mobile, arrive just-in-time, and pay doctor’s consultation fee in cash directly.
              </p>
            </div>
          </div>
        </section>

        {/* Clinic Chambers Section with Embedded Doctor Cards */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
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

          {activeChambers.length === 0 ? (
            <div className="p-8 sm:p-12 text-center rounded-3xl bg-white border-2 border-dashed border-slate-200 space-y-4 shadow-xs">
              <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
              <div>
                <h3 className="text-base font-bold text-slate-900">No Chambers Listed Yet</h3>
                <p className="text-xs text-slate-500 mt-1">Be the first clinic to list your medical chamber in Purulia.</p>
              </div>
              <button
                onClick={openChamberRegistrationModal}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-md shadow-blue-500/20 inline-flex items-center gap-2"
              >
                <Building2 className="w-4 h-4" />
                <span>+ Register Clinic Chamber</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {activeChambers.map((ch) => {
                // Find all active doctors practicing in this chamber
                const chamberDocs = activeDoctors.filter(
                  (d) => d.chamberId === ch.id || (d.chamberIds && d.chamberIds.includes(ch.id))
                );

                return (
                  <div
                    key={ch.id}
                    className="rounded-3xl bg-white border border-slate-200/90 hover:border-blue-400 hover:shadow-2xl transition-all flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      {/* Chamber Cover Photo Banner (Zomato-style) */}
                      {ch.imageUrl || ch.photoUrl ? (
                        <div className="relative h-44 sm:h-48 w-full bg-slate-100 overflow-hidden">
                          <img
                            src={ch.imageUrl || ch.photoUrl}
                            alt={ch.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                          <div className="absolute top-3 right-3 flex items-center gap-1.5">
                            <span className="px-2.5 py-1 bg-white/95 backdrop-blur-sm text-blue-700 rounded-xl text-xs font-black shadow-xs">
                              {chamberDocs.length} {chamberDocs.length === 1 ? 'Doctor' : 'Doctors'}
                            </span>
                          </div>
                          <div className="absolute bottom-3 left-4 right-4 text-white">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-950 bg-emerald-400 px-2 py-0.5 rounded-full shadow-xs">
                                Verified Clinic
                              </span>
                              <span className="text-xs font-bold text-slate-200 bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-md">
                                {ch.area}
                              </span>
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-white drop-shadow-md truncate">
                              {ch.name}
                            </h3>
                          </div>
                        </div>
                      ) : (
                        <div className="p-6 pb-0 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20 shrink-0">
                              <Building2 className="w-6 h-6" />
                            </div>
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
                      )}

                      {/* Address & Timings */}
                      <div className="p-5 sm:p-6 space-y-4">
                        <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                          <p className="flex items-start gap-1.5 font-medium text-slate-700">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>{ch.fullAddress || ch.address}</span>
                          </p>
                          <div className="flex items-center justify-between text-slate-500 pt-1 flex-wrap gap-2 text-[11px]">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{ch.openingHours || 'Open Daily'}</span>
                            </span>
                            {(ch.contactPhone || ch.phone) && (
                              <span className="flex items-center gap-1 font-medium text-slate-600">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{ch.contactPhone || ch.phone}</span>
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
                                          {doc.todayTiming || 'Available'}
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
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-1">
                      <button
                        onClick={() => onSelectChamber(ch)}
                        className="w-full py-3 bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
                        id={`btn-view-chamber-modal-${ch.id}`}
                      >
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        <span>{t('home.viewFullChamber')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </section>

        {/* Chamber Partner Onboarding CTA Banner */}
        <section className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-blue-700/30">
          <div className="space-y-2 max-w-xl text-center md:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30 inline-block">
              For Clinic Owners & Doctors
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              List Your Clinic Chamber on TokenNow
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Get an instant Smart TV OPD Display, QR Code walk-in token printer, and automated SMS queue updates for your patients.
            </p>
          </div>
          <button
            onClick={openChamberRegistrationModal}
            className="px-6 py-3.5 bg-white hover:bg-blue-50 text-blue-900 font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg transition-all flex items-center gap-2 cursor-pointer shrink-0"
            id="btn-home-partner-register"
          >
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>Register Your Clinic Chamber</span>
            <ArrowRight className="w-4 h-4 text-blue-600" />
          </button>
        </section>
      </div>
    </div>
  );
};
