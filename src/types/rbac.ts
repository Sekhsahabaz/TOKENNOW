/**
 * TOKENNOW.IN — PRODUCTION RBAC & MULTI-TENANT AUTHORIZATION TYPES
 * Step 3 Production Authorization Architecture
 */

export type UserRole =
  | 'PATIENT'
  | 'CHAMBER_OWNER'
  | 'DOCTOR'
  | 'RECEPTIONIST'
  | 'ADMIN';

// Aliases for compatibility with existing UI components
export type LegacyUserRole = 'patient' | 'chamber_admin' | 'doctor' | 'receptionist' | 'super_admin' | 'admin';

export type AppPermission =
  // Patient permissions
  | 'manage_own_profile'
  | 'manage_own_family'
  | 'discover_chambers'
  | 'view_public_doctors'
  | 'view_public_schedules'
  | 'book_token'
  | 'view_own_appointments'
  | 'view_own_tokens'
  | 'view_own_payments'
  | 'cancel_own_booking'
  | 'submit_review'
  
  // Chamber Owner permissions
  | 'manage_own_chamber'
  | 'manage_chamber_profile'
  | 'manage_chamber_staff'
  | 'associate_chamber_doctors'
  | 'manage_chamber_schedules'
  | 'manage_chamber_booking_settings'
  | 'view_chamber_queue'
  | 'manage_walkin_patients'
  | 'manage_chamber_appointments'
  | 'view_chamber_reports'
  | 'view_chamber_payments'
  
  // Doctor permissions
  | 'view_assigned_chambers'
  | 'view_own_doctor_schedules'
  | 'view_assigned_sessions'
  | 'view_assigned_appointments'
  | 'view_doctor_queue'
  | 'call_next_token'
  | 'update_consultation_status'
  | 'update_doctor_profile'
  
  // Receptionist / Staff permissions
  | 'view_staff_chamber_queue'
  | 'add_walkin_patient'
  | 'manage_queue_tokens'
  | 'check_in_patient'
  | 'pause_resume_booking'
  
  // Admin permissions
  | 'manage_platform'
  | 'view_all_chambers'
  | 'approve_reject_chambers'
  | 'suspend_chambers'
  | 'manage_all_doctors'
  | 'manage_all_users'
  | 'view_all_transactions'
  | 'manage_plans_and_pricing'
  | 'manage_trial_periods'
  | 'configure_platform_settings'
  | 'view_all_audit_logs'
  | 'manage_platform_fees'
  | 'manage_chamber_qr';

/**
 * Normalizes any legacy or case-varying role string into a canonical UserRole
 */
export function normalizeRole(role?: string | null): UserRole {
  if (!role) return 'PATIENT';
  const clean = role.toUpperCase().trim();
  if (clean === 'SUPER_ADMIN' || clean === 'ADMIN') return 'ADMIN';
  if (clean === 'CHAMBER_ADMIN' || clean === 'CHAMBER_OWNER' || clean === 'OWNER') return 'CHAMBER_OWNER';
  if (clean === 'DOCTOR') return 'DOCTOR';
  if (clean === 'RECEPTIONIST' || clean === 'STAFF') return 'RECEPTIONIST';
  return 'PATIENT';
}

/**
 * Role-to-Permissions Master Matrix
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly AppPermission[]> = {
  PATIENT: [
    'manage_own_profile',
    'manage_own_family',
    'discover_chambers',
    'view_public_doctors',
    'view_public_schedules',
    'book_token',
    'view_own_appointments',
    'view_own_tokens',
    'view_own_payments',
    'cancel_own_booking',
    'submit_review',
  ],

  CHAMBER_OWNER: [
    'manage_own_profile',
    'discover_chambers',
    'view_public_doctors',
    'view_public_schedules',
    'manage_own_chamber',
    'manage_chamber_profile',
    'manage_chamber_staff',
    'associate_chamber_doctors',
    'manage_chamber_schedules',
    'manage_chamber_booking_settings',
    'view_chamber_queue',
    'manage_walkin_patients',
    'manage_chamber_appointments',
    'view_chamber_reports',
    'view_chamber_payments',
    'call_next_token',
    'update_consultation_status',
    'pause_resume_booking',
  ],

  DOCTOR: [
    'manage_own_profile',
    'discover_chambers',
    'view_public_doctors',
    'view_public_schedules',
    'view_assigned_chambers',
    'view_own_doctor_schedules',
    'view_assigned_sessions',
    'view_assigned_appointments',
    'view_doctor_queue',
    'call_next_token',
    'update_consultation_status',
    'update_doctor_profile',
  ],

  RECEPTIONIST: [
    'manage_own_profile',
    'discover_chambers',
    'view_public_doctors',
    'view_public_schedules',
    'view_staff_chamber_queue',
    'add_walkin_patient',
    'manage_queue_tokens',
    'check_in_patient',
    'manage_walkin_patients',
    'call_next_token',
    'pause_resume_booking',
  ],

  ADMIN: [
    'manage_own_profile',
    'discover_chambers',
    'view_public_doctors',
    'view_public_schedules',
    'manage_platform',
    'view_all_chambers',
    'approve_reject_chambers',
    'suspend_chambers',
    'manage_all_doctors',
    'manage_all_users',
    'view_all_transactions',
    'manage_plans_and_pricing',
    'manage_trial_periods',
    'configure_platform_settings',
    'view_all_audit_logs',
    'manage_platform_fees',
    'manage_chamber_profile',
    'view_chamber_reports',
    'view_chamber_payments',
    'manage_chamber_qr',
  ],
};

/**
 * Tenant Isolation & Ownership Context
 */
export interface AuthorizationContext {
  userId: string;
  role: UserRole;
  chamberId?: string; // Active target chamber ID
  doctorId?: string;  // Active target doctor ID
  ownedChamberIds?: string[];
  staffChamberIds?: string[];
  assignedChamberIds?: string[];
  linkedDoctorId?: string;
}
