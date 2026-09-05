import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  MapPin,
  Phone,
  Clock,
  Calendar,
  Share2,
  Copy,
  ExternalLink,
  ChevronRight,
  User,
  Star,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  ArrowLeft,
  Navigation,
  MessageCircle,
  Activity,
  Users,
  ShieldCheck,
  Check,
  RefreshCw
} from 'lucide-react';
import type { PublicChamberData, PublicChamberDoctor, DoctorSession } from '../../types/index';
import { api } from '../../utils/api';

interface Props {
  slug: string;
  onBack: () => void;
  onBookDoctor: (doctor: PublicChamberDoctor, session?: DoctorSession) => void;
  onTrackQueue?: (tokenNumber?: string) => void;
  onRequireLogin?: (doctor: PublicChamberDoctor, session?: DoctorSession) => void;
  isAuthenticated: boolean;
}

export const ChamberPublicPage: React.FC<Props> = ({
  slug,
  onBack,
  onBookDoctor,
  onTrackQueue,
  onRequireLogin,
  isAuthenticated,
}) => {
  const [data, setData] = useState<PublicChamberData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<{ message: string; unavailable?: boolean; notFound?: boolean; chamberName?: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  const fetchChamberData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const res = await api.getPublicChamber(slug);
      setData(res);
      setError(null);

      // Section 18 & 19: Dynamic SEO metadata
      if (res.chamber) {
        document.title = `${res.chamber.name} | Book Doctor Token Online | TokenNow`;
        const metaDesc = document.querySelector('meta[name="description"]');
        const descContent = `Book doctor tokens online at ${res.chamber.name}, ${res.chamber.area}, ${res.chamber.city || 'Purulia'} with TokenNow. Check doctor availability, reserve your token and track live OPD queue.`;
        if (metaDesc) {
          metaDesc.setAttribute('content', descContent);
        }
      }

      // Record page visit
      const isFromQr = window.location.search.includes('source=qr') || window.location.hash.includes('qr');
      api.recordChamberVisit(slug, { source: isFromQr ? 'qr' : 'web', action: 'visit' });
    } catch (err: any) {
      console.error('Failed to load public chamber:', err);
      setError({
        message: err.message || 'Chamber not found',
        unavailable: err.unavailable || err.status === 403,
        notFound: err.notFound || err.status === 404,
        chamberName: err.chamberName,
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchChamberData(true);
    // Poll for live queue updates every 15 seconds
    const interval = setInterval(() => {
      fetchChamberData(false);
    }, 15000);
    return () => clearInterval(interval);
  }, [slug]);

  const chamber = data?.chamber;
  const doctors = data?.doctors || [];

  // Canonical share URL (production domain)
  const canonicalUrl = chamber?.qrPublicUrl || `https://tokennow.in/chamber/${slug}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(canonicalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsAppShare = () => {
    if (!chamber) return;
    const publicUrl = `https://tokennow.in/chamber/${chamber.slug || slug}`;
    const text = encodeURIComponent(
      `Book your doctor token at ${chamber.name} on TokenNow.\n\nCheck doctor availability, book your token and track your queue live:\n${publicUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleBookClick = (doctor: PublicChamberDoctor) => {
    // Record book click in analytics
    api.recordChamberVisit(slug, { action: 'book_click' });

    if (!isAuthenticated) {
      if (onRequireLogin) {
        onRequireLogin(doctor, doctor.todaySession || undefined);
      } else {
        onBookDoctor(doctor, doctor.todaySession || undefined);
      }
      return;
    }

    onBookDoctor(doctor, doctor.todaySession || undefined);
  };

  // Find next available doctor with open booking
  const earliestAvailableDoctor = useMemo(() => {
    return doctors.find((d) => d.isBookingOpen && d.nextAvailableTokenNumber) || doctors[0] || null;
  }, [doctors]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4 animate-pulse">
          <Building2 className="w-8 h-8 text-blue-600 animate-bounce" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Connecting to Clinic Chamber...</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-sm">Fetching real-time doctor availability and live OPD tokens.</p>
      </div>
    );
  }

  // Error: Inactive / Suspended Chamber (Section 15)
  if (error?.unavailable) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold uppercase rounded-full tracking-wider">
              Clinic Unavailable
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-3">
              {error.chamberName || 'Medical Chamber'}
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              This chamber is currently unavailable. Online token booking and public listings for this clinic are temporarily disabled.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={onBack}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Browse Active Clinics on TokenNow</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Error: 404 Not Found (Section 31)
  if (error?.notFound || !chamber) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <span className="px-3 py-1 bg-rose-100 text-rose-800 text-xs font-bold uppercase rounded-full tracking-wider">
              404 • Not Found
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-3">Chamber Not Found</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              We could not find any active clinic or doctor chamber matching the link <code className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded font-mono text-xs">/chamber/{slug}</code>.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={onBack}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to TokenNow Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28 sm:pb-16" id="chamber-public-page">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-2xs">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-bold transition-colors cursor-pointer group"
            id="btn-public-back-home"
            title="Return to TokenNow"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-slate-200 flex items-center justify-center transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </div>
            <span>TokenNow</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchChamberData(false)}
              disabled={isRefreshing}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Refresh Live Availability"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            <button
              onClick={handleWhatsAppShare}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border border-emerald-200 shadow-2xs"
              id="btn-public-share-whatsapp-nav"
              title="Share Chamber Page on WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border border-blue-200"
              id="btn-public-copy-link"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container (Mobile-First, max-w-3xl) */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Section 5: Clinic Header & Branding Card */}
        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-5" id="section-chamber-header">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-2xl shrink-0 shadow-md shadow-blue-600/20 overflow-hidden border-2 border-white">
                {chamber.imageUrl || chamber.photoUrl ? (
                  <img
                    src={chamber.imageUrl || chamber.photoUrl}
                    alt={chamber.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Building2 className="w-9 h-9" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    Verified Clinic
                  </span>
                  {data?.bookingOpen ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Online Booking Open
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Booking Closed
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {chamber.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{chamber.area}, {chamber.district || chamber.city || 'West Bengal'}</span>
                </p>
              </div>
            </div>

            {/* Quick Share Buttons */}
            <div className="flex items-center gap-2 shrink-0 pt-1">
              <button
                onClick={handleWhatsAppShare}
                className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition-colors border border-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
                title="Share on WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </button>
              <button
                onClick={handleCopyLink}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors border border-slate-200 cursor-pointer"
                title="Copy Public Link"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Clinic Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs border-t border-slate-100">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Active Doctors</span>
              <span className="font-bold text-slate-900 text-sm">{doctors.length} Specialists</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Rating</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {chamber.rating || 4.9} ({chamber.reviewCount || 42})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Queue System</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-emerald-500" />
                Live Automated
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">Platform Fee</span>
              <span className="font-bold text-slate-900 text-sm">₹20 per Token</span>
            </div>
          </div>
        </section>

        {/* Section 5: NEXT AVAILABLE TOKEN HERO CARD */}
        {earliestAvailableDoctor && earliestAvailableDoctor.isBookingOpen && earliestAvailableDoctor.nextAvailableTokenNumber && (
          <section className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-950 text-white rounded-3xl p-6 sm:p-7 shadow-lg relative overflow-hidden space-y-4" id="section-next-available-token">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] uppercase font-bold tracking-wider rounded-full inline-block">
                  Next Available Token
                </span>
                <div className="flex items-baseline gap-3 pt-1">
                  <span className="text-3xl sm:text-4xl font-black text-white tracking-tight font-mono">
                    {earliestAvailableDoctor.nextAvailableTokenNumber}
                  </span>
                  <span className="text-xs text-blue-200">
                    for <strong className="text-white">{earliestAvailableDoctor.name}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Estimated consultation slot starts ~{earliestAvailableDoctor.estimatedWaitMinutes || 25} minutes from now.
                </p>
              </div>

              <button
                onClick={() => handleBookClick(earliestAvailableDoctor)}
                className="py-3 px-6 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-2xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                id="btn-hero-book-now"
              >
                <span>BOOK TOKEN NOW</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Section 5 & 6: TODAY'S DOCTORS LIST (STRICTLY CHAMBER ISOLATED) */}
        <section className="space-y-4" id="section-todays-doctors">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Today's Doctors</h2>
              <p className="text-xs text-slate-500">Available specialists practicing at {chamber.name}</p>
            </div>
            <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
              {doctors.length} Doctor{doctors.length !== 1 ? 's' : ''}
            </span>
          </div>

          {doctors.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
              <Stethoscope className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">No Doctors Scheduled Today</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No doctor sessions are currently available for online booking at this chamber today. Please check back later or call the clinic.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {doctors.map((doc) => {
                const isSelected = selectedDoctorId === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`bg-white rounded-3xl p-5 sm:p-6 border transition-all shadow-2xs hover:shadow-md ${
                      isSelected ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
                    }`}
                    id={`doctor-card-${doc.id}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      {/* Doctor Profile Info */}
                      <div className="flex items-start gap-3.5">
                        <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden">
                          {doc.imageUrl || doc.photoUrl ? (
                            <img
                              src={doc.imageUrl || doc.photoUrl}
                              alt={doc.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <User className="w-7 h-7 text-blue-500" />
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900">{doc.name}</h3>
                            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                              {doc.specialty}
                            </span>
                          </div>

                          <p className="text-xs text-slate-500 font-medium">
                            {doc.qualification} {doc.experienceYears ? `• ${doc.experienceYears}+ Years Exp` : ''}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-0.5">
                            <span className="flex items-center gap-1 font-mono">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {doc.todaySchedule}
                            </span>
                            {doc.roomNumber && (
                              <span className="text-slate-400">
                                Room: <strong className="text-slate-700">{doc.roomNumber}</strong>
                              </span>
                            )}
                            <span className="text-emerald-700 font-bold">
                              ₹{doc.consultationFee} Consultation
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Doctor Booking Action */}
                      <div className="flex flex-col sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
                        {/* Status Label */}
                        <div>
                          {doc.bookingStatusColor === 'green' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {doc.bookingStatusLabel}
                            </span>
                          ) : doc.bookingStatusColor === 'red' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              {doc.bookingStatusLabel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                              <Clock className="w-3 h-3 text-amber-600" />
                              {doc.bookingStatusLabel}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => handleBookClick(doc)}
                          disabled={!doc.isBookingOpen}
                          className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                            doc.isBookingOpen
                              ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 active:scale-95'
                              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                          }`}
                          id={`btn-book-doctor-${doc.id}`}
                        >
                          <Stethoscope className="w-3.5 h-3.5" />
                          <span>{doc.isBookingOpen ? 'BOOK TOKEN' : 'BOOKING CLOSED'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Live Queue Indicator for this Doctor */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50/70 p-3 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-blue-600" />
                        <span className="text-slate-500 font-medium">Currently Serving:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {doc.currentServingTokenNumber || 'OPD Ready'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">
                          Waiting Ahead:{' '}
                          <strong className="text-slate-800">{doc.waitingCount || 0}</strong>
                        </span>
                        {doc.nextAvailableTokenNumber && (
                          <span className="text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono">
                            Next: {doc.nextAvailableTokenNumber}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 5 & 17: LIVE OPD QUEUE SUMMARY (Public Safe) */}
        <section className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4" id="section-live-queue">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <h2 className="text-base sm:text-lg font-black text-slate-900">Live OPD Queue</h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">Real-time sync</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {doctors.map((doc) => (
              <div key={doc.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{doc.name}</span>
                  <span className="text-[11px] font-mono text-slate-500">{doc.roomNumber ? `Rm ${doc.roomNumber}` : 'OPD Room'}</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Now In Room</span>
                    <span className="text-2xl font-black text-slate-900 font-mono">
                      {doc.currentServingTokenNumber || '—'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Estimated Wait</span>
                    <span className="text-sm font-bold text-blue-700">
                      ~{doc.estimatedWaitMinutes || 0} min
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {onTrackQueue && (
            <div className="pt-2">
              <button
                onClick={() => onTrackQueue()}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                id="btn-track-live-queue"
              >
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Track Your Live Token Position</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 5: CHAMBER INFORMATION & TIMINGS */}
        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-2xs space-y-4" id="section-chamber-info">
          <h2 className="text-base sm:text-lg font-black text-slate-900">Clinic Information</h2>

          <div className="space-y-3.5 text-xs sm:text-sm">
            <div className="flex items-start gap-3 text-slate-700">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900 font-bold">Address & Landmark</strong>
                <p className="text-slate-600 mt-0.5 leading-relaxed">{chamber.fullAddress}</p>
                {chamber.landmark && (
                  <p className="text-slate-500 text-xs mt-0.5">Near: {chamber.landmark}</p>
                )}
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(`${chamber.name} ${chamber.fullAddress}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-bold text-xs mt-1.5"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Get Directions on Google Maps</span>
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 text-slate-700 pt-2 border-t border-slate-100">
              <Phone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900 font-bold">Reception Phone</strong>
                <a
                  href={`tel:${chamber.contactPhone}`}
                  className="text-blue-600 hover:underline font-mono font-bold mt-0.5 inline-block"
                >
                  {chamber.contactPhone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 text-slate-700 pt-2 border-t border-slate-100">
              <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900 font-bold">Opening Hours</strong>
                <p className="text-slate-600 mt-0.5">{chamber.openingHours}</p>
              </div>
            </div>

            {chamber.facilities && chamber.facilities.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <strong className="block text-slate-900 font-bold mb-2">Available Facilities</strong>
                <div className="flex flex-wrap gap-1.5">
                  {chamber.facilities.map((fac, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg border border-slate-200"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 24: Sharing & QR Invitation Card */}
        <section className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-7 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">Share Clinic Page</span>
              <h3 className="text-lg font-bold text-white">Save or Share {chamber.name}</h3>
              <p className="text-xs text-slate-400">
                Share with family or patients so they can check doctor timing and book tokens directly.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={handleWhatsAppShare}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Share via WhatsApp</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all border border-white/20 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Mobile Bottom Booking Bar */}
      {earliestAvailableDoctor && earliestAvailableDoctor.isBookingOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 p-3 sm:hidden shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Next Token</span>
              <span className="text-base font-black text-slate-900 font-mono">
                {earliestAvailableDoctor.nextAvailableTokenNumber}
              </span>
            </div>

            <button
              onClick={() => handleBookClick(earliestAvailableDoctor)}
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition-all shadow-md shadow-blue-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
              id="btn-sticky-mobile-book"
            >
              <Stethoscope className="w-4 h-4" />
              <span>BOOK TOKEN (₹20)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
