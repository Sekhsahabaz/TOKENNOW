import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Mic,
  Stethoscope,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  X,
  Bot,
  Phone,
  AlertCircle,
  Star
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Doctor, Chamber } from '../../types/index';
import { searchDoctors, getPopularSymptomChips } from '../../utils/medicalSearch';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';


interface Props {
  onSelectDoctor: (doctor: Doctor) => void;
  onSelectChamber: (chamber: Chamber) => void;
}

export const PatientExplore: React.FC<Props> = ({ onSelectDoctor, onSelectChamber }) => {
  const {
    doctors,
    chambers,
    openSecretAdminModal,
    openVoiceModal,
    searchQuery: globalSearchQuery,
    setSearchQuery: setGlobalSearchQuery,
    language,
    t
  } = useApp();

  const [activeTab, setActiveTab] = useState<'doctors' | 'chambers'>('doctors');
  const [localSearch, setLocalSearch] = useState(globalSearchQuery || '');
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [selectedArea, setSelectedArea] = useState('all');
  const [showAiAssistant, setShowAiAssistant] = useState(false);


  // Sync with global search query changes
  useEffect(() => {
    if (globalSearchQuery !== undefined) {
      setLocalSearch(globalSearchQuery);
    }
  }, [globalSearchQuery]);

  const specialties = [
    { key: 'all', labelKey: 'specialty.all' },
    { key: 'General Physician', labelKey: 'specialty.general_physician' },
    { key: 'Cardiology', labelKey: 'specialty.cardiology' },
    { key: 'Pediatrics', labelKey: 'specialty.pediatrics' },
    { key: 'Orthopedics', labelKey: 'specialty.orthopedics' },
    { key: 'Gynecology', labelKey: 'specialty.gynecology' },
    { key: 'Dermatology', labelKey: 'specialty.dermatology' },
    { key: 'ENT', labelKey: 'specialty.ent' },
    { key: 'Dental', labelKey: 'specialty.dental' },
    { key: 'Ophthalmology', labelKey: 'specialty.ophthalmology' },
    { key: 'Gastroenterology', labelKey: 'specialty.gastroenterology' },
    { key: 'Neurology', labelKey: 'specialty.neurology' },
  ];

  const areas = useMemo(() => {
    const set = new Set<string>();
    chambers.forEach((c) => {
      if (c.area) set.add(c.area);
    });
    return ['all', ...Array.from(set)];
  }, [chambers]);

  // Handle secret admin trigger from search bar
  const handleSearchChange = (val: string) => {
    setLocalSearch(val);
    setGlobalSearchQuery(val);
    if (val.trim().toLowerCase() === 'admin786') {
      openSecretAdminModal();
      setLocalSearch('');
      setGlobalSearchQuery('');
    }
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    setGlobalSearchQuery('');
    setSelectedSpecialty('all');
  };

  // Perform smart multi-lingual search & scoring
  const searchResults = useMemo(() => {
    let results = searchDoctors(localSearch, doctors, chambers, language);

    // Apply specialty filter
    if (selectedSpecialty !== 'all') {
      results = results.filter((res) =>
        res.doctor.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase())
      );
    }

    // Apply area filter
    if (selectedArea !== 'all') {
      results = results.filter((res) =>
        res.chamber && res.chamber.area.toLowerCase() === selectedArea.toLowerCase()
      );
    }

    return results;
  }, [doctors, chambers, localSearch, selectedSpecialty, selectedArea, language]);

  const filteredChambers = useMemo(() => {
    return chambers.filter((ch) => {
      const q = localSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        ch.name.toLowerCase().includes(q) ||
        ch.area.toLowerCase().includes(q) ||
        ch.fullAddress.toLowerCase().includes(q);

      const matchesArea = selectedArea === 'all' || ch.area.toLowerCase() === selectedArea.toLowerCase();

      return matchesSearch && matchesArea;
    });
  }, [chambers, localSearch, selectedArea]);

  const popularSymptomChips = getPopularSymptomChips(language);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-20" id="patient-explore-view">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {t('explore.title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('explore.subtitle')}
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Main search input with Voice Mic & Clear Button */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={t('hero.searchPlaceholder')}
              className="w-full pl-10 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
              id="explore-search-input"
            />

            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {localSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Voice Mic inside explore input */}
              <button
                type="button"
                onClick={openVoiceModal}
                className="p-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-colors cursor-pointer"
                title="Search by Voice"
                id="btn-explore-voice-search"
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* View Tab Toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-2xl shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('doctors')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'doctors' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('explore.doctorsTab')} ({searchResults.length})
            </button>
            <button
              onClick={() => setActiveTab('chambers')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'chambers' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('explore.chambersTab')} ({filteredChambers.length})
            </button>
          </div>
        </div>

        {/* Quick Symptom Chips in Explore bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-slate-100 pt-3">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 uppercase tracking-wider">
            {t('hero.popularAilments')}
          </span>
          {popularSymptomChips.map((chip) => (
            <button
              key={chip.id}
              onClick={() => handleSearchChange(chip.searchQuery)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border flex items-center gap-1 shrink-0 ${
                localSearch.toLowerCase().includes(chip.searchQuery.toLowerCase())
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200'
              }`}
            >
              <span>{chip.icon}</span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        {/* Specialty Filter Pills */}
        {activeTab === 'doctors' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-slate-100 pt-3">
            {specialties.map((spec) => (
              <button
                key={spec.key}
                onClick={() => setSelectedSpecialty(spec.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedSpecialty.toLowerCase() === spec.key.toLowerCase()
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {t(spec.labelKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Search Query Notice / Matched Reason Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {localSearch ? (
          <div className="flex-1 flex items-center justify-between px-4 py-2 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-900 font-medium">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Showing results for: <strong>"{localSearch}"</strong> ({searchResults.length} doctors found)
              </span>
            </div>
            <button
              onClick={handleClearSearch}
              className="text-xs font-bold text-blue-700 hover:underline cursor-pointer ml-2"
            >
              Clear Filter
            </button>
          </div>
        ) : <div />}

        <button
          onClick={() => setShowAiAssistant(!showAiAssistant)}
          className={`px-4 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer border ${
            showAiAssistant
              ? 'bg-blue-600 text-white border-blue-700 shadow-md'
              : 'bg-white hover:bg-blue-50 text-blue-700 border-blue-200 shadow-xs'
          }`}
          id="btn-toggle-explore-ai"
        >
          <Bot className="w-4 h-4" />
          <span>{showAiAssistant ? 'Hide Medical AI' : 'Ask AI & Live Web Search'}</span>
          <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-700 text-[10px] font-black rounded-md uppercase">
            Grounding
          </span>
        </button>
      </div>

      {/* Results View */}
      {activeTab === 'doctors' ? (
        searchResults.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-3">
            <Stethoscope className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">{t('explore.noDoctorsFound')}</h3>
            <p className="text-xs text-slate-500">{t('explore.tryAdjusting')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {searchResults.map(({ doctor: doc, chamber, matchedReason, matchedSymptom }) => {
              const isShiftLive = doc.shiftStatus === 'in_session';
              const isDelayed = doc.shiftStatus === 'delayed';

              return (
                <div
                  key={doc.id}
                  className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xl transition-all flex flex-col justify-between space-y-4 relative"
                >
                  <div>
                    {/* Symptom Match Pill if matched via natural symptom keyword */}
                    {matchedReason && (
                      <div className="mb-3 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">
                          {t('explore.matchedBadge')} {matchedReason}
                        </span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-lg border border-blue-100 shrink-0 overflow-hidden">
                          {doc.photoUrl ? (
                            <img
                              src={doc.photoUrl}
                              alt={doc.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            doc.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 inline-block truncate max-w-full">
                              {doc.specialty}
                            </span>
                            <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 shrink-0">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              <span>{doc.experienceYears || 10}+ Yrs Exp</span>
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                            Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                          </h3>
                          <p className="text-xs text-slate-600 font-medium truncate">{doc.qualification}</p>
                        </div>
                      </div>

                      {/* Shift & Attendance badge */}
                      <DoctorStatusBadge doctor={doc} size="sm" showNote={false} className="shrink-0" />
                    </div>

                    {/* Doctor Status Note / Delay Announcement if present */}
                    {(doc.statusNote || (doc.shiftStatus === 'delayed' && doc.delayMinutes) || doc.shiftStatus === 'absent') && (
                      <div
                        className={`mt-3 p-2.5 rounded-xl border text-[11px] font-medium flex items-start gap-2 w-full break-words ${
                          doc.shiftStatus === 'absent'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : doc.shiftStatus === 'delayed'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
                        <span className="flex-1 break-words">
                          {doc.statusNote || (doc.shiftStatus === 'absent' ? (doc.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${doc.delayMinutes} mins`)}
                        </span>
                      </div>
                    )}

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      {chamber && (
                        <p className="flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{chamber.name} ({chamber.area})</span>
                        </p>
                      )}
                      <p className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{doc.todayTiming}</span>
                      </p>
                    </div>

                    <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.consultationFee')}</span>
                        <strong className="text-slate-900 font-mono">₹{doc.consultationFee} {t('home.cashAtChamber')}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block text-[10px] uppercase font-bold">{t('home.nowServing')}</span>
                        <strong className="text-blue-600 font-mono text-sm">
                          {doc.currentServingToken || t('home.notStarted')}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectDoctor(doc)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t('home.bookToken')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Chambers Tab */
        filteredChambers.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-3">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">{t('explore.noChambersFound')}</h3>
            <p className="text-xs text-slate-500">{t('explore.tryAdjusting')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredChambers.map((ch) => {
              const chamberDocs = doctors.filter(
                (d) => d.chamberId === ch.id || (d.chamberIds && d.chamberIds.includes(ch.id))
              );

              return (
                <div
                  key={ch.id}
                  className="p-6 rounded-3xl bg-white border-2 border-slate-200 hover:border-blue-400 hover:shadow-2xl transition-all flex flex-col justify-between space-y-5"
                >
                  <div>
                    {/* Chamber Top Details Banner */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        {ch.imageUrl || ch.photoUrl ? (
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100 shadow-sm">
                            <img
                              src={ch.imageUrl || ch.photoUrl}
                              alt={ch.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 text-white flex items-center justify-center font-bold shadow-md shadow-blue-500/20 shrink-0">
                            <Building2 className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Verified Clinic
                            </span>
                            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              {ch.area}
                            </span>
                          </div>
                          <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1 truncate">
                            {ch.name}
                          </h3>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-black shrink-0 border border-blue-100">
                        {chamberDocs.length} {chamberDocs.length === 1 ? 'Doctor' : 'Doctors'}
                      </span>
                    </div>

                    {/* Address & Timings */}
                    <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-2xl border border-slate-100">
                      <p className="flex items-start gap-1.5 font-medium text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{ch.fullAddress || ch.address}</span>
                      </p>
                      <div className="flex items-center justify-between text-slate-500 pt-1 flex-wrap gap-2 text-[11px]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{ch.openingHours || 'Open Daily'}</span>
                        </span>
                        {ch.phone && (
                          <span className="flex items-center gap-1 font-medium text-slate-600">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{ch.phone}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Embedded Doctor Cards Section */}
                    <div className="mt-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Stethoscope className="w-3.5 h-3.5 text-blue-600" />
                          <span>{t('home.doctorsConsultingHere')}</span>
                        </h4>
                        <span className="text-[11px] text-slate-500 font-medium">
                          Select doctor to book token
                        </span>
                      </div>

                      {chamberDocs.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                          {t('home.noDoctorsInChamber')}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {chamberDocs.map((doc) => {
                            const isShiftLive = doc.shiftStatus === 'in_session';
                            const isDelayed = doc.shiftStatus === 'delayed';

                            return (
                              <div
                                key={doc.id}
                                className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                              >
                                {/* Doctor Info */}
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                                    {doc.photoUrl ? (
                                      <img
                                        src={doc.photoUrl}
                                        alt={doc.name}
                                        className="w-full h-full object-cover rounded-xl"
                                        referrerPolicy="no-referrer"
                                      />
                                    ) : (
                                      doc.name.charAt(0).toUpperCase()
                                    )}
                                  </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h5 className="text-sm font-extrabold text-slate-900 truncate">
                                          Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                                        </h5>
                                        {doc.roomNumber && (
                                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200 shrink-0">
                                            Rm #{doc.roomNumber}
                                          </span>
                                        )}
                                        <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0 flex items-center gap-0.5">
                                          <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                                          <span>{doc.experienceYears || 10}+ Yrs</span>
                                        </span>
                                      </div>
                                      <p className="text-[11px] font-bold text-blue-700 truncate">
                                        {doc.specialty}
                                      </p>
                                      <p className="text-[11px] text-slate-600 font-medium truncate">
                                        {doc.qualification}
                                      </p>
                                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                                        <span className="flex items-center gap-1 font-medium">
                                          <Clock className="w-3 h-3 text-slate-400" />
                                          {doc.todayTiming}
                                        </span>
                                        <span>•</span>
                                        <span className="font-mono font-bold text-slate-700">
                                          ₹{doc.consultationFee} Fee
                                        </span>
                                      </div>
                                    </div>
                                </div>

                                {/* Right side: Status + Quick Book Button */}
                                <div className="flex items-center sm:flex-col items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                      isShiftLive
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : isDelayed
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {isShiftLive
                                      ? `Live (Now #${doc.currentServingToken || '1'})`
                                      : isDelayed
                                      ? `Delayed (${doc.delayMinutes}m)`
                                      : 'Scheduled Today'}
                                  </span>

                                  <button
                                    onClick={() => onSelectDoctor(doc)}
                                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                    id={`btn-explore-chamber-card-book-doc-${doc.id}`}
                                    title={`Book OPD Token with Dr. ${doc.name}`}
                                  >
                                    <span>Book Token</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Chamber Full Details & Navigation */}
                  <button
                    onClick={() => onSelectChamber(ch)}
                    className="w-full py-2.5 bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200 mt-2"
                    id={`btn-explore-view-chamber-modal-${ch.id}`}
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>{t('home.viewFullChamber')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

