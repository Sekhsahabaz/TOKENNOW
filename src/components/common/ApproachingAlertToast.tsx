import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BellRing, Volume2, X, MapPin, ArrowRight, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundEffects } from '../../utils/soundEffects';

export interface ApproachingAlertData {
  tokenId: string;
  tokenNumber: string;
  patientName?: string;
  doctorName?: string;
  chamberName?: string;
  chamberArea?: string;
  tokensAhead: number;
  estimatedMinutes: number;
}

export const ApproachingAlertToast: React.FC = () => {
  const {
    activeApproachingAlert,
    dismissApproachingAlert,
    setCurrentView,
    setActiveTrackTokenId,
    t,
  } = useApp();

  if (!activeApproachingAlert) return null;

  const handleTrackClick = () => {
    if (activeApproachingAlert.tokenId) {
      setActiveTrackTokenId(activeApproachingAlert.tokenId);
    }
    setCurrentView('appointments');
    dismissApproachingAlert();
  };

  const handleReplayChime = () => {
    soundEffects.playHospitalChime();
    soundEffects.speakTokenAnnouncement(
      activeApproachingAlert.tokenNumber,
      `${activeApproachingAlert.doctorName || 'Doctor'}. You are ${activeApproachingAlert.tokensAhead} tokens away at ${activeApproachingAlert.chamberName || 'the clinic'}. Please start heading to the chamber.`
    );
  };

  const isNextInLine = activeApproachingAlert.tokensAhead === 1;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -70, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -40, scale: 0.95 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg shadow-2xl rounded-3xl overflow-hidden border-2 border-amber-400 bg-slate-950 text-white"
        id="approaching-token-alert-toast"
      >
        {/* Top Glowing Header Strip */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-4 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-slate-950 animate-bounce" />
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-950">
              {isNextInLine ? '⚡ Next in Line Alert!' : `⚠️ Approaching Turn (${activeApproachingAlert.tokensAhead} Tokens Away)`}
            </span>
          </div>
          <span className="text-[10px] font-bold text-slate-950 bg-amber-200/80 px-2 py-0.5 rounded-full">
            ~{activeApproachingAlert.estimatedMinutes} mins remaining
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-start gap-4">
          {/* Token Badge */}
          <div className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 shrink-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-300">TOKEN</span>
            <span className="text-xl font-black font-mono tracking-tight leading-none text-white">
              {activeApproachingAlert.tokenNumber}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <h4 className="text-base sm:text-lg font-black text-amber-300">
                {isNextInLine ? 'You are Next in Line!' : `Only ${activeApproachingAlert.tokensAhead} patients ahead of you`}
              </h4>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 mt-1">
              Please start heading towards{' '}
              <strong className="text-white">
                {activeApproachingAlert.chamberName || 'the clinic'}
              </strong>{' '}
              for{' '}
              <span className="text-amber-200">
                {activeApproachingAlert.doctorName ? `Dr. ${activeApproachingAlert.doctorName.replace(/^Dr\.?\s*/i, '')}` : 'your consultation'}
              </span>.
            </p>

            <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{activeApproachingAlert.chamberArea || 'Purulia OPD Network'}</span>
              <span>•</span>
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Est. wait: {activeApproachingAlert.estimatedMinutes} mins</span>
            </div>

            {/* Quick Actions */}
            <div className="mt-3.5 flex items-center gap-2">
              <button
                onClick={handleTrackClick}
                className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                id="btn-alert-track-queue"
              >
                <span>Track Live Turn</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={handleReplayChime}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                id="btn-alert-proximity-sound"
                title="Play Audio Chime"
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Hear Voice</span>
              </button>
            </div>
          </div>

          <button
            onClick={dismissApproachingAlert}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            id="btn-dismiss-approaching-alert"
            aria-label="Close notification"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress bar visual */}
        <div className="h-1.5 w-full bg-slate-800">
          <div
            className="h-full bg-amber-400 transition-all duration-1000"
            style={{ width: `${Math.max(10, 100 - (activeApproachingAlert.tokensAhead * 20))}%` }}
          />
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
