-- Paracetamol 009: Phase 5 — Appointments, Weekly Doctor Availability & Enhanced Directory Search
-- Paste and run in the Supabase SQL Editor AFTER 001 through 008.
-- Enforces:
--   1. Weekly availability + slot length per real doctor.
--   2. Strict database-level no-double-booking constraint (GiST exclusion + partial unique index).
--   3. Visit types: clinic, online (Jitsi meeting link), follow_up.
--   4. Demo doctors (is_demo = true) and unapproved doctors can NEVER receive bookings.
--   5. Patient isolation via RLS (one patient can never read another patient's appointments).
--   6. Explicit minimal grants (never GRANT ALL; TRUNCATE/TRIGGER/REFERENCES revoked).
--   7. Coarse distance bands only (never registration_number, clinic_address, or exact coordinates).

create extension if not exists btree_gist;

-- =====================================================================
-- 1. Add optional public gender column to doctor_profiles (matching 005/006/007 column grants)
-- =====================================================================
alter table public.doctor_profiles
  add column if not exists gender text not null default 'not_specified'
  check (gender in ('female', 'male', 'non_binary', 'not_specified'));

-- Keep exact column-level SELECT privilege pattern for authenticated only (anon stays blocked)
grant select (gender) on table public.doctor_profiles to authenticated;

-- Seed fictional genders on the 6 demo doctors from 007 so the gender filter can be tested safely
update public.doctor_profiles set gender = 'female'
where user_id in (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000005'
) and is_demo = true;

update public.doctor_profiles set gender = 'male'
where user_id in (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000006'
) and is_demo = true;

-- Update handle_new_user() to capture optional doctor gender on sign-up (still always 'pending', never 'admin')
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
  doc_gender text;
  doc_langs text[];
  raw_lat text;
  raw_lng text;
  parsed_lat double precision := null;
  parsed_lng double precision := null;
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

    doc_gender := lower(coalesce(new.raw_user_meta_data ->> 'gender', 'not_specified'));
    if doc_gender not in ('female', 'male', 'non_binary', 'not_specified') then
      doc_gender := 'not_specified';
    end if;

    select coalesce(array_agg(trim(val)), '{}')
    into doc_langs
    from unnest(string_to_array(coalesce(new.raw_user_meta_data ->> 'languages', 'English'), ',')) as val
    where trim(val) <> '';

    raw_lat := nullif(trim(coalesce(new.raw_user_meta_data ->> 'latitude', '')), '');
    raw_lng := nullif(trim(coalesce(new.raw_user_meta_data ->> 'longitude', '')), '');
    if raw_lat is not null and raw_lng is not null then
      begin
        parsed_lat := raw_lat::double precision;
        parsed_lng := raw_lng::double precision;
        if parsed_lat < -90 or parsed_lat > 90 or parsed_lng < -180 or parsed_lng > 180 then
          parsed_lat := null;
          parsed_lng := null;
        end if;
      exception when others then
        parsed_lat := null;
        parsed_lng := null;
      end;
    end if;

    insert into public.doctor_profiles (
      user_id,
      full_name,
      speciality,
      registration_number,
      city,
      languages,
      consultation_mode,
      gender,
      clinic_address,
      latitude,
      longitude,
      status,
      is_demo
    )
    values (
      new.id,
      user_full_name,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'speciality'), ''), 'General Physician'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'registration_number'), ''), 'PENDING'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'city'), ''), 'Pune'),
      case when array_length(doc_langs, 1) is null then array['English'] else doc_langs end,
      doc_mode,
      doc_gender,
      coalesce(trim(new.raw_user_meta_data ->> 'clinic_address'), ''),
      parsed_lat,
      parsed_lng,
      'pending',
      false
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop function if exists public.set_my_doctor_gender(text);

create or replace function public.set_my_doctor_gender(p_gender text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := lower(trim(coalesce(p_gender, 'not_specified')));
begin
  if v_uid is null then
    raise exception 'You must be signed in.';
  end if;
  if v_clean not in ('female', 'male', 'non_binary', 'not_specified') then
    raise exception 'Invalid gender option.';
  end if;

  update public.doctor_profiles
  set gender = v_clean
  where user_id = v_uid
    and is_demo = false;

  if not found then
    raise exception 'Real doctor profile not found.';
  end if;

  return v_clean;
end;
$$;

revoke execute on function public.set_my_doctor_gender(text) from public, anon;
grant execute on function public.set_my_doctor_gender(text) to authenticated;

-- =====================================================================
-- 2. Doctor weekly availability table (day_of_week 0=Sun..6=Sat + slot length)
-- =====================================================================
create table if not exists public.doctor_availability (
  id uuid primary key default gen_random_uuid(),
  doctor_user_id uuid not null references public.profiles (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time),
  slot_length_minutes smallint not null default 30
    check (slot_length_minutes in (15, 20, 30, 45, 60)),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint doctor_availability_unique_day unique (doctor_user_id, day_of_week)
);

alter table public.doctor_availability enable row level security;

create or replace function public.enforce_doctor_availability_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only real (non-demo) doctor profiles may have weekly availability rows
  if not exists (
    select 1
    from public.doctor_profiles dp
    where dp.user_id = new.doctor_user_id
      and dp.is_demo = false
  ) then
    raise exception 'Weekly availability can only be set for real doctor accounts.';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists check_doctor_availability_owner on public.doctor_availability;
create trigger check_doctor_availability_owner
  before insert or update on public.doctor_availability
  for each row execute function public.enforce_doctor_availability_owner();

-- RLS policies for doctor_availability
drop policy if exists "doctor_availability_select_own_or_approved" on public.doctor_availability;
create policy "doctor_availability_select_own_or_approved"
  on public.doctor_availability for select
  using (
    auth.uid() = doctor_user_id
    or (
      is_active = true
      and exists (
        select 1
        from public.doctor_profiles dp
        where dp.user_id = doctor_availability.doctor_user_id
          and dp.status = 'approved'
          and dp.is_demo = false
      )
    )
  );

drop policy if exists "doctor_availability_insert_own" on public.doctor_availability;
create policy "doctor_availability_insert_own"
  on public.doctor_availability for insert
  with check (
    auth.uid() = doctor_user_id
    and exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = auth.uid()
        and dp.is_demo = false
    )
  );

drop policy if exists "doctor_availability_update_own" on public.doctor_availability;
create policy "doctor_availability_update_own"
  on public.doctor_availability for update
  using (auth.uid() = doctor_user_id)
  with check (auth.uid() = doctor_user_id);

drop policy if exists "doctor_availability_delete_own" on public.doctor_availability;
create policy "doctor_availability_delete_own"
  on public.doctor_availability for delete
  using (auth.uid() = doctor_user_id);

-- Minimal grants on doctor_availability (no anon access, no GRANT ALL)
revoke all on table public.doctor_availability from public, anon, authenticated;
revoke truncate, trigger, references on table public.doctor_availability from anon, authenticated;
grant select, insert, update, delete on table public.doctor_availability to authenticated;

-- =====================================================================
-- 3. Appointments table with database-enforced NO DOUBLE BOOKING constraint
-- =====================================================================
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  doctor_user_id uuid not null references public.profiles (id) on delete cascade,
  visit_type text not null check (visit_type in ('clinic', 'online', 'follow_up')),
  slot_start timestamptz not null,
  slot_end timestamptz not null check (slot_end > slot_start),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'reschedule_suggested', 'cancelled')),
  patient_note text not null default '',
  doctor_note text not null default '',
  suggested_start timestamptz,
  suggested_end timestamptz,
  jitsi_meeting_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_distinct_users check (patient_user_id <> doctor_user_id),
  constraint appointments_valid_suggested_range check (
    (suggested_start is null and suggested_end is null)
    or (suggested_start is not null and suggested_end is not null and suggested_end > suggested_start)
  )
);

-- Database-level NO DOUBLE BOOKING constraints:
-- (a) Partial unique index on exact (doctor_user_id, slot_start) for active appointments
create unique index if not exists appointments_no_double_booking_exact_idx
  on public.appointments (doctor_user_id, slot_start)
  where (status in ('pending', 'accepted', 'reschedule_suggested'));

-- (b) GiST exclusion constraint preventing ANY overlapping active time range for the same doctor
alter table public.appointments
  drop constraint if exists appointments_no_overlapping_active_slots;

alter table public.appointments
  add constraint appointments_no_overlapping_active_slots
  exclude using gist (
    doctor_user_id with =,
    tstzrange(slot_start, slot_end, '[)') with &&
  )
  where (status in ('pending', 'accepted', 'reschedule_suggested'));

create index if not exists appointments_patient_idx
  on public.appointments (patient_user_id, slot_start desc);

create index if not exists appointments_doctor_idx
  on public.appointments (doctor_user_id, slot_start desc);

alter table public.appointments enable row level security;

-- Integrity trigger: block demo/unapproved doctor bookings & enforce valid role transitions
create or replace function public.enforce_appointment_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc_status text;
  v_doc_is_demo boolean;
  v_doc_mode text;
begin
  select dp.status, dp.is_demo, dp.consultation_mode
    into v_doc_status, v_doc_is_demo, v_doc_mode
  from public.doctor_profiles dp
  where dp.user_id = new.doctor_user_id;

  if not found then
    raise exception 'Selected doctor was not found.';
  end if;

  if v_doc_is_demo = true then
    raise exception 'Demo doctors cannot receive bookings.';
  end if;

  if v_doc_status <> 'approved' then
    raise exception 'Appointments can only be booked with approved doctors.';
  end if;

  if tg_op = 'INSERT' then
    if new.visit_type = 'online' and v_doc_mode = 'in_person' then
      raise exception 'This doctor only offers in-person clinic visits.';
    end if;
    if new.visit_type = 'clinic' and v_doc_mode = 'online' then
      raise exception 'This doctor only offers online visits.';
    end if;
    if new.status <> 'pending' then
      raise exception 'New appointments must start in pending status.';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    if new.patient_user_id <> old.patient_user_id or new.doctor_user_id <> old.doctor_user_id then
      raise exception 'Appointment participants cannot be changed.';
    end if;
    if old.status in ('declined', 'cancelled') and new.status <> old.status then
      raise exception 'Closed appointments cannot be reopened.';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists check_appointment_rules on public.appointments;
create trigger check_appointment_rules
  before insert or update on public.appointments
  for each row execute function public.enforce_appointment_rules();

-- Strict RLS policies on appointments:
-- A patient can ONLY read their own appointments; a doctor can ONLY read appointments booked with them.
drop policy if exists "appointments_select_own" on public.appointments;
create policy "appointments_select_own"
  on public.appointments for select
  using (auth.uid() = patient_user_id or auth.uid() = doctor_user_id);

-- Direct INSERT allowed only for the signed-in patient booking an approved non-demo doctor
-- (recommended flow uses security-definer RPC book_appointment).
drop policy if exists "appointments_insert_patient" on public.appointments;
create policy "appointments_insert_patient"
  on public.appointments for insert
  with check (
    auth.uid() = patient_user_id
    and status = 'pending'
    and exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = appointments.doctor_user_id
        and dp.status = 'approved'
        and dp.is_demo = false
    )
  );

-- Direct UPDATE restricted to own rows; mutations should go through the audited RPCs below.
drop policy if exists "appointments_update_participant" on public.appointments;
create policy "appointments_update_participant"
  on public.appointments for update
  using (auth.uid() = patient_user_id or auth.uid() = doctor_user_id)
  with check (auth.uid() = patient_user_id or auth.uid() = doctor_user_id);

-- Minimal grants on appointments: NO anon access, NO delete by clients, NO GRANT ALL
revoke all on table public.appointments from public, anon, authenticated;
revoke truncate, trigger, references on table public.appointments from anon, authenticated;
grant select on table public.appointments to authenticated;

-- =====================================================================
-- 4. Security-definer RPCs for booking, doctor response, patient actions, and slot lookup
-- =====================================================================

-- 4a. Book an appointment (patient / caregiver -> approved real doctor)
drop function if exists public.book_appointment(uuid, text, timestamptz, timestamptz, text);

create or replace function public.book_appointment(
  p_doctor_user_id uuid,
  p_visit_type text,
  p_slot_start timestamptz,
  p_slot_end timestamptz,
  p_patient_note text default ''
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_doc record;
  v_jitsi_url text := null;
  v_row public.appointments;
begin
  if v_uid is null then
    raise exception 'You must be signed in to book an appointment.';
  end if;

  if p_visit_type not in ('clinic', 'online', 'follow_up') then
    raise exception 'Invalid visit type. Choose clinic, online, or follow_up.';
  end if;

  if p_slot_start is null or p_slot_end is null or p_slot_end <= p_slot_start then
    raise exception 'Please choose a valid appointment start and end time.';
  end if;

  if p_slot_start <= now() - interval '5 minutes' then
    raise exception 'Please choose a future appointment slot.';
  end if;

  select dp.user_id, dp.status, dp.is_demo, dp.consultation_mode
    into v_doc
  from public.doctor_profiles dp
  where dp.user_id = p_doctor_user_id;

  if not found then
    raise exception 'Doctor not found.';
  end if;

  if v_doc.is_demo = true then
    raise exception 'Demo doctors cannot receive bookings.';
  end if;

  if v_doc.status <> 'approved' then
    raise exception 'Appointments can only be booked with approved doctors.';
  end if;

  if p_doctor_user_id = v_uid then
    raise exception 'You cannot book an appointment with yourself.';
  end if;

  if p_visit_type = 'online' and v_doc.consultation_mode = 'in_person' then
    raise exception 'This doctor only accepts in-person clinic visits.';
  end if;

  if p_visit_type = 'clinic' and v_doc.consultation_mode = 'online' then
    raise exception 'This doctor only accepts online visits.';
  end if;

  if p_visit_type = 'online' then
    v_jitsi_url := 'https://meet.jit.si/paracetamol-' || replace(gen_random_uuid()::text, '-', '');
  end if;

  begin
    insert into public.appointments (
      patient_user_id,
      doctor_user_id,
      visit_type,
      slot_start,
      slot_end,
      status,
      patient_note,
      jitsi_meeting_url
    )
    values (
      v_uid,
      p_doctor_user_id,
      p_visit_type,
      p_slot_start,
      p_slot_end,
      'pending',
      left(trim(coalesce(p_patient_note, '')), 500),
      v_jitsi_url
    )
    returning * into v_row;
  exception
    when unique_violation or exclusion_violation then
      raise exception 'This slot is already booked. Please choose another available time.';
  end;

  return v_row;
end;
$$;

revoke execute on function public.book_appointment(uuid, text, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.book_appointment(uuid, text, timestamptz, timestamptz, text) to authenticated;

-- 4b. Doctor responds to an appointment (accept, decline, or suggest another time)
drop function if exists public.respond_to_appointment(uuid, text, text, timestamptz, timestamptz);

create or replace function public.respond_to_appointment(
  p_appointment_id uuid,
  p_action text,
  p_doctor_note text default '',
  p_suggested_start timestamptz default null,
  p_suggested_end timestamptz default null
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.appointments;
  v_updated public.appointments;
begin
  if v_uid is null then
    raise exception 'You must be signed in as a doctor to respond to appointments.';
  end if;

  select * into v_existing
  from public.appointments a
  where a.id = p_appointment_id
    and a.doctor_user_id = v_uid;

  if not found then
    raise exception 'Appointment not found for your doctor account.';
  end if;

  if v_existing.status not in ('pending', 'reschedule_suggested') then
    raise exception 'Only pending appointments can be updated.';
  end if;

  if p_action = 'accept' then
    update public.appointments
    set
      status = 'accepted',
      doctor_note = left(trim(coalesce(p_doctor_note, '')), 500),
      suggested_start = null,
      suggested_end = null
    where id = p_appointment_id
      and doctor_user_id = v_uid
    returning * into v_updated;

  elsif p_action = 'decline' then
    update public.appointments
    set
      status = 'declined',
      doctor_note = left(trim(coalesce(p_doctor_note, '')), 500),
      suggested_start = null,
      suggested_end = null
    where id = p_appointment_id
      and doctor_user_id = v_uid
    returning * into v_updated;

  elsif p_action = 'suggest_time' then
    if p_suggested_start is null or p_suggested_end is null or p_suggested_end <= p_suggested_start then
      raise exception 'Please provide a valid suggested start and end time.';
    end if;

    update public.appointments
    set
      status = 'reschedule_suggested',
      doctor_note = left(trim(coalesce(p_doctor_note, '')), 500),
      suggested_start = p_suggested_start,
      suggested_end = p_suggested_end
    where id = p_appointment_id
      and doctor_user_id = v_uid
    returning * into v_updated;

  else
    raise exception 'Invalid action. Use accept, decline, or suggest_time.';
  end if;

  return v_updated;
end;
$$;

revoke execute on function public.respond_to_appointment(uuid, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.respond_to_appointment(uuid, text, text, timestamptz, timestamptz) to authenticated;

-- 4c. Patient accepts a doctor's suggested reschedule time (still guarded by no-double-booking constraint)
drop function if exists public.accept_suggested_appointment_time(uuid);

create or replace function public.accept_suggested_appointment_time(
  p_appointment_id uuid
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.appointments;
  v_updated public.appointments;
begin
  if v_uid is null then
    raise exception 'You must be signed in.';
  end if;

  select * into v_existing
  from public.appointments a
  where a.id = p_appointment_id
    and a.patient_user_id = v_uid;

  if not found then
    raise exception 'Appointment not found.';
  end if;

  if v_existing.status <> 'reschedule_suggested'
     or v_existing.suggested_start is null
     or v_existing.suggested_end is null then
    raise exception 'This appointment does not have a suggested time to accept.';
  end if;

  begin
    update public.appointments
    set
      slot_start = v_existing.suggested_start,
      slot_end = v_existing.suggested_end,
      suggested_start = null,
      suggested_end = null,
      status = 'accepted'
    where id = p_appointment_id
      and patient_user_id = v_uid
    returning * into v_updated;
  exception
    when unique_violation or exclusion_violation then
      raise exception 'That suggested slot was taken. Please book another available time.';
  end;

  return v_updated;
end;
$$;

revoke execute on function public.accept_suggested_appointment_time(uuid) from public, anon;
grant execute on function public.accept_suggested_appointment_time(uuid) to authenticated;

-- 4d. Patient cancels their own open appointment
drop function if exists public.cancel_my_appointment(uuid);

create or replace function public.cancel_my_appointment(
  p_appointment_id uuid
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_updated public.appointments;
begin
  if v_uid is null then
    raise exception 'You must be signed in.';
  end if;

  update public.appointments
  set status = 'cancelled'
  where id = p_appointment_id
    and patient_user_id = v_uid
    and status in ('pending', 'accepted', 'reschedule_suggested')
  returning * into v_updated;

  if not found then
    raise exception 'Open appointment not found for your account.';
  end if;

  return v_updated;
end;
$$;

revoke execute on function public.cancel_my_appointment(uuid) from public, anon;
grant execute on function public.cancel_my_appointment(uuid) to authenticated;

-- 4e. Privacy-preserving booked slot lookup (returns ONLY slot_start, slot_end — ZERO patient data)
drop function if exists public.get_doctor_booked_slots(uuid, timestamptz, timestamptz);

create or replace function public.get_doctor_booked_slots(
  p_doctor_user_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table (
  slot_start timestamptz,
  slot_end timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to view doctor slot availability.';
  end if;

  if not exists (
    select 1
    from public.doctor_profiles dp
    where dp.user_id = p_doctor_user_id
      and dp.status = 'approved'
      and dp.is_demo = false
  ) then
    return;
  end if;

  return query
  select
    a.slot_start,
    a.slot_end
  from public.appointments a
  where a.doctor_user_id = p_doctor_user_id
    and a.status in ('pending', 'accepted', 'reschedule_suggested')
    and a.slot_end > p_from
    and a.slot_start < p_to
  order by a.slot_start asc;
end;
$$;

revoke execute on function public.get_doctor_booked_slots(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.get_doctor_booked_slots(uuid, timestamptz, timestamptz) to authenticated;

-- =====================================================================
-- 5. Enhanced public directory search RPC with Phase 5 filters
--    (speciality, city, language, gender, online_only, same_day_only)
--    NEVER returns registration_number, clinic_address, latitude, or longitude.
--    Returns coarse distance_km bands ONLY (2, 5, 10, 25, 50, 100 km).
-- =====================================================================
drop function if exists public.search_bookable_doctors(text, text, text, text, boolean, boolean, double precision, double precision, integer);

create or replace function public.search_bookable_doctors(
  p_speciality text default null,
  p_city text default null,
  p_language text default null,
  p_gender text default null,
  p_online_only boolean default false,
  p_same_day_only boolean default false,
  p_lat double precision default null,
  p_lng double precision default null,
  p_limit integer default 25
)
returns table (
  doctor_user_id uuid,
  name text,
  speciality text,
  city text,
  languages text[],
  consultation_mode text,
  gender text,
  distance_km double precision,
  is_demo boolean,
  online_available boolean,
  same_day_available boolean,
  slot_length_minutes smallint
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_speciality text := nullif(trim(coalesce(p_speciality, '')), '');
  v_city text := nullif(trim(coalesce(p_city, '')), '');
  v_language text := nullif(trim(coalesce(p_language, '')), '');
  v_gender text := nullif(lower(trim(coalesce(p_gender, ''))), '');
  v_lat double precision := p_lat;
  v_lng double precision := p_lng;
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 50);
  v_today_dow smallint := extract(dow from timezone('Asia/Kolkata', now()))::smallint;
  v_now_ist_time time := (timezone('Asia/Kolkata', now()))::time;
begin
  if v_lat is not null and (v_lat < -90 or v_lat > 90) then
    v_lat := null;
  end if;
  if v_lng is not null and (v_lng < -180 or v_lng > 180) then
    v_lng := null;
  end if;

  return query
  with candidates as (
    select
      dp.user_id as doc_id,
      dp.full_name as doc_name,
      dp.speciality as doc_speciality,
      dp.city as doc_city,
      dp.languages as doc_languages,
      dp.consultation_mode as doc_consultation_mode,
      dp.gender as doc_gender,
      dp.is_demo as doc_is_demo,
      (dp.consultation_mode in ('online', 'both')) as doc_online_available,
      (
        dp.is_demo = false
        and exists (
          select 1
          from public.doctor_availability da
          where da.doctor_user_id = dp.user_id
            and da.is_active = true
            and da.day_of_week = v_today_dow
            and da.end_time > (v_now_ist_time + make_interval(mins => da.slot_length_minutes))
        )
      ) as doc_same_day_available,
      coalesce(
        (
          select min(da2.slot_length_minutes)
          from public.doctor_availability da2
          where da2.doctor_user_id = dp.user_id
            and da2.is_active = true
        ),
        30
      )::smallint as doc_slot_length,
      case
        when v_lat is not null
         and v_lng is not null
         and dp.latitude is not null
         and dp.longitude is not null
        then 6371.0 * 2.0 * asin(
          least(
            1.0,
            sqrt(
              power(sin(radians(dp.latitude - v_lat) / 2.0), 2)
              + cos(radians(v_lat))
                * cos(radians(dp.latitude))
                * power(sin(radians(dp.longitude - v_lng) / 2.0), 2)
            )
          )
        )
        else null
      end as raw_km
    from public.doctor_profiles dp
    where dp.status = 'approved'
      and (v_speciality is null or dp.speciality ilike '%' || v_speciality || '%')
      and (v_city is null or dp.city ilike '%' || v_city || '%')
      and (v_gender is null or v_gender = 'any' or dp.gender = v_gender)
      and (
        v_language is null
        or exists (
          select 1
          from unnest(dp.languages) as lang_item
          where lower(lang_item) like '%' || lower(v_language) || '%'
        )
      )
      and (coalesce(p_online_only, false) = false or dp.consultation_mode in ('online', 'both'))
  )
  select
    c.doc_id as doctor_user_id,
    c.doc_name as name,
    c.doc_speciality as speciality,
    c.doc_city as city,
    c.doc_languages as languages,
    c.doc_consultation_mode as consultation_mode,
    c.doc_gender as gender,
    (case
      when c.raw_km is null then null
      when c.raw_km <= 2 then 2.0
      when c.raw_km <= 5 then 5.0
      when c.raw_km <= 10 then 10.0
      when c.raw_km <= 25 then 25.0
      when c.raw_km <= 50 then 50.0
      when c.raw_km <= 100 then 100.0
      else null
    end)::double precision as distance_km,
    c.doc_is_demo as is_demo,
    c.doc_online_available as online_available,
    c.doc_same_day_available as same_day_available,
    c.doc_slot_length as slot_length_minutes
  from candidates c
  where (coalesce(p_same_day_only, false) = false or c.doc_same_day_available = true)
  order by c.doc_is_demo asc, c.raw_km asc nulls last, c.doc_name asc
  limit v_limit;
end;
$$;

revoke execute on function public.search_bookable_doctors(text, text, text, text, boolean, boolean, double precision, double precision, integer) from public;
grant execute on function public.search_bookable_doctors(text, text, text, text, boolean, boolean, double precision, double precision, integer) to anon, authenticated;

-- =====================================================================
-- 6. Update export_my_data() and delete_my_data(p_confirmation) from 008
--    to include appointments and doctor_availability cleanly.
-- =====================================================================
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'You must be signed in to export your data.';
  end if;

  return jsonb_build_object(
    'exported_at', now(),
    'user_id', v_uid,
    'profile', (
      select to_jsonb(p)
      from public.profiles p
      where p.id = v_uid
    ),
    'consent', (
      select to_jsonb(uc)
      from public.user_consents uc
      where uc.user_id = v_uid
    ),
    'patient_profile', (
      select to_jsonb(pp)
      from public.patient_profiles pp
      where pp.user_id = v_uid
    ),
    'medicines', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.created_at asc)
      from public.medicines m
      where m.patient_user_id = v_uid
    ), '[]'::jsonb),
    'dose_logs', coalesce((
      select jsonb_agg(to_jsonb(dl) order by dl.date_key desc, dl.logged_at desc)
      from public.dose_logs dl
      where dl.patient_user_id = v_uid
    ), '[]'::jsonb),
    'child_profiles', coalesce((
      select jsonb_agg(to_jsonb(cp) order by cp.created_at asc)
      from public.child_profiles cp
      where cp.parent_user_id = v_uid
    ), '[]'::jsonb),
    'families_created', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.created_at asc)
      from public.families f
      where f.created_by = v_uid
    ), '[]'::jsonb),
    'family_links', coalesce((
      select jsonb_agg(to_jsonb(fm) order by fm.created_at asc)
      from public.family_members fm
      where fm.patient_user_id = v_uid or fm.caregiver_user_id = v_uid
    ), '[]'::jsonb),
    'family_invites', coalesce((
      select jsonb_agg(to_jsonb(fi) order by fi.created_at desc)
      from public.family_invites fi
      where fi.created_by = v_uid
    ), '[]'::jsonb),
    'doctor_profile', (
      select to_jsonb(dp)
      from public.doctor_profiles dp
      where dp.user_id = v_uid
        and dp.is_demo = false
    ),
    'doctor_availability', coalesce((
      select jsonb_agg(to_jsonb(da) order by da.day_of_week asc)
      from public.doctor_availability da
      where da.doctor_user_id = v_uid
    ), '[]'::jsonb),
    'appointments', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.slot_start desc)
      from public.appointments a
      where a.patient_user_id = v_uid or a.doctor_user_id = v_uid
    ), '[]'::jsonb),
    'doctor_share_requests', coalesce((
      select jsonb_agg(to_jsonb(dsr) order by dsr.created_at desc)
      from public.doctor_share_requests dsr
      where dsr.patient_user_id = v_uid or dsr.doctor_user_id = v_uid
    ), '[]'::jsonb),
    'doctor_view_logs', coalesce((
      select jsonb_agg(to_jsonb(dvl) order by dvl.viewed_at desc)
      from public.doctor_view_logs dvl
      where dvl.patient_user_id = v_uid or dvl.doctor_user_id = v_uid
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

create or replace function public.delete_my_data(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_appointments integer := 0;
  v_availability integer := 0;
  v_view_logs integer := 0;
  v_requests integer := 0;
  v_invites integer := 0;
  v_members integer := 0;
  v_children integer := 0;
  v_families integer := 0;
  v_doses integer := 0;
  v_meds integer := 0;
  v_patient_prof integer := 0;
  v_doctor_prof integer := 0;
  v_consents integer := 0;
  v_profiles integer := 0;
begin
  if v_uid is null then
    raise exception 'You must be signed in to delete your data.';
  end if;

  if coalesce(trim(p_confirmation), '') <> 'DELETE' then
    raise exception 'Type DELETE in uppercase to confirm deleting your data.';
  end if;

  delete from public.appointments
  where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_appointments = row_count;

  delete from public.doctor_availability
  where doctor_user_id = v_uid;
  get diagnostics v_availability = row_count;

  delete from public.doctor_view_logs
  where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_view_logs = row_count;

  delete from public.doctor_share_requests
  where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_requests = row_count;

  delete from public.family_invites
  where created_by = v_uid;
  get diagnostics v_invites = row_count;

  delete from public.family_members
  where patient_user_id = v_uid or caregiver_user_id = v_uid;
  get diagnostics v_members = row_count;

  delete from public.child_profiles
  where parent_user_id = v_uid;
  get diagnostics v_children = row_count;

  delete from public.families
  where created_by = v_uid;
  get diagnostics v_families = row_count;

  delete from public.dose_logs
  where patient_user_id = v_uid;
  get diagnostics v_doses = row_count;

  delete from public.medicines
  where patient_user_id = v_uid;
  get diagnostics v_meds = row_count;

  delete from public.patient_profiles
  where user_id = v_uid;
  get diagnostics v_patient_prof = row_count;

  delete from public.doctor_profiles
  where user_id = v_uid and is_demo = false;
  get diagnostics v_doctor_prof = row_count;

  delete from public.user_consents
  where user_id = v_uid;
  get diagnostics v_consents = row_count;

  update public.doctor_profiles
  set reviewed_by = null
  where reviewed_by = v_uid;

  delete from public.profiles
  where id = v_uid;
  get diagnostics v_profiles = row_count;

  return jsonb_build_object(
    'deleted', true,
    'deleted_at', now(),
    'auth_login_deleted', false,
    'counts', jsonb_build_object(
      'appointments', v_appointments,
      'doctor_availability', v_availability,
      'doctor_view_logs', v_view_logs,
      'doctor_share_requests', v_requests,
      'family_invites', v_invites,
      'family_members', v_members,
      'child_profiles', v_children,
      'families', v_families,
      'dose_logs', v_doses,
      'medicines', v_meds,
      'patient_profiles', v_patient_prof,
      'doctor_profiles', v_doctor_prof,
      'user_consents', v_consents,
      'profiles', v_profiles
    )
  );
end;
$$;

revoke execute on function public.delete_my_data(text) from public, anon;
grant execute on function public.delete_my_data(text) to authenticated;
