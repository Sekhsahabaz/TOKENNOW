import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, MapPin, Phone, Clock, X, Check, Save, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Chamber } from '../../types/index';
import { ImageUploadInput } from '../common/ImageUploadInput';

interface Props {
  isOpen: boolean;
  chamber: Chamber | null;
  onClose: () => void;
}

export const EditChamberModal: React.FC<Props> = ({ isOpen, chamber, onClose }) => {
  const { refreshData, showToast } = useApp();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [facilities, setFacilities] = useState<string[]>([]);
  const [facilityInput, setFacilityInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (chamber) {
      setName(chamber.name || '');
      setSlug(chamber.slug || '');
      setArea(chamber.area || '');
      setFullAddress(chamber.fullAddress || chamber.address || '');
      setContactPhone(chamber.contactPhone || chamber.phone || '');
      setOpeningHours(chamber.openingHours || '08:00 AM - 09:00 PM');
      setImageUrl(chamber.imageUrl || chamber.photoUrl || '');
      setFacilities(chamber.facilities || ['AC Waiting Lounge', 'Pharmacy', 'Diagnostic Lab']);
    }
  }, [chamber]);

  if (!isOpen || !chamber) return null;

  const handleAddFacility = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && facilityInput.trim()) {
      e.preventDefault();
      if (!facilities.includes(facilityInput.trim())) {
        setFacilities([...facilities, facilityInput.trim()]);
      }
      setFacilityInput('');
    }
  };

  const handleRemoveFacility = (fac: string) => {
    setFacilities(facilities.filter((f) => f !== fac));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !area.trim() || !fullAddress.trim() || !contactPhone.trim()) {
      showToast('Validation Error', 'Please fill in chamber name, area, full address, and contact phone', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanSlug = slug.trim().toLowerCase().replace(/[^\w-]/g, '');
      const updated = await api.updateChamber(chamber.id, {
        name: name.trim(),
        slug: cleanSlug || undefined,
        area: area.trim(),
        fullAddress: fullAddress.trim(),
        contactPhone: contactPhone.trim(),
        openingHours,
        imageUrl: imageUrl.trim() || '',
        photoUrl: imageUrl.trim() || '',
        facilities,
      });

      if (updated) {
        showToast('Chamber Profile Updated', `${name} details & public URL saved successfully`, 'success');
        await refreshData();
        onClose();
      }
    } catch (err) {
      showToast('Update Error', err instanceof Error ? err.message : 'Failed to update chamber profile', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="edit-chamber-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="edit-chamber-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black">Edit Chamber Profile & Photo</h3>
                <p className="text-xs text-slate-400">Update clinic photos, timings, and contact info</p>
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
            {/* Chamber Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chamber / Clinic Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. LifeCare PolyClinic"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                id="input-edit-chamber-name"
              />
            </div>

            {/* Custom Public URL Slug */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">Custom Public URL Slug</label>
                <span className="text-[10px] text-blue-600 font-mono">https://tokennow.in/chamber/{slug || 'slug'}</span>
              </div>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden focus-within:bg-white focus-within:border-blue-500">
                <span className="px-3 py-2.5 text-xs text-slate-400 font-mono bg-slate-100 border-r border-slate-200 shrink-0">
                  tokennow.in/chamber/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^\w-]/g, ''))}
                  placeholder="e.g. azad-medical"
                  className="w-full px-3 py-2.5 text-xs font-mono font-bold text-slate-900 bg-transparent focus:outline-none"
                  id="input-edit-chamber-slug"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Alphanumeric characters and hyphens only (minimum 3 characters). Changing this will update your counter QR code.
              </p>
            </div>

            {/* Chamber Photo Upload */}
            <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
              <ImageUploadInput
                label="Chamber Photo / Signboard / Entrance (Optional)"
                sublabel="Patients will see this photo on your chamber cards and profile"
                value={imageUrl}
                onChange={setImageUrl}
                idPrefix="edit-chamber-photo"
                aspectRatio="wide"
              />
            </div>

            {/* Locality Area */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Chamber Area / Locality *</label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Purulia Town, Bhatbandh"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                id="input-edit-chamber-area"
              />
            </div>

            {/* Full Street Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Address & Landmark *</label>
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g. Near District Hospital, Main Road, Purulia"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                id="input-edit-chamber-address"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Contact Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reception Phone *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="input-edit-chamber-phone"
                  />
                </div>
              </div>

              {/* Opening Hours */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Daily Timings *</label>
                <input
                  type="text"
                  required
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="08:00 AM - 09:00 PM"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Facilities Tags */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Clinic Facilities (Press Enter to add)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {facilities.map((fac) => (
                  <span
                    key={fac}
                    className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>{fac}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFacility(fac)}
                      className="text-blue-400 hover:text-blue-800 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                value={facilityInput}
                onChange={(e) => setFacilityInput(e.target.value)}
                onKeyDown={handleAddFacility}
                placeholder="Type facility & press Enter"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Actions */}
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
                id="btn-save-chamber-profile"
              >
                <Save className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving Changes...' : 'Save Chamber Profile'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
