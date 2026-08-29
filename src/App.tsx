import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { LiveCallAlertToast } from './components/common/LiveCallAlertToast';
import { ApproachingAlertToast } from './components/common/ApproachingAlertToast';
import { NotificationSettingsModal } from './components/common/NotificationSettingsModal';
import { VoiceSearchModal } from './components/common/VoiceSearchModal';

import { AuthModal } from './components/modals/AuthModal';
import { SecretAdminGateway } from './components/admin/SecretAdminGateway';
import { ChamberRegistrationModal } from './components/modals/ChamberRegistrationModal';

import { PatientHome } from './components/patient/PatientHome';
import { PatientExplore } from './components/patient/PatientExplore';
import { PatientAppointments } from './components/patient/PatientAppointments';
import { FamilyProfileManager } from './components/patient/FamilyProfileManager';

import { DoctorDetailsModal } from './components/patient/DoctorDetailsModal';
import { ChamberDetailsModal } from './components/patient/ChamberDetailsModal';
import { TokenReservationModal } from './components/patient/TokenReservationModal';
import { PaymentSuccessModal } from './components/patient/PaymentSuccessModal';
import { LiveQueueTrackerModal } from './components/patient/LiveQueueTrackerModal';

import { ChamberDashboard } from './components/chamber/ChamberDashboard';
import { WalkInTokenModal } from './components/chamber/WalkInTokenModal';
import { DoctorDashboard } from './components/doctor/DoctorDashboard';
import { SmartTvDisplay } from './components/tv/SmartTvDisplay';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';

import type { Doctor, Chamber, Token } from './types/index';

import { ProtectedRoute } from './components/common/ProtectedRoute';
import { normalizeRole } from './types/rbac';

const MainAppContent: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    chambers,
    doctors,
    selectedChamberId,
    setSearchQuery,
    isNotificationModalOpen,
    closeNotificationModal,
    isWalkInModalOpen,
    closeWalkInModal,
  } = useApp();

  // Active modal selections
  const [selectedDoctorForDetails, setSelectedDoctorForDetails] = useState<Doctor | null>(null);
  const [selectedChamberForDetails, setSelectedChamberForDetails] = useState<Chamber | null>(null);
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState<Doctor | null>(null);
  const [successToken, setSuccessToken] = useState<Token | null>(null);
  const [successDoctor, setSuccessDoctor] = useState<Doctor | null>(null);
  const [successChamber, setSuccessChamber] = useState<Chamber | null>(null);
  const [activeTrackingTokenRef, setActiveTrackingTokenRef] = useState<string | null>(null);

  const handleStartBooking = (doctor: Doctor) => {
    setSelectedDoctorForBooking(doctor);
  };

  const handleBookingSuccess = (token: Token, doctor: Doctor, chamber: Chamber) => {
    setSuccessToken(token);
    setSuccessDoctor(doctor);
    setSuccessChamber(chamber);
  };

  const handleOpenTracker = (token: Token) => {
    setActiveTrackingTokenRef(token.trackingRef || token.id);
  };

  const handleViewPass = (token: Token) => {
    const doc = doctors.find((d) => d.id === token.doctorId) || null;
    const cham = chambers.find((c) => c.id === token.chamberId) || null;
    setSuccessToken(token);
    setSuccessDoctor(doc);
    setSuccessChamber(cham);
  };

  const handleVoiceSearchResult = (transcript: string) => {
    setSearchQuery(transcript);
    setCurrentView('explore');
  };

  const canonicalRole = normalizeRole(currentUser?.role);
  const isChamberStaffOrOwner = canonicalRole === 'CHAMBER_OWNER' || canonicalRole === 'RECEPTIONIST';

  // Chamber isolation: Lock logged-in chamber admin/receptionist to chamber view or Smart TV mode
  const effectiveView = isChamberStaffOrOwner
    ? (currentView === 'tv_view' ? 'tv_view' : 'chamber_dashboard')
    : currentView;

  // If Smart TV display view is active, render TV view directly
  if (effectiveView === 'tv_view') {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="p-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 px-4">
          <span>Smart TV Mode (Press F11 for full TV display)</span>
          <button
            onClick={() => setCurrentView(isChamberStaffOrOwner ? 'chamber_dashboard' : 'home')}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer"
          >
            ← Exit TV Mode
          </button>
        </div>
        <SmartTvDisplay />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between text-slate-900 selection:bg-blue-600 selection:text-white" id="tokennow-app-root">
      {/* Header */}
      <Header />

      {/* Main Content View Switcher */}
      <main className="flex-1">
        {effectiveView === 'home' && (
          <PatientHome
            onSelectDoctor={(d) => setSelectedDoctorForDetails(d)}
            onSelectChamber={(c) => setSelectedChamberForDetails(c)}
            onTrackToken={handleOpenTracker}
          />
        )}

        {effectiveView === 'explore' && (
          <PatientExplore
            onSelectDoctor={(d) => setSelectedDoctorForDetails(d)}
            onSelectChamber={(c) => setSelectedChamberForDetails(c)}
          />
        )}

        {effectiveView === 'appointments' && (
          <ProtectedRoute allowedRoles={['PATIENT', 'ADMIN']}>
            <PatientAppointments
              onTrackToken={handleOpenTracker}
              onViewPass={handleViewPass}
            />
          </ProtectedRoute>
        )}

        {effectiveView === 'family' && (
          <ProtectedRoute allowedRoles={['PATIENT', 'ADMIN']}>
            <FamilyProfileManager />
          </ProtectedRoute>
        )}

        {effectiveView === 'chamber_dashboard' && (
          <ProtectedRoute allowedRoles={['CHAMBER_OWNER', 'RECEPTIONIST', 'ADMIN']}>
            <ChamberDashboard />
          </ProtectedRoute>
        )}

        {effectiveView === 'doctor_dashboard' && (
          <ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}>
            <DoctorDashboard />
          </ProtectedRoute>
        )}

        {effectiveView === 'admin_dashboard' && (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        )}
      </main>

      {/* Footer - only shown for public patient/visitor views */}
      {!isChamberStaffOrOwner && canonicalRole !== 'ADMIN' && <Footer />}

      {/* Mobile Sticky Bottom Navigation - only for patient/visitor views */}
      {canonicalRole === 'PATIENT' && <MobileBottomNav />}

      {/* Real-time Push Alert Banner */}
      <LiveCallAlertToast />
      <ApproachingAlertToast />

      {/* Global Modals */}
      <AuthModal />
      <SecretAdminGateway />
      <ChamberRegistrationModal />
      <NotificationSettingsModal
        isOpen={isNotificationModalOpen}
        onClose={closeNotificationModal}
      />
      <VoiceSearchModal onSearchVoiceResult={handleVoiceSearchResult} />

      {/* Doctor Details Modal */}
      <DoctorDetailsModal
        doctor={selectedDoctorForDetails}
        chamber={chambers.find((c) => c.id === selectedDoctorForDetails?.chamberId)}
        onClose={() => setSelectedDoctorForDetails(null)}
        onBookToken={handleStartBooking}
      />

      {/* Chamber Details Modal */}
      <ChamberDetailsModal
        chamber={selectedChamberForDetails}
        doctors={doctors}
        onClose={() => setSelectedChamberForDetails(null)}
        onSelectDoctor={handleStartBooking}
      />

      {/* ₹20 Token Reservation & 3-Minute Hold Modal */}
      <TokenReservationModal
        doctor={selectedDoctorForBooking}
        chamber={chambers.find((c) => c.id === selectedDoctorForBooking?.chamberId)}
        onClose={() => setSelectedDoctorForBooking(null)}
        onBookingSuccess={handleBookingSuccess}
      />

      {/* Payment Success & Digital Token Pass Modal */}
      <PaymentSuccessModal
        token={successToken}
        doctor={successDoctor}
        chamber={successChamber}
        onClose={() => setSuccessToken(null)}
        onTrackToken={handleOpenTracker}
      />

      {/* Live Turn Queue Tracker Modal */}
      <LiveQueueTrackerModal
        tokenIdOrRef={activeTrackingTokenRef}
        onClose={() => setActiveTrackingTokenRef(null)}
      />

      {/* Reception / Counter Walk-In Token Modal */}
      <WalkInTokenModal
        isOpen={isWalkInModalOpen}
        chamber={
          chambers.find((c) => c.id === selectedChamberId) ||
          chambers.find((c) => c.id === currentUser?.linkedChamberId) ||
          chambers[0] ||
          null
        }
        doctors={doctors}
        onClose={closeWalkInModal}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}

