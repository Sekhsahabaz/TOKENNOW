import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Share2,
  MapPin,
  ExternalLink,
  Clock,
  Activity,
  Download,
  X,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import type { Token, Doctor, Chamber } from '../../types/index';
import { useApp } from '../../context/AppContext';

interface Props {
  token: Token | null;
  doctor?: Doctor | null;
  chamber?: Chamber | null;
  onClose: () => void;
  onTrackToken: (token: Token) => void;
}

export const PaymentSuccessModal: React.FC<Props> = ({ token, doctor, chamber, onClose, onTrackToken }) => {
  const { setCurrentView } = useApp();
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  useEffect(() => {
    if (token) {
      // Trigger festive celebratory confetti
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#2563EB', '#10B981', '#F59E0B', '#3B82F6'],
        });
      } catch {
        // Ignore
      }

      // Generate real QR code image encoding token payload
      QRCode.toDataURL(
        JSON.stringify({
          tokenId: token.id,
          tokenNumber: token.tokenNumber,
          chamberId: token.chamberId,
          doctorId: token.doctorId,
          patientName: token.patientName,
          verifiedPlatform: 'TokenNow.in',
        }),
        { width: 200, margin: 1 }
      )
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('QR generation error', err));
    }
  }, [token]);

  if (!token) return null;

  const mapsUrl = chamber
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        chamber.name + ', ' + chamber.fullAddress + ', Purulia'
      )}`
    : '#';

  // Format WhatsApp Share message (wa.me)
  const shareMessage = `*TokenNow OPD Appointment Confirmed!*
🏥 *Chamber:* ${chamber?.name || 'Clinic Chamber'}
📍 *Address:* ${chamber?.fullAddress || 'Purulia'}
👨‍⚕️ *Doctor:* Dr. ${doctor?.name ? doctor.name.replace(/^Dr\.?\s*/i, '') : 'Doctor'} (${doctor?.specialty || ''})
🎫 *Token Number:* ${token.tokenNumber}
👤 *Patient:* ${token.patientName} (${token.patientAge}y, ${token.patientGender})
🕒 *Timing Window:* ${doctor?.todayTiming || 'Today Session'}
💳 *Booking Fee:* ₹20 (Paid Online)
💵 *Consultation Fee:* ₹${token.consultationFeeAtBooking || doctor?.consultationFee || 0} (Pay in CASH at Chamber Desk)
🔍 *Track Live Turn:* https://tokennow.in/track/${token.trackingRef || token.id}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm"
        id="payment-success-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="digital-token-pass"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Banner */}
          <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white text-center relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-black/10 hover:bg-black/20 transition-colors cursor-pointer"
              id="btn-close-success-modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </div>

            <span className="px-2.5 py-0.5 bg-white/20 text-white text-[11px] font-bold uppercase rounded-md backdrop-blur">
              Booking Confirmed
            </span>
            <h3 className="text-xl font-black mt-1">🎉 Token Confirmed</h3>
            <p className="text-xs text-emerald-100">TokenNow • Digital OPD Pass</p>
          </div>

          <div className="p-6 overflow-y-auto space-y-5">
            {/* Token Badge Card */}
            <div className="p-5 rounded-2xl bg-slate-950 text-white text-center border border-slate-800 shadow-xl space-y-2">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                  Token
                </span>
                <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  STATUS: CONFIRMED
                </span>
              </div>
              <div className="text-4xl sm:text-5xl font-black font-mono text-emerald-400 tracking-tight" id="token-pass-number">
                {token.tokenNumber}
              </div>
              <div className="text-xs text-slate-300 font-medium">
                Patient: <strong className="text-white">{token.patientName}</strong> {token.patientAge ? `(${token.patientAge}y, ${token.patientGender})` : ''}
              </div>
            </div>

            {/* QR Code & Verification */}
            <div className="flex items-center justify-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt="Token QR"
                  className="w-24 h-24 rounded-xl border border-slate-200 bg-white p-1"
                />
              ) : (
                <div className="w-24 h-24 bg-slate-200 rounded-xl animate-pulse" />
              )}
              <div className="space-y-1 text-left">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Chamber Desk QR</span>
                </span>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Show this QR code at clinic reception for fast 1-second arrival verification.
                </p>
                <div className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                  Ref: {token.trackingRef || token.id}
                </div>
              </div>
            </div>

            {/* Doctor & Chamber Details */}
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between">
                <div>
                  <span className="text-slate-500 font-medium block">Consulting Doctor</span>
                  <strong className="text-slate-900 text-sm">
                    Dr. {doctor?.name ? doctor.name.replace(/^Dr\.?\s*/i, '') : 'Doctor'}
                  </strong>
                  <span className="text-slate-500 block text-[11px]">{doctor?.specialty}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 font-medium block">Session Window</span>
                  <strong className="text-slate-900">{doctor?.todayTiming || 'Today'}</strong>
                </div>
              </div>

              {chamber && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-slate-900">{chamber.name}</strong>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Directions</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-[11px] text-slate-500">{chamber.fullAddress}</p>
                </div>
              )}
            </div>

            {/* Fee Breakdown Repeated Clearly */}
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-700 font-semibold">Booking Fee (Paid Online):</span>
                <span className="font-bold text-emerald-700 font-mono">₹20.00 (Success)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-700 font-semibold">Consultation Fee (Pay at Chamber, Cash):</span>
                <span className="font-bold text-slate-900 font-mono">₹{token.consultationFeeAtBooking || doctor?.consultationFee || 0}</span>
              </div>
            </div>

            {/* Reporting policy */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-tight">
              <strong>Reporting Notice:</strong> Please arrive at least 10 minutes before your estimated turn. Tokens may be skipped if you are not present when called.
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-500/20"
                id="btn-whatsapp-share"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Token Pass on WhatsApp</span>
              </a>

              <button
                onClick={() => {
                  onClose();
                  onTrackToken(token);
                }}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                id="btn-track-token-direct"
              >
                <Activity className="w-4 h-4" />
                <span>Open Live Queue Tracker</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onClose}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors text-center cursor-pointer"
                id="btn-done-close-success-modal"
              >
                Close & View My Appointments
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
