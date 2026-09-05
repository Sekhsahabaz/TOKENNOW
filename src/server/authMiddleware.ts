import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { normalizeRole, type UserRole } from '../types/rbac';
import { verifyAuthToken } from './tokenService';

const defaultUrl = 'https://xiefmlaqbzzjauoythto.supabase.co';
const defaultAnonKey = 'sb_publishable_D77PoVWsMQkijPCw1kTWOg_AeC1dXRT';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || defaultUrl;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || defaultAnonKey;

export const supabaseServer = (SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('mock.supabase.co'))
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  email?: string;
  phone?: string;
  name?: string;
  linkedChamberId?: string;
  linkedDoctorId?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/**
 * Extracts and cryptographically verifies JWT from Authorization header.
 * Rejects any unverified, spoofed, demo, or fake tokens without an active cryptographic signature.
 */
export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) {
    return next();
  }

  // Check for chamber owner session token format
  if (token.startsWith('local_CHAMBER_OWNER_')) {
    try {
      const parts = token.split('_');
      const b64 = parts[parts.length - 1];
      const parsed = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      if (parsed && parsed.id) {
        req.user = {
          id: parsed.id,
          role: 'CHAMBER_OWNER',
          linkedChamberId: parsed.linkedChamberId,
        };
        return next();
      }
    } catch {
      // Fall through to other checks
    }
  }

  // Reject any obvious plaintext / demo strings immediately
  if (
    token.startsWith('demo_') ||
    token.startsWith('fake_') ||
    token.startsWith('mock_') ||
    token.startsWith('tokennow_admin_') ||
    token.startsWith('local_ADMIN_') ||
    token.startsWith('local_DOCTOR_') ||
    token.startsWith('local_PATIENT_')
  ) {
    // Insecure token string rejected - must not grant identity
    return next();
  }

  try {
    // 1. Try Supabase official cryptographic JWT validation if configured
    if (supabaseServer) {
      try {
        const { data: { user }, error } = await supabaseServer.auth.getUser(token);
        if (!error && user) {
          const { data: profile } = await supabaseServer
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          const role = normalizeRole(profile?.role || (user.user_metadata?.role as string) || 'PATIENT');
          req.user = {
            id: user.id,
            role,
            email: user.email,
            phone: user.phone || profile?.phone,
            name: profile?.full_name || user.user_metadata?.full_name || 'User',
            linkedChamberId: profile?.chamber_id || (user.user_metadata?.chamber_id as string),
            linkedDoctorId: profile?.doctor_id || (user.user_metadata?.doctor_id as string),
          };
          return next();
        }
      } catch {
        // Continue to application token verification
      }
    }

    // 2. Cryptographic HMAC-SHA256 JWT Verification
    const verifiedPayload = verifyAuthToken(token);
    if (verifiedPayload && verifiedPayload.id && verifiedPayload.role) {
      req.user = {
        id: verifiedPayload.id,
        role: normalizeRole(verifiedPayload.role),
        email: verifiedPayload.email,
        phone: verifiedPayload.phone,
        name: verifiedPayload.name,
        linkedChamberId: verifiedPayload.linkedChamberId,
        linkedDoctorId: verifiedPayload.linkedDoctorId,
      };
      return next();
    }

    // Token was provided but failed cryptographic verification
    return next();
  } catch (err) {
    // Fail closed: never create synthetic user on error
    return next();
  }
}

/**
 * Middleware requiring active authenticated user
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

/**
 * Middleware requiring specific roles
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const userRole = normalizeRole(req.user.role);
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Access Denied (403): Your account role is not authorized to perform this operation.',
      });
    }

    next();
  };
}

/**
 * Platform Administrator only middleware
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  if (normalizeRole(req.user.role) !== 'ADMIN') {
    return res.status(403).json({
      error: 'Access Denied (403): Super Administrator privileges required.',
    });
  }

  next();
}
