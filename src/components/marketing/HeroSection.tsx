import React, { useState } from 'react';
import { Search, Mic, ArrowRight, Shield, Clock, Building2, Sparkles } from 'lucide-react';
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
    <div className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-slate-50 border-b border-slate-200" id="hero-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-14 sm:pb-18">
        <div className="text-center max-w-3xl mx-auto space-y-4 sm:space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 border border-blue-200 text-blue-800 text-xs font-bold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{t('hero.badge')}</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
            {t('hero.title1')} <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              {t('hero.title2')}
            </span>
          </h1>

          {/* Description */}
          <p className="text-sm sm:text-base md:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {t('hero.desc')}
          </p>

          {/* Main Search Bar with Integrated Voice Mic */}
          <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto mt-4 sm:mt-6" id="hero-search-form">
            <div className="flex flex-col sm:flex-row items-center gap-2 p-1.5 sm:p-2 bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-blue-500/10 border border-slate-200 hover:border-blue-300 transition-all">
              <div className="flex items-center gap-2 px-3.5 py-2.5 w-full">
                <Search className="w-5 h-5 text-blue-600 shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full bg-transparent text-sm sm:text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  id="hero-search-input"
                />

                {/* Voice Search Microphone Button */}
                <button
                  type="button"
                  onClick={openVoiceModal}
                  className="p-2 sm:p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 transition-all cursor-pointer shrink-0 border border-blue-200"
                  title="Search by Voice"
                  id="btn-hero-voice-search"
                >
                  <Mic className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
                </button>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-xl sm:rounded-2xl transition-all shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                id="hero-search-button"
              >
                <span>{t('hero.searchBtn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Symptom & Colloquial Quick Search Chips (e.g. bukhar, haddi, pet dard, etc.) */}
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
                  className="px-3 py-1.5 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                  id={`chip-symptom-${chip.id}`}
                >
                  <span>{chip.icon}</span>
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Value Props Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-8 border-t border-slate-200/80 text-left">
            <div className="flex items-start gap-3 p-3.5 bg-white/70 backdrop-blur rounded-2xl border border-slate-100 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop1.title')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('hero.prop1.desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 bg-white/70 backdrop-blur rounded-2xl border border-slate-100 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop2.title')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('hero.prop2.desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 bg-white/70 backdrop-blur rounded-2xl border border-slate-100 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{t('hero.prop3.title')}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{t('hero.prop3.desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

