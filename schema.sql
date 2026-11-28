-- =============================================================
-- LAPU-LAPU CITY DISTRICT HOSPITAL — SUPABASE POSTGRESQL SCHEMA
-- Database schema and Row Level Security (RLS) policies for
-- patient authentication and strict per-patient appointment isolation.
-- =============================================================

-- Enable UUID generation extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -------------------------------------------------------------
-- 1. PATIENT PROFILES TABLE
-- Stores non-sensitive patient metadata linked 1:1 with auth.users
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.patient_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    email TEXT NOT NULL,
    contact_number TEXT CHECK (contact_number IS NULL OR contact_number ~ '^09[0-9]{9}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on patient_profiles
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for patient_profiles: Patients can only read/write their own profile
DROP POLICY IF EXISTS "Patients can view own profile" ON public.patient_profiles;
CREATE POLICY "Patients can view own profile"
    ON public.patient_profiles
    FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Patients can insert own profile" ON public.patient_profiles;
CREATE POLICY "Patients can insert own profile"
    ON public.patient_profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Patients can update own profile" ON public.patient_profiles;
CREATE POLICY "Patients can update own profile"
    ON public.patient_profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Trigger to automatically create a patient_profile row on user signup
CREATE OR REPLACE FUNCTION public.handle_new_patient_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.patient_profiles (id, full_name, email, contact_number)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'contact_number'
    )
    ON CONFLICT (id) DO UPDATE
    SET
        full_name = EXCLUDED.full_name,
        contact_number = COALESCE(EXCLUDED.contact_number, public.patient_profiles.contact_number),
        updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_patient_user();

-- -------------------------------------------------------------
-- 2. APPOINTMENTS TABLE
-- Associates each appointment with the authenticated patient's user_id
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    reference_number TEXT NOT NULL UNIQUE,
    patient_name TEXT NOT NULL CHECK (char_length(trim(patient_name)) >= 2),
    patient_age INTEGER NOT NULL CHECK (patient_age >= 1 AND patient_age <= 120),
    patient_contact TEXT NOT NULL CHECK (patient_contact ~ '^09[0-9]{9}$'),
    department TEXT NOT NULL,
    visit_type TEXT NOT NULL,
    category_code TEXT NOT NULL DEFAULT 'GEN',
    preferred_date DATE NOT NULL CHECK (preferred_date > CURRENT_DATE),
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled')),
    preparation_title TEXT NOT NULL,
    preparation_instructions JSONB NOT NULL DEFAULT '[]'::jsonb,
    estimated_duration TEXT,
    location_wing TEXT,
    priority_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast per-patient lookup, status filtering, and reference search
CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON public.appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appointments_preferred_date ON public.appointments(preferred_date);
CREATE INDEX IF NOT EXISTS idx_appointments_reference_number ON public.appointments(reference_number);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments(status);

-- Trigger to automatically maintain updated_at timestamp
CREATE OR REPLACE FUNCTION public.set_appointments_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at
    BEFORE UPDATE ON public.appointments
    FOR EACH ROW
    EXECUTE FUNCTION public.set_appointments_updated_at();

-- -------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES FOR APPOINTMENTS
-- Enforces strict patient privacy at the PostgreSQL database level:
-- Patients can ONLY view, create, reschedule, or cancel their own records.
-- -------------------------------------------------------------
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Policy 1: SELECT - Patients can only view appointments tied to their own auth.uid()
DROP POLICY IF EXISTS "Patients can view own appointments" ON public.appointments;
CREATE POLICY "Patients can view own appointments"
    ON public.appointments
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Policy 2: INSERT - Patients can only create appointments for their own auth.uid()
DROP POLICY IF EXISTS "Patients can insert own appointments" ON public.appointments;
CREATE POLICY "Patients can insert own appointments"
    ON public.appointments
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Policy 3: UPDATE - Patients can only reschedule or cancel their own active appointments
DROP POLICY IF EXISTS "Patients can update own appointments" ON public.appointments;
CREATE POLICY "Patients can update own appointments"
    ON public.appointments
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (
        auth.uid() = user_id
        AND status IN ('Pending', 'Rescheduled', 'Cancelled')
    );

-- Note: No DELETE policy is granted to keep an auditable medical appointment history.
-- Cancellations update the appointment status to 'Cancelled'.

-- -------------------------------------------------------------
-- 4. TABLE & SCHEMA PERMISSIONS (GRANTS FOR SUPABASE ROLES)
-- Required in PostgreSQL alongside RLS policies so the `authenticated`
-- and `anon` PostgREST roles have table-level privileges to query/modify rows.
-- -------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.patient_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.appointments TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.patient_profiles TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.appointments TO service_role;
