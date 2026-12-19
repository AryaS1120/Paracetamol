-- Paracetamol Phase 5A-2: Family groups, expiring invites, child profiles,
-- doctor profiles, admin verification, and time-limited patient-to-doctor sharing.
-- Paste and run this in the Supabase SQL Editor AFTER 001_phase5a_schema_and_rls.sql.

-- =====================================================================
-- 1. Allow 'admin' role in public.profiles (DB-edited ONLY; never public sign-up)
-- =====================================================================
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('patient', 'caregiver', 'doctor', 'admin'));

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.role = 'admin'
  );
$$;

-- =====================================================================
-- 2. Family invites (48-hour expiring codes), share_records flag & child profiles
-- =====================================================================
alter table public.family_members
  add column if not exists share_records boolean not null default false;

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  code text not null unique,
  created_by uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '48 hours'),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_family_invites_code on public.family_invites (code);
create index if not exists idx_family_invites_family on public.family_invites (family_id);

create table if not exists public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families (id) on delete cascade,
  parent_user_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null,
  age integer not null check (age >= 0 and age < 18),
  allergies text[] not null default '{}',
  conditions text[] not null default '{}',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_child_profiles_parent on public.child_profiles (parent_user_id);

-- =====================================================================
-- 3. Doctor profiles (always start as 'pending'; only admins can approve/reject)
-- =====================================================================
create table if not exists public.doctor_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  full_name text not null,
  speciality text not null default '',
  registration_number text not null default '',
  city text not null default '',
  languages text[] not null default '{}',
  consultation_mode text not null default 'both'
    check (consultation_mode in ('in_person', 'online', 'both')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_doctor_profiles_status on public.doctor_profiles (status);
create index if not exists idx_doctor_profiles_city on public.doctor_profiles (city);

-- Trigger: prevent any non-admin authenticated user from changing doctor approval status
create or replace function public.prevent_doctor_self_approval()
returns trigger
language plpgsql
as $$
begin
  if (new.status is distinct from old.status
      or new.reviewed_by is distinct from old.reviewed_by
      or new.reviewed_at is distinct from old.reviewed_at)
     and auth.role() = 'authenticated'
     and not public.is_admin(auth.uid()) then
    raise exception 'Only an admin can approve or reject a doctor profile.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_admin_doctor_review on public.doctor_profiles;
create trigger enforce_admin_doctor_review
  before update on public.doctor_profiles
  for each row execute function public.prevent_doctor_self_approval();

-- =====================================================================
-- 4. Time-limited patient-to-doctor sharing requests & doctor view log
-- =====================================================================
create table if not exists public.doctor_share_requests (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  doctor_user_id uuid not null references public.profiles (id) on delete cascade,
  note text not null default '',
  share_profile boolean not null default true,
  share_medicines boolean not null default true,
  share_dose_logs boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_doctor_requests_doctor on public.doctor_share_requests (doctor_user_id, status);
create index if not exists idx_doctor_requests_patient on public.doctor_share_requests (patient_user_id);

-- Trigger: ensure doctors can only accept or decline (never un-withdraw or extend expiry)
create or replace function public.guard_doctor_request_update()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() = old.doctor_user_id and auth.uid() <> old.patient_user_id then
    if old.status = 'withdrawn' or old.expires_at <= now() then
      raise exception 'This sharing request has been withdrawn or expired.';
    end if;
    if new.status not in ('accepted', 'declined') then
      raise exception 'Doctors can only accept or decline a request.';
    end if;
    if new.share_profile is distinct from old.share_profile
       or new.share_medicines is distinct from old.share_medicines
       or new.share_dose_logs is distinct from old.share_dose_logs
       or new.expires_at is distinct from old.expires_at
       or new.patient_user_id is distinct from old.patient_user_id
       or new.doctor_user_id is distinct from old.doctor_user_id then
      raise exception 'Doctors cannot alter patient sharing permissions or expiry.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists enforce_doctor_request_guard on public.doctor_share_requests;
create trigger enforce_doctor_request_guard
  before update on public.doctor_share_requests
  for each row execute function public.guard_doctor_request_update();

create table if not exists public.doctor_view_logs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.doctor_share_requests (id) on delete cascade,
  doctor_user_id uuid not null references public.profiles (id) on delete cascade,
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now()
);

-- =====================================================================
-- 5. Update handle_new_user() to populate pending doctor_profiles on doctor sign-up
--    (Strictly whitelists patient / caregiver / doctor — NEVER admin)
-- =====================================================================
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
  doc_mode text;
  doc_langs text[];
begin
  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'patient'));
  if requested_role in ('patient', 'caregiver', 'doctor') then
    safe_role := requested_role;
  else
    safe_role := 'patient';
  end if;

  user_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, role, full_name)
  values (new.id, safe_role, user_full_name)
  on conflict (id) do nothing;

  if safe_role = 'patient' then
    insert into public.patient_profiles (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  elsif safe_role = 'doctor' then
    doc_mode := lower(coalesce(new.raw_user_meta_data ->> 'consultation_mode', 'both'));
    if doc_mode not in ('in_person', 'online', 'both') then
      doc_mode := 'both';
    end if;

    select coalesce(array_agg(trim(val)), '{}')
    into doc_langs
    from unnest(string_to_array(coalesce(new.raw_user_meta_data ->> 'languages', 'English'), ',')) as val
    where trim(val) <> '';

    insert into public.doctor_profiles (
      user_id,
      full_name,
      speciality,
      registration_number,
      city,
      languages,
      consultation_mode,
      status
    )
    values (
      new.id,
      user_full_name,
      coalesce(trim(new.raw_user_meta_data ->> 'speciality'), ''),
      coalesce(trim(new.raw_user_meta_data ->> 'registration_number'), ''),
      coalesce(trim(new.raw_user_meta_data ->> 'city'), ''),
      doc_langs,
      doc_mode,
      'pending'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

-- =====================================================================
-- 6. RPC: Accept a 48-hour family invite code safely
-- =====================================================================
create or replace function public.accept_family_invite(
  invite_code text,
  p_share_medicines boolean default false,
  p_share_doses boolean default false,
  p_share_records boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  inv record;
  caller_id uuid := auth.uid();
  caller_role text;
begin
  if caller_id is null then
    raise exception 'You must be signed in to accept an invite.';
  end if;

  select role into caller_role from public.profiles where id = caller_id;
  if caller_role not in ('patient', 'caregiver') then
    raise exception 'Only patients and caregivers can join a family group.';
  end if;

  select fi.id, fi.family_id, fi.created_by, fi.expires_at, fi.revoked, f.name as family_name
  into inv
  from public.family_invites fi
  join public.families f on f.id = fi.family_id
  where upper(fi.code) = upper(trim(invite_code))
  limit 1;

  if not found then
    raise exception 'Invite code not found.';
  end if;

  if inv.revoked or inv.expires_at <= now() then
    raise exception 'This invite code has expired or been revoked.';
  end if;

  if inv.created_by = caller_id then
    raise exception 'You created this invite code and are already in this family.';
  end if;

  -- Link caller -> inviter (caller chooses what they share with inviter)
  insert into public.family_members (
    family_id,
    patient_user_id,
    caregiver_user_id,
    share_profile,
    share_medicines,
    share_dose_logs,
    share_records
  )
  values (
    inv.family_id,
    caller_id,
    inv.created_by,
    p_share_records,
    p_share_medicines,
    p_share_doses,
    p_share_records
  )
  on conflict (family_id, patient_user_id, caregiver_user_id) do update
  set share_profile = excluded.share_profile,
      share_medicines = excluded.share_medicines,
      share_dose_logs = excluded.share_dose_logs,
      share_records = excluded.share_records;

  -- Also create reverse link with ALL sharing OFF by default until inviter explicitly turns it on
  insert into public.family_members (
    family_id,
    patient_user_id,
    caregiver_user_id,
    share_profile,
    share_medicines,
    share_dose_logs,
    share_records
  )
  values (
    inv.family_id,
    inv.created_by,
    caller_id,
    false,
    false,
    false,
    false
  )
  on conflict (family_id, patient_user_id, caregiver_user_id) do nothing;

  return jsonb_build_object(
    'family_id', inv.family_id,
    'family_name', inv.family_name
  );
end;
$$;

-- =====================================================================
-- 7. Enable Row Level Security on ALL new tables
-- =====================================================================
alter table public.family_invites enable row level security;
alter table public.child_profiles enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.doctor_share_requests enable row level security;
alter table public.doctor_view_logs enable row level security;

-- =====================================================================
-- 8. Policies: family_invites
-- =====================================================================
drop policy if exists "family_invites_select_creator" on public.family_invites;
create policy "family_invites_select_creator"
  on public.family_invites for select
  using (auth.uid() = created_by);

drop policy if exists "family_invites_insert_creator" on public.family_invites;
create policy "family_invites_insert_creator"
  on public.family_invites for insert
  with check (
    auth.uid() = created_by
    and exists (
      select 1 from public.families f
      where f.id = family_invites.family_id
        and f.created_by = auth.uid()
    )
  );

drop policy if exists "family_invites_update_creator" on public.family_invites;
create policy "family_invites_update_creator"
  on public.family_invites for update
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

-- =====================================================================
-- 9. Policies: family_members (allow either side to leave; only owner edits sharing)
-- =====================================================================
drop policy if exists "family_members_delete_by_patient" on public.family_members;
drop policy if exists "family_members_delete_by_participant" on public.family_members;
create policy "family_members_delete_by_participant"
  on public.family_members for delete
  using (
    auth.uid() = patient_user_id
    or auth.uid() = caregiver_user_id
  );

-- =====================================================================
-- 10. Policies: child_profiles (parents manage their own child profiles)
-- =====================================================================
drop policy if exists "child_profiles_select_parent" on public.child_profiles;
create policy "child_profiles_select_parent"
  on public.child_profiles for select
  using (auth.uid() = parent_user_id);

drop policy if exists "child_profiles_insert_parent" on public.child_profiles;
create policy "child_profiles_insert_parent"
  on public.child_profiles for insert
  with check (auth.uid() = parent_user_id);

drop policy if exists "child_profiles_update_parent" on public.child_profiles;
create policy "child_profiles_update_parent"
  on public.child_profiles for update
  using (auth.uid() = parent_user_id)
  with check (auth.uid() = parent_user_id);

drop policy if exists "child_profiles_delete_parent" on public.child_profiles;
create policy "child_profiles_delete_parent"
  on public.child_profiles for delete
  using (auth.uid() = parent_user_id);

-- =====================================================================
-- 11. Policies: doctor_profiles
--     Patients NEVER see pending or rejected doctors.
--     Only admins can approve or reject.
-- =====================================================================
drop policy if exists "doctor_profiles_select_approved_own_or_admin" on public.doctor_profiles;
create policy "doctor_profiles_select_approved_own_or_admin"
  on public.doctor_profiles for select
  using (
    status = 'approved'
    or auth.uid() = user_id
    or public.is_admin(auth.uid())
  );

drop policy if exists "doctor_profiles_insert_own_pending" on public.doctor_profiles;
create policy "doctor_profiles_insert_own_pending"
  on public.doctor_profiles for insert
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'doctor'
    )
  );

drop policy if exists "doctor_profiles_update_own_fields_only" on public.doctor_profiles;
create policy "doctor_profiles_update_own_fields_only"
  on public.doctor_profiles for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and status = (select dp.status from public.doctor_profiles dp where dp.user_id = auth.uid())
  );

drop policy if exists "doctor_profiles_update_admin_review" on public.doctor_profiles;
create policy "doctor_profiles_update_admin_review"
  on public.doctor_profiles for update
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- =====================================================================
-- 12. Policies: doctor_share_requests & doctor_view_logs
-- =====================================================================
drop policy if exists "doctor_requests_select_participant" on public.doctor_share_requests;
create policy "doctor_requests_select_participant"
  on public.doctor_share_requests for select
  using (
    auth.uid() = patient_user_id
    or auth.uid() = doctor_user_id
  );

drop policy if exists "doctor_requests_insert_patient_approved_doc" on public.doctor_share_requests;
create policy "doctor_requests_insert_patient_approved_doc"
  on public.doctor_share_requests for insert
  with check (
    auth.uid() = patient_user_id
    and status = 'pending'
    and expires_at > now()
    and exists (
      select 1 from public.doctor_profiles dp
      where dp.user_id = doctor_share_requests.doctor_user_id
        and dp.status = 'approved'
    )
  );

drop policy if exists "doctor_requests_update_patient" on public.doctor_share_requests;
create policy "doctor_requests_update_patient"
  on public.doctor_share_requests for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "doctor_requests_update_doctor_accept_decline" on public.doctor_share_requests;
create policy "doctor_requests_update_doctor_accept_decline"
  on public.doctor_share_requests for update
  using (
    auth.uid() = doctor_user_id
    and status in ('pending', 'accepted', 'declined')
    and expires_at > now()
  )
  with check (
    auth.uid() = doctor_user_id
    and status in ('accepted', 'declined')
  );

drop policy if exists "doctor_view_logs_select_participant" on public.doctor_view_logs;
create policy "doctor_view_logs_select_participant"
  on public.doctor_view_logs for select
  using (
    auth.uid() = patient_user_id
    or auth.uid() = doctor_user_id
  );

drop policy if exists "doctor_view_logs_insert_doctor_active_share" on public.doctor_view_logs;
create policy "doctor_view_logs_insert_doctor_active_share"
  on public.doctor_view_logs for insert
  with check (
    auth.uid() = doctor_user_id
    and exists (
      select 1 from public.doctor_share_requests r
      where r.id = doctor_view_logs.request_id
        and r.doctor_user_id = auth.uid()
        and r.patient_user_id = doctor_view_logs.patient_user_id
        and r.status in ('pending', 'accepted')
        and r.expires_at > now()
    )
  );

-- =====================================================================
-- 13. Update SELECT policies on profiles, patient_profiles, medicines, dose_logs
--     - Adult family members see ONLY explicitly shared categories
--     - Doctors see ONLY actively shared, non-expired, non-withdrawn data (read-only)
-- =====================================================================
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own_or_linked"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.is_admin(auth.uid())
    or exists (
      select 1 from public.family_members fm
      where (fm.patient_user_id = profiles.id and fm.caregiver_user_id = auth.uid())
         or (fm.caregiver_user_id = profiles.id and fm.patient_user_id = auth.uid())
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = profiles.id
        and r.doctor_user_id = auth.uid()
        and r.status in ('pending', 'accepted')
        and r.expires_at > now()
    )
  );

drop policy if exists "patient_profiles_select_own_or_shared" on public.patient_profiles;
create policy "patient_profiles_select_own_or_shared"
  on public.patient_profiles for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = patient_profiles.user_id
        and fm.caregiver_user_id = auth.uid()
        and (fm.share_profile = true or fm.share_records = true)
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = patient_profiles.user_id
        and r.doctor_user_id = auth.uid()
        and r.status in ('pending', 'accepted')
        and r.expires_at > now()
        and r.share_profile = true
    )
  );

drop policy if exists "medicines_select_own_or_shared" on public.medicines;
create policy "medicines_select_own_or_shared"
  on public.medicines for select
  using (
    auth.uid() = patient_user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = medicines.patient_user_id
        and fm.caregiver_user_id = auth.uid()
        and fm.share_medicines = true
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = medicines.patient_user_id
        and r.doctor_user_id = auth.uid()
        and r.status in ('pending', 'accepted')
        and r.expires_at > now()
        and r.share_medicines = true
    )
  );

drop policy if exists "dose_logs_select_own_or_shared" on public.dose_logs;
create policy "dose_logs_select_own_or_shared"
  on public.dose_logs for select
  using (
    auth.uid() = patient_user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = dose_logs.patient_user_id
        and fm.caregiver_user_id = auth.uid()
        and fm.share_dose_logs = true
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = dose_logs.patient_user_id
        and r.doctor_user_id = auth.uid()
        and r.status in ('pending', 'accepted')
        and r.expires_at > now()
        and r.share_dose_logs = true
    )
  );
