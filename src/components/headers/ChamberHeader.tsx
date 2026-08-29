import React, { useState } from 'react';
import {
  Building2,
  PlusCircle,
  Tv,
  Users,
  LogOut,
  ChevronDown,
  Stethoscope,
  Clock,
  Radio,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Shield,
  Sparkles,
  Menu,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ChamberHeader: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    chambers,
    doctors,
    tokens,
    selectedChamberId,
    openAuthModal,
    openWalkInModal,
    logout,
    showToast,
    refreshData
  } = useApp();

  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Active chamber determination (strictly locked to logged-in chamber)
  const activeChamber =
    chambers.find((c) => c.id === currentUser?.linkedChamberId) ||
    chambers.find((c) => c.id === selectedChamberId) ||
    chambers[0];

  const chamberTokens = tokens.filter((t) => t.chamberId === activeChamber?.id);
  const activeChamberTokens = chamberTokens.filter((t) =>
    ['waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  );

  const currentlyInRoom = chamberTokens.find((t) => t.status === 'in-consultation');

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-emerald-500/30 text-white shadow-xl" id="chamber-header">
      {/* Top Operations Telemetry Bar */}
      <div className="bg-slate-950/90 border-b border-slate-800 px-2.5 sm:px-4 py-1 text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="flex items-center gap-1 sm:gap-1.5 text-emerald-400 font-extrabold text-[10px] sm:text-[11px] uppercase tracking-wider shrink-0">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Console
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300 text-[10px] sm:text-[11px] font-medium truncate">
              <strong className="text-emerald-300 font-bold">{activeChamberTokens.length}</strong> Active Queue
            </span>
            {currentlyInRoom && (
              <>
                <span className="text-slate-600 hidden md:inline">•</span>
                <span className="text-amber-300 text-[11px] font-bold hidden md:inline truncate">
                  In Room: #{currentlyInRoom.tokenNumber} ({currentlyInRoom.patientName})
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setCurrentView('tv_view')}
              className="px-2 py-0.5 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10px] sm:text-[11px] font-black flex items-center gap-1 transition-all cursor-pointer shadow-xs min-h-[24px]"
              title="Open Live Smart TV Screen for Patient Waiting Lounge"
            >
              <Tv className="w-3 h-3" />
              <span>TV Display</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Chamber Header Bar */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1.5 sm:gap-3">
          {/* Left: Brand + Chamber Switcher Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <div
              className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer shrink-0 select-none"
              onClick={() => setCurrentView('chamber_dashboard')}
              id="chamber-brand-logo"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30 shrink-0">
                <Building2 className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <div>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <span className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight text-white leading-none">
                    Token<span className="text-emerald-400">Now</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Chamber
                  </span>
                </div>
              </div>
            </div>

            {/* Logged-in Chamber Badge (Locked to active chamber desk) */}
            {activeChamber && (
              <div
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/90 border border-slate-700/80 rounded-xl text-xs font-bold text-slate-200 max-w-[130px] sm:max-w-[200px] lg:max-w-[240px] shadow-xs"
                id="chamber-active-desk-badge"
                title={activeChamber.name}
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate font-extrabold text-white text-[11px] sm:text-xs">
                  {activeChamber.name}
                </span>
              </div>
            )}
          </div>

          {/* Navigation Controls for Chamber Desk */}
          <nav className="hidden lg:flex items-center gap-1.5" id="chamber-nav-links">
            <button
              onClick={() => setCurrentView('chamber_dashboard')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                currentView === 'chamber_dashboard'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>Live Queue Console</span>
            </button>

            <button
              onClick={() => setCurrentView('explore')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentView === 'explore'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Doctor Rosters</span>
            </button>

            <button
              onClick={() => setCurrentView('home')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer"
            >
              <span>Public Portal View</span>
            </button>
          </nav>

          {/* Right Action Controls for Chamber Operator */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Quick Action: Issue Walk-In Token */}
            <button
              onClick={() => {
                if (currentView !== 'chamber_dashboard') {
                  setCurrentView('chamber_dashboard');
                }
                openWalkInModal();
              }}
              className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1 sm:gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer shrink-0 min-h-[36px] sm:min-h-[40px]"
              id="btn-chamber-issue-counter-token"
            >
              <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">+ Issue Token</span>
              <span className="xs:hidden font-extrabold">+ Token</span>
            </button>

            {/* Chamber Staff Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setIsStaffMenuOpen(!isStaffMenuOpen)}
                className="flex items-center gap-1.5 p-1 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer min-h-[36px] sm:min-h-[40px]"
                id="btn-chamber-staff-menu"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xs shrink-0">
                  {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'C'}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                    {currentUser?.name || 'Reception'}
                  </p>
                  <span className="text-[10px] font-extrabold uppercase text-emerald-400">
                    Desk Staff
                  </span>
                </div>
              </button>

              {isStaffMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 py-2 z-50 animate-in fade-in"
                  id="chamber-staff-dropdown"
                >
                  <div className="px-4 py-2.5 border-b border-slate-800">
                    <p className="text-sm font-black text-white truncate">{currentUser?.name || 'Chamber Desk'}</p>
                    <p className="text-xs text-slate-400">{currentUser?.phone || 'Desk Operator'}</p>
                    <span className="inline-block mt-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800 truncate max-w-full">
                      {activeChamber?.name}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentView('chamber_dashboard');
                      setIsStaffMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Radio className="w-4 h-4 text-emerald-400" />
                    Chamber Queue Desk
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('tv_view');
                      setIsStaffMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-emerald-400" />
                    Launch Smart TV Mode
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  <button
                    onClick={() => {
                      logout();
                      setIsStaffMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-400" />
                    Sign Out of Chamber
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Drawer for Chamber */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-slate-300 hover:text-white rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              id="btn-chamber-mobile-menu"
              aria-label="Toggle chamber menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

    </header>

      {/* Mobile Drawer Menu with Backdrop Overlay for Chamber Operator */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden flex justify-end">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="relative w-[85%] max-w-[320px] bg-slate-900 h-full flex flex-col shadow-2xl z-10 border-l border-slate-800 transition-transform duration-300 transform translate-x-0">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-lg shadow-emerald-900/50">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-white truncate">{activeChamber?.name || 'Chamber Desk'}</p>
                  <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Desk Console</p>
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
                  setCurrentView('chamber_dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'chamber_dashboard' 
                    ? 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 shadow-inner' 
                    : 'text-slate-300 bg-slate-800/40 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'chamber_dashboard' ? 'bg-emerald-500/20' : 'bg-slate-700/50'}`}>
                  <Radio className={`w-4 h-4 ${currentView === 'chamber_dashboard' ? 'text-emerald-400' : 'text-slate-400'}`} />
                </div>
                <span className={currentView === 'chamber_dashboard' ? 'font-black' : ''}>Queue Desk</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('tv_view');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                  currentView === 'tv_view' 
                    ? 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 shadow-inner' 
                    : 'text-slate-300 bg-slate-800/40 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${currentView === 'tv_view' ? 'bg-emerald-500/20' : 'bg-slate-700/50'}`}>
                    <Tv className={`w-4 h-4 ${currentView === 'tv_view' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  </div>
                  <span className={currentView === 'tv_view' ? 'font-black' : ''}>Smart TV Display</span>
                </div>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md uppercase font-bold border border-slate-700">Lounge</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('explore');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'explore' 
                    ? 'bg-blue-600/20 border border-blue-500/30 text-blue-300 shadow-inner' 
                    : 'text-slate-300 bg-slate-800/40 hover:bg-slate-800 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'explore' ? 'bg-blue-500/20' : 'bg-slate-700/50'}`}>
                  <Stethoscope className={`w-4 h-4 ${currentView === 'explore' ? 'text-blue-400' : 'text-slate-400'}`} />
                </div>
                <span className={currentView === 'explore' ? 'font-black' : ''}>Doctor Rosters</span>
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

