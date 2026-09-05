import firebaseConfig from '../../firebase-applet-config.json';
import { db, doc, setDoc, getDoc, updateDoc, deleteDoc } from '../lib/firebase';
import type { Token, Chamber } from '../types/index';

const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID = firebaseConfig.firestoreDatabaseId || '(default)';
const API_KEY = firebaseConfig.apiKey;

export const firestoreService = {
  /**
   * Upsert or update a chamber document in Firestore
   */
  async saveChamber(chamber: Chamber): Promise<void> {
    try {
      const chamberRef = doc(db, 'chambers', chamber.id);
      await setDoc(chamberRef, {
        ...chamber,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      console.log(`[Firestore] Successfully synchronized chamber ${chamber.id} (${chamber.name}) status: ${chamber.status}`);
    } catch (sdkError: any) {
      console.warn(`[Firestore SDK Notice] Falling back to REST API for chamber ${chamber.id}:`, sdkError?.message);
      await this.saveChamberViaRest(chamber);
    }
  },

  /**
   * Update chamber status in Firestore
   */
  async updateChamberStatus(chamberId: string, status: string, reason?: string): Promise<void> {
    try {
      const chamberRef = doc(db, 'chambers', chamberId);
      await updateDoc(chamberRef, {
        status,
        statusReason: reason || null,
        updatedAt: new Date().toISOString(),
      });
      console.log(`[Firestore] Successfully updated chamber ${chamberId} status to ${status}`);
    } catch (sdkError: any) {
      console.warn(`[Firestore SDK Notice] REST fallback for chamber status ${chamberId}:`, sdkError?.message);
      await this.updateChamberFieldsViaRest(chamberId, { status, statusReason: reason || null, updatedAt: new Date().toISOString() });
    }
  },

  /**
   * Delete a chamber document from Firestore
   */
  async deleteChamber(chamberId: string): Promise<void> {
    try {
      const chamberRef = doc(db, 'chambers', chamberId);
      await deleteDoc(chamberRef);
      console.log(`[Firestore] Successfully deleted chamber ${chamberId}`);
    } catch (sdkError: any) {
      console.warn(`[Firestore SDK Notice] REST fallback for delete chamber ${chamberId}:`, sdkError?.message);
      await this.deleteChamberViaRest(chamberId);
    }
  },

  /**
   * Save chamber via REST
   */
  async saveChamberViaRest(chamber: Chamber): Promise<void> {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/chambers/${chamber.id}?key=${API_KEY}`;
      const fields: Record<string, any> = {};

      for (const [key, value] of Object.entries(chamber)) {
        if (value === undefined || value === null) continue;
        if (typeof value === 'string') {
          fields[key] = { stringValue: value };
        } else if (typeof value === 'number') {
          fields[key] = Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
        } else if (typeof value === 'boolean') {
          fields[key] = { booleanValue: value };
        } else if (Array.isArray(value)) {
          fields[key] = {
            arrayValue: {
              values: value.map(v => ({ stringValue: String(v) }))
            }
          };
        }
      }
      fields['updatedAt'] = { stringValue: new Date().toISOString() };

      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    } catch (err: any) {
      console.error(`[Firestore REST Error] Failed to save chamber ${chamber.id}:`, err?.message);
    }
  },

  /**
   * Update chamber fields via REST
   */
  async updateChamberFieldsViaRest(chamberId: string, updates: Record<string, any>): Promise<void> {
    try {
      const maskParams = Object.keys(updates)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join('&');
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/chambers/${chamberId}?${maskParams}&key=${API_KEY}`;

      const fields: Record<string, any> = {};
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === null) continue;
        if (typeof value === 'string') {
          fields[key] = { stringValue: value };
        } else if (typeof value === 'number') {
          fields[key] = Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
        } else if (typeof value === 'boolean') {
          fields[key] = { booleanValue: value };
        }
      }

      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    } catch (err: any) {
      console.error(`[Firestore REST Error] Failed to update fields for chamber ${chamberId}:`, err?.message);
    }
  },

  /**
   * Delete chamber via REST
   */
  async deleteChamberViaRest(chamberId: string): Promise<void> {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/chambers/${chamberId}?key=${API_KEY}`;
      await fetch(url, {
        method: 'DELETE',
      });
    } catch (err: any) {
      console.error(`[Firestore REST Error] Failed to delete chamber ${chamberId}:`, err?.message);
    }
  },

  /**
   * Upsert or update a token document in Firestore
   */
  async saveToken(token: Token): Promise<void> {
    try {
      // 1. Try Firebase JS SDK
      const tokenRef = doc(db, 'tokens', token.id);
      await setDoc(tokenRef, {
        ...token,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      console.log(`[Firestore] Successfully synchronized token ${token.id} (${token.tokenNumber}) status: ${token.status}`);
    } catch (sdkError: any) {
      console.warn(`[Firestore SDK Notice] Falling back to REST API for token ${token.id}:`, sdkError?.message);
      // 2. Fallback to Firestore REST API with databaseId
      await this.saveTokenViaRest(token);
    }
  },

  /**
   * Update token payment status directly in Firestore after verified SUCCESS
   */
  async updateTokenPaymentSuccess(
    tokenId: string,
    updates: {
      status: string;
      bookingFeePaid: boolean;
      bookingFeeAmount: number;
      paymentGateway: string;
      paymentId: string;
      paymentOrderId?: string;
      paymentStatus: 'SUCCESS' | 'PAID';
      confirmedAt: string;
    }
  ): Promise<void> {
    try {
      const tokenRef = doc(db, 'tokens', tokenId);
      await updateDoc(tokenRef, {
        status: updates.status,
        bookingFeePaid: updates.bookingFeePaid,
        bookingFeeAmount: updates.bookingFeeAmount,
        paymentGateway: updates.paymentGateway,
        paymentId: updates.paymentId,
        paymentOrderId: updates.paymentOrderId,
        paymentStatus: updates.paymentStatus,
        confirmedAt: updates.confirmedAt,
        reservationExpiresAt: null,
        updatedAt: new Date().toISOString(),
      });
      console.log(`[Firestore] Successfully updated token ${tokenId} payment status to SUCCESS`);
    } catch (sdkError: any) {
      console.warn(`[Firestore SDK Notice] REST fallback for updateTokenPaymentSuccess ${tokenId}:`, sdkError?.message);
      await this.updateTokenFieldsViaRest(tokenId, updates);
    }
  },

  /**
   * Direct Firestore REST API update
   */
  async saveTokenViaRest(token: Token): Promise<void> {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/tokens/${token.id}?key=${API_KEY}`;
      const fields: Record<string, any> = {};

      for (const [key, value] of Object.entries(token)) {
        if (value === undefined || value === null) continue;
        if (typeof value === 'string') {
          fields[key] = { stringValue: value };
        } else if (typeof value === 'number') {
          if (Number.isInteger(value)) {
            fields[key] = { integerValue: String(value) };
          } else {
            fields[key] = { doubleValue: value };
          }
        } else if (typeof value === 'boolean') {
          fields[key] = { booleanValue: value };
        }
      }
      fields['updatedAt'] = { stringValue: new Date().toISOString() };

      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`[Firestore REST] Save response status ${res.status}: ${errText}`);
      }
    } catch (err: any) {
      console.error(`[Firestore REST Error] Failed to save token ${token.id}:`, err?.message);
    }
  },

  /**
   * Direct Firestore REST API partial field update
   */
  async updateTokenFieldsViaRest(tokenId: string, updates: Record<string, any>): Promise<void> {
    try {
      const maskParams = Object.keys(updates)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join('&');
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/tokens/${tokenId}?${maskParams}&key=${API_KEY}`;

      const fields: Record<string, any> = {};
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === null) continue;
        if (typeof value === 'string') {
          fields[key] = { stringValue: value };
        } else if (typeof value === 'number') {
          fields[key] = Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
        } else if (typeof value === 'boolean') {
          fields[key] = { booleanValue: value };
        }
      }

      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
    } catch (err: any) {
      console.error(`[Firestore REST Error] Failed to update fields for token ${tokenId}:`, err?.message);
    }
  }
};
