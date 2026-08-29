import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Clock,
  CheckCircle2,
  Users,
  AlertTriangle,
  Play,
  SkipForward,
  Coffee,
  FileText,
  Save,
  Volume2,
  Activity,
  Star,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { soundEffects } from '../../utils/soundEffects';
import { ReviewsListSection } from '../common/ReviewsListSection';
import type { Doctor, Token } from '../../types/index';

export const DoctorDashboard: React.FC = () => {
  const { doctors, tokens, currentUser, refreshData, showToast } = useApp();

  // Find linked doctor profile or first doctor
  const myDoctor = doctors.find((d) => d.id === currentUser?.linkedDoctorId) || doctors[0] || null;

  const [activeTab, setActiveTab] = useState<'console' | 'reviews'>('console');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [isCalling, setIsCalling] = useState(false);

  const doctorTokens = tokens.filter((t) => t.doctorId === myDoctor?.id);
  const currentPatient = doctorTokens.find((t) => t.status === 'in-consultation');
  const waitingPatients = doctorTokens.filter((t) => ['confirmed', 'waiting', 'next-in-line'].includes(t.status));
  const completedToday = doctorTokens.filter((t) => t.status === 'completed');

  // Consultation elapsed timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentPatient) {
      timer = setInterval(() => {
        setSessionSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setSessionSeconds(0);
    }
    return () => clearInterval(timer);
  }, [currentPatient]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCompleteAndNext = async () => {
    if (!myDoctor) return;
    setIsCalling(true);

    try {
      if (currentPatient && clinicalNotes.trim()) {
        await api.saveDoctorNotes(currentPatient.id, clinicalNotes.trim());
      }

      const res = await api.callNext({ doctorId: myDoctor.id });
      if (res.success) {
        setClinicalNotes('');
        setSessionSeconds(0);
        if (res.servedToken) {
          showToast('Next Patient Called', `Token ${res.servedToken.tokenNumber} entering room.`, 'success');
          soundEffects.announceToken(res.servedToken.tokenNumber, myDoctor.name, res.servedToken.isEmergencyBumped);
        } else {
          showToast('Session Complete', 'All waiting patients have been attended.', 'info');
        }
        await refreshData();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to advance turn', 'error');
    } finally {
      setIsCalling(false);
    }
  };

  const handleToggleBreak = async () => {
    if (!myDoctor) return;
    const isBreak = myDoctor.shiftStatus === 'on_break';
    const nextStatus = isBreak ? 'in_session' : 'on_break';

    try {
      await api.updateDoctorShift(myDoctor.id, nextStatus);
      showToast('Status Updated', isBreak ? 'Resumed Consultation' : 'Taking 15m Break', 'info');
      await refreshData();
    } catch (err) {
      showToast('Error', 'Failed to update break status', 'error');
    }
  };

  if (!myDoctor) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <Stethoscope className="w-12 h-12 text-blue-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Doctor Profile Not Linked</h2>
        <p className="text-xs text-slate-500">Please sign in as a doctor or link your profile to access the Doctor Consultation Console.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24" id="doctor-dashboard-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-2xl">
            {myDoctor.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase rounded border border-blue-200">
                Doctor Consultation Desk
              </span>
              <span className="text-xs text-slate-500 font-mono">Prefix: {myDoctor.tokenPrefix}</span>
              <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 text-xs font-bold">
                <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                <span>{myDoctor.rating || 4.9}</span>
                <span className="text-slate-400 font-normal">({myDoctor.totalReviews || 0} reviews)</span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Dr. {myDoctor.name.replace(/^Dr\.?\s*/i, '')}
            </h1>
            <p className="text-xs text-slate-500">{myDoctor.qualification} • {myDoctor.specialty}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Navigation Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              onClick={() => setActiveTab('console')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'console'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Consultation Console
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'reviews'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              id="tab-doctor-reviews-management"
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>Patient Reviews ({myDoctor.totalReviews || 0})</span>
            </button>
          </div>

          <button
            onClick={handleToggleBreak}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
              myDoctor.shiftStatus === 'on_break'
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>{myDoctor.shiftStatus === 'on_break' ? 'Resume Consultation' : 'Take 15m Break'}</span>
          </button>
        </div>
      </div>

      {activeTab === 'reviews' ? (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-black text-slate-900">Patient Feedback & Quality Reviews</h2>
            <p className="text-xs text-slate-500 mt-1">
              Read verified reviews left by patients after consultations. You can post official replies to patient feedback to foster trust and address concerns.
            </p>
          </div>
          <ReviewsListSection
            doctorId={myDoctor.id}
            doctor={myDoctor}
            canWriteReview={false}
          />
        </div>
      ) : (
        /* Main 2-Column Console */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Current Patient in Room & Clinical Notes */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-mono uppercase font-bold tracking-widest text-emerald-400">
                    Current Patient in Consultation
                  </span>
                </div>

                {currentPatient && (
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 rounded-full text-xs font-mono text-emerald-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatTimer(sessionSeconds)}</span>
                  </div>
                )}
              </div>

              {currentPatient ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-slate-950/80 rounded-2xl border border-slate-800">
                    <div>
                      <span className="text-xs text-slate-400 font-bold uppercase block">Token Number</span>
                      <div className="text-4xl sm:text-5xl font-black font-mono text-emerald-400">
                        {currentPatient.tokenNumber}
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <h3 className="text-lg font-bold text-white">{currentPatient.patientName}</h3>
                      <p className="text-xs text-slate-400">
                        {currentPatient.patientAge} Years • {currentPatient.patientGender} • Blood: {currentPatient.patientBloodGroup || 'O+'}
                      </p>
                      <span className="text-[10px] uppercase font-bold text-blue-400 font-mono">
                        +91 {currentPatient.patientPhone}
                      </span>
                    </div>
                  </div>

                  {/* Patient Notes & Allergies */}
                  {currentPatient.patientNotes && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
                      <strong>Medical History / Allergies:</strong> {currentPatient.patientNotes}
                    </div>
                  )}

                  {/* Doctor Prescription / Quick Clinical Notes */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                      <FileText className="w-3.5 h-3.5 text-blue-400" />
                      <span>Clinical Notes & Prescription Summary</span>
                    </label>
                    <textarea
                      rows={3}
                      value={clinicalNotes}
                      onChange={(e) => setClinicalNotes(e.target.value)}
                      placeholder="Enter diagnosis, prescribed medicines, or advice for patient records..."
                      className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-2xl text-xs text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                      id="doctor-clinical-notes"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={handleCompleteAndNext}
                      disabled={isCalling}
                      className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm sm:text-base rounded-2xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      id="btn-complete-and-next"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Complete & Call Next Patient</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <Users className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">No Patient Currently in Consultation</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {waitingPatients.length} patients waiting in queue today.
                    </p>
                  </div>
                  <button
                    onClick={handleCompleteAndNext}
                    disabled={waitingPatients.length === 0}
                    className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-2xl shadow-lg shadow-blue-500/30 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    id="btn-start-consulting-call"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Call First Patient in Queue</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Up Next Queue Preview */}
          <div className="space-y-6">
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-600" />
                  <span>Up Next in Line ({waitingPatients.length})</span>
                </h3>
              </div>

              {waitingPatients.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No more patients waiting in queue.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {waitingPatients.slice(0, 6).map((token, idx) => (
                    <div
                      key={token.id}
                      className="p-3 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-xs text-slate-900">
                              {token.tokenNumber}
                            </span>
                            {token.isEmergencyBumped && (
                              <span className="text-[9px] font-bold text-rose-700 bg-rose-100 px-1 rounded uppercase">
                                Priority
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate max-w-[120px]">
                            {token.patientName} ({token.patientAge}y)
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {token.source === 'walk-in' ? 'Walk-in' : 'Online'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Doctor Shift Stats */}
            <div className="p-6 bg-blue-50/70 rounded-3xl border border-blue-200 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">Today's OPD Summary</h4>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 font-semibold">Patients Completed:</span>
                <strong className="text-emerald-700 font-mono text-sm">{completedToday.length}</strong>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 font-semibold">Patients Remaining:</span>
                <strong className="text-blue-700 font-mono text-sm">{waitingPatients.length}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
