import React, { useState, useEffect } from 'react';
import {
  Home,
  Compass,
  CalendarCheck,
  User,
  LayoutDashboard,
  Users,
  Stethoscope,
  Bell,
  Settings,
  Calendar,
  Building2,
  CreditCard,
  UserCheck,
  Clock,
  PlusCircle,
  Radio
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { normalizeRole } from '../../types/rbac';
import { pushNotifications } from '../../utils/pushNotifications';
import { api } from '../../utils/api';

export const MobileBottomNav: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    userTokens,
    currentUser,
    openAuthModal,
    openNotificationModal,
    tokens,
  } = useApp();

  const canonicalRole = normalizeRole(currentUser?.role);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      const history = pushNotifications.getNotificationHistory();
      setUnreadNotifsCount(history.filter((h) => !h.read).length);
    };
    updateCount();
    const interval = setInterval(updateCount, 4000);
    return () => clearInterval(interval);
  }, []);

  const activeTokensCount = userTokens.filter((t) =>
    ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  ).length;

  // 1. PATIENT NAV: Home, Explore, Book, My Tokens, Profile
  if (canonicalRole === 'PATIENT') {
    return (
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1.5 py-1 shadow-lg"
        id="mobile-bottom-navigation-patient"
      >
        <div className="grid grid-cols-5 items-center justify-items-center">
          <button
            onClick={() => setCurrentView('home')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'home' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
            id="btn-bottom-nav-home"
          >
            <Home className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Home</span>
          </button>

          <button
            onClick={() => setCurrentView('explore')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'explore' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
            id="btn-bottom-nav-explore"
          >
            <Compass className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Explore</span>
          </button>

          <button
            onClick={() => setCurrentView('explore')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'explore' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
            id="btn-bottom-nav-book"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25 mb-0.5">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-blue-600">Book</span>
          </button>

          <button
            onClick={() => setCurrentView('appointments')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer relative ${
              currentView === 'appointments' ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
            id="btn-bottom-nav-my-tokens"
          >
            <div className="relative">
              <CalendarCheck className="w-5 h-5 mb-0.5" />
              {activeTokensCount > 0 && (
                <span className="absolute -top-1 -right-2 w-4 h-4 bg-emerald-500 text-white rounded-full text-[9px] font-black flex items-center justify-center animate-pulse">
                  {activeTokensCount}
                </span>
              )}
            </div>
            <span className="text-[10px] tracking-tight">My Tokens</span>
          </button>

          <button
            onClick={() => {
              if (currentUser) {
                setCurrentView('family');
              } else {
                openAuthModal('patient');
              }
            }}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'family' || currentView === 'profile'
                ? 'text-blue-600 font-bold'
                : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
            id="btn-bottom-nav-profile"
          >
            <User className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">{currentUser ? 'Profile' : 'Sign In'}</span>
          </button>
        </div>
      </nav>
    );
  }

  // 2. CHAMBER NAV: Dashboard, Queue, Doctors, Notifications, Settings
  if (canonicalRole === 'CHAMBER_OWNER' || canonicalRole === 'RECEPTIONIST') {
    return (
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-1.5 py-1 shadow-2xl"
        id="mobile-bottom-navigation-chamber"
      >
        <div className="grid grid-cols-5 items-center justify-items-center">
          <button
            onClick={() => {
              if (currentView !== 'chamber_dashboard') setCurrentView('chamber_dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'chamber_dashboard' ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
            }`}
            id="btn-chamber-nav-dashboard"
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Dashboard</span>
          </button>

          <button
            onClick={() => {
              if (currentView !== 'chamber_dashboard') {
                setCurrentView('chamber_dashboard');
                setTimeout(() => {
                  document.getElementById('section-chamber-queue')?.scrollIntoView({ behavior: 'smooth' });
                }, 200);
              } else {
                document.getElementById('section-chamber-queue')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
            id="btn-chamber-nav-queue"
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Queue</span>
          </button>

          <button
            onClick={() => {
              if (currentView !== 'chamber_dashboard') {
                setCurrentView('chamber_dashboard');
                setTimeout(() => {
                  document.getElementById('section-chamber-doctors')?.scrollIntoView({ behavior: 'smooth' });
                }, 200);
              } else {
                document.getElementById('section-chamber-doctors')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
            id="btn-chamber-nav-doctors"
          >
            <Stethoscope className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Doctors</span>
          </button>

          <button
            onClick={openNotificationModal}
            className="flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium relative"
            id="btn-chamber-nav-notifications"
          >
            <div className="relative">
              <Bell className="w-5 h-5 mb-0.5" />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1 -right-2 w-3.5 h-3.5 bg-amber-400 text-slate-950 rounded-full text-[8px] font-black flex items-center justify-center">
                  {unreadNotifsCount}
                </span>
              )}
            </div>
            <span className="text-[10px] tracking-tight">Alerts</span>
          </button>

          <button
            onClick={() => {
              const editBtn = document.getElementById('btn-edit-chamber-profile');
              if (editBtn) {
                editBtn.click();
              } else {
                setCurrentView('chamber_dashboard');
              }
            }}
            className="flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
            id="btn-chamber-nav-settings"
          >
            <Settings className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Settings</span>
          </button>
        </div>
      </nav>
    );
  }

  // 3. DOCTOR NAV: Dashboard, Queue, Patients, Notifications, Profile
  if (canonicalRole === 'DOCTOR') {
    return (
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-1.5 py-1 shadow-2xl"
        id="mobile-bottom-navigation-doctor"
      >
        <div className="grid grid-cols-5 items-center justify-items-center">
          <button
            onClick={() => setCurrentView('doctor_dashboard')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'doctor_dashboard' ? 'text-indigo-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
            }`}
            id="btn-doctor-nav-dashboard"
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Dashboard</span>
          </button>

          <button
            onClick={() => setCurrentView('doctor_dashboard')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'doctor_dashboard' ? 'text-indigo-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
            }`}
            id="btn-doctor-nav-queue"
          >
            <Clock className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Queue</span>
          </button>

          <button
            onClick={() => setCurrentView('doctor_dashboard')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'doctor_dashboard' ? 'text-indigo-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
            }`}
            id="btn-doctor-nav-patients"
          >
            <UserCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Patients</span>
          </button>

          <button
            onClick={openNotificationModal}
            className="flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium relative"
            id="btn-doctor-nav-notifications"
          >
            <Bell className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Alerts</span>
          </button>

          <button
            onClick={() => setCurrentView('doctor_dashboard')}
            className={`flex flex-col items-center justify-center w-full min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer ${
              currentView === 'doctor_dashboard' ? 'text-indigo-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
            }`}
            id="btn-doctor-nav-profile"
          >
            <User className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] tracking-tight">Profile</span>
          </button>
        </div>
      </nav>
    );
  }

  // 4. ADMIN NAV: Dashboard, Chambers, Doctors, Bookings, Notifications, Settings
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-purple-900/60 px-1 py-1 shadow-2xl"
      id="mobile-bottom-navigation-admin"
    >
      <div className="grid grid-cols-6 items-center justify-items-center">
        <button
          onClick={() => setCurrentView('admin_dashboard')}
          className={`flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer ${
            currentView === 'admin_dashboard' ? 'text-purple-400 font-bold' : 'text-slate-400 hover:text-white font-medium'
          }`}
          id="btn-admin-nav-dashboard"
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Admin</span>
        </button>

        <button
          onClick={() => setCurrentView('admin_dashboard')}
          className="flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
          id="btn-admin-nav-chambers"
        >
          <Building2 className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Chambers</span>
        </button>

        <button
          onClick={() => setCurrentView('admin_dashboard')}
          className="flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
          id="btn-admin-nav-doctors"
        >
          <Stethoscope className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Doctors</span>
        </button>

        <button
          onClick={() => setCurrentView('admin_dashboard')}
          className="flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
          id="btn-admin-nav-bookings"
        >
          <CreditCard className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Bookings</span>
        </button>

        <button
          onClick={openNotificationModal}
          className="flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium relative"
          id="btn-admin-nav-notifications"
        >
          <Bell className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Alerts</span>
        </button>

        <button
          onClick={() => setCurrentView('admin_dashboard')}
          className="flex flex-col items-center justify-center w-full min-h-[46px] py-1 px-0.5 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-white font-medium"
          id="btn-admin-nav-settings"
        >
          <Settings className="w-4 h-4 mb-0.5" />
          <span className="text-[9px] tracking-tighter">Settings</span>
        </button>
      </div>
    </nav>
  );
};
