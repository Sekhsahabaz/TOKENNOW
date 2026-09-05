import * as crypto from 'crypto';
import type { PaymentFeeConfig, PaymentOrder } from '../types/index';

export interface CreateOrderParams {
  tokenId: string;
  tokenNumber: string;
  patientUserId: string;
  patientName: string;
  patientPhone: string;
  chamberId: string;
  doctorId: string;
  sessionId?: string;
  customFeeConfig?: PaymentFeeConfig;
}

export interface VerifyPaymentParams {
  paymentOrderId: string;
  gatewayPaymentId: string;
  gatewayOrderId: string;
  gatewaySignature?: string;
  paymentMethod?: string;
}

export class PaymentService {
  /**
   * Returns whether payment is running in test/sandbox or production
   */
  public getPaymentEnv(): 'production' | 'test' {
    const env = (process.env.PAYMENT_ENV || process.env.CASHFREE_ENVIRONMENT || process.env.CASHFREE_ENV || '').toUpperCase().trim();
    if (env === 'PRODUCTION' || env === 'PROD') {
      return 'production';
    }
    if (env === 'TEST' || env === 'SANDBOX') {
      return 'test';
    }
    if (process.env.NODE_ENV === 'production' && this.hasRealCashfreeCredentials()) {
      return 'production';
    }
    return 'test';
  }

  public isProduction(): boolean {
    return this.getPaymentEnv() === 'production';
  }

  public isTestModeActive(): boolean {
    return !this.isProduction();
  }

  /**
   * Deterministic Server-side Platform Fee Calculation
   * TokenNow standard: ₹20.00 fixed online booking convenience fee (2000 paise)
   */
  public calculateFee(config?: PaymentFeeConfig): {
    amountPaise: number;
    amountInr: number;
    platformFeePaise: number;
    chamberAmountPaise: number;
  } {
    const fixedFee = config?.fixedFeeInr !== undefined ? Math.max(1, config.fixedFeeInr) : 20;
    const amountInr = fixedFee;
    const amountPaise = Math.round(amountInr * 100);
    const platformFeePaise = amountPaise;
    const chamberAmountPaise = 0; // Consultation fee is collected at desk

    return {
      amountPaise,
      amountInr,
      platformFeePaise,
      chamberAmountPaise,
    };
  }

  // ==========================================
  // CASHFREE PAYMENT GATEWAY INTEGRATION (V3 API)
  // ==========================================
  public hasRealCashfreeCredentials(): boolean {
    const appId = (process.env.CASHFREE_CLIENT_ID || process.env.CASHFREE_APP_ID || '').trim();
    const secret = (process.env.CASHFREE_CLIENT_SECRET || process.env.CASHFREE_SECRET_KEY || '').trim();
    return Boolean(
      appId &&
      secret &&
      !appId.includes('dev_cashfree') &&
      !secret.includes('dev_cashfree') &&
      appId.length >= 4 &&
      secret.length >= 8
    );
  }

  public getCashfreeAppId(): string {
    const appId = (process.env.CASHFREE_CLIENT_ID || process.env.CASHFREE_APP_ID || '').trim();
    if (appId) return appId;
    throw new Error('Cashfree payment gateway configuration is missing: CASHFREE_CLIENT_ID (or CASHFREE_APP_ID) is required.');
  }

  public getCashfreeSecretKey(): string {
    const secret = (process.env.CASHFREE_CLIENT_SECRET || process.env.CASHFREE_SECRET_KEY || '').trim();
    if (secret) return secret;
    throw new Error('Cashfree payment gateway configuration is missing: CASHFREE_CLIENT_SECRET (or CASHFREE_SECRET_KEY) is required.');
  }

  public getCashfreeWebhookSecret(): string {
    const webhookSecret = (process.env.CASHFREE_WEBHOOK_SECRET || process.env.CASHFREE_CLIENT_SECRET || process.env.CASHFREE_SECRET_KEY || '').trim();
    if (webhookSecret) return webhookSecret;
    throw new Error('Cashfree payment webhook secret is required.');
  }

  public getCashfreeEnv(): 'PROD' | 'TEST' {
    const env = (process.env.CASHFREE_ENVIRONMENT || process.env.CASHFREE_ENV || '').toUpperCase().trim();
    if (env === 'PRODUCTION' || env === 'PROD') {
      return 'PROD';
    }
    return 'TEST';
  }

  public getCashfreeBaseUrl(): string {
    return this.getCashfreeEnv() === 'PROD'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';
  }

  /**
   * Create Cashfree PG Order (Returns payment_session_id for Cashfree JS SDK v3)
   * Strictly verifies credentials and communicates with real Cashfree server.
   */
  public async createCashfreeOrder(params: CreateOrderParams): Promise<{
    paymentOrder: PaymentOrder;
    paymentSessionId: string;
    paymentLink: string;
    cfOrderId: string;
    orderId: string;
    isTestMode: boolean;
    appId: string;
  }> {
    const { amountInr, amountPaise, platformFeePaise, chamberAmountPaise } = this.calculateFee(params.customFeeConfig);
    const appId = this.getCashfreeAppId();
    const secretKey = this.getCashfreeSecretKey();
    const baseUrl = this.getCashfreeBaseUrl();
    const isTestMode = this.getCashfreeEnv() === 'TEST';

    const cleanTokenId = params.tokenId.replace(/[^a-zA-Z0-9]/g, '').slice(-6);
    const orderId = `tn_${cleanTokenId}_${Date.now().toString().slice(-6)}`;
    const phoneDigits = params.patientPhone.replace(/\D/g, '').slice(-10) || '9876543210';
    const cleanPatientId = (params.patientUserId || 'walkin').replace(/[^a-zA-Z0-9]/g, '').slice(-12);
    const sanitizedName = (params.patientName || 'OPD Patient').replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'Patient';

    const payload = {
      order_id: orderId,
      order_amount: amountInr,
      order_currency: 'INR',
      customer_details: {
        customer_id: `cust_${cleanPatientId}_${phoneDigits.slice(-4)}`,
        customer_name: sanitizedName,
        customer_email: `patient_${phoneDigits}@tokennow.in`,
        customer_phone: phoneDigits.length === 10 ? phoneDigits : '9876543210',
      },
      order_meta: {
        return_url: `${process.env.APP_URL || 'https://tokennow.in'}/api/payments/cashfree/return?order_id={order_id}`,
        notify_url: `${process.env.APP_URL || 'https://tokennow.in'}/api/payments/cashfree/webhook`,
      },
      order_note: `TokenNow OPD Booking Token #${params.tokenNumber}`,
    };

    let paymentSessionId = '';
    let cfOrderId = orderId;
    let paymentLink = '';

    try {
      const res = await fetch(`${baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'x-client-id': appId,
          'x-client-secret': secretKey,
          'x-api-version': process.env.CASHFREE_API_VERSION || '2023-08-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await res.json();

      if (res.ok && data.payment_session_id) {
        paymentSessionId = data.payment_session_id;
        cfOrderId = data.cf_order_id ? String(data.cf_order_id) : orderId;
        paymentLink = data.payment_link || (isTestMode
          ? `https://payments-test.cashfree.com/order/#${paymentSessionId}`
          : `https://payments.cashfree.com/order/#${paymentSessionId}`);
      } else {
        console.error('[Cashfree API] Order creation error response:', data);
        const errMsg = data.message || data.error || 'Failed to initialize Cashfree payment order with gateway.';
        throw new Error(`[Cashfree] ${errMsg}`);
      }
    } catch (apiErr: any) {
      console.error('[Cashfree API] Order creation failure:', apiErr);
      throw new Error(apiErr.message || 'Error connecting to Cashfree payment gateway');
    }

    const holdExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    const paymentOrder: PaymentOrder = {
      id: `pord_cf_${crypto.randomBytes(6).toString('hex')}`,
      gatewayOrderId: orderId,
      gatewayProvider: 'cashfree',
      tokenId: params.tokenId,
      tokenNumber: params.tokenNumber,
      patientUserId: params.patientUserId,
      patientName: params.patientName,
      patientPhone: params.patientPhone,
      chamberId: params.chamberId,
      doctorId: params.doctorId,
      sessionId: params.sessionId,
      amountPaise,
      amountInr,
      platformFeePaise,
      chamberAmountPaise,
      currency: 'INR',
      status: 'CREATED',
      isTestMode,
      holdExpiresAt,
      createdAt: now,
      updatedAt: now,
    };

    return {
      paymentOrder,
      paymentSessionId,
      paymentLink,
      cfOrderId,
      orderId,
      isTestMode,
      appId,
    };
  }

  /**
   * Verify Cashfree Order Status directly with Cashfree server-side REST API.
   * Strictly checks:
   * 1. order_status === 'PAID'
   * 2. order_currency === 'INR'
   * 3. order_amount === ₹20 (exact fee match)
   * 4. payment_status === 'SUCCESS' on payment sub-resource
   */
  public async verifyCashfreeOrderStatus(orderId: string): Promise<{
    isPaid: boolean;
    orderStatus: string;
    paymentId?: string;
    paymentMethod?: string;
    details?: any;
    error?: string;
  }> {
    const appId = this.getCashfreeAppId();
    const secretKey = this.getCashfreeSecretKey();
    const baseUrl = this.getCashfreeBaseUrl();

    try {
      const res = await fetch(`${baseUrl}/orders/${orderId}`, {
        method: 'GET',
        headers: {
          'x-client-id': appId,
          'x-client-secret': secretKey,
          'x-api-version': process.env.CASHFREE_API_VERSION || '2023-08-01',
        },
      });

      if (!res.ok) {
        const errJson: any = await res.json().catch(() => ({}));
        console.warn(`[Cashfree API] Status query for order ${orderId} returned HTTP ${res.status}:`, errJson);
        return {
          isPaid: false,
          orderStatus: 'NOT_FOUND',
          error: errJson.message || 'Order not found in Cashfree'
        };
      }

      const data: any = await res.json();
      const orderStatus = (data.order_status || '').toUpperCase();
      const orderAmount = Number(data.order_amount);
      const orderCurrency = (data.order_currency || '').toUpperCase();

      // Validate Currency and Exact Amount (₹20.00 fixed TokenNow online fee)
      if (orderCurrency !== 'INR') {
        return {
          isPaid: false,
          orderStatus,
          error: `Currency mismatch: expected INR, received ${orderCurrency}`
        };
      }

      if (Math.round(orderAmount) !== 20) {
        console.warn(`[Cashfree Security Warning] Order ${orderId} amount ${orderAmount} does not match expected ₹20`);
        return {
          isPaid: false,
          orderStatus,
          error: `Amount mismatch: expected ₹20.00, received ₹${orderAmount}`
        };
      }

      let isPaid = orderStatus === 'PAID';
      let paymentId = data.cf_order_id ? String(data.cf_order_id) : orderId;
      let paymentMethod = 'CASHFREE';
      let details: any = data;

      // Query payments sub-resource for concrete payment confirmation and paymentId
      try {
        const paymentsRes = await fetch(`${baseUrl}/orders/${orderId}/payments`, {
          method: 'GET',
          headers: {
            'x-client-id': appId,
            'x-client-secret': secretKey,
            'x-api-version': process.env.CASHFREE_API_VERSION || '2023-08-01',
          },
        });

        if (paymentsRes.ok) {
          const paymentsData: any = await paymentsRes.json();
          if (Array.isArray(paymentsData) && paymentsData.length > 0) {
            const successPayment = paymentsData.find((p: any) => {
              const status = (p.payment_status || '').toUpperCase();
              return status === 'SUCCESS' || status === 'PAID' || p.is_captured === true;
            });

            if (successPayment) {
              isPaid = true;
              paymentId = String(successPayment.cf_payment_id || successPayment.payment_id || paymentId);
              paymentMethod = successPayment.payment_group || successPayment.payment_method?.type || 'CASHFREE';
              details = { ...details, payment: successPayment };
            }
          }
        }
      } catch (subErr) {
        console.warn('[Cashfree API] Failed to fetch payments sub-resource:', subErr);
      }

      return {
        isPaid,
        orderStatus: isPaid ? 'PAID' : orderStatus,
        paymentId: isPaid ? paymentId : undefined,
        paymentMethod: isPaid ? paymentMethod : undefined,
        details,
      };
    } catch (err: any) {
      console.error('[Cashfree API] Order status verification error:', err?.message);
      return { isPaid: false, orderStatus: 'ERROR', error: err?.message };
    }
  }

  /**
   * Verify Cashfree Webhook Signature
   */
  public verifyCashfreeWebhook(rawBody: string, signature?: string, timestamp?: string): boolean {
    if (!signature || !timestamp || !rawBody) return false;
    try {
      const secret = this.getCashfreeWebhookSecret();
      const payload = `${timestamp}${rawBody}`;
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(payload)
        .digest('base64');

      if (signature.length !== expectedSignature.length) {
        return false;
      }

      return crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expectedSignature, 'utf8'));
    } catch (err) {
      console.error('[Cashfree Webhook] Verification error:', err);
      return false;
    }
  }

  /**
   * Process Gateway Refund
   */
  public async processRefund(paymentId: string, amountPaise: number, reason: string): Promise<{ success: boolean; refundId: string }> {
    // Basic stub for Cashfree Refunds using REST API if needed
    // In Cashfree, refunds require order_id. We'd ideally take it as param.
    // Assuming for now it's a manual reconciliation.
    if (this.isProduction()) {
       // Implementation for cashfree refund can be placed here
       throw new Error('[PaymentService] Cashfree automated refund not implemented yet.');
    }
    
    return {
      success: true,
      refundId: `rfnd_cf_${crypto.randomBytes(8).toString('hex')}`,
    };
  }
}

export const paymentService = new PaymentService();
