import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Stethoscope, IndianRupee, X, Check, Save, Clock, Users, Hash, Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Doctor } from '../../types/index';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { generateDoctorTokenPrefix } from '../../utils/doctorPrefix';

interface Props {
  isOpen: boolean;
  doctor: Doctor | null;
  onClose: () => void;
}

export const EditDoctorModal: React.FC<Props> = ({ isOpen, doctor, onClose }) => {
  const { refreshData, showToast } = useApp();

  const [name, setName] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [roomNumber, setRoomNumber] = useState<string>('');
  const [tokenPrefix, setTokenPrefix] = useState<string>('');
  const [experienceYears, setExperienceYears] = useState<number>(10);
  const [consultationFee, setConsultationFee] = useState<number | string>(500);
  const [dailyTokenLimit, setDailyTokenLimit] = useState<number>(40);
  const [avgConsultationMinutes, setAvgConsultationMinutes] = useState<number>(8);
  const [todayTiming, setTodayTiming] = useState<string>('');
  const [specialty, setSpecialty] = useState<string>('');
  const [qualification, setQualification] = useState<string>('');
  const [isBookingLive, setIsBookingLive] = useState<boolean>(true);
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
    if (['.', ',', 'e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
  };

  useEffect(() => {
    if (doctor) {
      setName(doctor.name || '');
      setPhotoUrl(doctor.photoUrl || '');
      setRoomNumber(doctor.roomNumber || '');
      setTokenPrefix(doctor.tokenPrefix || generateDoctorTokenPrefix(doctor.name));
      setExperienceYears(doctor.experienceYears ?? 10);
      setConsultationFee(doctor.consultationFee ?? 500);
      setDailyTokenLimit(doctor.dailyTokenLimit ?? 40);
      setAvgConsultationMinutes(doctor.avgConsultationMinutes ?? 8);
      setTodayTiming(doctor.todayTiming || '05:00 PM - 08:30 PM');
      setSpecialty(doctor.specialty || 'General Physician');
      setQualification(doctor.qualification || '');
      setIsBookingLive(doctor.isBookingLive ?? true);
    }
  }, [doctor]);

  if (!isOpen || !doctor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate custom consultation fee before submission
    const parsedFee = typeof consultationFee === 'number' ? consultationFee : parseInt(String(consultationFee).trim(), 10);
    if (isNaN(parsedFee) || parsedFee < 1 || !Number.isInteger(parsedFee)) {
      showToast('Validation Error', 'Please enter a valid doctor consultation fee (minimum ₹1)', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await api.updateDoctor(doctor.id, {
        name: name.trim().replace(/^Dr\.?\s*/i, ''),
        photoUrl: photoUrl.trim() || '',
        roomNumber: roomNumber.trim() || '',
        tokenPrefix: tokenPrefix.trim().toUpperCase() || generateDoctorTokenPrefix(name),
        experienceYears: Number(experienceYears),
        consultationFee: parsedFee,
        dailyTokenLimit: Number(dailyTokenLimit),
        avgConsultationMinutes: Number(avgConsultationMinutes),
        todayTiming,
        specialty,
        qualification,
        isBookingLive,
      });

      if (updated) {
        showToast(
          'Doctor Profile Updated',
          `Dr. ${doctor.name} profile, ${experienceYears}+ Yrs exp, fee (₹${consultationFee}), and token series (${tokenPrefix}-001) updated`,
          'success'
        );
        await refreshData();
        onClose();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to update doctor', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="edit-doctor-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="edit-doctor-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black">Configure Doctor OPD & Fee</h3>
                <p className="text-xs text-slate-400">Dr. {doctor.name.replace(/^Dr\.?\s*/i, '')} • Chamber Management</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-left">
            {/* Doctor Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Doctor Name *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                  Dr.
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. S. P. Banerjee"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:border-blue-500"
                  id="input-edit-doc-name"
                />
              </div>
            </div>

            {/* Doctor Photo (Optional) */}
            <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-200">
              <ImageUploadInput
                label="Doctor Profile Photo (Optional)"
                sublabel="Upload or update doctor portrait photo (Not mandatory)"
                value={photoUrl}
                onChange={setPhotoUrl}
                idPrefix="edit-doc-photo"
                aspectRatio="square"
              />
            </div>

            {/* Medical Experience (Years) */}
            <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  Doctor Medical Experience (Years) *
                </label>
                <span className="text-[11px] font-black text-amber-800 bg-amber-200/60 px-2.5 py-0.5 rounded-md">
                  {experienceYears || 0}+ Yrs Experience
                </span>
              </div>
              <p className="text-[11px] text-amber-800">
                Shown to patients on doctor cards, specialties search list, and chamber booking slips.
              </p>
              <div className="relative mt-1">
                <input
                  type="number"
                  required
                  min={0}
                  max={70}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Math.max(0, Number(e.target.value)))}
                  placeholder="e.g. 10"
                  className="w-full px-3.5 py-2.5 bg-white border border-amber-300 rounded-xl text-base font-black font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  id="input-edit-doc-experience"
                />
              </div>

              {/* Quick Experience Presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-bold text-amber-900 uppercase">Presets:</span>
                {[1, 3, 5, 8, 10, 12, 15, 20, 25, 30].map((yrs) => (
                  <button
                    type="button"
                    key={yrs}
                    onClick={() => setExperienceYears(yrs)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer border ${
                      experienceYears === yrs
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {yrs} Yrs
                  </button>
                ))}
              </div>
            </div>

            {/* Consultation Fee - Flexible and Custom */}
            <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200/90 space-y-2" id="section-edit-doc-consultation-fee">
              <div className="flex items-center justify-between">
                <label htmlFor="input-edit-doc-fee" className="text-xs font-black uppercase tracking-wider text-blue-950">
                  Doctor Cash Consultation Fee (₹) *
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
                  id="input-edit-doc-fee"
                />
              </div>

              {/* Quick Fee Preset Badges */}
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

            {/* Timing, Daily Tokens, Prefix & Avg Duration Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Today's OPD Timing
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={todayTiming}
                    onChange={(e) => setTodayTiming(e.target.value)}
                    placeholder="e.g. 05:00 PM - 08:30 PM"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:border-blue-500"
                    id="input-edit-doc-timing"
                  />
                </div>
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
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:outline-none focus:border-blue-500"
                    id="input-edit-doc-avg-consult"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium pointer-events-none">
                    mins
                  </div>
                </div>
                {/* Presets */}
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Daily Max Tokens
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={dailyTokenLimit}
                  onChange={(e) => setDailyTokenLimit(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:bg-white focus:outline-none focus:border-blue-500"
                  id="input-edit-doc-limit"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Token Prefix
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={tokenPrefix}
                  onChange={(e) => setTokenPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g. AS"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase focus:bg-white focus:outline-none focus:border-blue-500"
                  id="input-edit-doc-prefix"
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
                    Patient token format for Dr. {name || doctor.name}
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

            {/* Specialty, Qualification & Room # */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Specialty</label>
                <input
                  type="text"
                  required
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Qualifications</label>
                <input
                  type="text"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Room # (Optional)</label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. Room 1, OPD A"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Live Online Booking Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <div className="text-xs font-bold text-slate-900">Accept Online Token Reservations</div>
                <p className="text-[11px] text-slate-500">Allow patients to book tokens online via TokenNow portal</p>
              </div>
              <input
                type="checkbox"
                checked={isBookingLive}
                onChange={(e) => setIsBookingLive(e.target.checked)}
                className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : 'Save Doctor Changes'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
