import React, { useState } from 'react';
import {
  Building2,
  Stethoscope,
  Users,
  Clock,
  Printer,
  Plus,
  Play,
  SkipForward,
  UserX,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Activity,
  Tv,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Search,
  Edit3,
  RotateCcw,
  Sparkles,
  UserCheck,
  Bell,
  Coffee,
  AlertTriangle,
  Share2,
  Copy,
  ExternalLink,
  Check,
  MessageCircle,
  Camera
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { AddDoctorModal } from '../modals/AddDoctorModal';
import { EditDoctorModal } from '../modals/EditDoctorModal';
import { EditChamberModal } from '../modals/EditChamberModal';
import { ChamberPhotoModal } from '../modals/ChamberPhotoModal';
import { DoctorAttendanceModal } from './DoctorAttendanceModal';
import { DoctorStatusBadge } from '../common/DoctorStatusBadge';
import { TokenBookingControlCard } from './TokenBookingControlCard';
import { ChamberNotificationBell } from './ChamberNotificationBell';
import type { Doctor, Chamber, Token } from '../../types/index';

export const ChamberDashboard: React.FC = () => {
  const { chambers, doctors, tokens, sessions, currentUser, refreshData, showToast, setCurrentView, openWalkInModal } = useApp();

  // Active chamber selection (locked to logged in chamber admin)
  const activeChamber =
    chambers.find((c) => c.id === currentUser?.linkedChamberId) ||
    chambers[0] ||
    null;

  // Active doctor selection - Strictly isolated to this chamber only
  const chamberDoctors = activeChamber
    ? doctors.filter(
        (d) =>
          (d.chamberId === activeChamber.id || (Array.isArray(d.chamberIds) && d.chamberIds.includes(activeChamber.id))) &&
          d.status !== 'inactive'
      )
    : [];
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(chamberDoctors[0]?.id || '');
  const activeDoctor = chamberDoctors.find((d) => d.id === selectedDoctorId) || chamberDoctors[0] || null;

  // Modals state
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(false);
  const [isEditDoctorOpen, setIsEditDoctorOpen] = useState(false);
  const [isEditChamberOpen, setIsEditChamberOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [attendanceTargetDoctor, setAttendanceTargetDoctor] = useState<Doctor | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyPublicUrl = () => {
    if (!activeChamber?.slug) return;
    const url = activeChamber.qrPublicUrl || `https://tokennow.in/chamber/${activeChamber.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    showToast('Copied', 'Chamber public URL copied to clipboard.', 'success');
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  // Filter tab & search in table
  const [filterTab, setFilterTab] = useState<'all' | 'waiting' | 'completed' | 'no-show' | 'walkin'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Doctor's tokens today
  const doctorTokens = tokens.filter((t) => t.doctorId === activeDoctor?.id);

  const waitingTokens = doctorTokens.filter((t) => ['confirmed', 'waiting', 'next-in-line'].includes(t.status));
  const currentServingToken = doctorTokens.find((t) => t.status === 'in-consultation');
  const completedTokens = doctorTokens.filter((t) => t.status === 'completed');
  const noShowTokens = doctorTokens.filter((t) => t.status === 'no-show');

  // Filtered list
  const displayTokens = doctorTokens.filter((t) => {
    const q = searchFilter.toLowerCase().trim();
    const matchesSearch =
      !q ||
      t.tokenNumber.toLowerCase().includes(q) ||
      t.patientName.toLowerCase().includes(q) ||
      t.patientPhone.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filterTab === 'waiting') return ['confirmed', 'waiting', 'next-in-line'].includes(t.status);
    if (filterTab === 'completed') return t.status === 'completed';
    if (filterTab === 'no-show') return t.status === 'no-show';
    if (filterTab === 'walkin') return t.source === 'walk-in';
    return true;
  });

  // Calculate Cash Collected at Chamber
  const totalCashCollected = doctorTokens
    .filter((t) => t.status === 'completed')
    .reduce((acc, t) => acc + (t.consultationFeeAtBooking || activeDoctor?.consultationFee || 0), 0);

  // Core Queue Actions (Completely Silent & Fast)
  const handleCallNext = async () => {
    if (!activeDoctor) return;
    setIsProcessing(true);

    try {
      const res = await api.callNext({ doctorId: activeDoctor.id });
      if (res.success) {
        if (res.servedToken) {
          showToast('Now Calling Turn', `Token ${res.servedToken.tokenNumber} (${res.servedToken.patientName}) called into room.`, 'success');
        } else {
          showToast('Queue Finished', 'No more waiting patients in queue.', 'info');
        }
        await refreshData();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to call next token', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompleteConsultation = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      const res = await api.completeConsultation(tokenId);
      if (res.success) {
        showToast('Consultation Done', `Token ${res.token.tokenNumber} marked completed. Fee recorded.`, 'success');
        await refreshData();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to complete consultation', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompleteAndNext = async (currentId: string) => {
    setIsProcessing(true);
    try {
      await api.completeConsultation(currentId);
      if (activeDoctor) {
        const nextRes = await api.callNext({ doctorId: activeDoctor.id });
        if (nextRes.servedToken) {
          showToast('Completed & Next Called', `Now calling Token ${nextRes.servedToken.tokenNumber} (${nextRes.servedToken.patientName})`, 'success');
        } else {
          showToast('Consultation Done', 'Consultation finished. No more patients waiting.', 'info');
        }
      }
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to proceed to next', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSkipToken = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      await api.skipToken(tokenId);
      showToast('Token Skipped', 'Patient skipped and moved back in waiting line.', 'warning');
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to skip token', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNoShowToken = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      await api.markNoShow(tokenId);
      showToast('Marked Absent', 'Patient marked as Absent / No Show.', 'warning');
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to mark no show', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestoreToken = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      await api.restoreToken(tokenId);
      showToast('Token Restored', 'Patient restored to active waiting queue.', 'success');
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to restore token', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDirectServe = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      const res = await api.serveToken(tokenId);
      showToast('Now Serving', `Token ${res.token.tokenNumber} (${res.token.patientName}) is now in consultation room.`, 'success');
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to call token into room', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEmergencyBump = async (tokenId: string) => {
    setIsProcessing(true);
    try {
      const res = await api.emergencyBump(tokenId);
      showToast('Priority Assigned', `Token ${res.token.tokenNumber} promoted to front of line!`, 'success');
      await refreshData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to bump token', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateDoctorShift = async (
    shiftStatus: Doctor['shiftStatus'],
    options: { delayMinutes?: number; targetDoctorId?: string; statusNote?: string; absenceReason?: string; eta?: string } = {}
  ) => {
    const docId = options.targetDoctorId || activeDoctor?.id;
    if (!docId) return;
    try {
      await api.updateDoctorShift(docId, {
        shiftStatus,
        delayMinutes: options.delayMinutes || 0,
        statusNote: options.statusNote,
        expectedArrivalTime: options.eta,
        absenceReason: options.absenceReason,
        actor: `${activeChamber.name} Reception Desk`
      });
      showToast(
        'Attendance Updated',
        shiftStatus === 'delayed'
          ? `Broadcasting delay (+${options.delayMinutes || 15}m) to patients.`
          : shiftStatus === 'absent'
          ? 'Doctor marked ABSENT today. Patients notified.'
          : shiftStatus === 'in_session' || shiftStatus === 'arrived'
          ? 'Doctor ARRIVED at chamber! Live OPD active.'
          : shiftStatus === 'on_break'
          ? 'Doctor set to 15m break.'
          : 'Doctor status updated.',
        shiftStatus === 'absent' ? 'error' : 'success'
      );
      await refreshData();
    } catch (err) {
      showToast('Error', 'Failed to update doctor status', 'error');
    }
  };

  const openAttendanceManager = (doc?: Doctor) => {
    setAttendanceTargetDoctor(doc || activeDoctor || chamberDoctors[0] || null);
    setIsAttendanceModalOpen(true);
  };

  const totalPresentDoctors = chamberDoctors.filter((d) => d.shiftStatus === 'in_session' || d.shiftStatus === 'arrived').length;
  const totalLateDoctors = chamberDoctors.filter((d) => d.shiftStatus === 'delayed').length;
  const totalAbsentDoctors = chamberDoctors.filter((d) => d.shiftStatus === 'absent' || !d.isAvailableToday).length;
  const totalScheduledDoctors = chamberDoctors.filter((d) => d.shiftStatus === 'not_started' || (!d.shiftStatus && d.isAvailableToday)).length;

  if (!activeChamber) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <Building2 className="w-12 h-12 text-blue-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">No Chamber Selected or Available</h2>
        <p className="text-xs text-slate-500">Please register or select a clinic chamber to manage OPD queues.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24" id="chamber-dashboard-view">
      {/* Top Header & Fast Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div
            onClick={() => setIsPhotoModalOpen(true)}
            className="relative group cursor-pointer shrink-0"
            title="Click to change Chamber Profile Photo"
            id="btn-click-chamber-avatar"
          >
            {activeChamber.imageUrl || activeChamber.photoUrl ? (
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm group-hover:ring-2 group-hover:ring-blue-500 transition-all">
                <img
                  src={activeChamber.imageUrl || activeChamber.photoUrl}
                  alt={activeChamber.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-blue-500/20 group-hover:bg-blue-700 transition-colors">
                <Building2 className="w-8 h-8" />
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 p-1.5 bg-slate-900 text-white rounded-lg shadow border border-white flex items-center justify-center group-hover:scale-110 transition-transform">
              <Camera className="w-3.5 h-3.5 text-amber-300" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase rounded border border-blue-200">
                Reception Desk Console
              </span>
              <span className="text-xs text-slate-500 font-mono">{activeChamber.area}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">{activeChamber.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{activeChamber.fullAddress}</p>
          </div>
        </div>

        {/* Top Control Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <ChamberNotificationBell chamberId={activeChamber.id} />

          <button
            onClick={() => setIsPhotoModalOpen(true)}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition-colors border border-blue-200 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            id="btn-quick-chamber-photo"
            title="Add or update Chamber clinic photo"
          >
            <Camera className="w-3.5 h-3.5 text-blue-600" />
            <span>Upload Photo</span>
          </button>

          <button
            onClick={() => openAttendanceManager()}
            className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
            id="btn-open-attendance-hub"
            title="Update doctor arrival, delays, and attendance"
          >
            <UserCheck className="w-4 h-4" />
            <span>Doctor Attendance ({totalPresentDoctors}/{chamberDoctors.length} Present)</span>
          </button>

          <button
            onClick={() => setIsEditChamberOpen(true)}
            className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-colors border border-slate-300 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            id="btn-edit-chamber-profile"
            title="Edit clinic photos, reception contact, and address"
          >
            <Edit3 className="w-3.5 h-3.5 text-blue-600" />
            <span>Edit Profile</span>
          </button>

          <button
            onClick={() => openWalkInModal({ chamberId: activeChamber?.id, doctorId: activeDoctor?.id })}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
            id="btn-issue-walkin-token"
          >
            <Printer className="w-4 h-4" />
            <span>Issue Walk-in Slip</span>
          </button>

          <button
            onClick={() => setIsAddDoctorOpen(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
            id="btn-open-add-doctor"
          >
            <Plus className="w-4 h-4" />
            <span>Add Doctor</span>
          </button>

          <button
            onClick={() => setCurrentView('tv_view')}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200"
            title="Launch TV Display"
          >
            <Tv className="w-4 h-4 text-purple-600" />
            <span>TV Display</span>
          </button>
        </div>
      </div>

      {/* Doctor Attendance & Live Arrival Status Board */}
      <div className="p-6 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white rounded-3xl shadow-lg border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Daily Reception Live Board
                </span>
                <span className="text-xs text-slate-400">
                  Real-time Patient Notification Sync
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                Doctor Attendance & Arrival Status
              </h2>
              <p className="text-xs text-slate-300">
                Instantly update whether a doctor has arrived, is delayed, or absent so patients don't face inconvenience.
              </p>
            </div>
          </div>

          <button
            onClick={() => openAttendanceManager()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Broadcast Custom Notice & ETA</span>
          </button>
        </div>

        {/* Status Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                Arrived / In OPD
              </span>
              <strong className="text-2xl font-black font-mono text-emerald-300">
                {totalPresentDoctors}
              </strong>
            </div>
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          <div className="p-3 bg-amber-950/40 border border-amber-800/50 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                Running Late
              </span>
              <strong className="text-2xl font-black font-mono text-amber-300">
                {totalLateDoctors}
              </strong>
            </div>
            <span className="w-3 h-3 rounded-full bg-amber-400" />
          </div>

          <div className="p-3 bg-rose-950/40 border border-rose-800/50 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block">
                Absent Today
              </span>
              <strong className="text-2xl font-black font-mono text-rose-300">
                {totalAbsentDoctors}
              </strong>
            </div>
            <span className="w-3 h-3 rounded-full bg-rose-400" />
          </div>

          <div className="p-3 bg-slate-800/60 border border-slate-700 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Scheduled / Pending
              </span>
              <strong className="text-2xl font-black font-mono text-slate-200">
                {totalScheduledDoctors}
              </strong>
            </div>
            <span className="w-3 h-3 rounded-full bg-slate-400" />
          </div>
        </div>

        {/* Doctor Attendance Quick Action Cards */}
        {chamberDoctors.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
            {chamberDoctors.map((doc) => {
              const isLive = doc.shiftStatus === 'in_session' || doc.shiftStatus === 'arrived';
              const isDelayed = doc.shiftStatus === 'delayed';
              const isAbsent = doc.shiftStatus === 'absent' || !doc.isAvailableToday;

              return (
                <div
                  key={doc.id}
                  className="p-4 rounded-2xl bg-slate-800/90 border border-slate-700/80 hover:border-slate-600 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-blue-900/60 border border-blue-700/60 text-blue-200 flex items-center justify-center font-bold text-base shrink-0 overflow-hidden">
                        {doc.photoUrl ? (
                          <img
                            src={doc.photoUrl}
                            alt={doc.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          doc.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded border border-blue-500/30">
                            {doc.specialty}
                          </span>
                          {doc.roomNumber && (
                            <span className="text-[10px] font-bold text-slate-400">
                              Rm #{doc.roomNumber}
                            </span>
                          )}
                          <span className="text-[9px] font-extrabold text-amber-300 bg-amber-400/20 px-1.5 py-0.5 rounded border border-amber-300/30">
                            {doc.experienceYears || 10}+ Yrs
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-white mt-0.5 truncate">
                          Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate">
                          {doc.qualification}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {doc.todayTiming}
                        </p>
                      </div>
                    </div>

                    <DoctorStatusBadge doctor={doc} size="sm" showNote={false} className="shrink-0" />
                  </div>

                  {/* 1-Click Quick Toggles */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-700/60">
                    <div className="grid grid-cols-3 gap-1 text-[11px]">
                      {/* Arrived */}
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateDoctorShift('arrived', {
                            targetDoctorId: doc.id,
                            statusNote: `Dr. ${doc.name} has arrived at ${activeChamber.name}. Consultation is live.`
                          })
                        }
                        className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          isLive
                            ? 'bg-emerald-500 text-white ring-2 ring-emerald-300'
                            : 'bg-slate-700/80 hover:bg-emerald-600/30 hover:text-emerald-300 text-slate-300'
                        }`}
                        title="Mark doctor present & start OPD"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Arrived</span>
                      </button>

                      {/* Late +30m */}
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateDoctorShift('delayed', {
                            targetDoctorId: doc.id,
                            delayMinutes: 30,
                            statusNote: `Dr. ${doc.name} is running approx. 30 mins late.`
                          })
                        }
                        className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          isDelayed
                            ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-300'
                            : 'bg-slate-700/80 hover:bg-amber-600/30 hover:text-amber-300 text-slate-300'
                        }`}
                        title="Broadcast 30 min delay"
                      >
                        <Clock className="w-3 h-3" />
                        <span>Late</span>
                      </button>

                      {/* Absent */}
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateDoctorShift('absent', {
                            targetDoctorId: doc.id,
                            absenceReason: 'Personal / Emergency Leave',
                            statusNote: `Dr. ${doc.name} will not be available today. OPD is cancelled for today.`
                          })
                        }
                        className={`py-1.5 px-2 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          isAbsent
                            ? 'bg-rose-500 text-white ring-2 ring-rose-300'
                            : 'bg-slate-700/80 hover:bg-rose-600/30 hover:text-rose-300 text-slate-300'
                        }`}
                        title="Mark doctor absent for today"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Absent</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openAttendanceManager(doc)}
                      className="w-full py-1 text-[10px] font-bold text-blue-300 hover:text-blue-200 hover:bg-blue-900/30 rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>Custom Delay / ETA / Notice Broadcast</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Public Chamber Page & Link Sharing (Strict QR Access: Link Sharing Only) */}
      {activeChamber && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4" id="section-chamber-public-link">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] uppercase font-bold tracking-wider rounded-full">
                  Live Public Link
                </span>
                <span className="text-xs text-slate-400">Universal Patient Booking</span>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                Your TokenNow Chamber Page
              </h3>
              <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                Share your unique clinic web address with patients. Patients can view specialist doctors, check real-time OPD queue status, and book tokens directly.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  window.location.hash = `#/chamber/${activeChamber.slug}`;
                }}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                id="btn-open-chamber-public-page"
              >
                <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                <span>Open Public Page</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0">Chamber URL:</span>
              <div className="px-3 py-2 bg-white rounded-xl border border-slate-200 text-xs font-mono text-slate-800 truncate select-all flex-1">
                <span className="text-blue-600 font-bold">https://tokennow.in/chamber/</span>
                <span className="font-black text-slate-900">{activeChamber.slug}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopyPublicUrl}
                className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl transition-colors border border-blue-200 flex items-center gap-1.5 cursor-pointer"
                id="btn-copy-chamber-slug-url"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied!' : 'Copy Link'}</span>
              </button>

              <button
                onClick={() => {
                  const cleanSlug = activeChamber.slug;
                  const publicUrl = `https://tokennow.in/chamber/${cleanSlug}`;
                  const text = encodeURIComponent(
                    `Book your doctor token at ${activeChamber.name} on TokenNow.\n\nCheck doctor availability, book your token and track your queue live:\n${publicUrl}`
                  );
                  window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
                }}
                className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition-colors border border-emerald-200 flex items-center gap-1.5 cursor-pointer"
                id="btn-chamber-whatsapp-share"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Share on WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Doctor Switcher Pills */}
      <div id="section-chamber-doctors">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-blue-600" />
            <span>Select Active OPD Consultation Room ({chamberDoctors.length} Doctors)</span>
          </h3>
        </div>

        {chamberDoctors.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 space-y-3">
            <Stethoscope className="w-8 h-8 text-slate-400 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">No doctors added to this chamber yet</h4>
            <button
              onClick={() => setIsAddDoctorOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl"
            >
              + Add Doctor to Schedule
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {chamberDoctors.map((doc) => {
              const isSelected = activeDoctor?.id === doc.id;
              const docWaiting = tokens.filter(
                (t) => t.doctorId === doc.id && ['confirmed', 'waiting', 'next-in-line'].includes(t.status)
              ).length;

              return (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoctorId(doc.id)}
                  className={`p-2.5 rounded-2xl border text-left transition-all shrink-0 min-w-[220px] cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {doc.photoUrl ? (
                      <img
                        src={doc.photoUrl}
                        alt={doc.name}
                        className="w-10 h-10 rounded-xl object-cover border border-white/20 shrink-0 bg-slate-100"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {doc.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate">Dr. {doc.name.replace(/^Dr\.?\s*/i, '')}</div>
                      <div className={`text-[10px] truncate ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                        {doc.specialty} • Prefix {doc.tokenPrefix}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {docWaiting} wait
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {activeDoctor && (
        <>
          {/* Active Doctor Token Booking Control Center (Advance window, Emergency Off, Auto Close) */}
          {(() => {
            const activeDoctorSessions = (sessions || []).filter(
              (s) => s.doctorId === activeDoctor.id && (!activeChamber || s.chamberId === activeChamber.id)
            );
            const activeSession =
              activeDoctorSessions.find((s) => s.status !== 'CANCELLED' && s.status !== 'COMPLETED') ||
              activeDoctorSessions[0] ||
              null;

            return (
              <TokenBookingControlCard
                session={activeSession}
                chamber={activeChamber}
                doctor={activeDoctor}
              />
            );
          })()}

          {/* Main Live Calling Console & Status Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Col: Live Call Controller (Huge Button) */}
            <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white border border-slate-700 shadow-2xl flex flex-col justify-between space-y-6">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs uppercase font-mono font-bold tracking-widest text-emerald-400">
                      Live Queue Controller
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-1">
                    Dr. {activeDoctor.name.replace(/^Dr\.?\s*/i, '')}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <p className="text-xs text-slate-300">
                      {activeDoctor.specialty} • <span className="text-emerald-400 font-mono font-bold">Cash Fee: ₹{activeDoctor.consultationFee}</span>
                    </p>
                    <button
                      onClick={() => setIsEditDoctorOpen(true)}
                      className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold transition-colors flex items-center gap-1 border border-white/20 cursor-pointer"
                      title="Edit doctor consultation fee, timings, or token capacity"
                    >
                      <Edit3 className="w-3 h-3 text-blue-300" />
                      <span>Edit Fee & OPD</span>
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400 font-bold uppercase block">Waiting In Queue</span>
                  <span className="text-3xl font-black font-mono text-amber-400">{waitingTokens.length}</span>
                </div>
              </div>

              {/* Now Serving Highlight Display */}
              <div className="p-6 bg-slate-950/70 rounded-3xl border border-slate-700/80 text-center space-y-1">
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  Current Token in Room
                </span>
                <div className="text-5xl sm:text-6xl font-black font-mono text-white tracking-tight" id="dashboard-now-serving">
                  {currentServingToken?.tokenNumber || 'No Patient'}
                </div>
                {currentServingToken && (
                  <p className="text-xs text-slate-300 font-medium">
                    Patient: <strong className="text-white">{currentServingToken.patientName}</strong> ({currentServingToken.patientAge}y, {currentServingToken.patientGender})
                    {currentServingToken.isEmergencyBumped && (
                      <span className="ml-2 text-rose-400 font-bold">[EMERGENCY]</span>
                    )}
                  </p>
                )}
              </div>

              {/* Action Buttons: Next, Skip, No-Show, Complete */}
              {currentServingToken ? (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Patient In Room Controls:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      onClick={() => handleCompleteAndNext(currentServingToken.id)}
                      disabled={isProcessing}
                      className="py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      id="btn-complete-and-next"
                      title="Mark current consultation complete & automatically call next token"
                    >
                      <CheckCircle2 className="w-4 h-4 text-slate-950" />
                      <span>{isProcessing ? 'Processing...' : 'Done & Call Next'}</span>
                    </button>

                    <button
                      onClick={() => handleSkipToken(currentServingToken.id)}
                      disabled={isProcessing}
                      className="py-3.5 px-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      id="btn-skip-current-token"
                      title="Patient delayed: move to back of line so waiting queue can proceed"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Skip (Move Back)</span>
                    </button>

                    <button
                      onClick={() => handleNoShowToken(currentServingToken.id)}
                      disabled={isProcessing}
                      className="py-3.5 px-3 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs rounded-2xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      id="btn-noshow-current-token"
                      title="Patient did not arrive: mark as Absent / No-Show"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Mark No Show</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={handleCallNext}
                    disabled={isProcessing || waitingTokens.length === 0}
                    className="sm:col-span-2 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base rounded-2xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                    id="btn-call-next-turn"
                  >
                    <Play className="w-5 h-5 fill-slate-950" />
                    <span>
                      {isProcessing
                        ? 'Calling...'
                        : waitingTokens.length > 0
                        ? `Call Next Patient (#${waitingTokens[0].tokenNumber})`
                        : 'No Waiting Patients'}
                    </span>
                  </button>

                  <button
                    onClick={() => openWalkInModal({ chamberId: activeChamber?.id, doctorId: activeDoctor?.id })}
                    className="py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs sm:text-sm rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
                    id="btn-walkin-quick"
                  >
                    <Plus className="w-4 h-4 text-emerald-400" />
                    <span>+ Walk-In Slip</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Col: Shift & Delay Broadcasting Controller */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span>Doctor Live Status & Delays</span>
                  </h3>
                  <DoctorStatusBadge doctor={activeDoctor} size="sm" showNote={false} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update Dr. {activeDoctor.name} attendance to broadcast instantly to all waiting patients.
                </p>

                {/* Shift status badges */}
                <div className="grid grid-cols-3 gap-1.5 mt-4">
                  <button
                    onClick={() =>
                      handleUpdateDoctorShift('in_session', {
                        statusNote: `Dr. ${activeDoctor.name} is in consultation room. OPD is live.`
                      })
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                      activeDoctor.shiftStatus === 'in_session' || activeDoctor.shiftStatus === 'arrived'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🟢 Arrived
                  </button>

                  <button
                    onClick={() =>
                      handleUpdateDoctorShift('on_break', {
                        delayMinutes: 15,
                        statusNote: `Dr. ${activeDoctor.name} is taking a 15m break.`
                      })
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                      activeDoctor.shiftStatus === 'on_break'
                        ? 'bg-purple-50 border-purple-500 text-purple-700 ring-2 ring-purple-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🟣 15m Break
                  </button>

                  <button
                    onClick={() =>
                      handleUpdateDoctorShift('absent', {
                        absenceReason: 'Personal / Emergency Leave',
                        statusNote: `Dr. ${activeDoctor.name} is absent today. Today's appointments are cancelled.`
                      })
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                      activeDoctor.shiftStatus === 'absent'
                        ? 'bg-rose-50 border-rose-500 text-rose-700 ring-2 ring-rose-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    🔴 Absent
                  </button>
                </div>

                {/* Delay buttons */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Broadcast Delay to Patients
                    </label>
                    <button
                      type="button"
                      onClick={() => openAttendanceManager(activeDoctor)}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Custom Notice & ETA...
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() =>
                        handleUpdateDoctorShift('delayed', {
                          delayMinutes: 15,
                          statusNote: `Dr. ${activeDoctor.name} is running ~15 mins late.`
                        })
                      }
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                    >
                      +15 Mins
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateDoctorShift('delayed', {
                          delayMinutes: 30,
                          statusNote: `Dr. ${activeDoctor.name} is running ~30 mins late.`
                        })
                      }
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                    >
                      +30 Mins
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateDoctorShift('delayed', {
                          delayMinutes: 45,
                          statusNote: `Dr. ${activeDoctor.name} is running ~45 mins late.`
                        })
                      }
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                    >
                      +45 Mins
                    </button>
                  </div>
                </div>
              </div>

              {/* Cash collection tally box */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Cash Collected at Desk Today
                </span>
                <div className="text-2xl font-black font-mono text-emerald-800">
                  ₹{totalCashCollected}
                </div>
                <p className="text-[11px] text-emerald-700">
                  *From patients who physically paid their cash consultation fee
                </p>
              </div>
            </div>
          </div>

          {/* Unified Live Token Queue Table */}
          <div id="section-chamber-queue" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <span>Today's Token Queue ({doctorTokens.length} Total)</span>
                </h3>
                <p className="text-xs text-slate-500">Atomic real-time synchronization across clinic devices</p>
              </div>

              {/* Search & Tabs */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5">
                <div className="relative w-full sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Filter token / patient..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center p-1 bg-slate-100 rounded-xl shrink-0 w-full sm:w-auto overflow-x-auto gap-1">
                  <button
                    onClick={() => setFilterTab('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      filterTab === 'all' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({doctorTokens.length})
                  </button>
                  <button
                    onClick={() => setFilterTab('waiting')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      filterTab === 'waiting' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Waiting ({waitingTokens.length})
                  </button>
                  <button
                    onClick={() => setFilterTab('completed')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      filterTab === 'completed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Done ({completedTokens.length})
                  </button>
                  <button
                    onClick={() => setFilterTab('no-show')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      filterTab === 'no-show' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Absent / No-Show ({noShowTokens.length})
                  </button>
                </div>
              </div>
            </div>

            {displayTokens.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-600">No tokens matching this filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="py-3 px-4">Token</th>
                      <th className="py-3 px-4">Patient Details</th>
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4">Queue Status</th>
                      <th className="py-3 px-4">Cash Fee Status</th>
                      <th className="py-3 px-4 text-right">Quick Chamber Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayTokens.map((t) => {
                      const isNowInRoom = t.status === 'in-consultation';
                      const isNext = t.status === 'next-in-line';

                      return (
                        <tr
                          key={t.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isNowInRoom ? 'bg-emerald-50/70 font-semibold' : ''
                          }`}
                        >
                          {/* Token Number */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                                #{t.tokenNumber}
                              </span>
                              {t.isEmergencyBumped && (
                                <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-bold uppercase rounded border border-rose-200">
                                  Priority
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Patient Name */}
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{t.patientName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {t.patientAge}y, {t.patientGender} • +91 {t.patientPhone}
                            </div>
                          </td>

                          {/* Source */}
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                t.source === 'walk-in'
                                  ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                  : 'bg-blue-100 text-blue-700 border border-blue-200'
                              }`}
                            >
                              {t.source === 'walk-in' ? 'Walk-In Slip' : 'Online Booking'}
                            </span>
                          </td>

                          {/* Queue Status */}
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                isNowInRoom
                                  ? 'bg-emerald-500 text-white animate-pulse'
                                  : isNext
                                  ? 'bg-amber-500 text-white'
                                  : t.status === 'completed'
                                  ? 'bg-slate-200 text-slate-700'
                                  : t.status === 'no-show'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-blue-50 text-blue-700'
                              }`}
                            >
                              {t.status === 'no-show' ? 'Absent / No-Show' : t.status.replace('-', ' ')}
                            </span>
                          </td>

                          {/* Cash Fee Status */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 text-slate-800 font-bold font-mono">
                              <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                              <span>₹{t.consultationFeeAtBooking || activeDoctor.consultationFee} (Cash Desk)</span>
                            </div>
                          </td>

                          {/* Quick Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {/* Waiting token actions */}
                              {['confirmed', 'waiting', 'next-in-line'].includes(t.status) && (
                                <>
                                  <button
                                    onClick={() => handleDirectServe(t.id)}
                                    disabled={isProcessing}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-black cursor-pointer shadow-xs flex items-center gap-1"
                                    title="Directly call this patient into consultation room"
                                  >
                                    <Play className="w-3 h-3 fill-white" />
                                    <span>Call In</span>
                                  </button>

                                  <button
                                    onClick={() => handleSkipToken(t.id)}
                                    disabled={isProcessing}
                                    className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1"
                                    title="Skip: move to end of queue"
                                  >
                                    <SkipForward className="w-3 h-3" />
                                    <span>Skip</span>
                                  </button>

                                  <button
                                    onClick={() => handleNoShowToken(t.id)}
                                    disabled={isProcessing}
                                    className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1"
                                    title="Mark patient as absent / no show"
                                  >
                                    <UserX className="w-3 h-3" />
                                    <span>No Show</span>
                                  </button>

                                  {!t.isEmergencyBumped && (
                                    <button
                                      onClick={() => handleEmergencyBump(t.id)}
                                      disabled={isProcessing}
                                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold cursor-pointer"
                                      title="Promote to top priority"
                                    >
                                      Priority
                                    </button>
                                  )}
                                </>
                              )}

                              {/* In Room Actions */}
                              {isNowInRoom && (
                                <>
                                  <button
                                    onClick={() => handleCompleteConsultation(t.id)}
                                    disabled={isProcessing}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-black cursor-pointer shadow-xs flex items-center gap-1"
                                    title="Complete consultation"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Mark Done</span>
                                  </button>

                                  <button
                                    onClick={() => handleSkipToken(t.id)}
                                    disabled={isProcessing}
                                    className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1"
                                    title="Move back"
                                  >
                                    <SkipForward className="w-3 h-3" />
                                    <span>Skip</span>
                                  </button>

                                  <button
                                    onClick={() => handleNoShowToken(t.id)}
                                    disabled={isProcessing}
                                    className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1"
                                    title="Mark absent"
                                  >
                                    <UserX className="w-3 h-3" />
                                    <span>No Show</span>
                                  </button>
                                </>
                              )}

                              {/* No-show / Absent actions */}
                              {t.status === 'no-show' && (
                                <>
                                  <button
                                    onClick={() => handleRestoreToken(t.id)}
                                    disabled={isProcessing}
                                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[10px] font-bold cursor-pointer flex items-center gap-1"
                                    title="Patient arrived late: restore to waiting queue"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Restore to Queue</span>
                                  </button>

                                  <button
                                    onClick={() => handleDirectServe(t.id)}
                                    disabled={isProcessing}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1"
                                    title="Directly call in now"
                                  >
                                    <Play className="w-3 h-3 fill-white" />
                                    <span>Call In Now</span>
                                  </button>
                                </>
                              )}

                              {/* Completed */}
                              {t.status === 'completed' && (
                                <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Consultation Done</span>
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      <AddDoctorModal
        isOpen={isAddDoctorOpen}
        chamber={activeChamber}
        onClose={() => setIsAddDoctorOpen(false)}
      />

      <EditDoctorModal
        isOpen={isEditDoctorOpen}
        doctor={activeDoctor}
        onClose={() => setIsEditDoctorOpen(false)}
      />

      <EditChamberModal
        isOpen={isEditChamberOpen}
        chamber={activeChamber}
        onClose={() => setIsEditChamberOpen(false)}
      />

      <ChamberPhotoModal
        isOpen={isPhotoModalOpen}
        chamber={activeChamber}
        onClose={() => setIsPhotoModalOpen(false)}
        onSuccess={async () => {
          await refreshData();
        }}
      />

      {/* Doctor Attendance & Live Arrival Status Modal */}
      {isAttendanceModalOpen && (
        <DoctorAttendanceModal
          chamber={activeChamber}
          doctors={chamberDoctors}
          selectedDoctor={attendanceTargetDoctor || activeDoctor}
          onClose={() => setIsAttendanceModalOpen(false)}
          onStatusUpdated={async () => {
            await refreshData();
          }}
        />
      )}
    </div>
  );
};
