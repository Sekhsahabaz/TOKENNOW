import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import { Printer, X, User, Phone, CheckCircle2, Stethoscope, ArrowRight, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import type { Doctor, Chamber, Token } from '../../types/index';

interface Props {
  isOpen: boolean;
  chamber: Chamber | null;
  doctors: Doctor[];
  onClose: () => void;
}

export const WalkInTokenModal: React.FC<Props> = ({ isOpen, chamber: propChamber, doctors: propDoctors, onClose }) => {
  const { chambers: allChambers, doctors: allDoctors, refreshData, showToast } = useApp();

  const chamber = propChamber || allChambers[0] || null;
  const availableDoctors = propDoctors && propDoctors.length > 0 
    ? propDoctors 
    : (chamber ? allDoctors.filter(d => d.chamberId === chamber.id) : allDoctors);
  const doctorList = availableDoctors.length > 0 ? availableDoctors : allDoctors;

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctorList[0]?.id || '');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState(30);
  const [patientGender, setPatientGender] = useState<'male' | 'female' | 'other'>('male');
  const [patientBloodGroup, setPatientBloodGroup] = useState('O+');

  const [createdToken, setCreatedToken] = useState<Token | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Sync selected doctor when doctorList loads
  useEffect(() => {
    if ((!selectedDoctorId || !doctorList.some(d => d.id === selectedDoctorId)) && doctorList.length > 0) {
      setSelectedDoctorId(doctorList[0].id);
    }
  }, [doctorList, selectedDoctorId]);

  // Generate QR for thermal print slip
  useEffect(() => {
    if (createdToken) {
      QRCode.toDataURL(
        JSON.stringify({
          tokenId: createdToken.id,
          tokenNumber: createdToken.tokenNumber,
          chamber: chamber?.name || 'OPD Chamber',
          patient: createdToken.patientName,
          verified: 'Walk-in Slip',
        }),
        { width: 160, margin: 1 }
      )
        .then((url) => setQrCodeDataUrl(url))
        .catch((err) => console.error(err));
    }
  }, [createdToken, chamber]);

  if (!isOpen) return null;

  const handleGenerateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId) {
      showToast('Validation Error', 'Please select a consulting doctor', 'warning');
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
      });

      if (res.token) {
        setCreatedToken(res.token);
        showToast('Walk-in Token Issued!', `Assigned Token ${res.token.tokenNumber}`, 'success');
        await refreshData();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to issue walk-in token', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintThermal = () => {
    window.print();
  };

  const activeDoc = doctorList.find((d) => d.id === (createdToken?.doctorId || selectedDoctorId));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="walkin-token-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="walkin-token-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black">Walk-in Token Desk</h3>
                <p className="text-xs text-slate-400">{chamber.name} Reception</p>
              </div>
            </div>
            <button
              onClick={() => {
                setCreatedToken(null);
                onClose();
              }}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4">
            {!createdToken ? (
              <form onSubmit={handleGenerateWalkIn} className="space-y-4">
                {/* Doctor Selector */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Select Consulting Doctor *</label>
                    {activeDoc && (
                      <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                        Next: {activeDoc.tokenPrefix || 'AS'}-{String((activeDoc.tokensIssuedToday || 0) + 1).padStart(3, '0')}
                      </span>
                    )}
                  </div>
                  <select
                    value={selectedDoctorId}
                    onChange={(e) => setSelectedDoctorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="select-walkin-doctor"
                  >
                    {doctorList.map((d) => (
                      <option key={d.id} value={d.id}>
                        Dr. {d.name.replace(/^Dr\.?\s*/i, '')} ({d.specialty}) • Token Series #{d.tokenPrefix}-001...
                      </option>
                    ))}
                  </select>
                </div>

                {/* Patient Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Ramesh Ghosh"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="input-walkin-name"
                  />
                </div>

                {/* Patient Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Phone (Optional for Walk-ins)</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9434012345 (Optional)"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Age & Gender */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Age *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={120}
                      value={patientAge}
                      onChange={(e) => setPatientAge(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:bg-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Gender *</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value as 'male' | 'female' | 'other')}
                      className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-[11px] text-blue-900 leading-tight">
                  Walk-in tokens are automatically assigned the next sequential number and marked verified with ₹0 online booking fee.
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  id="btn-submit-walkin"
                >
                  {isGenerating ? (
                    <span>Issuing Token...</span>
                  ) : (
                    <>
                      <span>Generate & Issue Walk-in Token</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* THERMAL PRINTER SLIP PREVIEW (58mm / 80mm format) */
              <div className="space-y-4">
                <div
                  className="p-5 bg-white border-2 border-dashed border-slate-400 rounded-2xl text-slate-900 font-mono text-center space-y-3 shadow-inner max-w-[280px] mx-auto print:max-w-none print:border-none print:p-0"
                  id="printable-thermal-slip"
                >
                  <div className="border-b border-dashed border-slate-300 pb-2">
                    <h4 className="text-sm font-black tracking-tight uppercase">TokenNow OPD</h4>
                    <p className="text-[10px] uppercase font-bold text-slate-700">{chamber?.name || 'Clinic Chamber'}</p>
                    <p className="text-[9px] text-slate-500">{chamber?.fullAddress || chamber?.area || 'Reception Desk'}</p>
                    <p className="text-[9px] text-slate-500">Ph: +91 {chamber?.contactPhone || '9434000000'}</p>
                  </div>

                  <div className="py-2">
                    <span className="text-[10px] uppercase tracking-widest text-slate-500 block font-bold">
                      TOKEN NUMBER
                    </span>
                    <div className="text-4xl font-black tracking-tighter text-slate-950 my-1">
                      {createdToken.tokenNumber}
                    </div>
                    <span className="text-[11px] font-bold block">
                      Dr. {activeDoc?.name ? activeDoc.name.replace(/^Dr\.?\s*/i, '') : 'Doctor'}
                    </span>
                    <span className="text-[10px] text-slate-600 block">{activeDoc?.specialty}</span>
                  </div>

                  <div className="border-t border-b border-dashed border-slate-300 py-2 text-[11px] text-left space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Patient:</span>
                      <strong className="text-slate-900">{createdToken.patientName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Age / Gender:</span>
                      <span>{createdToken.patientAge}y, {createdToken.patientGender}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Type:</span>
                      <strong className="uppercase">Walk-in Slip</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fee Due (Cash):</span>
                      <strong className="text-slate-900">₹{activeDoc?.consultationFee || 0}</strong>
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-400">
                      <span>Time:</span>
                      <span>{new Date(createdToken.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>

                  {qrCodeDataUrl && (
                    <div className="pt-2 flex flex-col items-center">
                      <img src={qrCodeDataUrl} alt="Token Slip QR" className="w-24 h-24" />
                      <span className="text-[8px] text-slate-400 mt-1 uppercase">Scan to Verify</span>
                    </div>
                  )}

                  <p className="text-[9px] text-slate-500 italic pt-1">
                    Please listen for audio token announcements.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handlePrintThermal}
                    className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    id="btn-print-thermal-slip"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Thermal Slip (POS)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCreatedToken(null);
                      setPatientName('');
                    }}
                    className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
                  >
                    + Next Token
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
