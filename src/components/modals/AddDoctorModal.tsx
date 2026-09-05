import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Stethoscope, Clock, IndianRupee, X, CheckCircle2, ArrowRight, ShieldCheck, Hash, Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Chamber } from '../../types/index';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { generateDoctorTokenPrefix } from '../../utils/doctorPrefix';

interface Props {
  isOpen: boolean;
  chamber: Chamber | null;
  onClose: () => void;
}

export const AddDoctorModal: React.FC<Props> = ({ isOpen, chamber, onClose }) => {
  const { refreshData, showToast } = useApp();

  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [specialty, setSpecialty] = useState('General Physician');
  const [qualification, setQualification] = useState('MBBS, MD');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState('Male');
  const [languages, setLanguages] = useState<string[]>(['Bengali', 'Hindi', 'English']);
  const [roomNumber, setRoomNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState(10);
  const [consultationFee, setConsultationFee] = useState<number | string>(500);
  const [dailyTokenLimit, setDailyTokenLimit] = useState(40);
  const [avgConsultationMinutes, setAvgConsultationMinutes] = useState(8);
  const [tokenPrefix, setTokenPrefix] = useState('AS');
  const [hasManuallyEditedPrefix, setHasManuallyEditedPrefix] = useState(false);
  const [todayTiming, setTodayTiming] = useState('05:00 PM - 08:30 PM');
  const [availableDays, setAvailableDays] = useState<string[]>(['Mon', 'Wed', 'Fri', 'Sat']);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sanitize fee input: integer amount only, no negative values, no decimal values
  const handleConsultationFeeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      setConsultationFee('');
      return;
    }
    const digitsOnly = raw.replace(/\D/g, '');
    if (!digitsOnly) {
      setConsultationFee('');
    } else {
      setConsultationFee(parseInt(digitsOnly, 10));
    }
  };

  const handleFeeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Block decimals, exponents, and negative/positive signs
    if (['.', ',', 'e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  };

  // Auto-generate logical token prefix from name (e.g. Dr. Arindam Sen -> AS)
  const handleNameChange = (val: string) => {
    setName(val);
    if (!hasManuallyEditedPrefix && val.trim()) {
      const derived = generateDoctorTokenPrefix(val);
      setTokenPrefix(derived);
    }
  };

  if (!isOpen || !chamber) return null;

  const specialties = [
    'General Physician',
    'Cardiology',
    'Pediatrics',
    'Orthopedics',
    'Gynecology',
    'Dermatology',
    'ENT',
    'Dental',
    'Neurology',
    'Urology',
    'Ophthalmology',
    'Psychiatry',
  ];

  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const allLanguages = ['Bengali', 'Hindi', 'English', 'Santali', 'Odia'];

  const toggleDay = (day: string) => {
    if (availableDays.includes(day)) {
      setAvailableDays(availableDays.filter((d) => d !== day));
    } else {
      setAvailableDays([...availableDays, day]);
    }
  };

  const toggleLanguage = (lang: string) => {
    if (languages.includes(lang)) {
      setLanguages(languages.filter((l) => l !== lang));
    } else {
      setLanguages([...languages, lang]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !qualification.trim()) {
      showToast('Validation Error', 'Please enter doctor name and qualification', 'warning');
      return;
    }

    // Validate custom consultation fee before submission
    const parsedFee = typeof consultationFee === 'number' ? consultationFee : parseInt(String(consultationFee).trim(), 10);
    if (isNaN(parsedFee) || parsedFee < 1 || !Number.isInteger(parsedFee)) {
      showToast('Validation Error', 'Please enter a valid doctor consultation fee (minimum ₹1)', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const newDoctor = await api.addDoctor(chamber.id, {
        name: name.trim().replace(/^Dr\.?\s*/i, ''),
        photoUrl: photoUrl.trim() || undefined,
        specialty,
        qualification: qualification.trim(),
        registrationNumber: registrationNumber.trim() || undefined,
        bio: bio.trim() || undefined,
        gender,
        languages,
        roomNumber: roomNumber.trim() || undefined,
        experienceYears: Number(experienceYears),
        consultationFee: parsedFee,
        dailyTokenLimit: Number(dailyTokenLimit),
        avgConsultationMinutes: Number(avgConsultationMinutes),
        tokenPrefix: tokenPrefix.trim().toUpperCase() || 'A',
        todayTiming,
        isAvailableToday: true,
      });

      if (newDoctor) {
        showToast('Doctor Added', `Dr. ${newDoctor.name} added to ${chamber.name}`, 'success');
        await refreshData();
        onClose();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to add doctor', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="add-doctor-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="add-doctor-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black">Add Doctor to Chamber</h3>
                <p className="text-xs text-slate-400">{chamber.name} ({chamber.area})</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {/* Doctor Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Doctor Full Name *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                  Dr.
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Arindam Sen"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-doc-name"
                />
              </div>
            </div>

            {/* Doctor Photo (Optional) */}
            <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-200">
              <ImageUploadInput
                label="Doctor Profile Photo (Optional)"
                sublabel="Upload doctor portrait photo (Not mandatory - initials avatar will show if blank)"
                value={photoUrl}
                onChange={setPhotoUrl}
                idPrefix="add-doc-photo"
                aspectRatio="square"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Specialty */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Specialty *</label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  {specialties.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Qualification */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Degrees *</label>
                <input
                  type="text"
                  required
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="e.g. MBBS, MD"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Registration Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reg. / Licence # (MCI/WBMC)</label>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="e.g. WBMC-74219"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Room Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">OPD Room # (Optional)</label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. Room 1, OPD A"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Gender */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Bio / Summary */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Doctor Bio & Consultation Summary (Optional)</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g. Senior Consultant Physician with 10+ years experience in internal medicine, hypertension, and diabetes management."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none resize-none"
              />
            </div>

            {/* Languages Spoken */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Languages Spoken</label>
              <div className="flex flex-wrap gap-1.5">
                {allLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      languages.includes(lang)
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            {/* Experience & Fee Highlight Box */}
            <div className="p-3.5 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  Medical Experience (Years) *
                </label>
                <span className="text-[11px] font-black text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-md">
                  {experienceYears || 0}+ Yrs Experience
                </span>
              </div>
              <p className="text-[11px] text-amber-800">
                Shown to patients on doctor cards, badges, and chamber queue schedules.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  required
                  min={0}
                  max={70}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Math.max(0, Number(e.target.value)))}
                  placeholder="e.g. 10"
                  className="w-28 px-3 py-2 bg-white border border-amber-300 rounded-xl text-sm font-black font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  id="input-doc-experience"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {[2, 5, 8, 10, 15, 20, 25].map((yrs) => (
                    <button
                      type="button"
                      key={yrs}
                      onClick={() => setExperienceYears(yrs)}
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                        experienceYears === yrs
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-white text-amber-900 border-amber-200 hover:bg-amber-100/80'
                      }`}
                    >
                      {yrs} Yrs
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Doctor Consultation Fee - Custom Numeric Amount */}
            <div className="p-4 bg-blue-50/70 border border-blue-200/90 rounded-2xl space-y-2" id="section-doc-consultation-fee">
              <div className="flex items-center justify-between">
                <label htmlFor="input-doc-consultation-fee" className="text-xs font-black uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-blue-600" />
                  Consultation Fee (₹) *
                </label>
                {consultationFee && Number(consultationFee) >= 1 && (
                  <span className="text-xs font-black text-blue-900 bg-blue-100/90 border border-blue-300/80 px-2.5 py-0.5 rounded-lg font-mono">
                    ₹{consultationFee}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Enter the doctor's consultation fee.
              </p>
              <div className="relative mt-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-slate-700 select-none">
                  ₹
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  min={1}
                  step={1}
                  value={consultationFee}
                  onChange={handleConsultationFeeChange}
                  onKeyDown={handleFeeKeyDown}
                  placeholder="500"
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-blue-300 rounded-xl text-base font-black font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  id="input-doc-consultation-fee"
                />
              </div>

              {/* Quick Fill Presets for One-Tap Selection While Allowing Any Custom Fee */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-bold text-blue-900 uppercase">Quick Fill:</span>
                {[100, 150, 200, 250, 375, 500, 750, 1000, 1250, 2000].map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => setConsultationFee(preset)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer border ${
                      Number(consultationFee) === preset
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-blue-800 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    ₹{preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Daily Tokens & Token Prefix Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Daily Max Tokens *
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min={5}
                  max={100}
                  value={dailyTokenLimit}
                  onChange={(e) => setDailyTokenLimit(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-doc-daily-limit"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Token Prefix (Initials) *
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={tokenPrefix}
                  onChange={(e) => {
                    setHasManuallyEditedPrefix(true);
                    setTokenPrefix(e.target.value.toUpperCase());
                  }}
                  placeholder="e.g. AS"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-doc-token-prefix"
                />
              </div>
            </div>

            {/* Logical Token Series Live Preview */}
            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Hash className="w-4 h-4 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-blue-950 block truncate">
                    Logical Token Number Series
                  </span>
                  <span className="text-[10px] text-blue-700 block truncate">
                    Derived from doctor's name initials for easy patient identification
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-0.5 bg-blue-600 text-white rounded-lg text-xs font-mono font-black shadow-xs">
                  {tokenPrefix || 'AS'}-001
                </span>
                <span className="text-[10px] text-blue-400 font-mono">
                  {tokenPrefix || 'AS'}-002 ...
                </span>
              </div>
            </div>

            {/* Timing & Avg Minutes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Today's OPD Timing *</label>
                <input
                  type="text"
                  required
                  value={todayTiming}
                  onChange={(e) => setTodayTiming(e.target.value)}
                  placeholder="05:00 PM - 08:30 PM"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-doc-timing"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Avg. Consult Duration (mins) *
                  </label>
                  <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                    ~{avgConsultationMinutes || 8}m / patient
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={avgConsultationMinutes || ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : Number(e.target.value);
                      setAvgConsultationMinutes(val);
                    }}
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="input-doc-avg-consult"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium pointer-events-none">
                    mins
                  </div>
                </div>
                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1 mt-1.5">
                  {[5, 8, 10, 12, 15, 20].map((mins) => (
                    <button
                      type="button"
                      key={mins}
                      onClick={() => setAvgConsultationMinutes(mins)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition-all cursor-pointer border ${
                        avgConsultationMinutes === mins
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Available Days */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Weekly OPD Schedule Days</label>
              <div className="flex flex-wrap gap-1.5">
                {allDays.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      availableDays.includes(day)
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                id="btn-save-doctor"
              >
                {isSubmitting ? (
                  <span>Saving Doctor...</span>
                ) : (
                  <>
                    <span>Add Doctor to OPD Schedule</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
