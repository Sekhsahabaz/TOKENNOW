import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Chamber, Doctor, Token, FamilyMember, PlatformUser, DoctorSession } from '../types/index';
import { normalizeRole } from '../types/rbac';
import { api } from '../utils/api';
import { soundEffects } from '../utils/soundEffects';
import { pushNotifications } from '../utils/pushNotifications';
import { translations, type LanguageCode } from '../utils/i18n';
import type { ApproachingAlertData } from '../components/common/ApproachingAlertToast';
import { supabase, withTimeout } from '../lib/supabase';

interface CallAlertData {
  tokenNumber: string;
  tokenId?: string;
  doctorName?: string;
  doctorId?: string;
  chamberId?: string;
  patientName?: string;
  patientPhone?: string;
  isEmergency?: boolean;
  isRecall?: boolean;
}

interface ToastData {
  id: string;
  title: string;
  desc?: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextType {
  currentUser: PlatformUser | null;
  adminToken: string | null;
  currentView: string;
  setCurrentView: (view: string) => void;
  activeTrackTokenId: string | null;
  setActiveTrackTokenId: (id: string | null) => void;
  selectedChamberId: string | null;
  setSelectedChamberId: (id: string | null) => void;
  selectedDoctorId: string | null;
  setSelectedDoctorId: (id: string | null) => void;

  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;

  searchQuery: string;
  setSearchQuery: (query: string) => void;

  isVoiceModalOpen: boolean;
  openVoiceModal: () => void;
  closeVoiceModal: () => void;

  isNotificationModalOpen: boolean;
  openNotificationModal: () => void;
  closeNotificationModal: () => void;

  chambers: Chamber[];
  doctors: Doctor[];
  sessions: DoctorSession[];
  tokens: Token[];
  userTokens: (Token & { doctor?: Doctor; chamber?: Chamber })[];
  familyMembers: FamilyMember[];
  isLoading: boolean;
  authLoading: boolean;
  authError: string | null;

  activeCallAlert: CallAlertData | null;
  dismissCallAlert: () => void;

  activeApproachingAlert: ApproachingAlertData | null;
  dismissApproachingAlert: () => void;

  toasts: ToastData[];
  showToast: (title: string, desc?: string, type?: ToastData['type']) => void;
  removeToast: (id: string) => void;

  isSoundEnabled: boolean;
  toggleSound: () => void;
  isSpeechEnabled: boolean;
  toggleSpeech: () => void;

  isAuthModalOpen: boolean;
  openAuthModal: (role?: PlatformUser['role']) => void;
  closeAuthModal: () => void;

  isSecretAdminModalOpen: boolean;
  openSecretAdminModal: () => void;
  closeSecretAdminModal: () => void;

  isChamberRegistrationModalOpen: boolean;
  openChamberRegistrationModal: () => void;
  closeChamberRegistrationModal: () => void;

  isWalkInModalOpen: boolean;
  openWalkInModal: () => void;
  closeWalkInModal: () => void;

  login: (user: PlatformUser, token?: string) => void;
  logout: () => void;
  refreshData: () => Promise<void>;
  addFamilyMember: (member: Omit<FamilyMember, 'id' | 'accountHolderUserId'>) => Promise<void>;
  removeFamilyMember: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<PlatformUser | null>(() => {
    const saved = localStorage.getItem('tokennow_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    return localStorage.getItem('tokennow_admin_token');
  });

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('tokennow_lang');
    if (saved === 'bn' || saved === 'hi' || saved === 'en') {
      return saved;
    }
    return 'en';
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('tokennow_lang', lang);
  }, []);

  const t = useCallback(
    (key: string): string => {
      return translations[language]?.[key] || translations.en[key] || key;
    },
    [language]
  );

  const [currentView, setCurrentView] = useState<string>('home');
  const [activeTrackTokenId, setActiveTrackTokenId] = useState<string | null>(null);
  const [selectedChamberId, setSelectedChamberId] = useState<string | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [sessions, setSessions] = useState<DoctorSession[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [userTokens, setUserTokens] = useState<(Token & { doctor?: Doctor; chamber?: Chamber })[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeCallAlert, setActiveCallAlert] = useState<CallAlertData | null>(null);
  const [activeApproachingAlert, setActiveApproachingAlert] = useState<ApproachingAlertData | null>(null);
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(true);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState<boolean>(true);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSecretAdminModalOpen, setIsSecretAdminModalOpen] = useState<boolean>(false);
  const [isChamberRegistrationModalOpen, setIsChamberRegistrationModalOpen] = useState<boolean>(false);
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState<boolean>(false);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState<boolean>(false);

  const showToast = useCallback((title: string, desc?: string, type: ToastData['type'] = 'info') => {
    const id = 'toast_' + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, desc, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      soundEffects.setSoundEnabled(next);
      pushNotifications.savePreferences({ soundEnabled: next });
      return next;
    });
  }, []);

  const toggleSpeech = useCallback(() => {
    setIsSpeechEnabled((prev) => {
      const next = !prev;
      soundEffects.setSpeechEnabled(next);
      pushNotifications.savePreferences({ speechEnabled: next });
      return next;
    });
  }, []);

  const refreshData = useCallback(async (retryCount = 0) => {
    try {
      const [chambersData, doctorsData, sessionsData, tokensData] = await Promise.all([
        api.getChambers(adminToken || undefined),
        api.getDoctors(),
        api.getSessions().catch(() => []),
        api.getAllTokens().catch(() => []),
      ]);
      setChambers(chambersData);
      setDoctors(doctorsData);
      setSessions(sessionsData);
      setTokens(tokensData);

      if (currentUser?.id || currentUser?.phone) {
        const tokens = await api.getPatientTokens({
          userId: currentUser.id,
          phone: currentUser.phone,
        });
        setUserTokens(tokens);

        if (currentUser.role === 'patient') {
          const fam = await api.getFamilyMembers(currentUser.id);
          setFamilyMembers(fam);
        }
      }
    } catch (err: any) {
      if (err instanceof TypeError && err.message === 'Failed to fetch' && retryCount < 3) {
        // Retry silently in case of temporary dev server restart
        setTimeout(() => refreshData(retryCount + 1), 2000);
        return;
      }
      console.error('Error fetching TokenNow data:', err);
    } finally {
      if (retryCount === 0 || (retryCount > 0 && isLoading)) {
        setIsLoading(false);
      }
    }
  }, [adminToken, currentUser?.id, currentUser?.phone, currentUser?.role]);

  // Initial load
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Persistent Server-Sent Events (SSE) listener
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');

      eventSource.addEventListener('STATE_CHANGED', () => {
        refreshData();
      });

      eventSource.addEventListener('TOKEN_CALLED', (e) => {
        try {
          const data: CallAlertData = JSON.parse(e.data);
          if (data.tokenNumber) {
            // Trigger Web Audio API Chime & Speech
            soundEffects.announceToken(data.tokenNumber, data.doctorName, data.isEmergency);
            setActiveCallAlert(data);
          }
          refreshData();
        } catch (err) {
          console.error('Error handling TOKEN_CALLED event', err);
        }
      });

      eventSource.addEventListener('TOKEN_APPROACHING', (e) => {
        try {
          const data: ApproachingAlertData & { patientUserId?: string; patientPhone?: string } = JSON.parse(e.data);
          if (data && data.tokenNumber) {
            const isUserToken =
              (currentUser?.id && data.patientUserId === currentUser.id) ||
              (currentUser?.phone && data.patientPhone === currentUser.phone) ||
              userTokens.some((ut) => ut.id === data.tokenId || ut.tokenNumber === data.tokenNumber) ||
              activeTrackTokenId === data.tokenId ||
              data.tokenId === 'test_demo_token' ||
              data.tokenId === 'test_token_sample';

            if (isUserToken) {
              pushNotifications.triggerApproachingAlert({
                tokenId: data.tokenId,
                tokenNumber: data.tokenNumber,
                patientName: data.patientName || 'Patient',
                doctorName: data.doctorName,
                chamberName: data.chamberName,
                chamberArea: data.chamberArea,
                tokensAhead: data.tokensAhead,
                estimatedMinutes: data.estimatedMinutes,
                onClickTrack: () => {
                  setActiveTrackTokenId(data.tokenId);
                  setCurrentView('appointments');
                },
              });

              setActiveApproachingAlert(data);
            }
          }
        } catch (err) {
          console.error('Error handling TOKEN_APPROACHING event', err);
        }
      });

      eventSource.onerror = () => {
        // Fallback reconnection handled automatically by browser
      };
    } catch {
      // Ignore
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [activeTrackTokenId, currentUser?.id, currentUser?.phone, refreshData, userTokens]);

  // Keyboard shortcut Ctrl+Shift+A for secret admin console
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsSecretAdminModalOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Listen to Supabase Auth state with timeout guards & terminating states
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        setAuthLoading(true);
        setAuthError(null);
        const { data: { session }, error } = await withTimeout(
          supabase.auth.getSession(),
          6000,
          'Supabase session initial restoration timed out'
        );
        if (error) throw error;
        if (session?.user && isMounted) {
          await handleSupabaseUser(session.user, session.access_token);
        } else if (isMounted) {
          // No active session found
          setCurrentUser(null);
          setAdminToken(null);
          localStorage.removeItem('tokennow_user');
          localStorage.removeItem('tokennow_admin_token');
        }
      } catch (err: any) {
        console.warn('Initial session check notice:', err);
        if (isMounted) {
          setAuthError(err?.message || 'Authentication service error');
        }
      } finally {
        if (isMounted) {
          setAuthLoading(false);
        }
      }
    };

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        await handleSupabaseUser(session.user, session.access_token);
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setAdminToken(null);
        localStorage.removeItem('tokennow_user');
        localStorage.removeItem('tokennow_admin_token');
        setAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSupabaseUser = async (user: any, sessionToken?: string) => {
    try {
      setAuthLoading(true);
      setAuthError(null);

      // Save token if available
      if (sessionToken) {
        setAdminToken(sessionToken);
        localStorage.setItem('tokennow_admin_token', sessionToken);
      }

      // Query profiles table for role
      const { data: profile, error } = await withTimeout(
        supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle(),
        6000,
        'Profile query timed out'
      ).catch((err) => {
        console.warn('Profile fetch fallback triggered:', err);
        return { data: null, error: err };
      });

      const rawRole = profile?.role || (user.user_metadata?.role as string) || 'PATIENT';
      const canonical = normalizeRole(rawRole);
      const legacyRole: PlatformUser['role'] =
        canonical === 'ADMIN' ? 'super_admin' :
        canonical === 'CHAMBER_OWNER' ? 'chamber_admin' :
        canonical === 'DOCTOR' ? 'doctor' : 'patient';

      const platformUser: PlatformUser = {
        id: user.id,
        name: profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        email: profile?.email || user.email,
        phone: profile?.phone || user.phone || '',
        photoURL: profile?.avatar_url || undefined,
        role: legacyRole,
        linkedChamberId: profile?.linked_chamber_id,
        linkedDoctorId: profile?.linked_doctor_id,
      };

      setCurrentUser(platformUser);
      localStorage.setItem('tokennow_user', JSON.stringify(platformUser));

      // Asynchronously upsert profile to Supabase if missing
      if (!profile && !error) {
        Promise.resolve(
          supabase
            .from('profiles')
            .upsert({
              id: user.id,
              full_name: platformUser.name,
              email: platformUser.email || null,
              phone: platformUser.phone || null,
              role: canonical,
            })
        )
          .then(() => {})
          .catch((e) => console.warn('Background profile sync warning:', e));
      }


      // Backend sync
      api.syncUser(platformUser).catch(() => {});
    } catch (err: any) {
      console.warn('Supabase user sync error:', err);
      setAuthError(err?.message || 'Failed to synchronize profile');
    } finally {
      setAuthLoading(false);
    }
  };

  const login = useCallback((user: PlatformUser, token?: string) => {
    setCurrentUser(user);
    localStorage.setItem('tokennow_user', JSON.stringify(user));
    api.syncUser(user).catch(() => {});
    if (token) {
      setAdminToken(token);
      localStorage.setItem('tokennow_admin_token', token);
    }
    if (user.role === 'chamber_admin') {
      setCurrentView('chamber_dashboard');
    } else if (user.role === 'doctor') {
      setCurrentView('doctor_dashboard');
    } else if (user.role === 'super_admin') {
      setCurrentView('admin_dashboard');
    } else {
      setCurrentView('home');
    }
    showToast(`Welcome, ${user.name}`, `Signed in as ${user.role.replace('_', ' ').toUpperCase()}`, 'success');
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signout error:', e);
    }
    setCurrentUser(null);
    setAdminToken(null);
    localStorage.removeItem('tokennow_user');
    localStorage.removeItem('tokennow_admin_token');
    setCurrentView('home');
    showToast('Signed out', 'You have been safely signed out.', 'info');
  }, [showToast]);

  const dismissCallAlert = useCallback(() => {
    setActiveCallAlert(null);
  }, []);

  const dismissApproachingAlert = useCallback(() => {
    setActiveApproachingAlert(null);
  }, []);

  const addFamilyMember = useCallback(
    async (member: Omit<FamilyMember, 'id' | 'accountHolderUserId'>) => {
      if (!currentUser) return;
      try {
        const created = await api.addFamilyMember({
          ...member,
          accountHolderUserId: currentUser.id,
        });
        setFamilyMembers((prev) => [...prev, created]);
      } catch (err) {
        console.error('Error adding family member:', err);
      }
    },
    [currentUser]
  );

  const removeFamilyMember = useCallback(async (id: string) => {
    try {
      await api.deleteFamilyMember(id);
      setFamilyMembers((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error('Error removing family member:', err);
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        adminToken,
        currentView,
        setCurrentView,
        activeTrackTokenId,
        setActiveTrackTokenId,
        selectedChamberId,
        setSelectedChamberId,
        selectedDoctorId,
        setSelectedDoctorId,

        language,
        setLanguage,
        t,

        searchQuery,
        setSearchQuery,

        isVoiceModalOpen,
        openVoiceModal: () => setIsVoiceModalOpen(true),
        closeVoiceModal: () => setIsVoiceModalOpen(false),

        isNotificationModalOpen,
        openNotificationModal: () => setIsNotificationModalOpen(true),
        closeNotificationModal: () => setIsNotificationModalOpen(false),

        chambers,
        doctors,
        sessions,
        tokens,
        userTokens,
        familyMembers,
        isLoading,
        authLoading,
        authError,

        activeCallAlert,
        dismissCallAlert,

        activeApproachingAlert,
        dismissApproachingAlert,

        toasts,
        showToast,
        removeToast,

        isSoundEnabled,
        toggleSound,
        isSpeechEnabled,
        toggleSpeech,

        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),

        isSecretAdminModalOpen,
        openSecretAdminModal: () => setIsSecretAdminModalOpen(true),
        closeSecretAdminModal: () => setIsSecretAdminModalOpen(false),

        isChamberRegistrationModalOpen,
        openChamberRegistrationModal: () => setIsChamberRegistrationModalOpen(true),
        closeChamberRegistrationModal: () => setIsChamberRegistrationModalOpen(false),

        isWalkInModalOpen,
        openWalkInModal: () => setIsWalkInModalOpen(true),
        closeWalkInModal: () => setIsWalkInModalOpen(false),

        login,
        logout,
        refreshData,
        addFamilyMember,
        removeFamilyMember,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
