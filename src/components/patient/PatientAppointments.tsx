import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Activity,
  Clock,
  MapPin,
  Stethoscope,
  QrCode,
  ArrowRight,
  Share2,
  CheckCircle2,
  AlertCircle,
  BellRing,
  Bell,
  Settings,
  Star,
  ThumbsUp,
  CreditCard,
  Download,
  IndianRupee,
  Receipt,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { pushNotifications } from '../../utils/pushNotifications';
import { LeaveFeedbackModal } from '../modals/LeaveFeedbackModal';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import type { Token, PlatformTransaction, PaymentOrder } from '../../types/index';

interface Props {
  onTrackToken: (token: Token) => void;
  onViewPass: (token: Token) => void;
}

export const PatientAppointments: React.FC<Props> = ({ onTrackToken, onViewPass }) => {
  const { userTokens, currentUser, setCurrentView, openNotificationModal } = useApp();
  const [filterTab, setFilterTab] = useState<'active' | 'completed' | 'receipts' | 'all'>('active');
  const [reviewToken, setReviewToken] = useState<Token | null>(null);
  const [transactions, setTransactions] = useState<PlatformTransaction[]>([]);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (filterTab === 'receipts' && (currentUser?.id || currentUser?.phone)) {
      setLoadingHistory(true);
      api.getMyPaymentHistory({ userId: currentUser.id, phone: currentUser.phone })
        .then(res => {
          setTransactions(res.transactions || []);
          setPaymentOrders(res.orders || []);
        })
        .catch(err => console.error('Failed to load payment history:', err))
        .finally(() => setLoadingHistory(false));
    }
  }, [filterTab, currentUser]);

  const filteredTokens = userTokens.filter((t) => {
    if (filterTab === 'active') {
      return ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status);
    }
    if (filterTab === 'completed') {
      return ['completed', 'skipped'].includes(t.status);
    }
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-20" id="patient-appointments-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            My OPD Tokens & Payment Receipts
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track live turn in real-time or view your digital passes, fee receipts and share feedback
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center p-1 bg-slate-100 rounded-2xl shrink-0 flex-wrap gap-1">
          <button
            onClick={() => setFilterTab('active')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'active' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active ({userTokens.filter((t) => ['reserved', 'confirmed', 'waiting', 'next-in-line', 'in-consultation'].includes(t.status)).length})
          </button>
          <button
            onClick={() => setFilterTab('completed')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'completed' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Past ({userTokens.filter((t) => ['completed', 'skipped'].includes(t.status)).length})
          </button>
          <button
            onClick={() => setFilterTab('receipts')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterTab === 'receipts' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Receipts</span>
          </button>
          <button
            onClick={() => setFilterTab('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterTab === 'all' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({userTokens.length})
          </button>
        </div>
      </div>

      {filterTab === 'receipts' ? (
        /* Payment Receipts View */
        <div className="space-y-4">
          <div className="p-5 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-3xl shadow-lg flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-300" />
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200">Official Financial Record</span>
              </div>
              <h3 className="text-lg font-black">TokenNow Online Platform Fee Invoices</h3>
              <p className="text-xs text-blue-100">Direct instant verification receipts for ₹20 booking convenience fee</p>
            </div>
            <div className="text-right hidden sm:block">
              <span className="text-2xl font-black font-mono">₹{transactions.length * 20}</span>
              <span className="text-[11px] text-blue-200 block">Total Online Paid</span>
            </div>
          </div>

          {loadingHistory ? (
            <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-sm">
              Loading payment receipts...
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <FileText className="w-10 h-10 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">No payment receipts found yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Once you book a token online with the ₹20 booking fee, official payment receipts with gateway transaction IDs will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map(txn => (
                <div key={txn.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-sm border border-emerald-200">
                        ₹{txn.grossAmountInr}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">Token {txn.tokenNumber}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {txn.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">Patient: {txn.patientName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {new Date(txn.createdAt).toLocaleDateString()} {new Date(txn.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-[10px] text-slate-400 block font-mono">Method: {txn.paymentMethod.toUpperCase()}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-slate-50 p-3 rounded-2xl">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Gateway Payment ID</span>
                      <span className="font-mono font-bold text-slate-800 truncate block">{txn.gatewayPaymentId}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Gateway Order ID</span>
                      <span className="font-mono text-slate-700 truncate block">{txn.gatewayOrderId}</span>
                    </div>
                    <div className="sm:text-right">
                      <span className="text-slate-400 block text-[10px]">Ledger Reference</span>
                      <span className="font-mono text-slate-700">{txn.id}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : filteredTokens.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <CalendarCheck className="w-8 h-8" />
          </div>
          <div className="max-w-sm mx-auto">
            <h3 className="text-base font-bold text-slate-900">No {filterTab} tokens found</h3>
            <p className="text-xs text-slate-500 mt-1">
              When you reserve a doctor token with the ₹20 online booking fee, it will appear right here with live queue tracking.
            </p>
          </div>
          <button
            onClick={() => setCurrentView('explore')}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Explore Doctors in Purulia</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTokens.map((token) => {
            const isLive = ['waiting', 'next-in-line', 'in-consultation'].includes(token.status);
            const isNext = token.status === 'next-in-line';
            const isInRoom = token.status === 'in-consultation';
            const isCompleted = token.status === 'completed';

            return (
              <div
                key={token.id}
                className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="px-3.5 py-2 bg-slate-950 text-emerald-400 font-mono font-black text-2xl rounded-2xl border border-slate-800 shadow-inner">
                      {token.tokenNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {token.patientName} ({token.patientAge}y, {token.patientGender})
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded capitalize">
                          {token.relationToAccountHolder || 'Self'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span className="text-xs font-extrabold text-slate-800">
                          Dr. {token.doctor?.name ? token.doctor.name.replace(/^Dr\.?\s*/i, '') : 'Doctor'}
                        </span>
                        {token.doctor?.specialty && (
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                            {token.doctor.specialty}
                          </span>
                        )}
                        {token.doctor?.experienceYears && (
                          <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            {token.doctor.experienceYears}+ Yrs Exp
                          </span>
                        )}
                      </div>
                      {token.doctor?.qualification && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {token.doctor.qualification}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {isCompleted && (
                      <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                      </span>
                    )}
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                        isInRoom
                          ? 'bg-emerald-500 text-white animate-pulse'
                          : isNext
                          ? 'bg-amber-500 text-white animate-bounce'
                          : isLive
                          ? 'bg-blue-100 text-blue-800'
                          : token.status === 'completed'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {token.status.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">{token.chamber?.name} ({token.chamber?.area})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Booked on {new Date(token.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Doctor Live Attendance & Delay Alert if not completed */}
                {!isCompleted && token.doctor && (
                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1.5 overflow-hidden">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
                        Doctor Live Status
                      </span>
                      <DoctorStatusBadge doctor={token.doctor} size="sm" showNote={false} className="shrink-0" />
                    </div>
                    {(token.doctor.statusNote || token.doctor.shiftStatus === 'delayed' || token.doctor.shiftStatus === 'absent') && (
                      <div
                        className={`mt-2 p-2 rounded-xl border text-[11px] font-medium flex items-start gap-1.5 w-full break-words ${
                          token.doctor.shiftStatus === 'absent'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : token.doctor.shiftStatus === 'delayed'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        <span className="flex-1 break-words">
                          {token.doctor.statusNote || (token.doctor.shiftStatus === 'absent' ? (token.doctor.absenceReason || 'Doctor is not available today') : `Doctor is delayed by ~${token.doctor.delayMinutes} mins`)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Two-Line Fee Breakdown in Card */}
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Booking Fee</span>
                    <strong className="text-emerald-700 font-mono">₹20 (Paid Online)</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Consultation Fee</span>
                    <strong className="text-slate-900 font-mono">
                      ₹{token.consultationFeeAtBooking || token.doctor?.consultationFee || 0} (Due in Cash)
                    </strong>
                  </div>
                </div>

                {/* Completed Consultation Feedback Banner */}
                {isCompleted && (
                  <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">
                          {token.hasReviewed ? 'Feedback Submitted' : 'How was your consultation?'}
                        </h4>
                        <p className="text-[11px] text-slate-600">
                          {token.hasReviewed
                            ? 'Thank you for sharing your experience to help fellow Purulia patients.'
                            : 'Rate Dr. ' + (token.doctor?.name ? token.doctor.name.replace(/^Dr\.?\s*/i, '') : 'Doctor') + ' and ' + (token.chamber?.name || 'the clinic') + '.'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setReviewToken(token)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        token.hasReviewed
                          ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                          : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs shadow-blue-500/20 active:scale-95'
                      }`}
                      id={`btn-review-token-${token.id}`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{token.hasReviewed ? 'Edit / Add Review' : 'Rate & Review'}</span>
                    </button>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => onViewPass(token)}
                    className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Digital Pass & QR</span>
                  </button>

                  {!isCompleted ? (
                    <button
                      onClick={() => onTrackToken(token)}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Activity className="w-4 h-4" />
                      <span>Live Queue Tracker</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewToken && (
        <LeaveFeedbackModal
          isOpen={Boolean(reviewToken)}
          onClose={() => setReviewToken(null)}
          token={reviewToken}
          doctor={reviewToken.doctor}
          chamber={reviewToken.chamber}
        />
      )}
    </div>
  );
};

