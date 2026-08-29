import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, MapPin, Phone, Clock, X, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { ImageUploadInput } from '../common/ImageUploadInput';

export const ChamberRegistrationModal: React.FC = () => {
  const { isChamberRegistrationModalOpen, closeChamberRegistrationModal, refreshData, showToast, currentUser } = useApp();

  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [district, setDistrict] = useState('Purulia');
  const [pincode, setPincode] = useState('723101');
  const [imageUrl, setImageUrl] = useState('');
  const [ownerName, setOwnerName] = useState(currentUser?.name || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [licenceNumber, setLicenceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [openingHours, setOpeningHours] = useState('08:00 AM - 09:00 PM');
  const [facilities, setFacilities] = useState<string[]>([
    'AC Waiting Lounge',
    'Diagnostic Lab',
    'Pharmacy Attached',
    'Wheelchair Friendly',
    'Digital Queue Screen',
  ]);
  const [facilityInput, setFacilityInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isChamberRegistrationModalOpen) return null;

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
      showToast('Validation Error', 'Please fill in chamber name, area, full address, and contact phone.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.registerChamber({
        name: name.trim(),
        area: area.trim(),
        fullAddress: fullAddress.trim(),
        landmark: landmark.trim() || undefined,
        district: district.trim() || 'Purulia',
        pincode: pincode.trim() || '723101',
        imageUrl: imageUrl.trim() || undefined,
        ownerName: ownerName.trim() || name.trim(),
        contactPhone: contactPhone.trim(),
        whatsappNumber: whatsappNumber.trim() || undefined,
        email: email.trim() || undefined,
        licenceNumber: licenceNumber.trim() || undefined,
        description: description.trim() || undefined,
        openingHours,
        facilities,
        ownerUserId: currentUser?.id,
      });

      if (res.chamber) {
        showToast(
          'Chamber Registered Successfully!',
          `${res.chamber.name} is now live with URL slug: /chamber/${res.chamber.slug}`,
          'success'
        );
        await refreshData();
        closeChamberRegistrationModal();
      }
    } catch (err) {
      showToast('Registration Error', err instanceof Error ? err.message : 'Failed to register chamber', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="chamber-reg-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="chamber-reg-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black">Register Clinic Chamber</h3>
                <p className="text-xs text-slate-400">Join TokenNow Multi-Chamber OPD Queue Network</p>
              </div>
            </div>
            <button
              onClick={closeChamberRegistrationModal}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chamber / Clinic Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. LifeCare PolyClinic & Diagnostic"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-chamber-name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Area / Locality *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Court Road, Station Road, Bhatbandh"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                  id="input-chamber-area"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Physical Address *</label>
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g. Holding 42, Near Purulia Central Bus Stand, Station Road"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                id="input-chamber-address"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Landmark</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opp. District Hospital"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">PIN Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="723101"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Owner & Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Owner / Primary Contact Name *</label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Subhasish Roy / Dr. Banerjee"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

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
                    placeholder="9434011223"
                    className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="input-chamber-phone"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit number"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@chamber.in"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Operating Hours *</label>
                <input
                  type="text"
                  required
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="08:00 AM - 09:00 PM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Chamber Photo Upload (Optional) */}
            <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200">
              <ImageUploadInput
                label="Chamber / Clinic Photo (Optional)"
                sublabel="Upload photo of chamber exterior, signboard, entrance, or reception"
                value={imageUrl}
                onChange={setImageUrl}
                idPrefix="chamber-reg-photo"
                aspectRatio="wide"
              />
            </div>

            {/* Description / About */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">About Chamber / Clinic (Optional)</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe specialists available, lab services, or key features..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none resize-none"
              />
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
                placeholder="Type facility (e.g. Wheelchair, USG, Oxygen) & press Enter"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                id="btn-submit-chamber-reg"
              >
                {isSubmitting ? (
                  <span>Registering Chamber...</span>
                ) : (
                  <>
                    <span>Complete Chamber Registration</span>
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
