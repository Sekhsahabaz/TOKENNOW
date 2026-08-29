/**
 * TOKENNOW.IN — CLIENT PERMISSION & AUTHORIZATION HELPERS
 * Step 3 Production Authorization Architecture
 */

import { normalizeRole, ROLE_PERMISSIONS, type AppPermission, type UserRole, type AuthorizationContext } from '../types/rbac';
import type { PlatformUser, Chamber, Doctor, Token } from '../types/index';

/**
 * Checks if a user has a specific permission based on their verified role
 */
export function can(
  user: PlatformUser | null | undefined,
  permission: AppPermission
): boolean {
  if (!user) return false;
  const canonicalRole = normalizeRole(user.role);
  const permissions = ROLE_PERMISSIONS[canonicalRole];
  return permissions ? permissions.includes(permission) : false;
}

/**
 * Validates if the user is a platform administrator
 */
export function isAdmin(user: PlatformUser | null | undefined): boolean {
  if (!user) return false;
  return normalizeRole(user.role) === 'ADMIN';
}

/**
 * Validates if the user is a chamber owner
 */
export function isChamberOwner(user: PlatformUser | null | undefined): boolean {
  if (!user) return false;
  return normalizeRole(user.role) === 'CHAMBER_OWNER';
}

/**
 * Validates if the user is a doctor
 */
export function isDoctor(user: PlatformUser | null | undefined): boolean {
  if (!user) return false;
  return normalizeRole(user.role) === 'DOCTOR';
}

/**
 * Validates if the user is a receptionist
 */
export function isReceptionist(user: PlatformUser | null | undefined): boolean {
  if (!user) return false;
  return normalizeRole(user.role) === 'RECEPTIONIST';
}

/**
 * Validates if the user is a patient
 */
export function isPatient(user: PlatformUser | null | undefined): boolean {
  if (!user) return true; // Unauthenticated or default
  return normalizeRole(user.role) === 'PATIENT';
}

/**
 * Validates multi-tenant access to a specific chamber
 * A user can access a chamber's private operations if:
 * 1. They are an ADMIN (cross-chamber platform oversight)
 * 2. They are the verified owner of the chamber
 * 3. They are active staff/receptionist of that chamber
 */
export function canAccessChamber(
  user: PlatformUser | null | undefined,
  targetChamberId: string,
  userOwnedChamberIds: string[] = [],
  userStaffChamberIds: string[] = []
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;

  const role = normalizeRole(user.role);
  if (role === 'CHAMBER_OWNER') {
    // Check if target is in owned chambers or linked
    if (user.linkedChamberId === targetChamberId) return true;
    return userOwnedChamberIds.includes(targetChamberId);
  }

  if (role === 'RECEPTIONIST') {
    if (user.linkedChamberId === targetChamberId) return true;
    return userStaffChamberIds.includes(targetChamberId);
  }

  return false;
}

/**
 * Validates doctor access to a specific doctor profile or queue
 */
export function canAccessDoctor(
  user: PlatformUser | null | undefined,
  targetDoctorId: string
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;
  if (normalizeRole(user.role) === 'DOCTOR') {
    return user.linkedDoctorId === targetDoctorId || user.id === targetDoctorId;
  }
  return false;
}

/**
 * Validates whether a user can manage or call a specific queue token
 */
export function canManageToken(
  user: PlatformUser | null | undefined,
  token: Token,
  userOwnedChamberIds: string[] = [],
  userStaffChamberIds: string[] = []
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;

  const role = normalizeRole(user.role);

  // Chamber Owner or Receptionist of the token's chamber
  if (role === 'CHAMBER_OWNER' || role === 'RECEPTIONIST') {
    return canAccessChamber(user, token.chamberId, userOwnedChamberIds, userStaffChamberIds);
  }

  // Doctor handling their assigned token
  if (role === 'DOCTOR') {
    return user.linkedDoctorId === token.doctorId;
  }

  return false;
}

/**
 * Validates whether a user can view patient details on a token/appointment
 */
export function canViewPatientData(
  user: PlatformUser | null | undefined,
  patientUserId: string,
  token?: Token
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;

  // The patient themselves can always view their own data
  if (user.id === patientUserId) return true;

  // Doctors & Chamber staff can view if it's an active booking for their chamber/session
  if (token) {
    return canManageToken(user, token);
  }

  return false;
}
