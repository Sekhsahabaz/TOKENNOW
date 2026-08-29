import React, { useState, useEffect } from 'react';
import {
  Activity,
  User,
  LogOut,
  Tv,
  Volume2,
  VolumeX,
  Stethoscope,
  Building2,
  Compass,
  Menu,
  X,
  Globe,
  Check,
  Bell,
  BellRing,
  Ticket,
  ChevronDown,
  Sparkles,
  Users
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pushNotifications } from '../../utils/pushNotifications';
import type { LanguageCode } from '../../utils/i18n';

interface Props {
  onOpenVoiceSearch?: () => void;
}

export const PatientHeader: React.FC<Props> = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    openAuthModal,
    openChamberRegistrationModal,
    openNotificationModal,
    logout,
    isSoundEnabled,
    toggleSound,
    userTokens,
    language,
    setLanguage,
    t,
  } = useApp();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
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

  const activeTokens = userTokens.filter((t) =>
    ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)
  );
  const activeTokensCount = activeTokens.length;
  const topActiveToken = activeTokens[0];

  const languagesList: { code: LanguageCode; label: string; nativeName: string }[] = [
    { code: 'en', label: 'English', nativeName: 'EN' },
    { code: 'bn', label: 'বাংলা', nativeName: 'বাংলা' },
    { code: 'hi', label: 'हिन्दी', nativeName: 'हिन्दी' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs" id="patient-header">
      {/* Top micro-banner for patient active token if one is waiting */}
      {topActiveToken && (
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white px-2.5 sm:px-4 py-1.5 text-xs font-semibold shadow-inner">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300"></span>
              </span>
              <span className="font-black text-amber-300 text-[11px] sm:text-xs tracking-tight shrink-0 bg-white/20 px-1.5 sm:px-2 py-0.5 rounded-md border border-white/20">
                #{topActiveToken.tokenNumber}
              </span>
              <span className="text-[11px] sm:text-xs text-blue-100 truncate">
                {topActiveToken.doctorName ? `Dr. ${topActiveToken.doctorName.replace(/^Dr\.?\s*/i, '')}` : 'Active Token'} • <span className="uppercase text-emerald-300 font-bold">{topActiveToken.status.replace('-', ' ')}</span>
              </span>
            </div>
            <button
              onClick={() => setCurrentView('appointments')}
              className="bg-white text-blue-800 hover:bg-blue-50 px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-black transition-colors shadow-xs cursor-pointer shrink-0 min-h-[28px] flex items-center"
            >
              <span className="hidden xs:inline">Track Queue →</span>
              <span className="xs:hidden">Track →</span>
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1.5 sm:gap-4">
          {/* Brand Identity */}
          <div
            className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0 select-none group"
            onClick={() => setCurrentView('home')}
            id="patient-brand-logo"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-blue-500/20 ring-1 ring-blue-400/30 group-hover:scale-105 transition-transform shrink-0">
              <Activity className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-lg sm:text-xl lg:text-2xl font-black tracking-tight text-slate-900 leading-none">
                  Token<span className="text-blue-600">Now</span>
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                  Purulia OPD
                </span>
              </div>
              <p className="hidden md:block text-[11px] font-semibold text-slate-500 tracking-wide mt-0.5">
                Book Now. Track Your Turn.
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80" id="patient-nav-links">
            <button
              onClick={() => setCurrentView('home')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                currentView === 'home'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
              id="nav-patient-home"
            >
              <span>{t('nav.home')}</span>
            </button>

            <button
              onClick={() => setCurrentView('explore')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentView === 'explore'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
              id="nav-patient-explore"
            >
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('nav.explore')}</span>
            </button>

            <button
              onClick={() => setCurrentView('appointments')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer relative ${
                currentView === 'appointments'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
              id="nav-patient-appointments"
            >
              <Ticket className="w-3.5 h-3.5 text-indigo-600" />
              <span>{t('nav.myTokens')}</span>
              {activeTokensCount > 0 && (
                <span className="inline-flex items-center justify-center px-1.5 py-0.2 text-[10px] font-black bg-emerald-600 text-white rounded-full animate-pulse shadow-xs">
                  {activeTokensCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setCurrentView('tv_view')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                currentView === 'tv_view'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
              id="nav-patient-tv"
              title="Waiting Room Smart TV Display"
            >
              <Tv className="w-3.5 h-3.5 text-slate-500" />
              <span>{t('nav.tvDisplay')}</span>
            </button>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Language Selector Button */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold transition-all cursor-pointer shadow-2xs min-h-[36px] sm:min-h-[40px]"
                id="btn-patient-language"
                aria-label="Select language"
              >
                <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="hidden sm:inline">{language === 'bn' ? 'বাংলা' : language === 'hi' ? 'हिन्दी' : 'English'}</span>
                <span className="sm:hidden font-black text-[11px] uppercase">{language === 'bn' ? 'বাং' : language === 'hi' ? 'हिं' : 'EN'}</span>
                <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
              </button>

              {isLangMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in"
                  id="patient-language-dropdown"
                >
                  <div className="px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Select Language
                  </div>
                  {languagesList.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => {
                        setLanguage(item.code);
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                        language === item.code ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{item.label}</span>
                      {language === item.code && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell Button */}
            <button
              onClick={openNotificationModal}
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-amber-600 transition-colors cursor-pointer relative shadow-2xs min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              title="Push Notifications & Turn Alert"
              id="btn-patient-notifications"
            >
              {unreadNotifsCount > 0 ? (
                <BellRing className="w-4 h-4 text-amber-500 animate-bounce" />
              ) : (
                <Bell className="w-4 h-4 text-slate-600" />
              )}
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center shadow">
                  {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                </span>
              )}
            </button>

            {/* Audio Chime Toggle Button */}
            <button
              onClick={toggleSound}
              className={`p-2 sm:p-2.5 rounded-xl border transition-colors cursor-pointer shadow-2xs min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center ${
                isSoundEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70'
                  : 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50'
              }`}
              id="btn-patient-sound-toggle"
              title={isSoundEnabled ? 'Audio Alert & Speech Enabled' : 'Audio Chime Muted'}
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* List Chamber / Clinic Button - Only for visitors on large screens */}
            {!currentUser && (
              <button
                onClick={openChamberRegistrationModal}
                className="hidden xl:flex items-center gap-1.5 px-3.5 py-2 text-xs font-black text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer border border-slate-200 shadow-2xs min-h-[40px]"
                id="btn-patient-list-chamber"
              >
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>List Chamber</span>
              </button>
            )}

            {/* Patient Auth / Profile Button */}
            {currentUser ? (
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-1.5 sm:gap-2 p-1 sm:px-3 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shadow-2xs min-h-[36px] sm:min-h-[40px]"
                  id="btn-patient-user-menu"
                >
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-slate-300"
                    />
                  ) : (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-extrabold text-slate-900 leading-tight truncate max-w-[110px]">
                      {currentUser.name}
                    </p>
                    <span className="text-[10px] font-bold uppercase text-blue-600 block">
                      Patient
                    </span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
                </button>

                {isUserMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in"
                    id="patient-user-dropdown"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-sm font-black text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-xs text-slate-500">{currentUser.phone || currentUser.email}</p>
                      <span className="inline-block mt-1 text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        Verified Patient
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setCurrentView('appointments');
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Ticket className="w-4 h-4 text-blue-600" />
                      My Booked Tokens & Rx
                    </button>

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      {t('nav.signOut')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('patient')}
                className="hidden sm:flex px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-md shadow-blue-500/20 items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0 min-h-[36px] sm:min-h-[40px]"
                id="btn-patient-login"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t('nav.signIn')}</span>
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-slate-700 hover:text-slate-900 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer shadow-2xs min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              id="btn-patient-mobile-menu"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

    </header>

      {/* Mobile Drawer Menu with Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden flex justify-end">
          {/* Backdrop blur click to dismiss */}
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative w-[85%] max-w-[320px] bg-white h-full flex flex-col shadow-2xl z-10 transition-transform duration-300 transform translate-x-0">
            {/* Header row in drawer */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-xs shadow-md">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="font-black text-slate-900 text-base tracking-tight">TokenNow</span>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Language Switcher Bar in Drawer */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2 px-1">
                  Language
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {languagesList.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => setLanguage(item.code)}
                      className={`py-2 text-xs font-black rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1 ${
                        language === item.code
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-xs'
                      }`}
                    >
                      <span>{item.label}</span>
                      {language === item.code && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Grid Navigation */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setCurrentView('home');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`p-3.5 rounded-2xl text-xs font-black flex flex-col gap-2 transition-colors cursor-pointer border ${
                    currentView === 'home'
                      ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-inner'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-xs'
                  }`}
                >
                  <Activity className={`w-5 h-5 ${currentView === 'home' ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{t('nav.home')}</span>
                </button>

                <button
                  onClick={() => {
                    setCurrentView('explore');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`p-3.5 rounded-2xl text-xs font-black flex flex-col gap-2 transition-colors cursor-pointer border ${
                    currentView === 'explore'
                      ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-inner'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-xs'
                  }`}
                >
                  <Compass className={`w-5 h-5 ${currentView === 'explore' ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{t('nav.explore')}</span>
                </button>
              </div>

              {/* Action Buttons Stack */}
              <div className="space-y-2">
                {/* My Tokens Tracker Button */}
                <button
                  onClick={() => {
                    setCurrentView('appointments');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full p-4 rounded-2xl text-xs font-black flex items-center justify-between transition-colors cursor-pointer border ${
                    currentView === 'appointments'
                      ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-inner'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-xs'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${currentView === 'appointments' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                      <Ticket className="w-4 h-4" />
                    </div>
                    <span>{t('nav.myTokens')}</span>
                  </div>
                  {activeTokensCount > 0 ? (
                    <span className="text-[10px] bg-emerald-500 text-white font-black px-2.5 py-1 rounded-full shadow-xs">
                      {activeTokensCount} Active
                    </span>
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-300 -rotate-90" />
                  )}
                </button>

                {/* Live TV Waiting Room Display */}
                <button
                  onClick={() => {
                    setCurrentView('tv_view');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full p-4 rounded-2xl text-xs font-black text-slate-700 bg-white hover:bg-slate-50 flex items-center justify-between cursor-pointer border border-slate-200 shadow-xs transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-500">
                      <Tv className="w-4 h-4" />
                    </div>
                    <span>{t('nav.tvDisplay')}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-300 -rotate-90" />
                </button>

                {/* List Chamber / Clinic - Only for visitors */}
                {!currentUser && (
                  <button
                    onClick={() => {
                      openChamberRegistrationModal();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full p-4 rounded-2xl text-xs font-black text-blue-700 bg-blue-50/50 hover:bg-blue-50 flex items-center gap-3 cursor-pointer border border-blue-200 shadow-xs transition-colors"
                  >
                    <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span>List Chamber / Clinic</span>
                  </button>
                )}
              </div>

              {/* Bottom Section - Auth/Profile */}
              {!currentUser && (
                <div className="pt-2">
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                    {/* Patient Login Header inside Drawer */}
                    <button
                      onClick={() => {
                        openAuthModal('patient');
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer font-black text-sm"
                    >
                      <User className="w-4 h-4" />
                      <span>Sign In / Register</span>
                    </button>

                    <div className="relative py-2 flex items-center">
                      <div className="flex-grow border-t border-slate-200"></div>
                      <span className="shrink-0 px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Staff Portals</span>
                      <div className="flex-grow border-t border-slate-200"></div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          openAuthModal('chamber_admin');
                          setIsMobileMenuOpen(false);
                        }}
                        className="p-3 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer border border-slate-200 hover:border-emerald-200 transition-colors shadow-xs"
                      >
                        <Building2 className="w-4 h-4 text-emerald-600" />
                        <span>Chamber</span>
                      </button>
                      <button
                        onClick={() => {
                          openAuthModal('doctor');
                          setIsMobileMenuOpen(false);
                        }}
                        className="p-3 bg-white hover:bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer border border-slate-200 hover:border-indigo-200 transition-colors shadow-xs"
                      >
                        <Stethoscope className="w-4 h-4 text-indigo-600" />
                        <span>Doctor</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Logged in patient Profile & Sign Out on Mobile */}
              {currentUser && (
                <div className="pt-2 space-y-3">
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    {currentUser.photoURL ? (
                      <img
                        src={currentUser.photoURL}
                        alt={currentUser.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover border border-slate-300 shadow-sm"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-sm">
                        {currentUser.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black text-slate-900 truncate">{currentUser.name}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{currentUser.phone || currentUser.email}</p>
                      <span className="inline-block mt-1.5 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-100 rounded-md">Verified</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full p-4 text-rose-600 bg-rose-50 hover:bg-rose-100 text-sm font-black rounded-2xl flex items-center justify-center gap-2 cursor-pointer border border-rose-200 transition-colors shadow-xs"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};


