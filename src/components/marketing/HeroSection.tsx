import React, { useState } from 'react';
import { Search, Mic, ArrowRight, ShieldCheck, Clock, Building2, Sparkles, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getPopularSymptomChips } from '../../utils/medicalSearch';

export const HeroSection: React.FC<{ onSearch: (query: string) => void }> = ({ onSearch }) => {
  const {
    setCurrentView,
    openSecretAdminModal,
    openVoiceModal,
    language,
    t,
    setSearchQuery: setGlobalSearchQuery
  } = useApp();
  const [searchInput, setSearchInput] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim().toLowerCase() === 'admin786') {
      openSecretAdminModal();
      setSearchInput('');
      return;
    }
    const q = searchInput.trim();
    setGlobalSearchQuery(q);
    onSearch(q);
    setCurrentView('explore');
  };

  const handleSymptomClick = (query: string) => {
    setGlobalSearchQuery(query);
    onSearch(query);
    setCurrentView('explore');
  };

  const symptomChips = getPopularSymptomChips(language);

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-blue-50/80 via-white to-slate-50 border-b border-slate-200/80" id="hero-section">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#3b82f60a_1px,transparent_1px),linear-gradient(to_bottom,#3b82f60a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-14 sm:pb-16">
        <div className="text-center max-w-3xl mx-auto space-y-4 sm:space-y-6">
          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-900 text-xs font-bold tracking-wide shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{t('hero.badge')}</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.12]">
            {t('hero.title1')} <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-600">
              {t('hero.title2')}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            {t('hero.desc')}
          </p>

          {/* Search Bar with Voice Mic (Zomato-style sleek unified mobile bar) */}
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto mt-3 sm:mt-6" id="hero-search-form">
            <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-white rounded-2xl sm:rounded-3xl shadow-lg sm:shadow-xl shadow-blue-900/5 border border-slate-200 hover:border-blue-400 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100 transition-all">
              <div className="flex items-center gap-2 pl-2 sm:pl-3 flex-1 min-w-0">
                <Search className="w-4 sm:w-5 h-4 sm:h-5 text-blue-600 shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full bg-transparent text-xs sm:text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                  id="hero-search-input"
                />
              </div>

              {/* Voice Search Microphone Button */}
              <button
                type="button"
                onClick={openVoiceModal}
                className="p-2 sm:p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 transition-all cursor-pointer shrink-0 flex items-center gap-1 text-xs font-bold"
                title="Search by Voice"
                id="btn-hero-voice-search"
              >
                <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 animate-pulse" />
                <span className="hidden sm:inline">Voice</span>
              </button>

              <button
                type="submit"
                className="px-4 sm:px-7 py-2.5 sm:py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs sm:text-base rounded-xl sm:rounded-2xl transition-all shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                id="hero-search-button"
              >
                <span className="hidden xs:inline">{t('hero.searchBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </form>

          {/* Popular Ailments Quick Search Chips */}
          <div className="pt-2">
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 mb-2 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('hero.popularAilments')}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              {symptomChips.map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => handleSymptomClick(chip.searchQuery)}
                  className="px-3 py-1.5 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                  id={`chip-symptom-${chip.id}`}
                >
                  <span>{chip.icon}</span>
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Value Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-6 sm:pt-8 border-t border-slate-200/80 text-left">
            <div className="flex items-start gap-3.5 p-4 bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-200 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop1.title')}</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t('hero.prop1.desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-200 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop2.title')}</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t('hero.prop2.desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-4 bg-white/80 backdrop-blur rounded-2xl border border-slate-200/80 shadow-xs hover:border-purple-200 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop3.title')}</h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t('hero.prop3.desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


