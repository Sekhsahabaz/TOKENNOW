import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Volume2, X, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundEffects } from '../../utils/soundEffects';

export const LiveCallAlertToast: React.FC = () => {
  const { activeCallAlert, dismissCallAlert, setCurrentView, setActiveTrackTokenId } = useApp();

  if (!activeCallAlert || !activeCallAlert.tokenNumber) return null;

  const handleTrackClick = () => {
    if (activeCallAlert.tokenId) {
      setActiveTrackTokenId(activeCallAlert.tokenId);
    }
    setCurrentView('appointments');
    dismissCallAlert();
  };

  const handleReplayChime = () => {
    soundEffects.announceToken(activeCallAlert.tokenNumber, activeCallAlert.doctorName, activeCallAlert.isEmergency);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -60, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -40, scale: 0.95 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg shadow-2xl rounded-2xl overflow-hidden border-2 border-emerald-500 bg-slate-900 text-white"
        id="live-call-alert-toast"
      >
        <div className="p-4 sm:p-5 flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${activeCallAlert.isEmergency ? 'bg-rose-600 animate-pulse' : 'bg-emerald-600 animate-bounce'}`}>
            {activeCallAlert.isEmergency ? (
              <AlertTriangle className="w-6 h-6 text-white" />
            ) : (
              <Bell className="w-6 h-6 text-white" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 text-xs font-bold uppercase rounded-md tracking-wider ${activeCallAlert.isEmergency ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'}`}>
                {activeCallAlert.isEmergency ? 'Emergency Call' : activeCallAlert.isRecall ? 'Doctor Recalled' : 'Turn Called!'}
              </span>
              <span className="text-xs text-slate-400">Live OPD Broadcast</span>
            </div>

            <div className="mt-1 flex items-baseline gap-2">
              <h3 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-emerald-400 whitespace-nowrap">
                {activeCallAlert.tokenNumber}
              </h3>
              {activeCallAlert.patientName && (
                <span className="text-sm text-slate-300 font-medium truncate">
                  ({activeCallAlert.patientName})
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-200 mt-1">
              Please proceed immediately to{' '}
              <strong className="text-white">
                {activeCallAlert.doctorName ? `Dr. ${activeCallAlert.doctorName.replace(/^Dr\.?\s*/i, '')}` : 'Consultation Room'}
              </strong>.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={handleTrackClick}
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer"
                id="btn-alert-view-pass"
              >
                View Digital Pass
              </button>
              <button
                onClick={handleReplayChime}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                id="btn-alert-chime-repeat"
                title="Re-announce chime"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Hear Chime</span>
              </button>
            </div>
          </div>

          <button
            onClick={dismissCallAlert}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            id="btn-dismiss-call-alert"
            aria-label="Close alert"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pulsing indicator bar */}
        <div className={`h-1.5 w-full ${activeCallAlert.isEmergency ? 'bg-rose-500' : 'bg-emerald-500'} animate-pulse`} />
      </motion.div>
    </AnimatePresence>
  );
};
