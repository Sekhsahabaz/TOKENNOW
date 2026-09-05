import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import {
  Printer,
  X,
  User,
  Phone,
  CheckCircle2,
  Stethoscope,
  ArrowRight,
  ShieldCheck,
  Share2,
  Copy,
  Check,
  Calendar,
  Clock,
  AlertCircle,
  Building2,
  Sparkles,
  Receipt
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Doctor, Chamber, Token } from '../../types/index';

interface Props {
  isOpen: boolean;
  chamber?: Chamber | null;
  doctors?: Doctor[];
  targetChamberId?: string | null;
  targetDoctorId?: string | null;
  onClose: () => void;
}

export const WalkInTokenModal: React.FC<Props> = ({
  isOpen,
  chamber: propChamber,
  doctors: propDoctors,
  targetChamberId: propTargetChamberId,
  targetDoctorId: propTargetDoctorId,
  onClose,
}) => {
  const {
    chambers: allChambers,
    doctors: allDoctors,
    currentUser,
    selectedChamberId,
    walkInModalOptions,
    refreshData,
    showToast,
  } = useApp();

  // 1. Resolve exact target chamber (prioritize walkInModalOptions, prop, currentUser.linkedChamberId, selectedChamberId)
  const effectiveChamberId =
    walkInModalOptions?.chamberId ||
    propTargetChamberId ||
    propChamber?.id ||
    currentUser?.linkedChamberId ||
    selectedChamberId ||
    allChambers[0]?.id;

  const chamber = allChambers.find((c) => c.id === effectiveChamberId) || propChamber || allChambers[0] || null;

  // Local state for strictly loaded chamber doctors
  const [isolatedDoctors, setIsolatedDoctors] = useState<Doctor[]>([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState<boolean>(false);

  // Load chamber-specific doctors from API whenever modal opens or chamber changes
  useEffect(() => {
    if (!isOpen || !chamber?.id) return;

    let isMounted = true;
    setIsLoadingDoctors(true);

    api.getChamberDoctors(chamber.id)
      .then((docs) => {
        if (isMounted) {
          setIsolatedDoctors(docs.filter(d => d.status !== 'inactive'));
        }
      })
      .catch((err) => {
        console.warn('Fallback to local chamber doctors:', err);
        if (isMounted) {
          const fallback = allDoctors.filter(
            (d) =>
              (d.chamberId === chamber.id || (Array.isArray(d.chamberIds) && d.chamberIds.includes(chamber.id))) &&
              d.status !== 'inactive'
          );
          setIsolatedDoctors(fallback);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingDoctors(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, chamber?.id, allDoctors]);

  // 2. STRICT CHAMBER-DOCTOR ISOLATION:
  // Only include doctors registered under THIS chamber. NEVER fall back to doctors from other clinics/chambers.
  const chamberDoctors: Doctor[] = isolatedDoctors.length > 0
    ? isolatedDoctors
    : (chamber
        ? allDoctors.filter(
            (d) =>
              (d.chamberId === chamber.id || (Array.isArray(d.chamberIds) && d.chamberIds.includes(chamber.id))) &&
              d.status !== 'inactive'
          )
        : []);

  const defaultDoctorId =
    walkInModalOptions?.doctorId ||
    propTargetDoctorId ||
    chamberDoctors[0]?.id ||
    '';

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(defaultDoctorId);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState<number>(28);
  const [patientGender, setPatientGender] = useState<'male' | 'female' | 'other'>('male');
  const [patientBloodGroup, setPatientBloodGroup] = useState('O+');

  const [createdToken, setCreatedToken] = useState<Token | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync selected doctor whenever chamberDoctors changes or modal opens
  useEffect(() => {
    if (isOpen && chamberDoctors.length > 0) {
      const preferred = walkInModalOptions?.doctorId || propTargetDoctorId;
      if (preferred && chamberDoctors.some((d) => d.id === preferred)) {
        setSelectedDoctorId(preferred);
      } else if (!chamberDoctors.some((d) => d.id === selectedDoctorId)) {
        setSelectedDoctorId(chamberDoctors[0].id);
      }
    }
  }, [isOpen, chamberDoctors, walkInModalOptions, propTargetDoctorId]);

  // Generate QR Code for Walk-in Thermal Slip
  useEffect(() => {
    if (createdToken && chamber) {
      const liveTrackingUrl = `${window.location.origin}/?track=${createdToken.trackingRef || createdToken.id}`;
      QRCode.toDataURL(
        liveTrackingUrl,
        {
          width: 180,
          margin: 1,
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        }
      )
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error('Error generating token QR:', err));
    }
  }, [createdToken, chamber]);

  if (!isOpen) return null;

  const activeDoc = chamberDoctors.find(
    (d) => d.id === (createdToken?.doctorId || selectedDoctorId)
  ) || chamberDoctors[0] || null;

  const nextSeq = activeDoc ? (activeDoc.tokensIssuedToday || 0) + 1 : 1;
  const nextTokenPreview = activeDoc
    ? `${activeDoc.tokenPrefix || 'TK'}-${String(nextSeq).padStart(3, '0')}`
    : 'TK-001';

  const handleGenerateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId || !activeDoc) {
      showToast('No Doctor Selected', 'Please select a registered doctor from this chamber to issue token', 'warning');
      return;
    }

    if (activeDoc.chamberId !== chamber?.id) {
      showToast('Security Validation', 'Doctor does not belong to this chamber', 'error');
      return;
    }

    const trimmedName = patientName.trim() || 'Walk-in Patient';

    setIsGenerating(true);
    try {
      const res = await api.createWalkInToken({
        chamberId: chamber?.id || '',
        doctorId: selectedDoctorId,
        patientName: trimmedName,
        patientPhone: patientPhone.trim() || '9999999999',
        patientAge: Number(patientAge) || 30,
        patientGender,
        patientBloodGroup,
        paymentMethod: 'Cash at Desk',
      });

      if (res.token) {
        setCreatedToken(res.token);
        showToast('Walk-in Token Issued!', `Assigned Token ${res.token.tokenNumber} for Dr. ${activeDoc.name.replace(/^Dr\.?\s*/i, '')}`, 'success');
        await refreshData();
      }
    } catch (err: any) {
      showToast('Issue Failed', err?.message || 'Failed to issue walk-in token', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintThermal = () => {
    window.print();
  };

  const handleCopySlip = () => {
    if (!createdToken || !chamber || !activeDoc) return;
    const slipText = `🏥 *${chamber.name.toUpperCase()}*\n${chamber.fullAddress || chamber.area}\n` +
      `--------------------------------\n` +
      `🎫 *TOKEN: ${createdToken.tokenNumber}*\n` +
      `👨‍⚕️ Doctor: Dr. ${activeDoc.name.replace(/^Dr\.?\s*/i, '')} (${activeDoc.specialty})\n` +
      `👤 Patient: ${createdToken.patientName} (${createdToken.patientAge}y, ${createdToken.patientGender})\n` +
      `⏰ Time: ${new Date(createdToken.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}\n` +
      `💵 Fee Due: ₹${activeDoc.consultationFee || 0} (Cash at Desk)\n` +
      `📱 Live Track: ${window.location.origin}/?track=${createdToken.trackingRef || createdToken.id}\n` +
      `--------------------------------\n` +
      `Please listen for token call announcements.`;

    navigator.clipboard.writeText(slipText).then(() => {
      setCopied(true);
      showToast('Slip Copied', 'Token details copied to clipboard', 'info');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleShareWhatsApp = () => {
    if (!createdToken || !chamber || !activeDoc) return;
    const cleanPhone = (patientPhone || '').replace(/\D/g, '').slice(-10);
    const slipText = encodeURIComponent(
      `🏥 *${chamber.name.toUpperCase()} - OPD TOKEN SLIP*\n\n` +
      `🎫 *Token Number: ${createdToken.tokenNumber}*\n` +
      `👨‍⚕️ Consulting Doctor: Dr. ${activeDoc.name.replace(/^Dr\.?\s*/i, '')} (${activeDoc.specialty})\n` +
      `👤 Patient Name: ${createdToken.patientName}\n` +
      `📍 Chamber: ${chamber.name}, ${chamber.area}\n` +
      `💵 Consultation Fee: ₹${activeDoc.consultationFee || 0} (Pay cash at clinic)\n\n` +
      `📲 *Track Live Queue & Turn Status:*\n` +
      `${window.location.origin}/?track=${createdToken.trackingRef || createdToken.id}\n\n` +
      `Please be present when your token is called!`
    );

    const waUrl = cleanPhone && cleanPhone !== '9999999999'
      ? `https://wa.me/91${cleanPhone}?text=${slipText}`
      : `https://wa.me/?text=${slipText}`;

    window.open(waUrl, '_blank');
  };

  const handleResetForNext = () => {
    setCreatedToken(null);
    setPatientName('');
    setPatientPhone('');
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
        id="walkin-token-modal-overlay"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh]"
          id="walkin-token-card"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-black tracking-tight">Issue Walk-in Slip</h3>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    OPD Counter
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium truncate max-w-[220px]">
                  {chamber?.name || 'Clinic Chamber Reception'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setCreatedToken(null);
                onClose();
              }}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {!createdToken ? (
              <>
                {/* Check if this chamber has any registered doctors */}
                {chamberDoctors.length === 0 ? (
                  <div className="py-8 text-center space-y-3 bg-amber-50/70 border border-amber-200 rounded-2xl p-5">
                    <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-amber-900">
                        No Doctors Registered in {chamber?.name || 'this chamber'}
                      </h4>
                      <p className="text-xs text-amber-700 max-w-xs mx-auto leading-relaxed">
                        Tokens can only be issued for doctors registered specifically under this chamber. Please add a doctor from the Chamber Dashboard first.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      Close & Go to Dashboard
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleGenerateWalkIn} className="space-y-4">
                    {/* Chamber Identity Badge */}
                    <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <div>
                          <p className="text-[11px] font-bold text-slate-900 leading-none">
                            {chamber?.name}
                          </p>
                          <p className="text-[10px] text-slate-500 leading-none mt-1">
                            {chamber?.area || chamber?.city || 'Main Desk'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold bg-blue-100/80 text-blue-800 px-2 py-0.5 rounded-md">
                        {chamberDoctors.length} {chamberDoctors.length === 1 ? 'Doctor' : 'Doctors'}
                      </span>
                    </div>

                    {/* Consulting Doctor Selection - ISOLATED TO THIS CHAMBER */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Stethoscope className="w-3.5 h-3.5 text-blue-600" />
                          <span>Select Consulting Doctor *</span>
                        </label>
                        {activeDoc && (
                          <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                            Next: {nextTokenPreview}
                          </span>
                        )}
                      </div>

                      {chamberDoctors.length === 1 ? (
                        /* Single Doctor View - Auto Selected & Prominently Styled */
                        <div className="p-3.5 bg-blue-50/80 border-2 border-blue-300 rounded-2xl space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                              <span className="text-xs font-black text-slate-900">
                                Dr. {chamberDoctors[0].name.replace(/^Dr\.?\s*/i, '')}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-white px-2 py-0.5 rounded-md border border-blue-200 shadow-2xs">
                              {chamberDoctors[0].specialty}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-blue-200/60">
                            <span>Token Series: <strong className="font-mono text-slate-900">{chamberDoctors[0].tokenPrefix || 'TK'}-001...</strong></span>
                            <span>Fee: <strong className="text-slate-900">₹{chamberDoctors[0].consultationFee || 0}</strong></span>
                          </div>
                        </div>
                      ) : (
                        /* Multi Doctor Dropdown (Strictly restricted to this chamber's doctors) */
                        <select
                          value={selectedDoctorId}
                          onChange={(e) => setSelectedDoctorId(e.target.value)}
                          className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors"
                          id="select-walkin-doctor"
                        >
                          {chamberDoctors.map((d) => (
                            <option key={d.id} value={d.id}>
                              Dr. {d.name.replace(/^Dr\.?\s*/i, '')} — {d.specialty} (Fee: ₹{d.consultationFee}) [Series #{d.tokenPrefix || 'TK'}]
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Patient Full Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span>Patient Full Name *</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors"
                        id="input-walkin-name"
                      />
                    </div>

                    {/* Patient Phone */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          <span>Mobile Number (For WhatsApp Slip)</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-medium">Optional</span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          +91
                        </span>
                        <input
                          type="tel"
                          maxLength={10}
                          value={patientPhone}
                          onChange={(e) => setPatientPhone(e.target.value.replace(/\D/g, ''))}
                          placeholder="98765*****"
                          className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none transition-colors"
                          id="input-walkin-phone"
                        />
                      </div>
                    </div>

                    {/* Age, Gender & Blood Group */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Age *</label>
                        <input
                          type="number"
                          required
                          min={1}
                          max={120}
                          value={patientAge}
                          onChange={(e) => setPatientAge(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Gender *</label>
                        <select
                          value={patientGender}
                          onChange={(e) => setPatientGender(e.target.value as 'male' | 'female' | 'other')}
                          className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Blood</label>
                        <select
                          value={patientBloodGroup}
                          onChange={(e) => setPatientBloodGroup(e.target.value)}
                          className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
                        >
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-950">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span className="font-medium">Direct Walk-in Token • Cash at Desk</span>
                      </div>
                      <strong className="font-mono font-bold text-emerald-800">
                        ₹{activeDoc?.consultationFee || 0}
                      </strong>
                    </div>

                    <button
                      type="submit"
                      disabled={isGenerating || !activeDoc}
                      className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      id="btn-submit-walkin"
                    >
                      {isGenerating ? (
                        <span>Issuing Token...</span>
                      ) : (
                        <>
                          <span>Generate & Issue Token #{nextTokenPreview}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            ) : (
              /* THERMAL PRINTER SLIP PREVIEW (Standard 58mm / 80mm POS Slip Format) */
              <div className="space-y-4">
                {/* Print area container */}
                <div
                  className="p-5 bg-white border-2 border-dashed border-slate-400 rounded-2xl text-slate-900 font-mono text-center space-y-3 shadow-sm max-w-[300px] mx-auto print:max-w-none print:border-none print:p-0 print:m-0"
                  id="printable-thermal-slip"
                >
                  {/* Clinic Header */}
                  <div className="border-b-2 border-dashed border-slate-300 pb-2.5">
                    <h4 className="text-base font-black tracking-tight uppercase text-slate-950">
                      {chamber?.name || 'Clinic Chamber'}
                    </h4>
                    <p className="text-[10px] uppercase font-bold text-slate-700">
                      {chamber?.fullAddress || chamber?.area || 'OPD Reception Counter'}
                    </p>
                    <p className="text-[9px] text-slate-500 mt-0.5">
                      Helpline: +91 {chamber?.contactPhone || '9609685257'}
                    </p>
                  </div>

                  {/* Token Number Highlight */}
                  <div className="py-2 bg-slate-50/80 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 block font-bold">
                      TOKEN NUMBER
                    </span>
                    <div className="text-4xl sm:text-5xl font-black tracking-tighter text-slate-950 my-1 font-mono">
                      {createdToken.tokenNumber}
                    </div>
                    <span className="text-xs font-black text-blue-900 block">
                      Dr. {activeDoc?.name ? activeDoc.name.replace(/^Dr\.?\s*/i, '') : 'Consultant'}
                    </span>
                    <span className="text-[10px] text-slate-600 block uppercase font-medium">
                      {activeDoc?.specialty}
                    </span>
                  </div>

                  {/* Patient & Financial Details */}
                  <div className="border-t-2 border-b-2 border-dashed border-slate-300 py-2.5 text-[11px] text-left space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Patient:</span>
                      <strong className="text-slate-900 uppercase font-black">{createdToken.patientName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Age / Gender:</span>
                      <span className="font-bold">{createdToken.patientAge} Yrs / {createdToken.patientGender}</span>
                    </div>
                    {patientPhone && patientPhone !== '9999999999' && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mobile:</span>
                        <span className="font-mono">+91 {patientPhone}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Booking Type:</span>
                      <strong className="uppercase text-emerald-800 font-black">Walk-in Slip</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-dotted border-slate-200">
                      <span className="text-slate-500 font-bold">Consultation Fee:</span>
                      <strong className="text-slate-950 text-xs font-black">₹{activeDoc?.consultationFee || 0}</strong>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500">
                      <span>Date & Time:</span>
                      <span>
                        {new Date(createdToken.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}{' '}
                        {new Date(createdToken.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  {/* QR Code for live queue turn tracking */}
                  {qrCodeDataUrl && (
                    <div className="pt-1 flex flex-col items-center">
                      <img src={qrCodeDataUrl} alt="Token QR" className="w-24 h-24 rounded-lg border border-slate-200 p-1" />
                      <span className="text-[8px] text-slate-500 mt-1 uppercase font-bold tracking-wider">
                        Scan for Live Queue Turn
                      </span>
                    </div>
                  )}

                  <p className="text-[9px] text-slate-500 italic pt-1 leading-tight">
                    Please listen for your token announcement on the OPD audio speaker and display.
                  </p>
                </div>

                {/* Slip Actions */}
                <div className="space-y-2 pt-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handlePrintThermal}
                      className="py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                      id="btn-print-thermal-slip"
                    >
                      <Printer className="w-4 h-4 text-blue-400" />
                      <span>Print Slip (POS)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareWhatsApp}
                      className="py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20"
                      id="btn-whatsapp-slip"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>WhatsApp Slip</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopySlip}
                      className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Slip Copied!' : 'Copy Summary'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetForNext}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      id="btn-next-walkin"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>+ Next Walk-in Token</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
