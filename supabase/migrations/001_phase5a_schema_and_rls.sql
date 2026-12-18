-- Paracetamol Phase 5A-1: Core tables, triggers, and Row Level Security
-- Paste and run this file in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. profiles (linked 1:1 to auth.users; role cannot be self-changed; no public admin role)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('patient', 'caregiver', 'doctor')),
  full_name text not null default '',
  created_at timestamptz not null default now()
);

-- 2. patient_profiles (health details owned by a patient)
create table if not exists public.patient_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  age integer check (age is null or (age >= 0 and age <= 130)),
  city text not null default '',
  blood_group text not null default '',
  weight_kg text not null default '',
  allergies text[] not null default '{}',
  conditions text[] not null default '{}',
  kidney_notes text not null default '',
  liver_notes text not null default '',
  emergency_contact_name text not null default '',
  emergency_contact_relation text not null default '',
  emergency_contact_phone text not null default '',
  updated_at timestamptz not null default now()
);

-- 3. medicines (saved medicines owned by a patient)
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  schedule_note text not null default '',
  resolved_ingredient text,
  created_at timestamptz not null default now()
);

-- 4. dose_logs (taken / skipped / snoozed / missed logs per patient & date)
create table if not exists public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  dose_id text not null,
  medicine_name text not null,
  date_key date not null,
  status text not null check (status in ('taken', 'skipped', 'snoozed', 'missed')),
  display_time text not null default '',
  logged_at timestamptz not null default now(),
  unique (patient_user_id, dose_id, date_key)
);

-- 5. families (household groups created by an adult)
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 6. family_members (explicit per-patient sharing flags to a caregiver)
create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_user_id uuid not null references public.profiles (id) on delete cascade,
  share_profile boolean not null default false,
  share_medicines boolean not null default false,
  share_dose_logs boolean not null default false,
  created_at timestamptz not null default now(),
  unique (family_id, patient_user_id, caregiver_user_id)
);

-- Helpful indexes
create index if not exists idx_medicines_patient on public.medicines (patient_user_id);
create index if not exists idx_dose_logs_patient_date on public.dose_logs (patient_user_id, date_key);
create index if not exists idx_family_members_caregiver on public.family_members (caregiver_user_id);
create index if not exists idx_family_members_patient on public.family_members (patient_user_id);

-- Trigger: auto-create profile on sign-up (whitelists patient/caregiver/doctor only; never admin)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  user_full_name text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'patient'));
  if requested_role in ('patient', 'caregiver', 'doctor') then
    safe_role := requested_role;
  else
    safe_role := 'patient';
  end if;

  user_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1));

  insert into public.profiles (id, role, full_name)
  values (new.id, safe_role, user_full_name)
  on conflict (id) do nothing;

  if safe_role = 'patient' then
    insert into public.patient_profiles (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger: prevent any authenticated user from changing their own role
create or replace function public.prevent_role_self_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.role() = 'authenticated' then
    raise exception 'Users cannot change their own role.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_immutable_role on public.profiles;
create trigger enforce_immutable_role
  before update on public.profiles
  for each row execute function public.prevent_role_self_change();

-- Helper: check if the current user is a caregiver
create or replace function public.is_caregiver(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.role = 'caregiver'
  );
$$;

-- =====================================================================
-- Enable Row Level Security on EVERY table
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.patient_profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.dose_logs enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;

-- =====================================================================
-- Policies: profiles
-- Users can read their own profile and update their own full_name (role is immutable).
-- =====================================================================
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own_name_only" on public.profiles;
create policy "profiles_update_own_name_only"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- =====================================================================
-- Policies: patient_profiles
-- Owner reads/writes own row.
-- Caregiver reads ONLY when patient explicitly set share_profile = true.
-- Doctors have NO access yet.
-- =====================================================================
drop policy if exists "patient_profiles_select_own_or_shared" on public.patient_profiles;
create policy "patient_profiles_select_own_or_shared"
  on public.patient_profiles for select
  using (
    auth.uid() = user_id
    or (
      public.is_caregiver(auth.uid())
      and exists (
        select 1 from public.family_members fm
        where fm.patient_user_id = patient_profiles.user_id
          and fm.caregiver_user_id = auth.uid()
          and fm.share_profile = true
      )
    )
  );

drop policy if exists "patient_profiles_insert_own" on public.patient_profiles;
create policy "patient_profiles_insert_own"
  on public.patient_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "patient_profiles_update_own" on public.patient_profiles;
create policy "patient_profiles_update_own"
  on public.patient_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "patient_profiles_delete_own" on public.patient_profiles;
create policy "patient_profiles_delete_own"
  on public.patient_profiles for delete
  using (auth.uid() = user_id);

-- =====================================================================
-- Policies: medicines
-- Owner reads/writes own rows.
-- Caregiver reads ONLY when patient explicitly set share_medicines = true.
-- Doctors have NO access yet.
-- =====================================================================
drop policy if exists "medicines_select_own_or_shared" on public.medicines;
create policy "medicines_select_own_or_shared"
  on public.medicines for select
  using (
    auth.uid() = patient_user_id
    or (
      public.is_caregiver(auth.uid())
      and exists (
        select 1 from public.family_members fm
        where fm.patient_user_id = medicines.patient_user_id
          and fm.caregiver_user_id = auth.uid()
          and fm.share_medicines = true
      )
    )
  );

drop policy if exists "medicines_insert_own" on public.medicines;
create policy "medicines_insert_own"
  on public.medicines for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "medicines_update_own" on public.medicines;
create policy "medicines_update_own"
  on public.medicines for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "medicines_delete_own" on public.medicines;
create policy "medicines_delete_own"
  on public.medicines for delete
  using (auth.uid() = patient_user_id);

-- =====================================================================
-- Policies: dose_logs
-- Owner reads/writes own rows.
-- Caregiver reads ONLY when patient explicitly set share_dose_logs = true.
-- Doctors have NO access yet.
-- =====================================================================
drop policy if exists "dose_logs_select_own_or_shared" on public.dose_logs;
create policy "dose_logs_select_own_or_shared"
  on public.dose_logs for select
  using (
    auth.uid() = patient_user_id
    or (
      public.is_caregiver(auth.uid())
      and exists (
        select 1 from public.family_members fm
        where fm.patient_user_id = dose_logs.patient_user_id
          and fm.caregiver_user_id = auth.uid()
          and fm.share_dose_logs = true
      )
    )
  );

drop policy if exists "dose_logs_insert_own" on public.dose_logs;
create policy "dose_logs_insert_own"
  on public.dose_logs for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "dose_logs_update_own" on public.dose_logs;
create policy "dose_logs_update_own"
  on public.dose_logs for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "dose_logs_delete_own" on public.dose_logs;
create policy "dose_logs_delete_own"
  on public.dose_logs for delete
  using (auth.uid() = patient_user_id);

-- =====================================================================
-- Policies: families
-- Creator manages their family; linked members can read the family name.
-- =====================================================================
drop policy if exists "families_select_member" on public.families;
create policy "families_select_member"
  on public.families for select
  using (
    auth.uid() = created_by
    or exists (
      select 1 from public.family_members fm
      where fm.family_id = families.id
        and (fm.patient_user_id = auth.uid() or fm.caregiver_user_id = auth.uid())
    )
  );

drop policy if exists "families_insert_own" on public.families;
create policy "families_insert_own"
  on public.families for insert
  with check (auth.uid() = created_by);

drop policy if exists "families_update_own" on public.families;
create policy "families_update_own"
  on public.families for update
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

drop policy if exists "families_delete_own" on public.families;
create policy "families_delete_own"
  on public.families for delete
  using (auth.uid() = created_by);

-- =====================================================================
-- Policies: family_members
-- Only the patient controls who they share with (insert/update/delete).
-- Both the patient and the linked caregiver can read the link row.
-- =====================================================================
drop policy if exists "family_members_select_participants" on public.family_members;
create policy "family_members_select_participants"
  on public.family_members for select
  using (
    auth.uid() = patient_user_id
    or auth.uid() = caregiver_user_id
  );

drop policy if exists "family_members_insert_by_patient" on public.family_members;
create policy "family_members_insert_by_patient"
  on public.family_members for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "family_members_update_by_patient" on public.family_members;
create policy "family_members_update_by_patient"
  on public.family_members for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "family_members_delete_by_patient" on public.family_members;
create policy "family_members_delete_by_patient"
  on public.family_members for delete
  using (auth.uid() = patient_user_id);
