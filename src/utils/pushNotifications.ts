/**
 * TokenNow Push Notification & Turn Proximity Alert Manager
 * Handles browser Web Notifications, background turn proximity calculation,
 * local storage preferences, and simulated SMS/WhatsApp dispatch.
 */

import { soundEffects } from './soundEffects';

export interface NotificationLog {
  id: string;
  tokenId: string;
  tokenNumber: string;
  patientName: string;
  doctorName?: string;
  chamberName?: string;
  type: 'approaching' | 'called' | 'delayed' | 'test';
  tokensAhead?: number;
  estimatedMinutes?: number;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface NotificationPreferences {
  enabled: boolean;
  alertThresholdTokens: number; // e.g., 3 tokens away
  soundEnabled: boolean;
  speechEnabled: boolean;
  notifyOnDelayed: boolean;
}

const PREF_KEY = 'tokennow_push_preferences';
const LOG_KEY = 'tokennow_notification_history';
const NOTIFIED_CACHE_KEY = 'tokennow_notified_tokens';

class PushNotificationManager {
  private prefs: NotificationPreferences;
  private notifiedTokens: Set<string>; // Set of "tokenId_threshold" keys already notified

  constructor() {
    this.prefs = this.loadPreferences();
    this.notifiedTokens = this.loadNotifiedTokens();
  }

  public loadPreferences(): NotificationPreferences {
    if (typeof window === 'undefined') {
      return {
        enabled: true,
        alertThresholdTokens: 3,
        soundEnabled: true,
        speechEnabled: true,
        notifyOnDelayed: true,
      };
    }
    try {
      const saved = localStorage.getItem(PREF_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Ignore
    }
    return {
      enabled: true,
      alertThresholdTokens: 3,
      soundEnabled: true,
      speechEnabled: true,
      notifyOnDelayed: true,
    };
  }

  public savePreferences(newPrefs: Partial<NotificationPreferences>): NotificationPreferences {
    this.prefs = { ...this.prefs, ...newPrefs };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs));
      } catch {
        // Ignore
      }
    }
    return this.prefs;
  }

  public getPreferences(): NotificationPreferences {
    return this.prefs;
  }

  private loadNotifiedTokens(): Set<string> {
    if (typeof window === 'undefined') return new Set();
    try {
      const saved = sessionStorage.getItem(NOTIFIED_CACHE_KEY);
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch {
      // Ignore
    }
    return new Set();
  }

  private markAsNotified(key: string): void {
    this.notifiedTokens.add(key);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(NOTIFIED_CACHE_KEY, JSON.stringify(Array.from(this.notifiedTokens)));
      } catch {
        // Ignore
      }
    }
  }

  public isPermissionSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  public getPermissionStatus(): NotificationPermission {
    if (!this.isPermissionSupported()) return 'denied';
    return Notification.permission;
  }

  public async requestPermission(): Promise<boolean> {
    if (!this.isPermissionSupported()) return false;
    try {
      const perm = await Notification.requestPermission();
      return perm === 'granted';
    } catch (err) {
      console.warn('Could not request notification permission', err);
      return false;
    }
  }

  public logNotification(item: Omit<NotificationLog, 'id' | 'timestamp' | 'read'>): NotificationLog {
    const entry: NotificationLog = {
      ...item,
      id: 'notif_' + Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toISOString(),
      read: false,
    };

    if (typeof window !== 'undefined') {
      try {
        const history = this.getNotificationHistory();
        const updated = [entry, ...history].slice(0, 50); // Keep last 50
        localStorage.setItem(LOG_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }
    return entry;
  }

  public getNotificationHistory(): NotificationLog[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(LOG_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  public markAsRead(id: string): void {
    if (typeof window === 'undefined') return;
    try {
      const history = this.getNotificationHistory().map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      localStorage.setItem(LOG_KEY, JSON.stringify(history));
    } catch {
      // Ignore
    }
  }

  public markAllAsRead(): void {
    if (typeof window === 'undefined') return;
    try {
      const history = this.getNotificationHistory().map((n) => ({ ...n, read: true }));
      localStorage.setItem(LOG_KEY, JSON.stringify(history));
    } catch {
      // Ignore
    }
  }

  public clearHistory(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(LOG_KEY);
    } catch {
      // Ignore
    }
  }

  /**
   * Triggers an approaching alert for a token that is N turns away
   */
  public triggerApproachingAlert(params: {
    tokenId: string;
    tokenNumber: string;
    patientName: string;
    doctorName?: string;
    chamberName?: string;
    chamberArea?: string;
    tokensAhead: number;
    estimatedMinutes: number;
    force?: boolean;
    onClickTrack?: () => void;
  }): boolean {
    const {
      tokenId,
      tokenNumber,
      patientName,
      doctorName,
      chamberName,
      chamberArea,
      tokensAhead,
      estimatedMinutes,
      force,
    } = params;

    const cacheKey = `${tokenId}_ahead_${tokensAhead}`;
    if (!force && this.notifiedTokens.has(cacheKey)) {
      return false; // Already notified for this exact proximity step
    }

    this.markAsNotified(cacheKey);

    const docStr = doctorName ? `Dr. ${doctorName.replace(/^Dr\.?\s*/i, '')}` : 'your doctor';
    const locStr = chamberName ? `${chamberName}${chamberArea ? `, ${chamberArea}` : ''}` : 'the clinic';

    let title = `⚠️ Token ${tokenNumber}: Only ${tokensAhead} ${tokensAhead === 1 ? 'turn' : 'turns'} away!`;
    if (tokensAhead === 1) {
      title = `🔔 Token ${tokenNumber}: You are NEXT in line!`;
    }

    const body = `You are ${tokensAhead} tokens away for ${docStr} at ${locStr}. Approx. ${estimatedMinutes} mins remaining. Please head to the clinic now.`;

    // 1. Play Sound & Speech Alert
    if (this.prefs.soundEnabled) {
      soundEffects.playHospitalChime();
    }
    if (this.prefs.speechEnabled) {
      soundEffects.speakTokenAnnouncement(
        tokenNumber,
        `${doctorName || 'Doctor'}. You are ${tokensAhead} turns away at ${chamberName || 'the clinic'}. Please start heading to the chamber.`
      );
    }

    // 2. Trigger System Web Push Notification (if granted)
    if (this.isPermissionSupported() && Notification.permission === 'granted') {
      try {
        const notif = new Notification(title, {
          body,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: `approaching_${tokenId}`,
          requireInteraction: true,
        });

        notif.onclick = () => {
          window.focus();
          if (params.onClickTrack) {
            params.onClickTrack();
          }
          notif.close();
        };
      } catch (err) {
        console.warn('Failed to fire system notification', err);
      }
    }

    // 3. Save to in-app history log
    this.logNotification({
      tokenId,
      tokenNumber,
      patientName,
      doctorName,
      chamberName,
      type: 'approaching',
      tokensAhead,
      estimatedMinutes,
      message: body,
    });

    return true;
  }

  /**
   * Helper to fire a demo/test push notification
   */
  public triggerTestNotification(): void {
    this.triggerApproachingAlert({
      tokenId: 'test_token_sample',
      tokenNumber: 'P-04',
      patientName: 'Self',
      doctorName: 'Dr. Debasis Mukherjee (MD)',
      chamberName: 'LifeCare Clinic',
      chamberArea: 'Court Road, Purulia',
      tokensAhead: 3,
      estimatedMinutes: 25,
      force: true,
    });
  }
}

export const pushNotifications = new PushNotificationManager();
