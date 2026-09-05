import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Clock,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Receipt,
  Lock,
  ExternalLink,
  RefreshCw,
  Zap
} from 'lucide-react';
import type { Doctor, Chamber, Token, PaymentOrder, DoctorSession } from '../../types/index';
import { api } from '../../utils/api';
import { useApp } from '../../context/AppContext';
import { db, doc, setDoc } from '../../lib/firebase';

interface Props {
  doctor: Doctor | null;
  chamber?: Chamber | null;
  session?: DoctorSession | null;
  onClose: () => void;
  onBookingSuccess: (token: Token, doctor: Doctor, chamber: Chamber) => void;
}

export const TokenReservationModal: React.FC<Props> = ({ doctor, chamber, session, onClose, onBookingSuccess }) => {
  const { currentUser, showToast, refreshData, tokens } = useApp();

  // Step 1: Patient details, Step 2: Pay ₹20 Confirmation
  const [step, setStep] = useState<'details' | 'payment'>('details');
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields - strictly sanitize numbers only for phone
  const [patientName, setPatientName] = useState(currentUser?.name || '');
  const [patientPhone, setPatientPhone] = useState(currentUser?.phone ? currentUser.phone.replace(/\D/g, '').slice(-10) : '');
  const [patientAge, setPatientAge] = useState<number>(28);
  const [patientGender, setPatientGender] = useState<'male' | 'female' | 'other'>('male');
  const [patientBloodGroup, setPatientBloodGroup] = useState<string>('O+');
  const [relation, setRelation] = useState<'self' | 'spouse' | 'child' | 'parent' | 'other'>('self');

  // Sync current user to form when they log in
  useEffect(() => {
    if (currentUser) {
      if (!patientName && currentUser.name) setPatientName(currentUser.name);
      if (!patientPhone && currentUser.phone) {
        const cleanP = currentUser.phone.replace(/\D/g, '').slice(-10);
        if (cleanP) setPatientPhone(cleanP);
      }
    }
  }, [currentUser]);

  // Completed ref to prevent duplicate booking callbacks / modal loops
  const isCompletedRef = useRef(false);

  // Reserved Token & Payment Order Data
  const [reservedToken, setReservedToken] = useState<Token | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<PaymentOrder | null>(null);
  const [reservationExpiresAt, setReservationExpiresAt] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(180);
  const [isReserving, setIsReserving] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Gateway Config loaded purely from server API
  const [cashfreeAppId, setCashfreeAppId] = useState<string>('');
  const [isTestMode, setIsTestMode] = useState<boolean>(true);
  const [hasConfiguredGateway, setHasConfiguredGateway] = useState<boolean>(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Cashfree Order State
  const [cashfreeOrder, setCashfreeOrder] = useState<{
    orderId: string;
    paymentSessionId: string;
    paymentLink: string;
    isReady: boolean;
  } | null>(null);

  // Load gateway public configuration from server
  useEffect(() => {
    api.getPaymentConfig()
      .then((cfg: any) => {
        if (cfg?.cashfreeAppId) setCashfreeAppId(cfg.cashfreeAppId);
        setIsTestMode(Boolean(cfg?.isTestMode));
        setHasConfiguredGateway(Boolean(cfg?.hasConfiguredGateway));
      })
      .catch((err) => {
        console.warn('Failed to load payment config:', err);
      });
  }, []);

  // Pre-generate Cashfree Order when token is reserved & in payment step
  useEffect(() => {
    if (step === 'payment' && reservedToken && !cashfreeOrder) {
      api.createCashfreeOrder(reservedToken.id)
        .then((res) => {
          const pLink = res.paymentLink || (res.paymentSessionId
            ? (res.isTestMode
                ? `https://payments-test.cashfree.com/order/#${res.paymentSessionId}`
                : `https://payments.cashfree.com/order/#${res.paymentSessionId}`)
            : '');
          setCashfreeOrder({
            orderId: res.orderId,
            paymentSessionId: res.paymentSessionId,
            paymentLink: pLink,
            isReady: true,
          });
          setPaymentError(null);
        })
        .catch((err: any) => {
          console.warn('[Cashfree] Order initialization notice:', err);
          setPaymentError(err?.message || 'Payment order initialization failed.');
        });
    }
  }, [step, reservedToken, cashfreeOrder]);

  // Automated Real-time Cashfree Verification & Sync (Polling + Window Focus + Tab Return)
  useEffect(() => {
    if (step !== 'payment' || !reservedToken || !cashfreeOrder?.orderId || isCompletedRef.current) return;

    let isSubscribed = true;

    const checkPaymentStatus = async () => {
      if (!isSubscribed || isCompletedRef.current) return;
      try {
        const verifyRes = await api.verifyCashfreePayment({
          tokenId: reservedToken.id,
          orderId: cashfreeOrder.orderId,
        });

        if (
          verifyRes.success &&
          verifyRes.token &&
          (verifyRes.token.bookingFeePaid ||
            ['waiting', 'next-in-line', 'in-consultation', 'completed', 'confirmed'].includes(verifyRes.token.status))
        ) {
          if (!isSubscribed || isCompletedRef.current) return;
          isCompletedRef.current = true;
          isSubscribed = false;
          showToast('Payment Verified!', `Token ${verifyRes.token.tokenNumber} confirmed in queue!`, 'success');
          await refreshData();
          onClose();
          onBookingSuccess(verifyRes.token, verifyRes.doctor || doctor, verifyRes.chamber || chamber || undefined);
        }
      } catch {
        // Silent background check
      }
    };

    // Fast active polling (every 2000ms for reaction upon gateway payment)
    const pollInterval = setInterval(checkPaymentStatus, 2000);

    // Instant check when patient switches back from payment app / Cashfree tab
    const handleVisibilityOrFocus = () => {
      if ((document.visibilityState === 'visible' || document.hasFocus()) && !isCompletedRef.current) {
        checkPaymentStatus();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isSubscribed = false;
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [step, reservedToken, cashfreeOrder?.orderId, doctor, chamber, refreshData, onClose, onBookingSuccess, showToast]);

  // Real-time Context State Listener: If Webhook or SSE confirms the token, auto-close modal & show pass
  useEffect(() => {
    if (step !== 'payment' || !reservedToken || isCompletedRef.current) return;
    const currentInContext = tokens.find((t) => t.id === reservedToken.id);
    if (
      currentInContext &&
      currentInContext.bookingFeePaid &&
      ['waiting', 'next-in-line', 'in-consultation', 'completed', 'confirmed'].includes(currentInContext.status)
    ) {
      isCompletedRef.current = true;
      showToast('Payment Confirmed!', `Token ${currentInContext.tokenNumber} is guaranteed in chamber queue!`, 'success');
      onClose();
      if (doctor) {
        onBookingSuccess(currentInContext, doctor, chamber || undefined);
      }
    }
  }, [tokens, reservedToken, step, doctor, chamber, onClose, onBookingSuccess, showToast]);

  // 3-minute Countdown Timer
  useEffect(() => {
    if (!reservationExpiresAt) return;

    const interval = setInterval(() => {
      const remainingMs = new Date(reservationExpiresAt).getTime() - Date.now();
      const secs = Math.max(0, Math.floor(remainingMs / 1000));
      setSecondsRemaining(secs);

      if (secs <= 0) {
        clearInterval(interval);
        showToast('Reservation Expired', 'Your 3-minute token hold has expired. Please reserve again.', 'warning');
        setReservedToken(null);
        setReservationExpiresAt(null);
        setStep('details');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [reservationExpiresAt, showToast]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Step 1: Submit Details & Reserve Token (Atomic lock on server)
  const handleReserveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPaymentError(null);
    
    const cleanName = patientName.trim();
    const cleanPhone = patientPhone.replace(/\D/g, '').slice(-10);

    if (!cleanName) {
      setFormError('Please enter the patient full name.');
      showToast('Name Required', 'Please enter patient full name.', 'warning');
      return;
    }

    if (!cleanPhone || cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      showToast('Valid Phone Required', 'Please enter a valid 10-digit mobile number.', 'warning');
      return;
    }

    if (!doctor) return;

    setIsReserving(true);
    try {
      // If user isn't logged in, register or create patient session automatically
      let currentPatientId = currentUser?.id;
      if (!currentPatientId) {
        try {
          const authRes = await api.register({
            name: cleanName,
            phone: cleanPhone,
            password: `token_${cleanPhone.slice(-4)}`,
            role: 'patient',
          });
          if (authRes?.success && authRes?.user) {
            currentPatientId = authRes.user.id;
          }
        } catch {
          currentPatientId = `guest_${cleanPhone}`;
        }
      }

      const res = await api.reserveToken({
        doctorId: doctor.id,
        sessionId: session?.id,
        patientUserId: currentPatientId,
        patientName: cleanName,
        patientAge: Number(patientAge) || 28,
        patientGender,
        patientPhone: cleanPhone,
        patientBloodGroup,
        relationToAccountHolder: relation,
      });

      setReservedToken(res.token);
      setPaymentOrder(res.paymentOrder || null);
      setReservationExpiresAt(res.reservationExpiresAt);

      setStep('payment');
      showToast('Token Held', `Reserved Token ${res.token.tokenNumber}. Complete ₹20 payment within 3 minutes.`, 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reserve token';
      setFormError(msg);
      showToast('Booking Failed', msg, 'error');
    } finally {
      setIsReserving(false);
    }
  };

  // Launch Real Cashfree PG Checkout SDK v3
  const handleOpenCashfree = async () => {
    if (!reservedToken || !doctor) return;

    setIsProcessingPayment(true);
    setPaymentError(null);

    try {
      let currentOrder = cashfreeOrder;
      if (!currentOrder) {
        const cfRes = await api.createCashfreeOrder(reservedToken.id);
        const pLink = cfRes.paymentLink || (cfRes.paymentSessionId
          ? (cfRes.isTestMode
              ? `https://payments-test.cashfree.com/order/#${cfRes.paymentSessionId}`
              : `https://payments.cashfree.com/order/#${cfRes.paymentSessionId}`)
          : '');
        currentOrder = {
          orderId: cfRes.orderId,
          paymentSessionId: cfRes.paymentSessionId,
          paymentLink: pLink,
          isReady: true,
        };
        setCashfreeOrder(currentOrder);
      }

      if (currentOrder.paymentSessionId) {
        const CashfreeWindow = (window as any).Cashfree;
        const isSandbox = isTestMode;

        if (typeof CashfreeWindow === 'function') {
          try {
            const cashfree = CashfreeWindow({
              mode: isSandbox ? 'sandbox' : 'production',
            });
            cashfree.checkout({
              paymentSessionId: currentOrder.paymentSessionId,
              redirectTarget: '_modal',
            });
          } catch {
            if (currentOrder.paymentLink) {
              window.open(currentOrder.paymentLink, '_blank', 'noopener,noreferrer');
            }
          }
        } else if (currentOrder.paymentLink) {
          window.open(currentOrder.paymentLink, '_blank', 'noopener,noreferrer');
        }

        showToast('Cashfree Checkout Opened', 'Complete ₹20 payment via UPI, Card, or NetBanking.', 'info');
      } else {
        throw new Error('Cashfree payment session could not be created. Please verify server gateway configuration.');
      }
    } catch (err: any) {
      const msg = err?.message || 'Payment gateway initialization failed';
      setPaymentError(msg);
      showToast('Gateway Notice', msg, 'error');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Direct Status Check Button Action
  const checkCashfreeStatusDirect = async () => {
    if (!reservedToken || !cashfreeOrder?.orderId || isCompletedRef.current) return;
    setIsProcessingPayment(true);
    try {
      const verifyRes = await api.verifyCashfreePayment({
        tokenId: reservedToken.id,
        orderId: cashfreeOrder.orderId,
      });

      if (
        verifyRes.success &&
        verifyRes.token &&
        !isCompletedRef.current &&
        (verifyRes.token.bookingFeePaid ||
          ['waiting', 'next-in-line', 'in-consultation', 'completed', 'confirmed'].includes(verifyRes.token.status))
      ) {
        isCompletedRef.current = true;
        // Save token to Firestore for durable persistence
        try {
          await setDoc(doc(db, 'tokens', verifyRes.token.id), {
            ...verifyRes.token,
            updatedAt: new Date().toISOString(),
          });
        } catch (dbErr) {
          console.warn('Firestore token save notice:', dbErr);
        }

        showToast('Payment Verified!', `Token ${verifyRes.token.tokenNumber} guaranteed in queue!`, 'success');
        await refreshData();
        onClose();
        onBookingSuccess(verifyRes.token, verifyRes.doctor || doctor, verifyRes.chamber || chamber || undefined);
      } else {
        showToast('Checking Payment', 'Payment not yet confirmed by gateway. Please complete payment or allow 3-5 seconds.', 'info');
      }
    } catch (err: any) {
      showToast('Verification Notice', err?.message || 'Payment status could not be verified yet.', 'warning');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  if (!doctor) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" id="token-reservation-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[94vh] flex flex-col"
          id="token-reservation-card"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden border border-white/20">
                {doctor.photoUrl ? (
                  <img
                    src={doctor.photoUrl}
                    alt={doctor.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  doctor.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 bg-blue-600/30 text-blue-300 text-[10px] font-bold uppercase rounded border border-blue-500/30">
                    {step === 'details' ? 'Step 1 of 2: Patient Info' : 'Step 2 of 2: Cashfree PG Checkout'}
                  </span>
                  {doctor.roomNumber && (
                    <span className="text-[10px] font-bold text-indigo-300 bg-indigo-900/50 px-1.5 py-0.5 rounded border border-indigo-500/30">
                      Rm #{doctor.roomNumber}
                    </span>
                  )}
                  <span className="text-[10px] font-extrabold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-400/30">
                    {doctor.experienceYears || 10}+ Yrs Exp
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black mt-1 truncate">Dr. {doctor.name.replace(/^Dr\.?\s*/i, '')}</h3>
                <p className="text-xs text-blue-200 font-medium truncate">{doctor.specialty} • {doctor.qualification}</p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{chamber?.name || 'Clinic Chamber'}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
              id="btn-close-reservation-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
            {step === 'details' ? (
              <form onSubmit={handleReserveToken} className="space-y-4">
                {/* Form Error Banner */}
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 animate-in fade-in">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div className="flex-1 font-semibold leading-relaxed">{formError}</div>
                  </div>
                )}

                {/* Patient Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => {
                      setPatientName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. Sourav Mondal"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                    id="input-patient-name"
                  />
                </div>

                {/* Mobile Phone */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Mobile Number (WhatsApp) *</label>
                    <span className="text-[11px] text-slate-400 font-medium">10 Digits</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={patientPhone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                        setPatientPhone(digits);
                        if (formError) setFormError(null);
                      }}
                      placeholder="9876543210"
                      className={`w-full pl-12 pr-4 py-2.5 bg-slate-50 border rounded-xl text-sm font-medium font-mono focus:bg-white focus:outline-none transition-colors ${
                        patientPhone.length > 0 && patientPhone.length < 10
                          ? 'border-amber-300 focus:border-amber-500'
                          : patientPhone.length === 10
                          ? 'border-emerald-300 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-blue-500'
                      }`}
                      id="input-patient-phone"
                    />
                  </div>
                  {patientPhone.length > 0 && patientPhone.length < 10 && (
                    <p className="text-[11px] text-amber-600 mt-1 font-medium">
                      Please enter all 10 digits ({10 - patientPhone.length} more needed)
                    </p>
                  )}
                </div>

                {/* Age & Gender Grid */}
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
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium font-mono focus:bg-white focus:border-blue-500 focus:outline-none"
                      id="input-patient-age"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Gender *</label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value as 'male' | 'female' | 'other')}
                      className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-blue-500 focus:outline-none"
                      id="select-patient-gender"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Relation Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Booking For</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['self', 'spouse', 'child', 'parent'] as const).map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => setRelation(rel)}
                        className={`py-2 px-1 text-xs font-bold capitalize rounded-xl border transition-all cursor-pointer ${
                          relation === rel
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {rel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* EXACT TWO-LINE FEE BREAKDOWN */}
                <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-blue-700" />
                      Fee Transparency
                    </h4>
                    <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                      Guaranteed Queue Slot
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold pt-1">
                    <span className="text-slate-700">Online Token Fee (pay now):</span>
                    <span className="text-emerald-700 font-mono text-sm">₹20.00</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold border-t border-blue-200/60 pt-1.5">
                    <span className="text-slate-700">Doctor Consultation Fee (pay at chamber desk):</span>
                    <span className="text-slate-900 font-mono text-sm">₹{doctor.consultationFee} (Cash)</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isReserving}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm sm:text-base rounded-2xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  id="btn-reserve-token-submit"
                >
                  {isReserving ? (
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Reserving Token Slot...</span>
                    </div>
                  ) : (
                    <>
                      <span>Proceed to Reserve & Pay ₹20</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Step 2: 3-Minute Reservation Hold & ₹20 Real Cashfree Payment */
              <div className="space-y-5">
                {/* 3-Minute Countdown Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-500/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-amber-600 animate-spin" />
                    <div>
                      <span className="text-xs font-bold text-amber-900 block">Token Held Temporarily</span>
                      <span className="text-[11px] text-amber-700">Complete ₹20 payment to guarantee slot</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xl sm:text-2xl font-black font-mono text-amber-700">
                      {formatTimer(secondsRemaining)}
                    </span>
                  </div>
                </div>

                {/* Reserved Token Number Callout */}
                {reservedToken && (
                  <div className="p-4 rounded-2xl bg-slate-900 text-white text-center shadow-md">
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-widest block">
                      Your Reserved Token Slot
                    </span>
                    <div className="text-4xl font-black font-mono text-emerald-400 tracking-tight my-1">
                      #{reservedToken.tokenNumber}
                    </div>
                    <p className="text-xs text-slate-300">
                      For {patientName} • Dr. {doctor.name.replace(/^Dr\.?\s*/i, '')}
                    </p>
                  </div>
                )}

                {/* Booking Summary Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5 text-xs">
                  <div className="font-bold text-slate-900 pb-1.5 border-b border-slate-200 flex items-center justify-between">
                    <span>Appointment Details</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {session?.name ? `${session.name} Shift` : 'OPD Session'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Doctor</span>
                      <span className="font-semibold text-slate-800">Dr. {doctor.name.replace(/^Dr\.?\s*/i, '')}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Chamber</span>
                      <span className="font-semibold text-slate-800 truncate block">{chamber?.name || 'Clinic Chamber'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Patient</span>
                      <span className="font-semibold text-slate-800">{patientName} ({patientAge}y, {patientGender})</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Contact</span>
                      <span className="font-semibold text-slate-800 font-mono">+91 {patientPhone}</span>
                    </div>
                  </div>
                </div>

                {/* Two-Line Transparent Fee Breakdown */}
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-700">
                    <span>TokenNow Booking Fee (Pay Online):</span>
                    <span className="font-mono text-emerald-700 text-sm">₹20.00</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-slate-700 border-t border-blue-200/60 pt-2">
                    <span>Doctor Consultation Fee (Pay at Chamber):</span>
                    <span className="font-mono text-slate-900 text-sm">₹{doctor.consultationFee}.00 (Cash)</span>
                  </div>
                  <div className="flex items-center justify-between font-black text-slate-900 border-t border-blue-200 pt-2 text-sm">
                    <span>Amount Due Now:</span>
                    <span className="font-mono text-blue-700 text-base">₹20.00</span>
                  </div>
                </div>

                {/* Gateway Error Warning if credentials missing */}
                {paymentError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-red-800">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      Payment Gateway Notice
                    </div>
                    <p className="leading-relaxed">{paymentError}</p>
                    {!hasConfiguredGateway && (
                      <p className="text-[11px] text-red-600 font-medium">
                        Please configure <code className="bg-red-100 px-1 py-0.5 rounded font-mono">CASHFREE_CLIENT_ID</code> and <code className="bg-red-100 px-1 py-0.5 rounded font-mono">CASHFREE_CLIENT_SECRET</code> in the server environment variables.
                      </p>
                    )}
                  </div>
                )}

                {/* Cashfree PG Single Prominent Action Section */}
                <div className="space-y-3">
                  {/* The Single Prominent Pay Button */}
                  <button
                    type="button"
                    onClick={handleOpenCashfree}
                    disabled={isProcessingPayment || secondsRemaining <= 0}
                    className="w-full py-4 text-white font-black text-base rounded-2xl transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-50 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-xl shadow-indigo-500/25 active:scale-[0.99]"
                    id="btn-open-cashfree-checkout"
                  >
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      <span>{isProcessingPayment ? 'Connecting Gateway...' : 'Pay ₹20 & Book Token'}</span>
                    </div>
                    <span className="text-[11px] font-normal text-indigo-100">
                      Secure payment via Cashfree
                    </span>
                  </button>

                  {/* Clear Fee Policy Note */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-600 leading-relaxed space-y-1">
                    <p className="font-bold text-slate-800 uppercase tracking-wide text-[10px]">
                      Important Notice
                    </p>
                    <p>
                      You are paying <strong>₹20</strong> to reserve your TokenNow token. Doctor consultation charges are separate and must be paid directly at the chamber desk.
                    </p>
                  </div>

                  {/* Direct Gateway Link & Manual Status Verification Controls */}
                  {cashfreeOrder?.paymentLink && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                          </span>
                          Live Auto-Verification Active
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 font-bold bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          {cashfreeOrder.orderId}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <a
                          href={cashfreeOrder.paymentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-3 bg-white hover:bg-slate-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 flex items-center justify-center gap-2 transition-colors shadow-xs"
                          id="link-open-cashfree-direct"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open in New Tab</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => checkCashfreeStatusDirect()}
                          disabled={isProcessingPayment}
                          className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          id="btn-check-cashfree-status"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isProcessingPayment ? 'animate-spin' : ''}`} />
                          <span>I Have Paid (Verify)</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Security Badges & Late-Arrival Policy */}
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      256-bit SSL Encrypted
                    </span>
                    <span>•</span>
                    <span>RBI Compliant PG</span>
                    <span>•</span>
                    <span>Instant Queue Confirmation</span>
                  </div>

                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-tight text-center">
                    <strong>Clinic Policy:</strong> Please arrive at the chamber at least 10 minutes before your estimated turn. Tokens may be skipped if you are not present when called.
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
