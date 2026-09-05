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
import { ChamberPublicPage } from './components/chamber/ChamberPublicPage';
import { DoctorDashboard } from './components/doctor/DoctorDashboard';
import { SmartTvDisplay } from './components/tv/SmartTvDisplay';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';

import type { Doctor, Chamber, Token, DoctorSession, PublicChamberDoctor } from './types/index';
import { api } from './utils/api';

import { ProtectedRoute } from './components/common/ProtectedRoute';
import { normalizeRole } from './types/rbac';

const MainAppContent: React.FC = () => {
  const {
    currentUser,
    currentView,
    setCurrentView,
    chambers,
    doctors,
    tokens,
    refreshData,
    showToast,
    selectedChamberId,
    setSearchQuery,
    isVoiceModalOpen,
    closeVoiceModal,
    isNotificationModalOpen,
    closeNotificationModal,
    isWalkInModalOpen,
    closeWalkInModal,
    openAuthModal,
    adminToken,
  } = useApp();

  // Active modal selections
  const [selectedDoctorForDetails, setSelectedDoctorForDetails] = useState<Doctor | null>(null);
  const [selectedChamberForDetails, setSelectedChamberForDetails] = useState<Chamber | null>(null);
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState<Doctor | null>(null);
  const [selectedSessionForBooking, setSelectedSessionForBooking] = useState<DoctorSession | null>(null);
  const [successToken, setSuccessToken] = useState<Token | null>(null);
  const [successDoctor, setSuccessDoctor] = useState<Doctor | null>(null);
  const [successChamber, setSuccessChamber] = useState<Chamber | null>(null);
  const [activeTrackingTokenRef, setActiveTrackingTokenRef] = useState<string | null>(null);

  // Active chamber public slug from URL (/chamber/:slug, #/chamber/:slug, or ?chamber=slug)
  const [activeChamberSlug, setActiveChamberSlug] = useState<string | null>(() => {
    const path = window.location.pathname;
    if (path.startsWith('/chamber/')) {
      return path.replace(/^\/chamber\//, '').split('/')[0].split('?')[0].trim() || null;
    }
    const hash = window.location.hash;
    if (hash.includes('/chamber/')) {
      const parts = hash.split('/chamber/');
      return parts[1]?.split('/')[0]?.split('?')[0]?.trim() || null;
    }
    const params = new URLSearchParams(window.location.search);
    return params.get('chamber') || null;
  });

  const [pendingPublicDoctor, setPendingPublicDoctor] = useState<{
    doctor: PublicChamberDoctor;
    session?: DoctorSession;
  } | null>(null);

  // Synchronize URL changes with activeChamberSlug
  React.useEffect(() => {
    const handleUrlChange = () => {
      const path = window.location.pathname;
      if (path.startsWith('/chamber/')) {
        const slug = path.replace(/^\/chamber\//, '').split('/')[0].split('?')[0].trim();
        if (slug) {
          setActiveChamberSlug(slug);
          return;
        }
      }
      const hash = window.location.hash;
      if (hash.includes('/chamber/')) {
        const parts = hash.split('/chamber/');
        const slug = parts[1]?.split('/')[0]?.split('?')[0]?.trim();
        if (slug) {
          setActiveChamberSlug(slug);
          return;
        }
      }
      const params = new URLSearchParams(window.location.search);
      const qSlug = params.get('chamber');
      if (qSlug) {
        setActiveChamberSlug(qSlug);
        return;
      }
      if (!path.startsWith('/chamber/') && !hash.includes('/chamber/')) {
        setActiveChamberSlug(null);
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // When user logs in, if they initiated booking from public chamber page, proceed to reservation
  React.useEffect(() => {
    if (currentUser && currentUser.role === 'patient' && pendingPublicDoctor) {
      const { doctor, session } = pendingPublicDoctor;
      const resolvedDoc = (doctors.find((d) => d.id === doctor.id) || doctor) as Doctor;
      setSelectedDoctorForBooking(resolvedDoc);
      setSelectedSessionForBooking(session || null);
      setPendingPublicDoctor(null);
    }
  }, [currentUser, pendingPublicDoctor, doctors]);

  const handleStartBookingFromPublicPage = (doctor: PublicChamberDoctor, session?: DoctorSession) => {
    if (!currentUser || currentUser.role !== 'patient') {
      setPendingPublicDoctor({ doctor, session });
      openAuthModal('patient');
      showToast('Authentication Required', 'Please sign in or register to reserve your token.', 'warning');
      return;
    }

    const resolvedDoc = (doctors.find((d) => d.id === doctor.id) || doctor) as Doctor;
    setSelectedDoctorForBooking(resolvedDoc);
    setSelectedSessionForBooking(session || null);
  };

  // Handle gateway return URL and tracking URL
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paymentSuccess = params.get('payment_success');
    const tokenId = params.get('token_id');
    const tokenNum = params.get('token_num');
    const trackParam = params.get('track');
    const path = window.location.pathname;

    if (trackParam) {
      setActiveTrackingTokenRef(trackParam);
    } else if (path.startsWith('/track/')) {
      const ref = path.replace(/^\/track\//, '').trim();
      if (ref) {
        setActiveTrackingTokenRef(ref);
      }
    }

    if (paymentSuccess === 'true' && (tokenId || tokenNum)) {
      const refOrId = tokenId || tokenNum || '';
      
      // Fetch fresh server-verified token, doctor, and chamber directly from API
      // to eliminate any reliance on stale client-side state
      api.trackToken(refOrId, adminToken || undefined)
        .then((data) => {
          if (data && data.token) {
            setSuccessToken(data.token);
            if (data.doctor) setSuccessDoctor(data.doctor);
            if (data.chamber) setSuccessChamber(data.chamber);
            showToast('Payment Verified!', `Token ${data.token.tokenNumber} is guaranteed & live in chamber queue!`, 'success');
          }
          refreshData();
        })
        .catch(() => {
          // Resilient fallback: refresh store and locate token
          refreshData().then(() => {
            api.getAllTokens().then((allTokens) => {
              const found = allTokens.find((t) => t.id === tokenId || t.tokenNumber === tokenNum);
              if (found) {
                setSuccessToken(found);
                api.getDoctors().then((allDocs) => {
                  setSuccessDoctor(allDocs.find((d) => d.id === found.doctorId) || null);
                });
                api.getChambers().then((allChams) => {
                  setSuccessChamber(allChams.find((c) => c.id === found.chamberId) || null);
                });
                showToast('Payment Verified!', `Token ${found.tokenNumber} is confirmed!`, 'success');
              }
            }).catch(() => {});
          });
        });

      // Clear search params cleanly without reload
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [refreshData, showToast]);

  const handleStartBooking = (doctor: Doctor, session?: DoctorSession) => {
    if (!currentUser || currentUser.role !== 'patient') {
      openAuthModal('patient');
      showToast('Authentication Required', 'Please sign in or create a patient account to book an OPD token.', 'warning');
      return;
    }
    setSelectedDoctorForBooking(doctor);
    setSelectedSessionForBooking(session || null);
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

  // If viewing a public chamber page via URL or QR scan
  if (activeChamberSlug) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white" id="tokennow-public-chamber-view">
        <ChamberPublicPage
          slug={activeChamberSlug}
          onBookDoctor={handleStartBookingFromPublicPage}
          onBack={() => {
            setActiveChamberSlug(null);
            if (window.location.pathname.startsWith('/chamber/')) {
              window.history.pushState({}, '', '/');
            } else if (window.location.hash.includes('/chamber/')) {
              window.location.hash = '';
            }
          }}
        />

        {/* Global Modals needed during public booking */}
        <AuthModal />
        <NotificationSettingsModal
          isOpen={isNotificationModalOpen}
          onClose={closeNotificationModal}
        />

        {/* ₹20 Token Reservation & 3-Minute Hold Modal */}
        <TokenReservationModal
          doctor={selectedDoctorForBooking}
          chamber={
            chambers.find((c) => c.id === selectedDoctorForBooking?.chamberId) ||
            chambers.find((c) => c.slug === activeChamberSlug)
          }
          session={selectedSessionForBooking}
          onClose={() => {
            setSelectedDoctorForBooking(null);
            setSelectedSessionForBooking(null);
          }}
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

      {/* Mobile Sticky Bottom Navigation - Role-specific tabs */}
      <MobileBottomNav />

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
      <VoiceSearchModal
        isOpen={isVoiceModalOpen}
        onClose={closeVoiceModal}
        onSearchResult={handleVoiceSearchResult}
      />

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
        chamber={
          chambers.find((c) => c.id === selectedDoctorForBooking?.chamberId) ||
          chambers.find((c) => c.slug === activeChamberSlug)
        }
        session={selectedSessionForBooking}
        onClose={() => {
          setSelectedDoctorForBooking(null);
          setSelectedSessionForBooking(null);
        }}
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

