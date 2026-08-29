import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  UserCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Coffee,
  Calendar,
  Send,
  Sparkles,
  Info,
  RefreshCw,
  Stethoscope,
  Building2,
  Bell
} from 'lucide-react';
import type { Doctor, Chamber } from '../../types/index';
import { api } from '../../utils/api';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';

interface Props {
  chamber: Chamber;
  doctors: Doctor[];
  selectedDoctor?: Doctor | null;
  onClose: () => void;
  onStatusUpdated: (updatedDoctor: Doctor) => void;
}

export const DoctorAttendanceModal: React.FC<Props> = ({
  chamber,
  doctors,
  selectedDoctor: initialSelectedDoc,
  onClose,
  onStatusUpdated,
}) => {
  const [activeDoctorId, setActiveDoctorId] = useState<string>(
    initialSelectedDoc?.id || doctors[0]?.id || ''
  );
  const [customDelayMinutes, setCustomDelayMinutes] = useState<number>(30);
  const [customEta, setCustomEta] = useState<string>('');
  const [reasonPreset, setReasonPreset] = useState<string>('Traffic / Travel Delay');
  const [customNote, setCustomNote] = useState<string>('');
  const [absenceReason, setAbsenceReason] = useState<string>('Personal / Emergency Leave');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const activeDoc = doctors.find((d) => d.id === activeDoctorId) || doctors[0];

  const delayPresets = [15, 30, 45, 60, 90];
  const delayReasons = [
    'Traffic / Travel Delay near Purulia Bypass',
    'Emergency Operation / Hospital Emergency Case',
    'Delay from Previous Hospital Clinic / Ward Rounds',
    'Bad Weather / Heavy Rain in Area',
    'Personal / Family Delay'
  ];

  const absenceReasons = [
    'Emergency / Medical Leave',
    'Out of Station / Travelling',
    'Hospital Emergency Duty / On-Call Surgery',
    'Doctor Unwell / Sick Leave',
    'Weekly Off / Holiday'
  ];

  const handleUpdateStatus = async (
    status: Doctor['shiftStatus'],
    options: {
      delay?: number;
      eta?: string;
      note?: string;
      absence?: string;
    } = {}
  ) => {
    if (!activeDoc) return;
    setSubmitting(true);
    setFeedbackMsg(null);

    try {
      let finalNote = options.note || customNote;
      let finalEta = options.eta || customEta;
      let finalDelay = options.delay !== undefined ? options.delay : customDelayMinutes;

      if (status === 'delayed' && !finalNote) {
        finalNote = `Dr. ${activeDoc.name} is running approx. ${finalDelay} mins late due to ${reasonPreset}. Expected arrival: ${finalEta || 'shortly'}.`;
      } else if (status === 'absent' && !finalNote) {
        finalNote = `Dr. ${activeDoc.name} is absent today due to ${options.absence || absenceReason}. Consultations for today are cancelled.`;
      } else if (status === 'arrived' || status === 'in_session') {
        finalNote = `Dr. ${activeDoc.name} has arrived at ${chamber.name}. OPD session is actively ongoing.`;
      } else if (status === 'on_break') {
        finalNote = `Dr. ${activeDoc.name} is on a short 15-minute break and will resume consultation shortly.`;
      }

      const res = await api.updateDoctorShift(activeDoc.id, {
        shiftStatus: status === 'arrived' ? 'in_session' : status,
        delayMinutes: status === 'delayed' ? finalDelay : 0,
        expectedArrivalTime: status === 'delayed' ? finalEta : undefined,
        statusNote: finalNote,
        absenceReason: status === 'absent' ? (options.absence || absenceReason) : undefined,
        arrivedAt: (status === 'arrived' || status === 'in_session') ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
        actor: `${chamber.name} Reception Desk`
      });

      if (res.doctor) {
        onStatusUpdated(res.doctor);
        setFeedbackMsg({
          text: `Updated status for Dr. ${activeDoc.name} to ${status.toUpperCase()}! Patients are now notified in real-time.`,
          type: 'success'
        });
        setTimeout(() => setFeedbackMsg(null), 4000);
      }
    } catch (err: any) {
      setFeedbackMsg({
        text: err.message || 'Failed to update doctor attendance status.',
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm"
        id="doctor-attendance-modal-overlay"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
          id="doctor-attendance-modal"
        >
          {/* Top Banner Header */}
          <div className="p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white relative">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              id="btn-close-attendance-modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white text-blue-700 flex items-center justify-center font-bold shadow-md shrink-0">
                <UserCheck className="w-6 h-6 text-blue-700" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider">
                    Reception OPD Desk
                  </span>
                  <span className="text-xs text-blue-200">
                    Live Patient Status Broadcast
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black mt-0.5">
                  Doctor Attendance & Arrival Status Hub
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  {chamber.name} • Update doctor arrival, delay, or absence so patients don't face unnecessary waiting.
                </p>
              </div>
            </div>

            {/* Doctor selector tabs if multiple doctors */}
            {doctors.length > 1 && (
              <div className="flex items-center gap-2 mt-5 overflow-x-auto pb-1">
                {doctors.map((doc) => {
                  const isSelected = doc.id === activeDoctorId;
                  const isLive = doc.shiftStatus === 'in_session';
                  const isDelayed = doc.shiftStatus === 'delayed';
                  const isAbsent = doc.shiftStatus === 'absent' || !doc.isAvailableToday;

                  return (
                    <button
                      key={doc.id}
                      onClick={() => setActiveDoctorId(doc.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-white text-slate-900 shadow-md ring-2 ring-blue-300'
                          : 'bg-white/10 text-white/90 hover:bg-white/20'
                      }`}
                      id={`tab-select-doc-${doc.id}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isAbsent
                            ? 'bg-rose-400'
                            : isLive
                            ? 'bg-emerald-400 animate-pulse'
                            : isDelayed
                            ? 'bg-amber-400'
                            : 'bg-slate-300'
                        }`}
                      />
                      <span>Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}</span>
                      <span className="text-[10px] opacity-75 font-normal">({doc.specialty})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Feedback alert toast if present */}
          {feedbackMsg && (
            <div
              className={`p-3.5 mx-6 mt-4 rounded-2xl flex items-center gap-2.5 text-xs font-bold border transition-all ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-rose-50 text-rose-800 border-rose-300'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
          )}

          {/* Active Doctor Details & Live Status Controls */}
          {activeDoc ? (
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Doctor Summary Card */}
              <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xl border border-blue-200 shrink-0 overflow-hidden shadow-xs">
                    {activeDoc.photoUrl ? (
                      <img
                        src={activeDoc.photoUrl}
                        alt={activeDoc.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      activeDoc.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold uppercase rounded">
                        {activeDoc.specialty}
                      </span>
                      {activeDoc.roomNumber && (
                        <span className="text-[11px] font-bold text-slate-600">
                          Room #{activeDoc.roomNumber}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black text-slate-900 mt-0.5">
                      Dr. {activeDoc.name.replace(/^Dr\.?\s*/i, '')}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Scheduled Timing: <strong>{activeDoc.todayTiming}</strong> • Max Capacity: {activeDoc.dailyTokenLimit || 40} Patients
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Current Status:</span>
                  <DoctorStatusBadge doctor={activeDoc} size="md" showNote={true} />
                </div>
              </div>

              {/* 1-Click Quick Action Buttons Grid */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Choose Status for Dr. {activeDoc.name.replace(/^Dr\.?\s*/i, '')}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* 1. Doctor Arrived / In Chamber */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('arrived')}
                    className="p-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border-2 border-emerald-300 hover:border-emerald-500 text-emerald-950 transition-all text-left space-y-1.5 cursor-pointer shadow-xs group"
                    id="btn-status-arrived"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                        Doctor Arrived
                      </span>
                    </div>
                    <h5 className="text-sm font-black text-emerald-900">Doctor Has Arrived</h5>
                    <p className="text-[11px] text-emerald-800 leading-tight">
                      Doctor is in room. OPD starts immediately.
                    </p>
                  </button>

                  {/* 2. Doctor Running Late */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('delayed')}
                    className="p-4 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border-2 border-amber-300 hover:border-amber-500 text-amber-950 transition-all text-left space-y-1.5 cursor-pointer shadow-xs group"
                    id="btn-status-delayed"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                        <Clock className="w-5 h-5" />
                      </div>
                      <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                        Late Alert
                      </span>
                    </div>
                    <h5 className="text-sm font-black text-amber-900">Doctor Is Late</h5>
                    <p className="text-[11px] text-amber-800 leading-tight">
                      Broadcast delay to patients ({customDelayMinutes}m).
                    </p>
                  </button>

                  {/* 3. Doctor Not Coming / Absent */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('absent')}
                    className="p-4 rounded-2xl bg-rose-50 hover:bg-rose-100/80 border-2 border-rose-300 hover:border-rose-500 text-rose-950 transition-all text-left space-y-1.5 cursor-pointer shadow-xs group"
                    id="btn-status-absent"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                        <XCircle className="w-5 h-5" />
                      </div>
                      <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-200 text-rose-900">
                        Absent
                      </span>
                    </div>
                    <h5 className="text-sm font-black text-rose-900">Doctor Absent</h5>
                    <p className="text-[11px] text-rose-800 leading-tight">
                      Close booking & notify patients for today.
                    </p>
                  </button>
                </div>
              </div>

              {/* Advanced Customization Accordion / Options */}
              <div className="p-4 sm:p-5 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-600" />
                  <span>Custom Delay & Reason Broadcast Details</span>
                </h4>

                {/* Delay configuration */}
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-700 block">
                    Select Delay Duration (in minutes):
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {delayPresets.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setCustomDelayMinutes(mins)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          customDelayMinutes === mins
                            ? 'bg-amber-500 text-slate-950 shadow-sm ring-2 ring-amber-300'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        +{mins} mins
                      </button>
                    ))}
                    <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1 rounded-xl">
                      <span className="text-xs text-slate-500 font-bold">Custom:</span>
                      <input
                        type="number"
                        min="5"
                        max="240"
                        value={customDelayMinutes}
                        onChange={(e) => setCustomDelayMinutes(Number(e.target.value) || 15)}
                        className="w-16 text-xs font-bold text-slate-900 outline-none"
                      />
                      <span className="text-xs text-slate-500">m</span>
                    </div>
                  </div>
                </div>

                {/* Delay / Absence reason preset selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Reason for Delay:
                    </label>
                    <select
                      value={reasonPreset}
                      onChange={(e) => setReasonPreset(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      {delayReasons.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Reason for Absence (if absent):
                    </label>
                    <select
                      value={absenceReason}
                      onChange={(e) => setAbsenceReason(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      {absenceReasons.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Expected Arrival Time (ETA) input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Expected Arrival Time (e.g. 05:45 PM):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 05:45 PM"
                      value={customEta}
                      onChange={(e) => setCustomEta(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Custom Public Notice for Patients (Optional):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Doctor is finishing emergency surgery at Purulia Hospital"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Secondary status actions (Break, Completed, Reset) */}
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpdateStatus('on_break')}
                      className="px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Coffee className="w-3.5 h-3.5" />
                      <span>Take 15m Break</span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpdateStatus('completed')}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>End Today's OPD Session</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpdateStatus('not_started')}
                    className="px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 font-medium text-xs transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Reset to Scheduled</span>
                  </button>
                </div>
              </div>

              {/* Patient Live Preview Box */}
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center gap-2 text-blue-900 font-bold text-xs">
                  <Bell className="w-4 h-4 text-blue-600" />
                  <span>What Patients in Purulia Will See on Their Screens:</span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-blue-100 shadow-xs flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                    <Stethoscope className="w-4 h-4" />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold text-slate-900">
                      Dr. {activeDoc.name} @ {chamber.name}
                    </p>
                    <p className="text-slate-600">
                      {activeDoc.statusNote ||
                        (activeDoc.shiftStatus === 'in_session'
                          ? 'Doctor is present in chamber and seeing patients live.'
                          : activeDoc.shiftStatus === 'delayed'
                          ? `Doctor running ~${activeDoc.delayMinutes || 20}m late. Please arrive accordingly.`
                          : activeDoc.shiftStatus === 'absent'
                          ? 'Doctor is absent today.'
                          : 'Scheduled for today at ' + activeDoc.todayTiming)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 text-xs">
              No doctors registered in this chamber yet.
            </div>
          )}

          {/* Footer */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Changes sync instantly to patient app and smart TV screen.
            </span>
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-sm cursor-pointer"
              id="btn-done-attendance"
            >
              Done & Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
