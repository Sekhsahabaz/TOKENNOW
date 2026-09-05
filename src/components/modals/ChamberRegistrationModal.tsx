import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, MapPin, Phone, Clock, X, CheckCircle2, ShieldCheck, ArrowRight, KeyRound, Copy, Check, Eye, EyeOff, Lock, Sparkles, ExternalLink, MessageCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { ImageUploadInput } from '../common/ImageUploadInput';
import { Chamber, PlatformUser } from '../../types';

export const ChamberRegistrationModal: React.FC = () => {
  const {
    isChamberRegistrationModalOpen,
    closeChamberRegistrationModal,
    refreshData,
    showToast,
    currentUser,
    login,
    setSelectedChamberId,
    setCurrentView,
  } = useApp();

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
  const [customLoginId, setCustomLoginId] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Success screen state
  const [createdData, setCreatedData] = useState<{
    chamber: Chamber;
    user: PlatformUser;
    credentials: {
      loginId: string;
      password: string;
      phone: string;
      email?: string;
      chamberId: string;
      chamberName: string;
      slug: string;
    };
    token?: string;
  } | null>(null);

  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Sync auto-generated values based on pincode and contact phone
  useEffect(() => {
    const cleanDigits = contactPhone.replace(/\D/g, '');
    const lastFour = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : '2025';
    if (!customLoginId) {
      // preview placeholder only
    }
    if (!customPassword) {
      // preview placeholder only
    }
  }, [contactPhone, pincode]);

  if (!isChamberRegistrationModalOpen) return null;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    showToast('Copied to Clipboard', `${fieldName} copied successfully!`, 'success');
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleCopyAllCredentials = () => {
    if (!createdData) return;
    const credText = `🏥 *${createdData.chamber.name}* - Chamber Login Credentials
🆔 Chamber Login ID: ${createdData.credentials.loginId}
📱 Registered Phone: +91 ${createdData.credentials.phone}
🔑 Password: ${createdData.credentials.password}
🔗 Clinic Booking Page: https://tokennow.in/chamber/${createdData.chamber.slug}
📍 Area: ${createdData.chamber.area}, ${createdData.chamber.fullAddress}`;

    navigator.clipboard.writeText(credText);
    setCopiedField('all');
    showToast('Credentials Copied', 'All Chamber credentials copied to clipboard!', 'success');
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleEnterDashboard = async () => {
    if (!createdData) return;
    try {
      // Log in with the newly created chamber user
      login(createdData.user, createdData.token);
      setSelectedChamberId(createdData.chamber.id);
      setCurrentView('chamber_dashboard');
      await refreshData();
      closeChamberRegistrationModal();
      showToast('Welcome to Chamber Console', `Managing ${createdData.chamber.name}`, 'success');
    } catch (e) {
      closeChamberRegistrationModal();
    }
  };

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
        loginId: customLoginId.trim() || undefined,
        password: customPassword.trim() || undefined,
        licenceNumber: licenceNumber.trim() || undefined,
        description: description.trim() || undefined,
        openingHours,
        facilities,
        ownerUserId: currentUser?.id,
      });

      if (res.chamber && res.credentials) {
        setCreatedData(res);
        await refreshData();
        showToast(
          'Chamber Listed Successfully!',
          `Chamber ID: ${res.credentials.loginId} generated. Save your password.`,
          'success'
        );
      }
    } catch (err) {
      showToast('Registration Error', err instanceof Error ? err.message : 'Failed to register chamber', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setCreatedData(null);
    closeChamberRegistrationModal();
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
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black">
                  {createdData ? 'Chamber Credentials Created' : 'Register Clinic Chamber'}
                </h3>
                <p className="text-xs text-slate-400">
                  {createdData ? 'Save these credentials to login and manage this chamber anytime' : 'Join TokenNow Multi-Chamber OPD Queue Network'}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success Screen: Display Credentials */}
          {createdData ? (
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200 shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-2xl font-black text-slate-900">
                  🎉 Chamber Listed Successfully!
                </h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  <strong className="text-slate-900">{createdData.chamber.name}</strong> is now live on TokenNow. Use the generated credentials below to log in and manage your doctors and OPD tokens.
                </p>
              </div>

              {/* High Contrast Credentials Card */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Chamber Admin Login Credentials
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold font-mono">
                    ACTIVE
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Login ID */}
                  <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Chamber Login ID
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-base font-black font-mono text-amber-300 select-all">
                        {createdData.credentials.loginId}
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy(createdData.credentials.loginId, 'Chamber Login ID')}
                        className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy Login ID"
                      >
                        {copiedField === 'Chamber Login ID' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Registered Phone */}
                  <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Registered Mobile Phone
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-base font-black font-mono text-slate-100 select-all">
                        +91 {createdData.credentials.phone}
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy(createdData.credentials.phone, 'Phone Number')}
                        className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy Phone"
                      >
                        {copiedField === 'Phone Number' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Password */}
                  <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/80 sm:col-span-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Chamber Desk Password
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <strong className="text-base font-black font-mono text-emerald-400 select-all">
                          {showPassword ? createdData.credentials.password : '••••••••••••'}
                        </strong>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer ml-2"
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5 inline" /> : <Eye className="w-3.5 h-3.5 inline" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(createdData.credentials.password, 'Password')}
                        className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy Password"
                      >
                        {copiedField === 'Password' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Public Link (Strict QR Access: Link Only) */}
                  <div className="p-4 bg-slate-800/90 rounded-2xl border border-slate-700 sm:col-span-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                        Unique Public Clinic URL
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-mono font-bold">
                        tokennow.in/chamber/{createdData.chamber.slug}
                      </span>
                    </div>

                    <div className="space-y-3 bg-slate-900/80 p-3.5 rounded-xl border border-slate-700/70">
                      <p className="text-xs text-slate-300">
                        Patients can visit your unique clinic URL to view today's available doctors, check waiting times, and book tokens directly.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(`https://tokennow.in/chamber/${createdData.chamber.slug}`, 'Public URL')}
                          className="px-3 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 text-xs font-bold rounded-lg border border-blue-500/40 flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedField === 'Public URL' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copy URL</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            window.location.hash = `#/chamber/${createdData.chamber.slug}`;
                            handleClose();
                          }}
                          className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                          <span>Open Public Page</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const publicUrl = `https://tokennow.in/chamber/${createdData.chamber.slug}`;
                            const text = encodeURIComponent(
                              `Book your doctor token at ${createdData.chamber.name} on TokenNow.\n\nCheck doctor availability, book your token and track your queue live:\n${publicUrl}`
                            );
                            window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
                          }}
                          className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Share WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleEnterDashboard}
                  className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-black text-base rounded-2xl transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 cursor-pointer"
                  id="btn-open-my-chamber-dashboard"
                >
                  <span>Open My Chamber Dashboard Now</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopyAllCredentials}
                    className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors border border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === 'all' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
                    <span>Copy All Credentials</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-colors border border-slate-200 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Registration Form */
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reception Contact Phone *</label>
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
                      placeholder="98765*****"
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
                    placeholder="98765*****"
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

              {/* Login Credentials Configuration Box */}
              <div className="p-4 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 border border-blue-200/80 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-blue-600" />
                    <label className="text-xs font-black uppercase tracking-wider text-blue-900">
                      Chamber Login & Password Settings
                    </label>
                  </div>
                  <span className="text-[10px] text-blue-700 font-semibold">Auto-Generated or Custom</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Chamber Login ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={customLoginId}
                      onChange={(e) => setCustomLoginId(e.target.value.toUpperCase())}
                      placeholder={`Auto: CHM-${pincode || '723101'}-${contactPhone.slice(-4) || 'XXXX'}`}
                      className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-0.5">Leave blank to auto-generate</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Chamber Password (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={customPassword}
                        onChange={(e) => setCustomPassword(e.target.value)}
                        placeholder={`Auto: Chamber@${contactPhone.slice(-4) || '2025'}`}
                        className="w-full pl-3 pr-8 py-2 bg-white border border-blue-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">Leave blank to auto-generate</p>
                  </div>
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
                    <span>Registering Chamber & Generating Credentials...</span>
                  ) : (
                    <>
                      <span>Complete Registration & Generate Credentials</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

