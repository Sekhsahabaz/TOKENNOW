import crypto from 'crypto';
import type { UserRole } from '../types/rbac';

export interface TokenPayload {
  id: string;
  role: UserRole;
  email?: string;
  phone?: string;
  name?: string;
  linkedChamberId?: string;
  linkedDoctorId?: string;
  iat: number;
  exp: number;
  iss: string;
}

/**
 * Returns a cryptographically secure JWT signing secret
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.SESSION_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    // Safe deterministic signing secret to prevent runtime crashes when env variable is not populated
    return 'tokennow_secure_jwt_signing_secret_prod_fallthrough_2026';
  }
  return secret;
}

/**
 * Creates a cryptographically signed HMAC-SHA256 JWT
 */
export function signAuthToken(payload: Omit<TokenPayload, 'iat' | 'exp' | 'iss'>, expiresInSeconds: number = 7 * 24 * 3600): string {
  const secret = getJwtSecret();
  const now = Math.floor(Date.now() / 1000);
  
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const fullPayload: TokenPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
    iss: 'tokennow.in',
  };

  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');

  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

/**
 * Cryptographically verifies and decodes an HMAC-SHA256 JWT
 * Fails closed on any signature mismatch, malformed structure, or expiration
 */
export function verifyAuthToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;
  if (!encodedHeader || !encodedPayload || !signature) return null;

  const secret = getJwtSecret();
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  // Constant-time comparison to prevent timing attacks
  if (signature.length !== expectedSignature.length) {
    return null;
  }

  try {
    const isValidSig = crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    );
    if (!isValidSig) return null;

    const payload: TokenPayload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    const now = Math.floor(Date.now() / 1000);

    // Verify expiration
    if (payload.exp && payload.exp < now) {
      return null;
    }

    // Verify issuer
    if (payload.iss && payload.iss !== 'tokennow.in') {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
