import React, { useState, useEffect } from 'react';
import {
  Tv,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Clock,
  Activity,
  AlertTriangle,
  Stethoscope,
  Building2,
  Bell
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundEffects } from '../../utils/soundEffects';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import type { Chamber, Doctor, Token } from '../../types/index';

export const SmartTvDisplay: React.FC = () => {
  const { chambers, doctors, tokens, currentUser, isSoundEnabled, toggleSound } = useApp();

  // If user is a chamber admin, lock active chamber to currentUser.linkedChamberId
  const loggedInChamber = chambers.find((c) => c.id === currentUser?.linkedChamberId);
  const isChamberUser = currentUser?.role === 'chamber_admin' && Boolean(loggedInChamber);

  const [selectedChamberId, setSelectedChamberId] = useState<string>(
    loggedInChamber?.id || chambers[0]?.id || ''
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Active Chamber (Strictly locked to loggedInChamber if chamber admin)
  const activeChamber = isChamberUser
    ? loggedInChamber
    : (chambers.find((c) => c.id === selectedChamberId) || loggedInChamber || chambers[0] || null);

  const chamberDoctors = doctors.filter((d) => d.chamberId === activeChamber?.id);

  // Live TV Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync selected chamber if empty or if chamber user
  useEffect(() => {
    if (isChamberUser && loggedInChamber) {
      setSelectedChamberId(loggedInChamber.id);
    } else if (!selectedChamberId && chambers.length > 0) {
      setSelectedChamberId(chambers[0].id);
    }
  }, [chambers, selectedChamberId, isChamberUser, loggedInChamber]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-4 sm:p-6 lg:p-8 select-none"
      id="smart-tv-waiting-display"
    >
      {/* Top TV Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <Activity className="w-7 h-7 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
                Smart Waiting Room TV Display
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {activeChamber?.name || 'Purulia OPD Live Queue'}
            </h1>
            <p className="text-xs text-slate-400">{activeChamber?.fullAddress || activeChamber?.address || 'Purulia, West Bengal'}</p>
          </div>
        </div>

        {/* Controls & Clock */}
        <div className="flex items-center gap-4">
          {/* Only show chamber selector dropdown for super admin or public demo, NEVER for logged in chamber admin */}
          {!isChamberUser && chambers.length > 1 && (
            <select
              value={selectedChamberId}
              onChange={(e) => setSelectedChamberId(e.target.value)}
              className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none"
              id="select-tv-chamber"
            >
              {chambers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.area})
                </option>
              ))}
            </select>
          )}

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
              isSoundEnabled
                ? 'bg-blue-600/30 border-blue-500/40 text-blue-400'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
            title="Audio Announcements"
          >
            {isSoundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 transition-colors cursor-pointer"
            title="Toggle TV Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>

          {/* Big Digital Clock */}
          <div className="text-right pl-2 border-l border-slate-800">
            <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-emerald-400">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Multi-Doctor TV Grid */}
      <div className="py-6 flex-1">
        {chamberDoctors.length === 0 ? (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-12 bg-slate-900/50 rounded-3xl border border-slate-800 space-y-3">
            <Building2 className="w-16 h-16 text-slate-600" />
            <h3 className="text-xl font-bold text-slate-400">No Doctors Active for this Chamber Display</h3>
            <p className="text-xs text-slate-500">Doctors will appear here as soon as their OPD schedule begins.</p>
          </div>
        ) : (
          <div
            className={`grid gap-6 ${
              chamberDoctors.length === 1
                ? 'grid-cols-1 max-w-2xl mx-auto'
                : chamberDoctors.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {chamberDoctors.map((doc) => {
              const docTokens = tokens.filter((t) => t.doctorId === doc.id);
              const nowServing = docTokens.find((t) => t.status === 'in-consultation');
              const nextQueue = docTokens.filter((t) => ['confirmed', 'waiting', 'next-in-line'].includes(t.status));
              const isDelayed = doc.shiftStatus === 'delayed';
              const isOnBreak = doc.shiftStatus === 'on_break';

              return (
                <div
                  key={doc.id}
                  className="p-6 rounded-3xl bg-slate-900 border-2 border-slate-800 shadow-2xl flex flex-col justify-between space-y-6"
                >
                  {/* Doctor Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 bg-blue-500/20 text-blue-300 text-[11px] font-bold uppercase rounded-md border border-blue-500/30">
                          {doc.specialty}
                        </span>
                        {doc.roomNumber && (
                          <span className="text-xs text-slate-400 font-bold">
                            Rm #{doc.roomNumber}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-black text-white mt-1">
                        Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                      </h3>
                      <p className="text-xs text-slate-400">{doc.qualification}</p>
                    </div>

                    <DoctorStatusBadge doctor={doc} size="md" showNote={false} />
                  </div>

                  {/* Doctor Status Live Notice if delayed / absent / custom note */}
                  {(doc.statusNote || (doc.shiftStatus === 'delayed' && doc.delayMinutes) || doc.shiftStatus === 'absent') && (
                    <div
                      className={`p-3 rounded-2xl border text-xs font-medium flex items-start gap-2 w-full break-words ${
                        doc.shiftStatus === 'absent'
                          ? 'bg-rose-950/60 text-rose-200 border-rose-800'
                          : doc.shiftStatus === 'delayed'
                          ? 'bg-amber-950/60 text-amber-200 border-amber-800'
                          : 'bg-blue-950/60 text-blue-200 border-blue-800'
                      }`}
                    >
                      <span className="flex-1 break-words">
                        {doc.statusNote || (doc.shiftStatus === 'absent' ? (doc.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${doc.delayMinutes} mins`)}
                      </span>
                    </div>
                  )}

                  {/* Huge Now Serving Box */}
                  <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center space-y-1 shadow-inner">
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                      NOW SERVING
                    </span>
                    <div className="text-5xl sm:text-6xl font-black font-mono text-emerald-400 tracking-tight">
                      {nowServing?.tokenNumber || '---'}
                    </div>
                    {nowServing ? (
                      <p className="text-xs text-slate-300 font-medium">
                        Patient: {nowServing.patientName}
                        {nowServing.isEmergencyBumped && (
                          <span className="text-rose-400 font-bold ml-1.5">[PRIORITY]</span>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500">Waiting for next patient</p>
                    )}
                  </div>

                  {/* Up Next List */}
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                      Up Next in Line ({nextQueue.length})
                    </span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {nextQueue.length === 0 ? (
                        <span className="text-xs text-slate-600">No waiting patients</span>
                      ) : (
                        nextQueue.slice(0, 4).map((t, idx) => (
                          <div
                            key={t.id}
                            className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 border ${
                              idx === 0
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 animate-pulse'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            <span>{t.tokenNumber}</span>
                            {t.isEmergencyBumped && <span className="text-rose-400">★</span>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Live Ticker Marquee */}
      <div className="pt-4 border-t border-slate-800 flex items-center gap-3 overflow-hidden text-xs text-slate-400">
        <div className="px-2.5 py-1 bg-blue-600 text-white font-bold uppercase text-[10px] rounded-md shrink-0 flex items-center gap-1">
          <Bell className="w-3 h-3" />
          <span>Notice</span>
        </div>
        <div className="marquee whitespace-nowrap overflow-hidden text-slate-300">
          Please be seated in the waiting lounge • Listen for chime announcements before entering consultation rooms • Fixed ₹20 online booking fee confirmed • Cash consultation fee payable at reception desk • Purulia Multi-Chamber OPD Network
        </div>
      </div>
    </div>
  );
};
