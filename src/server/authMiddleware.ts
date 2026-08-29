import type { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { normalizeRole, type UserRole } from '../types/rbac';
import type { PlatformUser } from '../types/index';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://xiefmlaqbzzjauoythto.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_D77PoVWsMQkijPCw1kTWOg_AeC1dXRT';

export const supabaseServer = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
    email?: string;
    phone?: string;
    name?: string;
    linkedChamberId?: string;
    linkedDoctorId?: string;
  };
}

/**
 * Extracts and verifies JWT from Authorization header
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

  try {
    // 1. Try Supabase getUser validation
    if (SUPABASE_URL && !SUPABASE_URL.includes('mock.supabase.co')) {
      const { data: { user }, error } = await supabaseServer.auth.getUser(token);
      if (!error && user) {
        // Query profiles table for verified role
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
        };
        return next();
      }
    }

    // 2. Local token fallback for dev / testing / standalone offline deployment
    try {
      if (token.startsWith('demo_') || token.startsWith('local_')) {
        const parts = token.split('_');
        const role = normalizeRole(parts[1] || 'PATIENT');
        req.user = {
          id: token,
          role,
          name: `${role} User`,
          email: `${role.toLowerCase()}@tokennow.in`,
        };
        return next();
      }

      if (token.startsWith('{') || token.startsWith('eyJ')) {
        try {
          const decoded = token.startsWith('{')
            ? JSON.parse(token)
            : JSON.parse(Buffer.from(token.split('.')[1] || token, 'base64').toString('utf-8'));
          if (decoded && (decoded.id || decoded.sub || decoded.email)) {
            req.user = {
              id: decoded.id || decoded.sub || 'user_local',
              role: normalizeRole(decoded.role || 'PATIENT'),
              email: decoded.email,
              name: decoded.name || decoded.full_name || 'User',
              linkedChamberId: decoded.linkedChamberId,
              linkedDoctorId: decoded.linkedDoctorId,
            };
            return next();
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }

    return next();
  } catch (err) {
    console.warn('Auth token verification error:', err);
    return next();
  }
}

/**
 * Middleware requiring active authentication
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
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
      return res.status(401).json({ error: 'Authentication required.' });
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
    return res.status(401).json({ error: 'Authentication required.' });
  }

  if (normalizeRole(req.user.role) !== 'ADMIN') {
    return res.status(403).json({
      error: 'Access Denied (403): Super Administrator privileges required.',
    });
  }

  next();
}
