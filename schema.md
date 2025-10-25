-- Zenith ERP: Enterprise-Grade PostgreSQL Schema
-- Version: 3.9 (Live Auth Integration)
-- Last Updated: [Current Date] - Added user profile trigger and reinstated foreign keys for live auth.
-- Description: This schema implements a robust multi-tenant architecture using Row-Level Security (RLS).
-- It is idempotent and migratory, meaning it can be run on a new database or an existing one to add multi-tenancy support.

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "public";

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

CREATE OR REPLACE FUNCTION is_admin(check_user_id uuid, check_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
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

CREATE TABLE IF NOT EXISTS public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    subscription_tier TEXT DEFAULT 'Free' NOT NULL,
    subscription_status TEXT DEFAULT 'active' NOT NULL,
    formation_date DATE,
    financial_year_end_date DATE,
    contact_person TEXT,
    contact_email TEXT,
    contact_number TEXT,
    address TEXT,
    warehouse TEXT,
    theme_color TEXT,
    logo_url TEXT,
    letterhead_url TEXT
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    role public.user_role NOT NULL DEFAULT 'Member',
    full_name TEXT,
    phone_number TEXT
);
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'full_name') THEN ALTER TABLE public.profiles ADD COLUMN full_name TEXT; END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'phone_number') THEN ALTER TABLE public.profiles ADD COLUMN phone_number TEXT; END IF; END $$;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.profiles;
CREATE POLICY "Enable read access for authenticated users" ON public.profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.profiles;
CREATE POLICY "Enable update for users based on user_id" ON public.profiles FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

CREATE TABLE IF NOT EXISTS public.company_members (
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role public.user_role NOT NULL DEFAULT 'Member',
    PRIMARY KEY (company_id, user_id)
);
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'company_members_user_id_fkey' AND table_name = 'company_members') THEN
        ALTER TABLE public.company_members DROP CONSTRAINT company_members_user_id_fkey;
        ALTER TABLE public.company_members ADD CONSTRAINT company_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
END $$;
ALTER TABLE public.company_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_company_members_user_id ON public.company_members(user_id);
DROP POLICY IF EXISTS "Users can view their own memberships" ON public.company_members;
CREATE POLICY "Users can view their own memberships" ON public.company_members FOR SELECT
    USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Admins can manage their company's members" ON public.company_members;
CREATE POLICY "Admins can manage their company's members" ON public.company_members FOR ALL
    USING ( is_admin(auth.uid(), company_id) )
    WITH CHECK ( is_admin(auth.uid(), company_id) );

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
  SELECT email INTO current_user_email FROM auth.users WHERE id = current_user_id;
  INSERT INTO public.profiles (id, email)
  VALUES (current_user_id, current_user_email)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.companies (name)
  VALUES (company_name)
  RETURNING id INTO new_company_id;
  INSERT INTO public.company_members (company_id, user_id, role)
  VALUES (new_company_id, current_user_id, 'Admin');
  UPDATE public.profiles
  SET role = 'Admin'
  WHERE id = current_user_id;
  RETURN new_company_id;
END;
$$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;
CREATE POLICY "Allow public read access" ON storage.objects
FOR SELECT USING (bucket_id = 'assets');

DROP POLICY IF EXISTS "Allow authenticated inserts to own folder" ON storage.objects;
CREATE POLICY "Allow authenticated inserts to own folder" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  (storage.foldername(name))[1] IN (
    SELECT company_id::text FROM public.company_members WHERE user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Allow admin updates to own folder" ON storage.objects;
CREATE POLICY "Allow admin updates to own folder" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  is_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

DROP POLICY IF EXISTS "Allow admin deletes from own folder" ON storage.objects;
CREATE POLICY "Allow admin deletes from own folder" ON storage.objects
FOR DELETE USING (
  bucket_id = 'assets' AND
  auth.uid() IS NOT NULL AND
  is_admin(auth.uid(), ((storage.foldername(name))[1])::uuid)
);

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
    logs JSONB,
    is_hub_member BOOLEAN DEFAULT false,
    cnic TEXT,
    emergency_contact TEXT,
    blood_group TEXT,
    profile_picture_url TEXT,
    cnic_picture_url TEXT
);
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS staff_company_id_staff_id_key ON public.staff(company_id, staff_id);
CREATE UNIQUE INDEX IF NOT EXISTS staff_company_id_email_key ON public.staff(company_id, email);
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
    end_date DATE,
    status public.project_status DEFAULT 'Planning',
    budget NUMERIC NOT NULL,
    logs JSONB,
    non_working_days TEXT[],
    team UUID[],
    working_hours TEXT,
    allow_overtime BOOLEAN DEFAULT false,
    documents JSONB,
    payment_schedule JSONB,
    kanban_progress_increment INTEGER DEFAULT 10,
    schedule_calculation TEXT DEFAULT 'Working Days'
);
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
    non_working_days TEXT[],
    assigned_to UUID[],
    dependencies UUID[],
    wps TEXT,
    boq TEXT,
    reminder JSONB
);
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

CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    check_in_time TIMESTAMPTZ NOT NULL,
    check_out_time TIMESTAMPTZ
);
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS timesheets_company_id_staff_id_date_key ON public.timesheets(company_id, staff_id, date);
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

CREATE TABLE IF NOT EXISTS public.advances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    date DATE NOT NULL,
    reason TEXT
);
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

DROP TABLE IF EXISTS public.vouchers CASCADE;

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
