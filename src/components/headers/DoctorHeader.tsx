import React, { useState } from 'react';
import {
  Stethoscope,
  Building2,
  Tv,
  Volume2,
  VolumeX,
  LogOut,
  ChevronDown,
  UserCheck,
  Play,
  Pause,
  StopCircle,
  AlertCircle,
  Clock,
  Sparkles,
  Users,
  CheckCircle2,
  Menu,
  X,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundEffects } from '../../utils/soundEffects';

export const DoctorHeader: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    doctors,
    chambers,
    tokens,
    selectedDoctorId,
    setSelectedDoctorId,
    logout,
    isSoundEnabled,
    toggleSound,
    showToast,
    refreshData
  } = useApp();

  const [opdStatus, setOpdStatus] = useState<'active' | 'break' | 'closed'>('active');
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [isDoctorMenuOpen, setIsDoctorMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Active doctor
  const activeDoctor =
    doctors.find((d) => d.id === currentUser?.linkedDoctorId) ||
    doctors.find((d) => d.id === selectedDoctorId) ||
    doctors[0];

  const doctorChamber = chambers.find((c) => c.id === activeDoctor?.chamberId);
  const doctorTokens = tokens.filter((t) => t.doctorId === activeDoctor?.id);
  const waitingTokens = doctorTokens.filter((t) => ['waiting', 'next-in-line'].includes(t.status));
  const inRoomToken = doctorTokens.find((t) => t.status === 'in-consultation');

  const handleNextPatientCall = async () => {
    if (waitingTokens.length === 0) {
      showToast('No Waiting Patients', 'All patient tokens in queue are completed!', 'info');
      return;
    }
    const nextToken = waitingTokens[0];
    soundEffects.announceToken(nextToken.tokenNumber, activeDoctor?.name || 'Doctor');
    showToast(`Calling Token #${nextToken.tokenNumber}`, `Patient ${nextToken.patientName} called into OPD Room`, 'success');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-indigo-500/30 text-white shadow-xl" id="doctor-header">
      {/* Top Clinical OPD Status Bar */}
      <div className="bg-slate-950/90 border-b border-slate-800 px-2.5 sm:px-4 py-1 text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="flex items-center gap-1 sm:gap-1.5 text-indigo-400 font-extrabold text-[10px] sm:text-[11px] uppercase tracking-wider shrink-0">
              <Stethoscope className="w-3.5 h-3.5" />
              OPD Suite
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300 text-[10px] sm:text-[11px] font-medium truncate">
              <strong className="text-white font-bold">{doctorChamber?.name || 'Assigned OPD'}</strong>
            </span>
            {inRoomToken && (
              <>
                <span className="text-slate-600 hidden md:inline">•</span>
                <span className="text-emerald-400 text-[11px] font-extrabold hidden md:inline truncate">
                  In Room: #{inRoomToken.tokenNumber} ({inRoomToken.patientName})
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-slate-400 text-[10px] sm:text-[11px] hidden sm:inline">
              <strong className="text-amber-300">{waitingTokens.length}</strong> Waiting
            </span>
            <button
              onClick={() => setCurrentView('tv_view')}
              className="px-2 py-0.5 rounded-md bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 text-[10px] sm:text-[11px] font-bold border border-indigo-700/60 flex items-center gap-1 transition-all cursor-pointer min-h-[24px]"
              title="Launch Smart TV Waiting Display"
            >
              <Tv className="w-3 h-3" />
              <span>TV Display</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Doctor Header Bar */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1.5 sm:gap-3">
          {/* Left: Brand + Doctor Identity */}
          <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
            <div
              className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer shrink-0 select-none"
              onClick={() => setCurrentView('doctor_dashboard')}
              id="doctor-brand-logo"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 shrink-0">
                <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <div>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <span className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight text-white leading-none">
                    Token<span className="text-indigo-400">Now</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    OPD
                  </span>
                </div>
              </div>
            </div>

            {/* Doctor Info Pill */}
            {activeDoctor && (
              <div className="hidden lg:block border-l border-slate-700 pl-3">
                <p className="text-xs font-black text-white leading-tight truncate max-w-[150px]">
                  {activeDoctor.name}
                </p>
                <p className="text-[10px] font-bold text-indigo-300 truncate">
                  {activeDoctor.specialty} • Rm #{activeDoctor.roomNumber || '1'}
                </p>
              </div>
            )}
          </div>

          {/* Center: OPD Status Selector */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative">
              <button
                onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
                className={`flex items-center gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold border transition-all cursor-pointer min-h-[36px] sm:min-h-[40px] ${
                  opdStatus === 'active'
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50'
                    : opdStatus === 'break'
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/50'
                    : 'bg-rose-950/80 text-rose-300 border-rose-500/50'
                }`}
                id="btn-doctor-opd-status"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    opdStatus === 'active'
                      ? 'bg-emerald-400 animate-pulse'
                      : opdStatus === 'break'
                      ? 'bg-amber-400'
                      : 'bg-rose-400'
                  }`}
                />
                <span className="hidden sm:inline">
                  {opdStatus === 'active'
                    ? 'In Consultation'
                    : opdStatus === 'break'
                    ? 'Taking Break'
                    : 'OPD Concluded'}
                </span>
                <span className="sm:hidden capitalize">{opdStatus}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isStatusMenuOpen && (
                <div className="absolute left-0 mt-2 w-52 sm:w-56 bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 py-1.5 z-50 animate-in fade-in">
                  <button
                    onClick={() => {
                      setOpdStatus('active');
                      setIsStatusMenuOpen(false);
                      showToast('OPD Active', 'Consultation status set to Active', 'success');
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-bold text-emerald-300 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>In OPD Consultation</span>
                  </button>
                  <button
                    onClick={() => {
                      setOpdStatus('break');
                      setIsStatusMenuOpen(false);
                      showToast('OPD On Break', 'Status set to Taking Break', 'warning');
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-bold text-amber-300 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>Taking 5-min Break</span>
                  </button>
                  <button
                    onClick={() => {
                      setOpdStatus('closed');
                      setIsStatusMenuOpen(false);
                      showToast('OPD Concluded', 'Session marked as Completed', 'info');
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-bold text-rose-300 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span>Conclude Today\'s OPD</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => setCurrentView('doctor_dashboard')}
              className={`hidden md:block px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentView === 'doctor_dashboard'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              Consultation Desk
            </button>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Quick Next Patient Call Button */}
            <button
              onClick={handleNextPatientCall}
              className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-black text-xs sm:text-sm rounded-xl flex items-center gap-1 sm:gap-1.5 transition-all shadow-md shadow-indigo-500/20 cursor-pointer shrink-0 min-h-[36px] sm:min-h-[40px]"
              id="btn-doctor-call-next-header"
              title="Call Next Waiting Patient Token in OPD"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span className="hidden xs:inline">Call Next</span>
              <span className="xs:hidden font-extrabold">Next</span>
            </button>

            {/* Audio Chimes */}
            <button
              onClick={toggleSound}
              className={`p-2 sm:p-2.5 rounded-xl border transition-colors cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center ${
                isSoundEnabled
                  ? 'bg-indigo-900/50 text-indigo-300 border-indigo-700/60'
                  : 'bg-slate-800 text-slate-500 border-slate-700'
              }`}
              id="btn-doctor-sound-toggle"
              title={isSoundEnabled ? 'OPD Audio Chime & Speech Enabled' : 'Audio Chime Muted'}
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4 text-indigo-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* Doctor Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setIsDoctorMenuOpen(!isDoctorMenuOpen)}
                className="flex items-center gap-1.5 p-1 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer min-h-[36px] sm:min-h-[40px]"
                id="btn-doctor-profile-menu"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                  {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'D'}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                    {currentUser?.name || activeDoctor?.name}
                  </p>
                  <span className="text-[10px] font-extrabold uppercase text-indigo-400">
                    Doctor
                  </span>
                </div>
              </button>

              {isDoctorMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 py-2 z-50 animate-in fade-in"
                  id="doctor-profile-dropdown"
                >
                  <div className="px-4 py-2.5 border-b border-slate-800">
                    <p className="text-sm font-black text-white truncate">{currentUser?.name || activeDoctor?.name}</p>
                    <p className="text-xs text-slate-400 truncate">{activeDoctor?.specialty}</p>
                    <span className="inline-block mt-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded-full border border-indigo-800 truncate max-w-full">
                      Chamber: {doctorChamber?.name}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentView('doctor_dashboard');
                      setIsDoctorMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Stethoscope className="w-4 h-4 text-indigo-400" />
                    Doctor OPD Console
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('tv_view');
                      setIsDoctorMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-indigo-400" />
                    Open TV Waiting Screen
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('home');
                      setIsDoctorMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-slate-400" />
                    Switch to Patient View
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  <button
                    onClick={() => {
                      logout();
                      setIsDoctorMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-400" />
                    Sign Out Doctor Console
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Drawer Menu for Doctor */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-slate-300 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              id="btn-doctor-mobile-menu"
              aria-label="Toggle doctor menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </header>

      {/* Mobile Drawer with Backdrop Overlay for Doctor Console */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden flex justify-end">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="relative w-[85%] max-w-[320px] bg-slate-900 h-full flex flex-col shadow-2xl z-10 border-l border-slate-800 transition-transform duration-300 transform translate-x-0">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-lg shadow-indigo-900/50">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-white truncate">{currentUser?.name || activeDoctor?.name}</p>
                  <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">{activeDoctor?.specialty || 'Doctor OPD'}</p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <button
                onClick={() => {
                  setCurrentView('doctor_dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'doctor_dashboard' 
                    ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 shadow-inner' 
                    : 'text-slate-300 bg-slate-800/40 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'doctor_dashboard' ? 'bg-indigo-500/20' : 'bg-slate-700/50'}`}>
                  <Stethoscope className={`w-4 h-4 ${currentView === 'doctor_dashboard' ? 'text-indigo-400' : 'text-slate-400'}`} />
                </div>
                <span className={currentView === 'doctor_dashboard' ? 'font-black' : ''}>Doctor OPD Console</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('tv_view');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                  currentView === 'tv_view' 
                    ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 shadow-inner' 
                    : 'text-slate-300 bg-slate-800/40 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${currentView === 'tv_view' ? 'bg-indigo-500/20' : 'bg-slate-700/50'}`}>
                    <Tv className={`w-4 h-4 ${currentView === 'tv_view' ? 'text-indigo-400' : 'text-slate-400'}`} />
                  </div>
                  <span className={currentView === 'tv_view' ? 'font-black' : ''}>Smart TV Display</span>
                </div>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md uppercase font-bold border border-slate-700">Lounge</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('home');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'home' 
                    ? 'bg-slate-700 border border-slate-600 text-white shadow-inner' 
                    : 'text-slate-400 bg-slate-800/20 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'home' ? 'bg-slate-600' : 'bg-slate-800'}`}>
                  <ArrowRight className={`w-4 h-4 ${currentView === 'home' ? 'text-white' : 'text-slate-500'}`} />
                </div>
                <span className={currentView === 'home' ? 'font-black' : ''}>Patient Portal View</span>
              </button>
            </div>
            
            <div className="p-4 border-t border-slate-800 shrink-0">
              <button
                onClick={() => {
                  logout();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-left p-4 rounded-2xl text-sm font-black text-rose-400 bg-rose-950/30 hover:bg-rose-950/60 border border-rose-900/40 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                <span>Sign Out Console</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

