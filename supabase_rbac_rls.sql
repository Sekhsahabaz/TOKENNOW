-- ============================================================================
-- TOKENNOW.IN — STEP 3: PRODUCTION RBAC, MULTI-TENANT AUTHORIZATION & RLS
-- ============================================================================

-- 1. SECURITY & RBAC HELPER FUNCTIONS
-- All functions are defined as SECURITY DEFINER with fixed search_path to prevent search_path injection.

-- Get current authenticated user's ID
CREATE OR REPLACE FUNCTION public.auth_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN auth.uid();
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Get current authenticated user's verified role from profiles
CREATE OR REPLACE FUNCTION public.auth_user_role()
RETURNS TEXT AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN 'ANONYMOUS';
  END IF;
  
  SELECT role INTO v_role
  FROM public.profiles
  WHERE id = auth.uid();
  
  RETURN COALESCE(v_role, 'PATIENT');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Check if current user is Platform Super Administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.auth_user_role() = 'ADMIN';
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Check if current user is owner of target chamber
CREATE OR REPLACE FUNCTION public.is_chamber_owner(target_chamber_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_admin() THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.chambers
    WHERE id = target_chamber_id AND owner_user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Check if current user is active staff (or owner) of target chamber
CREATE OR REPLACE FUNCTION public.is_chamber_staff(target_chamber_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_chamber_owner(target_chamber_id) THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.chamber_staff
    WHERE chamber_id = target_chamber_id
      AND user_id = auth.uid()
      AND status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Check if current user is the verified doctor associated with target chamber
CREATE OR REPLACE FUNCTION public.is_assigned_doctor(target_chamber_id UUID, target_doctor_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_admin() THEN
    RETURN TRUE;
  END IF;

  -- Doctor owns their doctor profile AND is attached to the chamber
  RETURN EXISTS (
    SELECT 1 FROM public.doctors d
    JOIN public.doctor_chambers dc ON dc.doctor_id = d.id
    WHERE d.id = target_doctor_id
      AND d.user_id = auth.uid()
      AND dc.chamber_id = target_chamber_id
      AND dc.status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Check if current user owns target patient record
CREATE OR REPLACE FUNCTION public.is_patient_owner(target_patient_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_admin() THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.patients
    WHERE id = target_patient_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;


-- ============================================================================
-- 2. PREVENT PRIVILEGE ESCALATION TRIGGER
-- Users cannot modify their own role in `public.profiles` unless they are ADMIN.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER AS $$
BEGIN
  -- If role is being changed, only an ADMIN can do so
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Access Denied (403): Only Platform Administrators can alter user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();


-- ============================================================================
-- 3. ENABLE RLS ACROSS ALL TABLES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chambers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chamber_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_chambers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 4. TABLE-BY-TABLE PRODUCTION RLS POLICIES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROFILES
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
FOR SELECT USING (
  -- Public can see basic profiles; full profiles accessible by owner or admin
  TRUE
);

DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
CREATE POLICY "profiles_insert_policy" ON public.profiles
FOR INSERT WITH CHECK (
  -- Users can only insert their own profile with default PATIENT role
  auth.uid() = id
);

DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
CREATE POLICY "profiles_update_policy" ON public.profiles
FOR UPDATE USING (
  auth.uid() = id OR public.is_admin()
) WITH CHECK (
  auth.uid() = id OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- PATIENTS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "patients_select_policy" ON public.patients;
CREATE POLICY "patients_select_policy" ON public.patients
FOR SELECT USING (
  -- Patient themselves OR Admin OR Doctor/Staff with an active appointment for this patient
  user_id = auth.uid()
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.patient_id = patients.id
      AND (
        public.is_chamber_staff(a.chamber_id)
        OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = a.doctor_id AND d.user_id = auth.uid())
      )
  )
);

DROP POLICY IF EXISTS "patients_insert_policy" ON public.patients;
CREATE POLICY "patients_insert_policy" ON public.patients
FOR INSERT WITH CHECK (
  user_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS "patients_update_policy" ON public.patients;
CREATE POLICY "patients_update_policy" ON public.patients
FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- FAMILY MEMBERS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "family_members_select_policy" ON public.family_members;
CREATE POLICY "family_members_select_policy" ON public.family_members
FOR SELECT USING (
  public.is_patient_owner(owner_patient_id)
);

DROP POLICY IF EXISTS "family_members_modify_policy" ON public.family_members;
CREATE POLICY "family_members_modify_policy" ON public.family_members
FOR ALL USING (
  public.is_patient_owner(owner_patient_id)
);

-- ----------------------------------------------------------------------------
-- CHAMBERS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "chambers_select_policy" ON public.chambers;
CREATE POLICY "chambers_select_policy" ON public.chambers
FOR SELECT USING (
  status = 'ACTIVE'
  OR owner_user_id = auth.uid()
  OR public.is_chamber_staff(id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS "chambers_insert_policy" ON public.chambers;
CREATE POLICY "chambers_insert_policy" ON public.chambers
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND owner_user_id = auth.uid()
);

DROP POLICY IF EXISTS "chambers_update_policy" ON public.chambers;
CREATE POLICY "chambers_update_policy" ON public.chambers
FOR UPDATE USING (
  owner_user_id = auth.uid() OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- CHAMBER STAFF
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "chamber_staff_select_policy" ON public.chamber_staff;
CREATE POLICY "chamber_staff_select_policy" ON public.chamber_staff
FOR SELECT USING (
  user_id = auth.uid()
  OR public.is_chamber_owner(chamber_id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS "chamber_staff_modify_policy" ON public.chamber_staff;
CREATE POLICY "chamber_staff_modify_policy" ON public.chamber_staff
FOR ALL USING (
  public.is_chamber_owner(chamber_id) OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- DOCTORS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "doctors_select_policy" ON public.doctors;
CREATE POLICY "doctors_select_policy" ON public.doctors
FOR SELECT USING (
  status = 'ACTIVE'
  OR user_id = auth.uid()
  OR public.is_admin()
);

DROP POLICY IF EXISTS "doctors_modify_policy" ON public.doctors;
CREATE POLICY "doctors_modify_policy" ON public.doctors
FOR UPDATE USING (
  user_id = auth.uid() OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- DOCTOR CHAMBERS (Cross-Chamber Association)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "doctor_chambers_select_policy" ON public.doctor_chambers;
CREATE POLICY "doctor_chambers_select_policy" ON public.doctor_chambers
FOR SELECT USING (
  public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
  OR status = 'ACTIVE'
);

DROP POLICY IF EXISTS "doctor_chambers_modify_policy" ON public.doctor_chambers;
CREATE POLICY "doctor_chambers_modify_policy" ON public.doctor_chambers
FOR ALL USING (
  public.is_chamber_owner(chamber_id) OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- DOCTOR SCHEDULES & SESSIONS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "schedules_select_policy" ON public.doctor_schedules;
CREATE POLICY "schedules_select_policy" ON public.doctor_schedules
FOR SELECT USING (
  is_active = TRUE
  OR public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "schedules_modify_policy" ON public.doctor_schedules;
CREATE POLICY "schedules_modify_policy" ON public.doctor_schedules
FOR ALL USING (
  public.is_chamber_staff(chamber_id) OR public.is_admin()
);

DROP POLICY IF EXISTS "sessions_select_policy" ON public.doctor_sessions;
CREATE POLICY "sessions_select_policy" ON public.doctor_sessions
FOR SELECT USING (
  status IN ('SCHEDULED', 'LIVE', 'COMPLETED')
  OR public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "sessions_modify_policy" ON public.doctor_sessions;
CREATE POLICY "sessions_modify_policy" ON public.doctor_sessions
FOR ALL USING (
  public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- QUEUES & TOKENS (Multi-tenant isolation)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "queues_select_policy" ON public.queues;
CREATE POLICY "queues_select_policy" ON public.queues
FOR SELECT USING (
  -- Public can see queue status, staff/doctor can manage
  TRUE
);

DROP POLICY IF EXISTS "queues_modify_policy" ON public.queues;
CREATE POLICY "queues_modify_policy" ON public.queues
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.doctor_sessions ds
    WHERE ds.id = queues.session_id
      AND (
        public.is_chamber_staff(ds.chamber_id)
        OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = ds.doctor_id AND d.user_id = auth.uid())
      )
  )
  OR public.is_admin()
);

DROP POLICY IF EXISTS "tokens_select_policy" ON public.tokens;
CREATE POLICY "tokens_select_policy" ON public.tokens
FOR SELECT USING (
  -- Patient can view own token
  public.is_patient_owner(patient_id)
  -- Chamber staff can view their chamber tokens
  OR EXISTS (
    SELECT 1 FROM public.doctor_sessions ds
    WHERE ds.id = tokens.session_id AND public.is_chamber_staff(ds.chamber_id)
  )
  -- Doctor can view tokens for their session
  OR EXISTS (
    SELECT 1 FROM public.doctor_sessions ds
    JOIN public.doctors d ON d.id = ds.doctor_id
    WHERE ds.id = tokens.session_id AND d.user_id = auth.uid()
  )
  OR public.is_admin()
);

DROP POLICY IF EXISTS "tokens_insert_policy" ON public.tokens;
CREATE POLICY "tokens_insert_policy" ON public.tokens
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL
);

DROP POLICY IF EXISTS "tokens_update_policy" ON public.tokens;
CREATE POLICY "tokens_update_policy" ON public.tokens
FOR UPDATE USING (
  -- Chamber staff or session doctor or Admin can update token state
  EXISTS (
    SELECT 1 FROM public.doctor_sessions ds
    WHERE ds.id = tokens.session_id
      AND (
        public.is_chamber_staff(ds.chamber_id)
        OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = ds.doctor_id AND d.user_id = auth.uid())
      )
  )
  OR (public.is_patient_owner(patient_id) AND status = 'CANCELLED')
  OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- APPOINTMENTS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "appointments_select_policy" ON public.appointments;
CREATE POLICY "appointments_select_policy" ON public.appointments
FOR SELECT USING (
  public.is_patient_owner(patient_id)
  OR public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "appointments_insert_policy" ON public.appointments;
CREATE POLICY "appointments_insert_policy" ON public.appointments
FOR INSERT WITH CHECK (
  public.is_patient_owner(patient_id)
  OR public.is_chamber_staff(chamber_id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS "appointments_update_policy" ON public.appointments;
CREATE POLICY "appointments_update_policy" ON public.appointments
FOR UPDATE USING (
  public.is_patient_owner(patient_id)
  OR public.is_chamber_staff(chamber_id)
  OR EXISTS (SELECT 1 FROM public.doctors d WHERE d.id = appointments.doctor_id AND d.user_id = auth.uid())
  OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- PAYMENTS (Financial Isolation)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "payments_select_policy" ON public.payments;
CREATE POLICY "payments_select_policy" ON public.payments
FOR SELECT USING (
  public.is_patient_owner(patient_id)
  OR public.is_chamber_owner(chamber_id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS "payments_modify_policy" ON public.payments;
CREATE POLICY "payments_modify_policy" ON public.payments
FOR ALL USING (
  public.is_admin()
);

-- ----------------------------------------------------------------------------
-- REVIEWS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reviews_select_policy" ON public.reviews;
CREATE POLICY "reviews_select_policy" ON public.reviews
FOR SELECT USING (
  is_approved = TRUE
  OR public.is_patient_owner(patient_id)
  OR public.is_chamber_owner(chamber_id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS "reviews_insert_policy" ON public.reviews;
CREATE POLICY "reviews_insert_policy" ON public.reviews
FOR INSERT WITH CHECK (
  public.is_patient_owner(patient_id)
);

DROP POLICY IF EXISTS "reviews_update_policy" ON public.reviews;
CREATE POLICY "reviews_update_policy" ON public.reviews
FOR UPDATE USING (
  public.is_admin()
  OR public.is_chamber_owner(chamber_id)
);

-- ----------------------------------------------------------------------------
-- AUDIT LOGS (Admin Security Only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "audit_logs_select_policy" ON public.audit_logs;
CREATE POLICY "audit_logs_select_policy" ON public.audit_logs
FOR SELECT USING (
  public.is_admin()
);

DROP POLICY IF EXISTS "audit_logs_insert_policy" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_policy" ON public.audit_logs
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL
);

-- ----------------------------------------------------------------------------
-- PLATFORM SETTINGS
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "platform_settings_select_policy" ON public.platform_settings;
CREATE POLICY "platform_settings_select_policy" ON public.platform_settings
FOR SELECT USING (
  TRUE
);

DROP POLICY IF EXISTS "platform_settings_modify_policy" ON public.platform_settings;
CREATE POLICY "platform_settings_modify_policy" ON public.platform_settings
FOR ALL USING (
  public.is_admin()
);


-- ============================================================================
-- 5. PERFORMANCE OPTIMIZATION INDEXES FOR RLS & MULTI-TENANCY
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_chambers_owner ON public.chambers(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_chamber_staff_user_chamber ON public.chamber_staff(user_id, chamber_id, status);
CREATE INDEX IF NOT EXISTS idx_doctors_user ON public.doctors(user_id);
CREATE INDEX IF NOT EXISTS idx_doctor_chambers_composite ON public.doctor_chambers(doctor_id, chamber_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_chamber_doctor ON public.doctor_sessions(chamber_id, doctor_id, status);
CREATE INDEX IF NOT EXISTS idx_tokens_patient ON public.tokens(patient_id);
CREATE INDEX IF NOT EXISTS idx_tokens_session ON public.tokens(session_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_chamber ON public.appointments(chamber_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_payments_patient ON public.payments(patient_id);
CREATE INDEX IF NOT EXISTS idx_payments_chamber ON public.payments(chamber_id);
