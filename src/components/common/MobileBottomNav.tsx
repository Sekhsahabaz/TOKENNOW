import React from 'react';
import { Home, Compass, Activity, CalendarCheck, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MobileBottomNav: React.FC = () => {
  const { currentView, setCurrentView, userTokens, currentUser, openAuthModal } = useApp();

  const activeTokensCount = userTokens.filter((t) =>
    ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  ).length;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 shadow-lg"
      id="mobile-bottom-navigation"
    >
      <div className="flex items-center justify-around">
        <button
          onClick={() => setCurrentView('home')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-colors cursor-pointer ${
            currentView === 'home' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
          id="btn-bottom-nav-home"
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">Home</span>
        </button>

        <button
          onClick={() => setCurrentView('explore')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-colors cursor-pointer ${
            currentView === 'explore' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
          id="btn-bottom-nav-explore"
        >
          <Compass className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">Explore</span>
        </button>

        <button
          onClick={() => setCurrentView('tv_view')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-colors cursor-pointer ${
            currentView === 'tv_view' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
          id="btn-bottom-nav-tv"
        >
          <Activity className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">Live OPD</span>
        </button>

        <button
          onClick={() => setCurrentView('appointments')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-colors cursor-pointer relative ${
            currentView === 'appointments' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
          id="btn-bottom-nav-appointments"
        >
          <CalendarCheck className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">Tokens</span>
          {activeTokensCount > 0 && (
            <span className="absolute top-1 right-2 w-4 h-4 bg-emerald-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
              {activeTokensCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            if (currentUser) {
              if (currentUser.role === 'chamber_admin') {
                setCurrentView('chamber_dashboard');
              } else if (currentUser.role === 'doctor') {
                setCurrentView('doctor_dashboard');
              } else if (currentUser.role === 'super_admin') {
                setCurrentView('admin_dashboard');
              } else {
                setCurrentView('family');
              }
            } else {
              openAuthModal('patient');
            }
          }}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] py-1 px-2 rounded-xl transition-colors cursor-pointer ${
            ['chamber_dashboard', 'doctor_dashboard', 'family', 'profile', 'admin_dashboard'].includes(currentView)
              ? 'text-blue-600 font-bold'
              : 'text-slate-500 hover:text-slate-900 font-medium'
          }`}
          id="btn-bottom-nav-profile"
        >
          <User className="w-5 h-5 mb-0.5" />
          <span className="text-[11px]">{currentUser ? 'Account' : 'Sign In'}</span>
        </button>
      </div>
    </nav>
  );
};
