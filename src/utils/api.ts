import type { 
  Chamber, 
  Doctor, 
  Token, 
  FamilyMember, 
  PlatformUser, 
  PlatformStats, 
  Review, 
  ReviewSummary, 
  DoctorSession,
  PaymentOrder,
  PlatformTransaction,
  ChamberEarning,
  PaymentRefund,
  ReconciliationAnomaly,
  FinancialAnalyticsSummary,
  TokenBookingStatusInfo,
  ChamberBookingSettings,
  ChamberNotification,
  ChamberNotificationSettings,
  PublicChamberData,
  ChamberQrAnalytics
} from '../types/index';

const API_BASE = '/api';

export function getAuthHeaders(customToken?: string): Record<string, string> {
  let token = (customToken && customToken.trim()) ||
              localStorage.getItem('tokennow_admin_token') || 
              localStorage.getItem('tokennow_chamber_token') || 
              localStorage.getItem('tokennow_user_token') || 
              localStorage.getItem('tokennow_auth_token') ||
              localStorage.getItem('tokennow_token') ||
              localStorage.getItem('token');

  const headers: Record<string, string> = {};

  try {
    const savedUser = localStorage.getItem('tokennow_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      if (parsed?.id) headers['X-User-Id'] = parsed.id;
      if (parsed?.linkedChamberId) headers['X-Linked-Chamber-Id'] = parsed.linkedChamberId;
      if (!token && (parsed?.token || parsed?.access_token || parsed?.sessionToken)) {
        token = parsed.token || parsed.access_token || parsed.sessionToken;
      }
    }
  } catch {}

  // Fallback: check for Supabase auth session token in localStorage
  if (!token && typeof window !== 'undefined' && window.localStorage) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.access_token) {
              token = parsed.access_token;
              break;
            }
          }
        }
      }
    } catch {}
  }

  if (token) headers['Authorization'] = `Bearer ${token}`;

  return headers;
}

export const api = {
  // Authentication & Session Login
  async adminLogin(credentials: { email?: string; password?: string }): Promise<{ success: boolean; token: string; user: PlatformUser; role: string }> {
    const res = await fetch(`${API_BASE}/auth/admin-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Invalid admin authentication credentials');
    return json;
  },

  async login(credentials: { email?: string; phone?: string; password?: string; role?: string }): Promise<{ success: boolean; token: string; user: PlatformUser; role: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Authentication failed');
    return json;
  },

  async register(data: { name?: string; email?: string; phone?: string; password?: string; role?: string }): Promise<{ success: boolean; token: string; user: PlatformUser; role: string }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Registration failed');
    return json;
  },

  // Doctor Sessions & Booking Windows
  async getSessions(params?: {
    chamberId?: string;
    doctorId?: string;
    date?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
  }): Promise<DoctorSession[]> {
    const searchParams = new URLSearchParams();
    if (params?.chamberId) searchParams.set('chamberId', params.chamberId);
    if (params?.doctorId) searchParams.set('doctorId', params.doctorId);
    if (params?.date) searchParams.set('date', params.date);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    if (params?.status) searchParams.set('status', params.status);

    const res = await fetch(`${API_BASE}/sessions?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch sessions');
    return res.json();
  },

  async getSession(id: string): Promise<DoctorSession & { tokens: Token[]; doctor: Doctor; chamber: Chamber }> {
    const res = await fetch(`${API_BASE}/sessions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch session');
    return res.json();
  },

  async createSession(data: Partial<DoctorSession>): Promise<DoctorSession> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create session');
    return json;
  },

  async generateUpcomingSessions(days = 7): Promise<{ success: boolean; count: number; message: string }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/sessions/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ days }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to generate sessions');
    return json;
  },

  async updateSessionStatus(
    id: string,
    data: {
      status?: DoctorSession['status'];
      manualBookingOverride?: DoctorSession['manualBookingOverride'];
      delayMinutes?: number;
      delayNotice?: string;
    }
  ): Promise<{ success: boolean; session: DoctorSession }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/sessions/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update session');
    return json;
  },

  async toggleSessionBooking(
    id: string,
    override: 'OPEN' | 'CLOSED' | 'PAUSED' | 'MANUAL_ON' | 'MANUAL_OFF' | null
  ): Promise<{ success: boolean; session: DoctorSession }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/sessions/${id}/toggle-booking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ override }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to toggle session booking');
    return json;
  },

  // Token Booking Control & Authoritative Status
  async getSessionTokenBookingStatus(sessionId: string): Promise<{
    success: boolean;
    session: DoctorSession;
    tokenStatus: TokenBookingStatusInfo;
    doctor: any;
    chamber: any;
  }> {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/token-status`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to get session token status');
    return json;
  },

  async updateSessionTokenSettings(
    sessionId: string,
    data: {
      chamberId?: string;
      bookingMode?: 'AUTOMATIC' | 'MANUAL';
      advanceBookingMinutes?: number;
      autoCloseMinutesBefore?: number;
      onlineTokenLimit?: number;
      offlineTokenLimit?: number;
      maxTokens?: number;
      allowWalkins?: boolean;
      allowOnlineBooking?: boolean;
      saveAsChamberDefault?: boolean;
    }
  ): Promise<{
    success: boolean;
    session: DoctorSession;
    tokenStatus: TokenBookingStatusInfo;
    message: string;
  }> {
    const authHeaders = getAuthHeaders();
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };

    const res = await fetch(`${API_BASE}/chamber/sessions/${sessionId}/token-settings`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update token settings');
    return json;
  },

  async overrideSessionTokenBooking(
    sessionId: string,
    data: {
      chamberId?: string;
      override: 'MANUAL_ON' | 'MANUAL_OFF' | 'AUTO';
      reason?: string;
      actor?: string;
    }
  ): Promise<{
    success: boolean;
    session: DoctorSession;
    tokenStatus: TokenBookingStatusInfo;
    message: string;
  }> {
    const authHeaders = getAuthHeaders();
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };

    const res = await fetch(`${API_BASE}/chamber/sessions/${sessionId}/token-booking/override`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to override session token booking');
    return json;
  },

  async getChamberTokenBookingSettings(chamberId?: string): Promise<{
    success: boolean;
    chamberId: string;
    chamberName: string;
    bookingSettings: ChamberBookingSettings;
    tokenSettings: any;
  }> {
    const authHeaders = getAuthHeaders();
    const headers: Record<string, string> = { ...authHeaders };

    const query = chamberId ? `?chamberId=${chamberId}` : '';
    const res = await fetch(`${API_BASE}/chamber/settings/token-booking${query}`, { headers });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to fetch chamber booking settings');
    return json;
  },

  async updateChamberTokenBookingSettings(data: {
    chamberId?: string;
    defaultMode?: 'AUTOMATIC' | 'MANUAL';
    advanceBookingMinutes?: number;
    autoCloseMinutesBefore?: number;
    allowWalkins?: boolean;
    allowOnlineBooking?: boolean;
    tokenSettings?: any;
  }): Promise<{
    success: boolean;
    chamberId: string;
    bookingSettings: ChamberBookingSettings;
    tokenSettings: any;
    message: string;
  }> {
    const authHeaders = getAuthHeaders();
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };

    const res = await fetch(`${API_BASE}/chamber/settings/token-booking`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update chamber booking settings');
    return json;
  },

  async callNextSessionToken(sessionId: string, actor?: string): Promise<{ success: boolean; servedToken: Token | null; nextUpcomingToken: Token | null; session: DoctorSession }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/call-next`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to call next session token');
    return json;
  },

  async runStep5Verification(): Promise<any> {
    const res = await fetch(`${API_BASE}/tests/run-step5-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to run Step 5 verification test suite');
    return json;
  },

  // Chambers
  async getChambers(adminToken?: string): Promise<Chamber[]> {
    const headers = getAuthHeaders(adminToken);
    const res = await fetch(`${API_BASE}/chambers`, { headers });
    if (!res.ok) throw new Error('Failed to fetch chambers');
    return res.json();
  },

  async getChamber(id: string): Promise<Chamber & { doctors: Doctor[] }> {
    const res = await fetch(`${API_BASE}/chambers/${id}`);
    if (!res.ok) throw new Error('Failed to fetch chamber');
    return res.json();
  },

  async getChamberBySlug(slug: string): Promise<PublicChamberData> {
    const res = await fetch(`${API_BASE}/chambers/slug/${encodeURIComponent(slug)}`);
    const json = await res.json();
    if (!res.ok) {
      const err = new Error(json.error || json.message || 'Chamber not found');
      (err as any).status = res.status;
      (err as any).unavailable = json.unavailable;
      (err as any).notFound = json.notFound;
      (err as any).chamberName = json.chamberName;
      throw err;
    }
    return json;
  },

  async getPublicChamber(slug: string): Promise<PublicChamberData> {
    const res = await fetch(`${API_BASE}/chambers/public/${encodeURIComponent(slug)}`);
    const json = await res.json();
    if (!res.ok) {
      const err = new Error(json.error || json.message || 'Chamber not found');
      (err as any).status = res.status;
      (err as any).unavailable = json.unavailable;
      (err as any).notFound = json.notFound;
      (err as any).chamberName = json.chamberName;
      throw err;
    }
    return json;
  },

  async recordChamberVisit(slug: string, data: { source?: 'qr' | 'web'; action?: 'visit' | 'book_click' }): Promise<{ success: boolean; analytics?: ChamberQrAnalytics }> {
    try {
      const res = await fetch(`${API_BASE}/chambers/${encodeURIComponent(slug)}/record-visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch {
      return { success: false };
    }
  },

  async getAdminChamberQr(chamberId: string): Promise<{
    success: boolean;
    chamberId: string;
    chamberName: string;
    slug: string;
    publicUrl: string;
    qrCodeDataUrl: string;
  }> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}/qr`, {
      method: 'GET',
      headers: { ...getAuthHeaders() },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to fetch chamber QR code');
    return json;
  },

  async downloadAdminChamberQr(chamberId: string, slug: string, format: 'png' | 'svg' = 'png'): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}/qr/download?format=${format}`, {
      method: 'GET',
      headers: { ...getAuthHeaders() },
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || 'Failed to download QR code');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TokenNow-${slug || 'chamber'}-QR.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  },

  async logAdminChamberQrPrint(chamberId: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}/qr/log-print`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    });
    return await res.json().catch(() => ({ success: false }));
  },

  async adminRegenerateChamberQr(chamberId: string): Promise<{ success: boolean; qrPublicUrl: string; qrCodeDataUrl: string }> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}/regenerate-qr`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to regenerate QR code');
    return json;
  },

  async regenerateChamberQr(chamberId: string): Promise<{ success: boolean; qrPublicUrl: string; qrCodeDataUrl: string }> {
    return this.adminRegenerateChamberQr(chamberId);
  },

  async registerChamber(data: {
    name: string;
    area: string;
    fullAddress: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
    landmark?: string;
    website?: string;
    whatsappNumber?: string;
    description?: string;
    imageUrl?: string;
    photoUrl?: string;
    coverImageUrl?: string;
    ownerName: string;
    contactPhone: string;
    email?: string;
    loginId?: string;
    password?: string;
    openingHours?: string;
    facilities?: string[];
    licenceNumber?: string;
    ownerUserId?: string;
    tokenSettings?: any;
    bookingSettings?: any;
  }): Promise<{
    chamber: Chamber;
    user: PlatformUser;
    credentials: {
      loginId: string;
      password: string;
      phone: string;
      email?: string;
      chamberId: string;
      chamberName: string;
      slug: string;
    };
    token?: string;
  }> {
    const res = await fetch(`${API_BASE}/chambers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to register chamber');
    return json;
  },

  async updateChamber(id: string, data: Partial<Chamber>): Promise<Chamber> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update chamber');
    return json;
  },

  async deactivateChamber(id: string): Promise<{ success: boolean; chamber: Chamber }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${id}/deactivate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to deactivate chamber');
    return json;
  },

  async toggleChamberBooking(id: string, status: 'OPEN' | 'CLOSED' | 'PAUSED'): Promise<{ success: boolean; chamber: Chamber }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${id}/booking-toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to toggle booking status');
    return json;
  },

  async getChamberQueue(chamberId: string): Promise<{ chamber: Chamber; doctors: Doctor[]; tokens: Token[]; staff?: any[] }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/queue`, {
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Failed to fetch chamber queue');
    return res.json();
  },

  // Staff Management
  async getChamberStaff(chamberId: string): Promise<any[]> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/staff`, {
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Failed to fetch chamber staff');
    return res.json();
  },

  async addChamberStaff(chamberId: string, data: { name: string; phone: string; email?: string; role?: string }): Promise<any> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to add staff');
    return json;
  },

  async updateChamberStaff(chamberId: string, staffId: string, data: { status: string; role?: string }): Promise<any> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/staff/${staffId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update staff');
    return json;
  },

  async removeChamberStaff(chamberId: string, staffId: string): Promise<{ success: boolean }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/staff/${staffId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to remove staff');
    return json;
  },

  // Doctor Management & Schedules
  async removeDoctorFromChamber(chamberId: string, doctorId: string): Promise<{ success: boolean; doctor: Doctor }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/doctors/${doctorId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to remove doctor from chamber');
    return json;
  },

  async getDoctorSchedules(chamberId: string, doctorId: string): Promise<any[]> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/doctors/${doctorId}/schedules`, {
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Failed to fetch doctor schedules');
    return res.json();
  },

  async saveDoctorSchedules(chamberId: string, doctorId: string, schedules: any[]): Promise<{ success: boolean; schedules: any[] }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/doctors/${doctorId}/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ schedules }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to save schedules');
    return json;
  },

  // Chamber-Specific Doctors Isolation
  async getChamberDoctors(chamberId?: string): Promise<Doctor[]> {
    const authHeaders = getAuthHeaders();
    const url = chamberId
      ? `${API_BASE}/chambers/${chamberId}/doctors`
      : `${API_BASE}/chamber/doctors`;

    const res = await fetch(url, { headers: authHeaders });
    if (!res.ok) {
      if (chamberId) {
        // Fallback to /api/doctors?chamberId=...
        const fallbackRes = await fetch(`${API_BASE}/doctors?chamberId=${chamberId}`);
        if (fallbackRes.ok) return fallbackRes.json();
      }
      throw new Error('Failed to fetch chamber doctors');
    }
    return res.json();
  },

  // Doctors
  async getDoctors(params?: { chamberId?: string; query?: string; specialty?: string }): Promise<Doctor[]> {
    const searchParams = new URLSearchParams();
    if (params?.chamberId) searchParams.set('chamberId', params.chamberId);
    if (params?.query) searchParams.set('query', params.query);
    if (params?.specialty) searchParams.set('specialty', params.specialty);
    const res = await fetch(`${API_BASE}/doctors?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch doctors');
    return res.json();
  },

  async getDoctor(id: string): Promise<Doctor & { chamber: Chamber; waitingCount: number; estimatedWaitMinutes: number }> {
    const res = await fetch(`${API_BASE}/doctors/${id}`);
    if (!res.ok) throw new Error('Failed to fetch doctor');
    return res.json();
  },

  async addDoctor(chamberId: string, data: Partial<Doctor>): Promise<Doctor> {
    const authHeaders = getAuthHeaders();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...authHeaders,
    };

    const res = await fetch(`${API_BASE}/chambers/${chamberId}/doctors`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to add doctor');
    return json;
  },

  async updateDoctor(id: string, data: Partial<Doctor>): Promise<Doctor> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/doctors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update doctor');
    return json;
  },

  async updateDoctorShift(
    doctorId: string,
    params:
      | Doctor['shiftStatus']
      | {
          shiftStatus: Doctor['shiftStatus'];
          delayMinutes?: number;
          statusNote?: string;
          expectedArrivalTime?: string;
          absenceReason?: string;
          arrivedAt?: string;
          actor?: string;
        },
    delayMinutes?: number
  ): Promise<{ doctor: Doctor; message?: string }> {
    const authHeaders = getAuthHeaders();
    const payload = typeof params === 'string' ? { shiftStatus: params, delayMinutes } : params;
    const res = await fetch(`${API_BASE}/doctors/${doctorId}/shift-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update shift status');
    return json;
  },

  // Token Reservation & Booking
  async reserveToken(data: {
    doctorId: string;
    sessionId?: string;
    patientUserId?: string;
    patientName: string;
    patientAge: number;
    patientGender: string;
    patientPhone: string;
    patientBloodGroup?: string;
    relationToAccountHolder?: 'self' | 'spouse' | 'child' | 'parent' | 'other';
  }): Promise<{ 
    token: Token; 
    paymentOrder?: PaymentOrder;
    doctor: Doctor; 
    chamber: Chamber; 
    session?: DoctorSession; 
    reservationExpiresAt: string; 
    bookingFee: number; 
    consultationFeeCash: number 
  }> {
    const res = await fetch(`${API_BASE}/tokens/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to reserve token');
    return json;
  },

  async getPaymentConfig(): Promise<{
    keyId: string;
    isTestMode: boolean;
    currency: string;
    platformFeeInr: number;
    merchantName: string;
    merchantUpiVpa: string;
  }> {
    const res = await fetch(`${API_BASE}/payments/config`);
    if (!res.ok) {
      return {
        keyId: 'cashfree_test_key',
        isTestMode: true,
        currency: 'INR',
        platformFeeInr: 20,
        merchantName: 'TokenNow Healthcare OPD',
        merchantUpiVpa: 'tokennow.care@icici',
      };
    }
    return res.json();
  },

  async createPaymentOrder(tokenId: string): Promise<{
    success: boolean;
    paymentOrder: PaymentOrder;
    keyId: string;
    isTestMode: boolean;
  }> {
    const res = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokenId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create payment order');
    return json;
  },

  async createCashfreeOrder(tokenId: string): Promise<{
    success: boolean;
    paymentOrder: PaymentOrder;
    paymentSessionId: string;
    paymentLink: string;
    cfOrderId: string;
    orderId: string;
    isTestMode: boolean;
    appId: string;
    env: string;
  }> {
    const res = await fetch(`${API_BASE}/payments/cashfree/create-order`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokenId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create Cashfree order');
    return json;
  },

  async verifyCashfreePayment(data: {
    tokenId: string;
    orderId: string;
  }): Promise<{
    success: boolean;
    token: Token;
    paymentOrder: PaymentOrder;
    transaction?: PlatformTransaction;
    doctor: Doctor;
    chamber: Chamber;
    session?: DoctorSession;
    message?: string;
  }> {
    const res = await fetch(`${API_BASE}/payments/cashfree/verify`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to verify Cashfree payment');
    return json;
  },

  async verifyAndConfirmPayment(data: {
    tokenId: string;
    paymentOrderId?: string;
    gatewayPaymentId?: string;
    gatewayOrderId?: string;
    gatewaySignature?: string;
    paymentMethod?: string;
    paymentRef?: string;
  }): Promise<{ 
    success: boolean; 
    token: Token; 
    paymentOrder: PaymentOrder;
    transaction?: PlatformTransaction;
    doctor: Doctor; 
    chamber: Chamber; 
    session?: DoctorSession;
    message?: string;
  }> {
    const res = await fetch(`${API_BASE}/payments/verify-and-confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to confirm payment');
    return json;
  },

  async markPaymentFailed(data: {
    paymentOrderId?: string;
    tokenId?: string;
    reason?: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/payments/mark-failed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async getMyPaymentHistory(params: { userId?: string; phone?: string }): Promise<{
    transactions: PlatformTransaction[];
    orders: PaymentOrder[];
  }> {
    const searchParams = new URLSearchParams();
    if (params.userId) searchParams.set('userId', params.userId);
    if (params.phone) searchParams.set('phone', params.phone);
    const res = await fetch(`${API_BASE}/payments/my-history?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch payment history');
    return res.json();
  },

  async getChamberFinancials(chamberId: string): Promise<{
    chamberId: string;
    chamberName: string;
    totalBookings: number;
    onlineBookingsCount: number;
    walkinBookingsCount: number;
    completedConsultationsCount: number;
    totalGrossPlatformFeeInr: number;
    totalConsultationCashCollectedInr: number;
    earnings: ChamberEarning[];
    settlementStatus: string;
  }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/chambers/${chamberId}/financials`, { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to fetch chamber financials');
    return res.json();
  },

  async getAdminFinancials(token?: string): Promise<{
    summary: FinancialAnalyticsSummary;
    feeConfig: any;
    recentTransactions: PlatformTransaction[];
    recentRefunds: PaymentRefund[];
    anomalies: ReconciliationAnomaly[];
  }> {
    const headers = getAuthHeaders(token);
    const res = await fetch(`${API_BASE}/admin/financials`, { headers });
    if (!res.ok) throw new Error('Failed to fetch admin financials');
    return res.json();
  },

  async processRefund(data: {
    paymentOrderId?: string;
    tokenId?: string;
    reason?: string;
    amountInr?: number;
  }, token?: string): Promise<{
    success: boolean;
    refund: PaymentRefund;
    order: PaymentOrder;
  }> {
    const authHeaders = getAuthHeaders(token);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };
    const res = await fetch(`${API_BASE}/payments/refund`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Refund failed');
    return json;
  },

  async getReconciliationAnomalies(token?: string): Promise<{
    totalAnomalies: number;
    openAnomalies: ReconciliationAnomaly[];
    allAnomalies: ReconciliationAnomaly[];
  }> {
    const headers = getAuthHeaders(token);
    const res = await fetch(`${API_BASE}/payments/reconcile`, { headers });
    if (!res.ok) throw new Error('Failed to fetch reconciliation anomalies');
    return res.json();
  },

  async fixReconciliationAnomaly(data: { anomalyId: string; action: string }, token?: string): Promise<{
    success: boolean;
    anomaly: ReconciliationAnomaly;
  }> {
    const authHeaders = getAuthHeaders(token);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };
    const res = await fetch(`${API_BASE}/payments/reconcile/fix`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to resolve anomaly');
    return json;
  },

  async createWalkInToken(data: {
    chamberId: string;
    doctorId: string;
    sessionId?: string;
    patientName: string;
    patientAge: number;
    patientGender: string;
    patientPhone: string;
    patientBloodGroup?: string;
    paymentMethod?: string;
  }, token?: string): Promise<{ token: Token; doctor: Doctor; chamber: Chamber; session?: DoctorSession }> {
    const authHeaders = getAuthHeaders(token);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders };

    const res = await fetch(`${API_BASE}/tokens/walk-in`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to issue walk-in token');
    return json;
  },

  async trackToken(refOrId: string, token?: string): Promise<{
    token: Token;
    doctor: Doctor;
    chamber: Chamber;
    session?: DoctorSession;
    nowServing: string;
    patientsAhead: number;
    estimatedWaitMinutes: number;
    shiftStatus: string;
    delayMinutes: number;
    delayNotice?: string;
    isAuthorizedOwner?: boolean;
  }> {
    const authHeaders = getAuthHeaders(token);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...authHeaders,
    };
    const res = await fetch(`${API_BASE}/tokens/track/${refOrId}`, {
      headers,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Token not found');
    return json;
  },

  async getPatientTokens(params: { userId?: string; phone?: string }): Promise<(Token & { doctor: Doctor; chamber: Chamber })[]> {
    const searchParams = new URLSearchParams();
    if (params.userId) searchParams.set('userId', params.userId);
    if (params.phone) searchParams.set('phone', params.phone);
    const res = await fetch(`${API_BASE}/patient/tokens?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch patient tokens');
    return res.json();
  },

  async getAllTokens(): Promise<Token[]> {
    const res = await fetch(`${API_BASE}/tokens`);
    if (!res.ok) throw new Error('Failed to fetch all tokens');
    return res.json();
  },

  // Queue Operations
  async callNext(data: { doctorId: string; chamberId?: string; actor?: string }): Promise<{ success: boolean; servedToken: Token | null; nextUpcomingToken: Token | null; doctor: Doctor }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/call-next`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to call next token');
    return json;
  },

  async recallToken(doctorId: string): Promise<{ success: boolean; message: string }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/recall`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ doctorId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to recall');
    return json;
  },

  async skipToken(tokenId: string, reason?: string, actor?: string): Promise<{ success: boolean; message: string }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/skip`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ tokenId, reason, actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to skip token');
    return json;
  },

  async markNoShow(tokenId: string, reason?: string, actor?: string): Promise<{ success: boolean; message: string }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/no-show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ tokenId, reason, actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to mark no show');
    return json;
  },

  async restoreToken(tokenId: string, actor?: string): Promise<{ success: boolean; message: string; token: Token }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ tokenId, actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to restore token');
    return json;
  },

  async serveToken(tokenId: string, actor?: string): Promise<{ success: boolean; token: Token; doctor: Doctor }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/serve-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ tokenId, actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to call token into room');
    return json;
  },

  async emergencyBump(tokenId: string, reason?: string, actor?: string): Promise<{ success: boolean; token: Token; message: string }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/queue/emergency-bump`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ tokenId, reason, actor }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to bump token');
    return json;
  },

  async saveDoctorNotes(tokenId: string, notes: string): Promise<{ success: boolean }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/tokens/${tokenId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ notes }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to save notes');
    return json;
  },

  async completeConsultation(tokenId: string): Promise<{ success: boolean; token: Token }> {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/tokens/${tokenId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to complete consultation');
    return json;
  },

  // Family Members
  async getFamilyMembers(userId: string): Promise<FamilyMember[]> {
    const res = await fetch(`${API_BASE}/family-members?userId=${userId}`);
    if (!res.ok) throw new Error('Failed to fetch family profiles');
    return res.json();
  },

  async addFamilyMember(data: Omit<FamilyMember, 'id'>): Promise<FamilyMember> {
    const res = await fetch(`${API_BASE}/family-members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to save family member');
    return json;
  },

  async deleteFamilyMember(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/family-members/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete family member');
    return res.json();
  },

  // Super Admin
  async verifyAdminPin(passcode: string): Promise<{ success: boolean; token: string; role: string }> {
    const res = await fetch(`${API_BASE}/admin/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Invalid Master Passcode');
    return json;
  },

  async getAdminStats(adminToken?: string): Promise<{ stats: PlatformStats; settings: { platformFee: number; allowRegistration: boolean; announcementTicker: string } }> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: getAuthHeaders(adminToken),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Access Denied');
    return json;
  },

  async getDetailedAnalytics(adminToken?: string): Promise<import('../types/index').SuperAdminAnalytics> {
    const res = await fetch(`${API_BASE}/admin/detailed-analytics`, {
      headers: getAuthHeaders(adminToken),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Access Denied');
    return json;
  },

  async setChamberStatus(adminToken: string, chamberId: string, status: 'active' | 'pending' | 'suspended' | 'rejected', reason?: string): Promise<{ success: boolean; chamber: Chamber }> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(adminToken),
      },
      body: JSON.stringify({ status, reason }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update chamber status');
    return json;
  },

  async deleteChamber(adminToken: string, chamberId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/admin/chambers/${chamberId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(adminToken),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete chamber');
    return json;
  },

  async getAdminAllQueues(adminToken?: string): Promise<{ chambers: Chamber[]; doctors: Doctor[]; tokens: Token[]; auditLogs: unknown[] }> {
    const res = await fetch(`${API_BASE}/admin/all-queues`, {
      headers: getAuthHeaders(adminToken),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Access Denied');
    return json;
  },

  async updateAdminSettings(adminToken: string, settings: { platformFee?: number; allowRegistration?: boolean; announcementTicker?: string }): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(adminToken),
      },
      body: JSON.stringify(settings),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update settings');
    return json;
  },

  // Feedback & Reviews
  async getReviews(params?: { doctorId?: string; chamberId?: string; patientUserId?: string }): Promise<Review[]> {
    const searchParams = new URLSearchParams();
    if (params?.doctorId) searchParams.set('doctorId', params.doctorId);
    if (params?.chamberId) searchParams.set('chamberId', params.chamberId);
    if (params?.patientUserId) searchParams.set('patientUserId', params.patientUserId);
    const res = await fetch(`${API_BASE}/reviews?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch reviews');
    return res.json();
  },

  async getReviewSummary(params?: { doctorId?: string; chamberId?: string }): Promise<ReviewSummary> {
    const searchParams = new URLSearchParams();
    if (params?.doctorId) searchParams.set('doctorId', params.doctorId);
    if (params?.chamberId) searchParams.set('chamberId', params.chamberId);
    const res = await fetch(`${API_BASE}/reviews/summary?${searchParams.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch review summary');
    return res.json();
  },

  async submitReview(data: {
    tokenId?: string;
    patientUserId: string;
    patientName: string;
    chamberId: string;
    chamberName: string;
    doctorId: string;
    doctorName: string;
    doctorRating: number;
    chamberRating: number;
    waitTimeRating?: number;
    overallRating?: number;
    comment: string;
    tags?: string[];
    doctorFeedbackPrivate?: string;
    isAnonymous?: boolean;
  }): Promise<{ review: Review; doctor: Doctor; chamber: Chamber }> {
    const res = await fetch(`${API_BASE}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to submit review');
    return json;
  },

  async replyToReview(reviewId: string, reply: { text: string; authorRole: 'chamber_admin' | 'doctor'; authorName: string }): Promise<Review> {
    const res = await fetch(`${API_BASE}/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reply),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to post reply');
    return json;
  },

  // User Profile Synchronization & Persistence
  async syncUser(user: Partial<PlatformUser> & { id: string; name: string }): Promise<{ success: boolean; user: PlatformUser }> {
    const res = await fetch(`${API_BASE}/users/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to sync user');
    return json;
  },

  async getUser(id: string): Promise<PlatformUser> {
    const res = await fetch(`${API_BASE}/users/${id}`);
    if (!res.ok) throw new Error('User not found');
    return res.json();
  },

  // Chamber Real-Time Notifications & Sound Settings
  async getChamberNotifications(chamberId?: string): Promise<{
    success: boolean;
    chamberId: string;
    unreadCount: number;
    settings: ChamberNotificationSettings;
    notifications: ChamberNotification[];
  }> {
    const searchParams = new URLSearchParams();
    if (chamberId) searchParams.set('chamberId', chamberId);
    const res = await fetch(`${API_BASE}/chamber/notifications?${searchParams.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch chamber notifications');
    return res.json();
  },

  async markChamberNotificationRead(notificationId: string): Promise<{ success: boolean; notification: ChamberNotification }> {
    const res = await fetch(`${API_BASE}/chamber/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to mark notification as read');
    return json;
  },

  async markAllChamberNotificationsRead(chamberId?: string): Promise<{ success: boolean; updatedCount: number }> {
    const res = await fetch(`${API_BASE}/chamber/notifications/read-all`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ chamberId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to mark all notifications as read');
    return json;
  },

  async getChamberNotificationSettings(chamberId?: string): Promise<{ success: boolean; settings: ChamberNotificationSettings }> {
    const searchParams = new URLSearchParams();
    if (chamberId) searchParams.set('chamberId', chamberId);
    const res = await fetch(`${API_BASE}/chamber/notification-settings?${searchParams.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch notification settings');
    return res.json();
  },

  async updateChamberNotificationSettings(
    chamberId: string,
    settings: Partial<ChamberNotificationSettings>
  ): Promise<{ success: boolean; settings: ChamberNotificationSettings }> {
    const res = await fetch(`${API_BASE}/chamber/notification-settings`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ chamberId, ...settings }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update notification settings');
    return json;
  },

  async testChamberNotification(chamberId?: string): Promise<{ success: boolean; notification: ChamberNotification }> {
    const res = await fetch(`${API_BASE}/chamber/notifications/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ chamberId }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to trigger test notification');
    return json;
  },

  async getAdminNotifications(): Promise<{ success: boolean; notifications: ChamberNotification[]; unreadCount?: number }> {
    const res = await fetch(`${API_BASE}/admin/notifications`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch admin notifications');
    return res.json();
  },

  async markAdminNotificationRead(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/admin/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark admin notification as read');
    return res.json();
  },

  async markAllAdminNotificationsRead(): Promise<{ success: boolean; updatedCount: number }> {
    const res = await fetch(`${API_BASE}/admin/notifications/read-all`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark all admin notifications as read');
    return res.json();
  },

  async getPatientNotifications(userId?: string, phone?: string): Promise<{ success: boolean; notifications: ChamberNotification[]; unreadCount: number }> {
    const params = new URLSearchParams();
    if (userId) params.set('userId', userId);
    if (phone) params.set('phone', phone);
    const res = await fetch(`${API_BASE}/patient/notifications?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch patient notifications');
    return res.json();
  },

  async markPatientNotificationRead(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/patient/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark notification as read');
    return res.json();
  },

  async markAllPatientNotificationsRead(userId?: string, phone?: string): Promise<{ success: boolean; updatedCount: number }> {
    const res = await fetch(`${API_BASE}/patient/notifications/read-all`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ userId, phone }),
    });
    if (!res.ok) throw new Error('Failed to mark all patient notifications as read');
    return res.json();
  },
};
