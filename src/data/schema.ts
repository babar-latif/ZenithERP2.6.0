// src/data/schema.ts

/**
 * This file contains the PostgreSQL schema definition for the application,
 * designed for a scalable and secure environment like Supabase.
 * It serves as the single source of truth for the database structure.
 * THIS MUST BE KEPT IN SYNC WITH `schema.md`.
 */

export const supabaseSchema = `-- Zenith ERP: Enterprise-Grade PostgreSQL Schema
-- Version: 3.9 (Live Auth Integration)
-- Last Updated: [Current Date] - Added user profile trigger and reinstated foreign keys for live auth.
-- Description: This schema implements a robust multi-tenant architecture using Row-Level Security (RLS).
-- It is idempotent and migratory, meaning it can be run on a new database or an existing one to add multi-tenancy support.

-- =================================================================
-- EXTENSIONS - Enable necessary functionality
-- =================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "public";

-- =================================================================
-- ENUMS - To enforce data consistency and type safety
-- =================================================================
DO $$ BEGIN CREATE TYPE public.client_status AS ENUM ('Active', 'Prospect', 'Inactive'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.project_status AS ENUM ('Planning', 'In Progress', 'Completed', 'On Hold'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.duration_unit AS ENUM ('Days', 'Months'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.task_status AS ENUM ('To Do', 'In Progress', 'Done', 'Blocked', 'On Hold'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.task_priority AS ENUM ('Low', 'Medium', 'High', 'Urgent'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.staff_status AS ENUM ('Active', 'Inactive', 'On Leave'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.wage_type AS ENUM ('Monthly', 'Hourly', 'Contract'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.gender_type AS ENUM ('Male', 'Female', 'Other'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.user_role AS ENUM ('Admin', 'Member'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE public.voucher_status AS ENUM ('Pending', 'Approved', 'Paid', 'Cancelled'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- =================================================================
-- HELPER FUNCTIONS FOR RLS
-- =================================================================

-- Function to check if a user is an admin of a specific company.
-- SECURITY DEFINER allows it to bypass RLS for its internal queries, preventing recursion.
-- Switching to plpgsql provides a more robust execution context than sql.
CREATE OR REPLACE FUNCTION is_admin(check_user_id uuid, check_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
-- Set a secure search path to prevent session-level search_path hijacking.
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
      SELECT 1
      FROM public.company_members
      WHERE user_id = check_user_id
        AND company_id = check_company_id
        AND role = 'Admin'::public.user_role
  );
END;
$$;

-- =================================================================
-- MULTI-TENANCY SETUP
-- =================================================================

-- Central table for all tenant companies.
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    subscription_tier TEXT DEFAULT 'Free' NOT NULL,
    subscription_status TEXT DEFAULT 'active' NOT NULL
);
-- Add company detail columns if they don't exist
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'formation_date') THEN ALTER TABLE public.companies ADD COLUMN formation_date DATE; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'financial_year_end_date') THEN ALTER TABLE public.companies ADD COLUMN financial_year_end_date DATE; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'contact_person') THEN ALTER TABLE public.companies ADD COLUMN contact_person TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'contact_email') THEN ALTER TABLE public.companies ADD COLUMN contact_email TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'contact_number') THEN ALTER TABLE public.companies ADD COLUMN contact_number TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'address') THEN ALTER TABLE public.companies ADD COLUMN address TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'warehouse') THEN ALTER TABLE public.companies ADD COLUMN warehouse TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'theme_color') THEN ALTER TABLE public.companies ADD COLUMN theme_color TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'logo_url') THEN ALTER TABLE public.companies ADD COLUMN logo_url TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'letterhead_url') THEN ALTER TABLE public.companies ADD COLUMN letterhead_url TEXT; END IF; END $$;


-- Profiles table linked to Supabase's auth.users table.
-- FIX: Defined full_name and phone_number directly in the CREATE TABLE statement for robustness.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    role public.user_role NOT NULL DEFAULT 'Member',
    full_name TEXT,
    phone_number TEXT
);
-- Add full_name and phone_number if they don't exist (for migration)
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'full_name') THEN ALTER TABLE public.profiles ADD COLUMN full_name TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'phone_number') THEN ALTER TABLE public.profiles ADD COLUMN phone_number TEXT; END IF; END $$;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.profiles;
CREATE POLICY "Enable read access for authenticated users" ON public.profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.profiles;
CREATE POLICY "Enable update for users based on user_id" ON public.profiles FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());


-- Join table to manage user membership and roles within companies.
CREATE TABLE IF NOT EXISTS public.company_members (
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role public.user_role NOT NULL DEFAULT 'Member', -- e.g., 'Admin', 'Member'
    PRIMARY KEY (company_id, user_id)
);
-- Fix foreign key if it was incorrectly set to vouchers
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'company_members_user_id_fkey' AND table_name = 'company_members') THEN
        ALTER TABLE public.company_members DROP CONSTRAINT company_members_user_id_fkey;
        ALTER TABLE public.company_members ADD CONSTRAINT company_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
END $$;
ALTER TABLE public.company_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_company_members_user_id ON public.company_members(user_id);

-- Security policies for company_members table.
-- These policies are permissive. If any policy returns true, the operation is allowed.

-- Policy 1: Allows users to see their own membership record.
DROP POLICY IF EXISTS "Users can view their own memberships" ON public.company_members;
CREATE POLICY "Users can view their own memberships" ON public.company_members FOR SELECT
    USING (user_id = auth.uid());

-- Policy 2: Allows company admins full management access over their company's members.
-- This uses a SECURITY DEFINER function to avoid infinite recursion.
DROP POLICY IF EXISTS "Admins can manage their company's members" ON public.company_members;
CREATE POLICY "Admins can manage their company's members" ON public.company_members FOR ALL
    USING ( is_admin(auth.uid(), company_id) )
    WITH CHECK ( is_admin(auth.uid(), company_id) );


-- =================================================================
-- ONBOARDING & TENANT MANAGEMENT FUNCTIONS
-- =================================================================

-- Function to create a user profile automatically on signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

-- Trigger to call the function when a new user is created in auth.users.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


CREATE OR REPLACE FUNCTION public.create_new_company_and_admin(company_name TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_company_id UUID;
  current_user_id UUID := auth.uid();
  current_user_email TEXT;
BEGIN
  -- Get the email of the current authenticated user.
  -- This requires querying the auth.users table, which is safe inside a security definer function.
  SELECT email INTO current_user_email FROM auth.users WHERE id = current_user_id;

  -- Upsert the profile. This is more robust than relying solely on the trigger.
  -- It ensures a profile exists before we try to reference it, avoiding race conditions.
  INSERT INTO public.profiles (id, email)
  VALUES (current_user_id, current_user_email)
  ON CONFLICT (id) DO NOTHING;

  -- Create the new company
  INSERT INTO public.companies (name)
  VALUES (company_name)
  RETURNING id INTO new_company_id;

  -- Insert the creator as the first admin member for the new company
  INSERT INTO public.company_members (company_id, user_id, role)
  VALUES (new_company_id, current_user_id, 'Admin');
  
  -- Update the user's profile role to Admin.
  UPDATE public.profiles
  SET role = 'Admin'
  WHERE id = current_user_id;

  RETURN new_company_id;
END;
$$;

-- =================================================================
-- STORAGE SETUP (FOR 'assets' BUCKET)
-- =================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO NOTHING;

-- RLS Policies for assets bucket
-- These policies ensure that users can only manage files within their company's folder.
-- The file path structure is assumed to be: {company_id}/{rest_of_path}

-- 1. Public Read Access: The bucket is marked as public, so anyone with the link can view.
--    This is simple for this demo. For higher security, a SELECT policy could check company membership.
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;
CREATE POLICY "Allow public read access" ON storage.objects
FOR SELECT USING (bucket_id = 'assets');

-- 2. Authenticated Insert: Users can upload files, but only into a folder named with their company's ID.
DROP POLICY IF EXISTS "Allow authenticated inserts to own folder" ON storage.objects;
CREATE POLICY "Allow authenticated inserts to own folder" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text FROM public.company_members WHERE user_id = auth.uid()
  )
);

-- 3. Admin Update: Only company admins can update/overwrite files in their company's folder.
DROP POLICY IF EXISTS "Allow admin updates to own folder" ON storage.objects;
CREATE POLICY "Allow admin updates to own folder" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  is_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

-- 4. Admin Delete: Only company admins can delete files from their company's folder.
DROP POLICY IF EXISTS "Allow admin deletes from own folder" ON storage.objects;
CREATE POLICY "Allow admin deletes from own folder" ON storage.objects
FOR DELETE USING (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  is_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);


-- =================================================================
-- CORE DATA TABLES (Altered for Multi-Tenancy)
-- =================================================================

-- Table for storing client information.
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    status public.client_status DEFAULT 'Active',
    logs JSONB
);
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_clients_company_id ON public.clients(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.clients;
CREATE POLICY "Enable access for company members" ON public.clients FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = clients.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = clients.company_id
    ));

-- Table for storing staff/employee details.
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    staff_id TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT NOT NULL,
    status public.staff_status DEFAULT 'Active',
    department TEXT,
    join_date DATE,
    wage_type public.wage_type NOT NULL,
    wage_rate NUMERIC,
    overtime_rate NUMERIC,
    contract_amount NUMERIC,
    address TEXT,
    gender public.gender_type,
    logs JSONB
);
-- Add is_hub_member to staff table if it doesn't exist
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'staff' AND column_name = 'is_hub_member') THEN
        ALTER TABLE public.staff ADD COLUMN is_hub_member BOOLEAN DEFAULT false;
    END IF;
END $$;
-- Add columns to match the form
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'cnic') THEN ALTER TABLE public.staff ADD COLUMN cnic TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'emergency_contact') THEN ALTER TABLE public.staff ADD COLUMN emergency_contact TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'blood_group') THEN ALTER TABLE public.staff ADD COLUMN blood_group TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'profile_picture_url') THEN ALTER TABLE public.staff ADD COLUMN profile_picture_url TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'cnic_picture_url') THEN ALTER TABLE public.staff ADD COLUMN cnic_picture_url TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'work_history') THEN ALTER TABLE public.staff ADD COLUMN work_history JSONB; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'project_id') THEN ALTER TABLE public.staff ADD COLUMN project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'skills') THEN ALTER TABLE public.staff ADD COLUMN skills TEXT[]; END IF; END $$;

-- MIGRATION: Drop incorrect, non-tenant-aware unique constraints if they exist from older schema versions.
-- Supabase/Postgres default naming is usually table_column_key.
ALTER TABLE public.staff DROP CONSTRAINT IF EXISTS staff_staff_id_key;
ALTER TABLE public.staff DROP CONSTRAINT IF EXISTS staff_email_key;

-- FIX: Ensure staff_id and email are unique *per company* for correct multi-tenancy.
CREATE UNIQUE INDEX IF NOT EXISTS staff_company_id_staff_id_key ON public.staff(company_id, staff_id);
CREATE UNIQUE INDEX IF NOT EXISTS staff_company_id_email_key ON public.staff(company_id, email);
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_staff_company_id ON public.staff(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.staff;
CREATE POLICY "Enable access for company members" ON public.staff FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = staff.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = staff.company_id
    ));

-- Table for storing project details.
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
    description TEXT,
    location TEXT,
    site_address TEXT,
    start_date DATE NOT NULL,
    duration INTEGER NOT NULL,
    duration_unit public.duration_unit DEFAULT 'Days',
    end_date DATE, -- Calculated field
    status public.project_status DEFAULT 'Planning',
    budget NUMERIC NOT NULL,
    logs JSONB,
    non_working_days TEXT[]
);
-- Add team column to match form data
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'projects' AND column_name = 'team') THEN
        ALTER TABLE public.projects ADD COLUMN team UUID[];
    END IF;
END $$;
-- Add more columns to match form data
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'working_hours') THEN ALTER TABLE public.projects ADD COLUMN working_hours TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'allow_overtime') THEN ALTER TABLE public.projects ADD COLUMN allow_overtime BOOLEAN DEFAULT false; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'documents') THEN ALTER TABLE public.projects ADD COLUMN documents JSONB; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'payment_schedule') THEN ALTER TABLE public.projects ADD COLUMN payment_schedule JSONB; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'kanban_progress_increment') THEN ALTER TABLE public.projects ADD COLUMN kanban_progress_increment INTEGER DEFAULT 10; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'projects' AND column_name = 'schedule_calculation') THEN ALTER TABLE public.projects ADD COLUMN schedule_calculation TEXT DEFAULT 'Working Days'; END IF; END $$;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_projects_company_id ON public.projects(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.projects;
CREATE POLICY "Enable access for company members" ON public.projects FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = projects.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = projects.company_id
    ));

-- Main table for storing all tasks.
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    description TEXT,
    progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    status public.task_status DEFAULT 'To Do',
    project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
    start_date DATE,
    due_date DATE,
    duration INTEGER,
    priority public.task_priority DEFAULT 'Medium',
    section TEXT,
    logs JSONB,
    non_working_days TEXT[]
);
-- Add columns to match form data
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'assigned_to') THEN
        ALTER TABLE public.tasks ADD COLUMN assigned_to UUID[];
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'dependencies') THEN
        ALTER TABLE public.tasks ADD COLUMN dependencies UUID[];
    END IF;
END $$;
-- Add more columns to match form data
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'wps') THEN ALTER TABLE public.tasks ADD COLUMN wps TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'boq') THEN ALTER TABLE public.tasks ADD COLUMN boq TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'reminder') THEN ALTER TABLE public.tasks ADD COLUMN reminder JSONB; END IF; END $$;

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_tasks_company_id ON public.tasks(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.tasks;
CREATE POLICY "Enable access for company members" ON public.tasks FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = tasks.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = tasks.company_id
    ));

-- Table for staff time tracking.
CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    check_in_time TIMESTAMPTZ NOT NULL,
    check_out_time TIMESTAMPTZ
);
-- MIGRATION: Ensure staff_id exists for older schemas.
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'timesheets' AND column_name = 'staff_id') THEN
        ALTER TABLE public.timesheets ADD COLUMN staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE;
    END IF;
END $$;
-- FIX: Replaced ADD CONSTRAINT with idempotent CREATE UNIQUE INDEX to prevent errors on re-run.
CREATE UNIQUE INDEX IF NOT EXISTS timesheets_company_id_staff_id_date_key ON public.timesheets(company_id, staff_id, date);
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_timesheets_company_id ON public.timesheets(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.timesheets;
CREATE POLICY "Enable access for company members" ON public.timesheets FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = timesheets.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = timesheets.company_id
    ));

-- Table for financial advances to staff.
CREATE TABLE IF NOT EXISTS public.advances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    date DATE NOT NULL,
    reason TEXT
);
-- MIGRATION: Ensure staff_id exists for older schemas.
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'advances' AND column_name = 'staff_id') THEN
        ALTER TABLE public.advances ADD COLUMN staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE;
    END IF;
END $$;
ALTER TABLE public.advances ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_advances_company_id ON public.advances(company_id);

DROP POLICY IF EXISTS "Enable access for company members" ON public.advances;
CREATE POLICY "Enable access for company members" ON public.advances FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = advances.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = advances.company_id
    ));

-- Drop incorrect vouchers table if it exists (it was mistakenly created as duplicate of profiles)
DROP TABLE IF EXISTS public.vouchers CASCADE;

-- Table for payment vouchers.
CREATE TABLE IF NOT EXISTS public.vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    voucher_number TEXT NOT NULL,
    date DATE NOT NULL,
    payee_name TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    description TEXT,
    status public.voucher_status DEFAULT 'Pending',
    logs JSONB
);
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS vouchers_company_id_voucher_number_key ON public.vouchers(company_id, voucher_number);
CREATE INDEX IF NOT EXISTS idx_vouchers_company_id ON public.vouchers(company_id);
DROP POLICY IF EXISTS "Enable access for company members" ON public.vouchers;
CREATE POLICY "Enable access for company members" ON public.vouchers FOR ALL
    USING (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = vouchers.company_id
    ))
    WITH CHECK (EXISTS (
        SELECT 1
        FROM public.company_members cm
        WHERE cm.user_id = (auth.uid())::uuid
          AND cm.company_id = vouchers.company_id
    ));
`;