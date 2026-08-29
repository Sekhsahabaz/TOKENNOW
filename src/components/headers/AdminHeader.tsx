import React, { useState } from 'react';
import {
  ShieldAlert,
  Building2,
  Stethoscope,
  Activity,
  Tv,
  Users,
  LogOut,
  Sparkles,
  Server,
  Layers,
  Database,
  Radio,
  SlidersHorizontal,
  ArrowRight,
  Menu,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminHeader: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    chambers,
    doctors,
    tokens,
    logout,
    openSecretAdminModal,
    showToast
  } = useApp();

  const [isAdminMenuOpen, setIsAdminMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeTokens = tokens.filter((t) => ['waiting', 'next-in-line', 'in-consultation'].includes(t.status));

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-950 border-b border-purple-500/30 text-white shadow-2xl" id="admin-header">
      {/* Platform Telemetry Strip */}
      <div className="bg-purple-950/40 border-b border-purple-900/40 px-2.5 sm:px-4 py-1 text-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="flex items-center gap-1 text-purple-300 font-black text-[10px] sm:text-[11px] uppercase tracking-wider shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
              Super Admin
            </span>
            <span className="text-purple-800">•</span>
            <span className="text-purple-200 text-[10px] sm:text-[11px] truncate">
              Chambers: <strong className="text-white">{chambers.length}</strong>
            </span>
            <span className="text-purple-800 hidden sm:inline">•</span>
            <span className="text-purple-200 text-[11px] hidden sm:inline">
              Queue: <strong className="text-emerald-400">{activeTokens.length} Tokens</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] sm:text-[10px] font-black uppercase border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Sync
            </span>
          </div>
        </div>
      </div>

      {/* Main Admin Header */}
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1.5 sm:gap-2">
          {/* Left Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div
              className="flex items-center gap-1.5 sm:gap-2.5 cursor-pointer shrink-0 select-none"
              onClick={() => setCurrentView('admin_dashboard')}
              id="admin-brand-logo"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-600/30 shrink-0">
                <Activity className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <div>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <span className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight text-white leading-none">
                    Token<span className="text-purple-400">Now</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Master
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Admin Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            <button
              onClick={() => setCurrentView('admin_dashboard')}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer ${
                currentView === 'admin_dashboard'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-purple-200 hover:text-white hover:bg-purple-900/40'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Control Center</span>
            </button>

            <button
              onClick={() => setCurrentView('tv_view')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-purple-200 hover:text-white hover:bg-purple-900/40 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Tv className="w-4 h-4" />
              <span>TV Waiting View</span>
            </button>

            <button
              onClick={() => setCurrentView('home')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Public Patient View</span>
            </button>
          </nav>

          {/* Right Admin Controls */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="relative">
              <button
                onClick={() => setIsAdminMenuOpen(!isAdminMenuOpen)}
                className="flex items-center gap-1.5 p-1 sm:px-3 sm:py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 border border-purple-700/50 transition-colors cursor-pointer min-h-[36px] sm:min-h-[40px]"
                id="btn-admin-profile-menu"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                  A
                </div>
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-bold text-white leading-tight">
                    {currentUser?.name || 'Super Admin'}
                  </p>
                  <span className="text-[10px] font-black uppercase text-purple-400">
                    Platform Master
                  </span>
                </div>
              </button>

              {isAdminMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-slate-900 rounded-2xl shadow-2xl border border-purple-800 py-2 z-50 animate-in fade-in"
                  id="admin-profile-dropdown"
                >
                  <div className="px-4 py-2.5 border-b border-slate-800">
                    <p className="text-sm font-black text-white">Super Admin Console</p>
                    <span className="inline-block mt-1 text-[10px] font-extrabold uppercase tracking-wider text-purple-300 bg-purple-950/80 px-2 py-0.5 rounded-full border border-purple-800">
                      Full Root Access
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setCurrentView('admin_dashboard');
                      setIsAdminMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-purple-200 hover:bg-purple-950/60 flex items-center gap-2 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-purple-400" />
                    Admin Control Center
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('tv_view');
                      setIsAdminMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-purple-200 hover:bg-purple-950/60 flex items-center gap-2 cursor-pointer"
                  >
                    <Tv className="w-4 h-4 text-purple-400" />
                    TV Waiting Display
                  </button>

                  <button
                    onClick={() => {
                      setCurrentView('home');
                      setIsAdminMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-300 hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-slate-400" />
                    Public Patient View
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  <button
                    onClick={() => {
                      logout();
                      setIsAdminMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-400" />
                    Exit Admin Session
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Drawer */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-purple-300 hover:text-white rounded-xl bg-purple-950/60 hover:bg-purple-900/60 border border-purple-700/50 cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              id="btn-admin-mobile-menu"
              aria-label="Toggle admin menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </header>

      {/* Mobile Drawer Menu with Backdrop Overlay for Admin */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden flex justify-end">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="relative w-[85%] max-w-[320px] bg-slate-950 h-full flex flex-col shadow-2xl z-10 border-l border-purple-900/40 transition-transform duration-300 transform translate-x-0">
            <div className="flex items-center justify-between p-4 border-b border-purple-900/40 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-fuchsia-700 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-lg shadow-purple-900/50">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-black text-white truncate">Super Admin</p>
                  <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Root Console</p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-purple-950 hover:bg-purple-900 text-purple-400 hover:text-purple-200 cursor-pointer transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <button
                onClick={() => {
                  setCurrentView('admin_dashboard');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'admin_dashboard' 
                    ? 'bg-purple-600/20 border border-purple-500/30 text-purple-300 shadow-inner' 
                    : 'text-purple-200 bg-purple-950/40 hover:bg-purple-900/40 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'admin_dashboard' ? 'bg-purple-500/20' : 'bg-purple-900/50'}`}>
                  <SlidersHorizontal className={`w-4 h-4 ${currentView === 'admin_dashboard' ? 'text-purple-400' : 'text-purple-400'}`} />
                </div>
                <span className={currentView === 'admin_dashboard' ? 'font-black' : ''}>Control Center</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('tv_view');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                  currentView === 'tv_view' 
                    ? 'bg-purple-600/20 border border-purple-500/30 text-purple-300 shadow-inner' 
                    : 'text-purple-200 bg-purple-950/40 hover:bg-purple-900/40 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl ${currentView === 'tv_view' ? 'bg-purple-500/20' : 'bg-purple-900/50'}`}>
                    <Tv className={`w-4 h-4 ${currentView === 'tv_view' ? 'text-purple-400' : 'text-purple-400'}`} />
                  </div>
                  <span className={currentView === 'tv_view' ? 'font-black' : ''}>Smart TV Display</span>
                </div>
                <span className="text-[10px] bg-purple-900/80 text-purple-300 px-2 py-0.5 rounded-md uppercase font-bold border border-purple-700/50">Lounge</span>
              </button>

              <button
                onClick={() => {
                  setCurrentView('home');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl text-xs font-bold flex items-center gap-3 cursor-pointer transition-all ${
                  currentView === 'home' 
                    ? 'bg-slate-800 border border-slate-700 text-white shadow-inner' 
                    : 'text-slate-400 bg-purple-950/20 hover:bg-purple-900/30 border border-transparent'
                }`}
              >
                <div className={`p-2 rounded-xl ${currentView === 'home' ? 'bg-slate-700' : 'bg-slate-800'}`}>
                  <ArrowRight className={`w-4 h-4 ${currentView === 'home' ? 'text-white' : 'text-slate-500'}`} />
                </div>
                <span className={currentView === 'home' ? 'font-black' : ''}>Patient Portal View</span>
              </button>
            </div>
            
            <div className="p-4 border-t border-purple-900/40 shrink-0">
              <button
                onClick={() => {
                  logout();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full text-left p-4 rounded-2xl text-sm font-black text-rose-400 bg-rose-950/30 hover:bg-rose-950/60 border border-rose-900/40 flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
                <span>Exit Admin Session</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

