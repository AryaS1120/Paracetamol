-- Paracetamol 015: Doctor Time Off, Accepting New Bookings & Public Profile Fields
-- Paste and run in the Supabase SQL Editor AFTER 001 through 014.
-- Do NOT run automatically; review and execute manually in Supabase.
--
-- Security & Privacy rules enforced:
--   1. doctor_time_off has RLS enabled so each doctor manages ONLY their own rows.
--   2. Patients NEVER query doctor_time_off directly and NEVER see the private `note` column.
--      They call security-definer RPC get_doctor_time_off_dates(), which returns ONLY (start_date, end_date).
--   3. booking_appointment blocks dates inside doctor_time_off and blocks when accepting_new_bookings = false.
--   4. update_my_doctor_profile updates ONLY bio (<=300 chars), languages, speciality,
--      consultation_mode, city, and accepting_new_bookings. Registration number and clinic address stay private.
--   5. Explicit minimal grants everywhere; never GRANT ALL; TRUNCATE/TRIGGER/REFERENCES revoked.
--   6. authenticated has SELECT only on appointments; all writes go through security-definer functions.

create extension if not exists btree_gist;

-- =====================================================================
-- 1. Add bio (<=300 chars) and accepting_new_bookings to doctor_profiles
--    Keep registration_number, clinic_address, latitude, longitude private.
-- =====================================================================
alter table public.doctor_profiles
  add column if not exists bio text not null default '';

alter table public.doctor_profiles
  drop constraint if exists doctor_profiles_bio_length_check;

alter table public.doctor_profiles
  add constraint doctor_profiles_bio_length_check
  check (char_length(bio) <= 300);

alter table public.doctor_profiles
  add column if not exists accepting_new_bookings boolean not null default true;

-- Explicit column-level SELECT for authenticated only (anon stays blocked)
grant select (bio, accepting_new_bookings) on table public.doctor_profiles to authenticated;

-- =====================================================================
-- 2. doctor_time_off table (doctor-only notes; RLS owner-only)
-- =====================================================================
create table if not exists public.doctor_time_off (
  id uuid primary key default gen_random_uuid(),
  doctor_user_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists doctor_time_off_doctor_dates_idx
  on public.doctor_time_off (doctor_user_id, start_date, end_date);

alter table public.doctor_time_off enable row level security;

-- Only real (non-demo) doctors can own time-off rows
create or replace function public.enforce_doctor_time_off_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.doctor_profiles dp
    where dp.user_id = new.doctor_user_id
      and dp.is_demo = false
  ) then
    raise exception 'Time off can only be managed for real doctor accounts.';
  end if;
  new.note := left(trim(coalesce(new.note, '')), 200);
  return new;
end;
$$;

drop trigger if exists check_doctor_time_off_owner on public.doctor_time_off;
create trigger check_doctor_time_off_owner
  before insert or update on public.doctor_time_off
  for each row execute function public.enforce_doctor_time_off_owner();

-- Strict owner-only RLS policies (patients can NEVER read doctor_time_off or its private notes)
drop policy if exists "doctor_time_off_select_own" on public.doctor_time_off;
create policy "doctor_time_off_select_own"
  on public.doctor_time_off for select
  using (auth.uid() = doctor_user_id);

drop policy if exists "doctor_time_off_insert_own" on public.doctor_time_off;
create policy "doctor_time_off_insert_own"
  on public.doctor_time_off for insert
  with check (
    auth.uid() = doctor_user_id
    and exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = auth.uid()
        and dp.is_demo = false
    )
  );

drop policy if exists "doctor_time_off_update_own" on public.doctor_time_off;
create policy "doctor_time_off_update_own"
  on public.doctor_time_off for update
  using (auth.uid() = doctor_user_id)
  with check (auth.uid() = doctor_user_id);

drop policy if exists "doctor_time_off_delete_own" on public.doctor_time_off;
create policy "doctor_time_off_delete_own"
  on public.doctor_time_off for delete
  using (auth.uid() = doctor_user_id);

-- Minimal grants on doctor_time_off (no anon access, no GRANT ALL)
revoke all on table public.doctor_time_off from public, anon, authenticated;
revoke truncate, trigger, references on table public.doctor_time_off from anon, authenticated;
grant select, insert, update, delete on table public.doctor_time_off to authenticated;

-- =====================================================================
-- 3. Privacy-safe RPC for patients: returns ONLY leave dates, NEVER notes
-- =====================================================================
drop function if exists public.get_doctor_time_off_dates(uuid, date, date);

create or replace function public.get_doctor_time_off_dates(
  p_doctor_user_id uuid,
  p_from date default null,
  p_to date default null
)
returns table (
  start_date date,
  end_date date
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from date := coalesce(p_from, (now() at time zone 'Asia/Kolkata')::date);
  v_to date := coalesce(p_to, v_from + 60);
begin
  if auth.uid() is null then
    raise exception 'Sign in to view doctor leave dates.';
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
    dto.start_date,
    dto.end_date
  from public.doctor_time_off dto
  where dto.doctor_user_id = p_doctor_user_id
    and dto.end_date >= v_from
    and dto.start_date <= v_to
  order by dto.start_date asc;
end;
$$;

revoke execute on function public.get_doctor_time_off_dates(uuid, date, date) from public, anon;
grant execute on function public.get_doctor_time_off_dates(uuid, date, date) to authenticated;

-- =====================================================================
-- 4. Update get_my_doctor_profile() to include bio & accepting_new_bookings
-- =====================================================================
drop function if exists public.get_my_doctor_profile();

create or replace function public.get_my_doctor_profile()
returns table (
  user_id uuid,
  full_name text,
  speciality text,
  registration_number text,
  city text,
  clinic_address text,
  languages text[],
  consultation_mode text,
  status text,
  bio text,
  accepting_new_bookings boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in.';
  end if;

  return query
  select
    dp.user_id,
    dp.full_name,
    dp.speciality,
    dp.registration_number,
    dp.city,
    dp.clinic_address,
    dp.languages,
    dp.consultation_mode,
    dp.status,
    dp.bio,
    dp.accepting_new_bookings
  from public.doctor_profiles dp
  where dp.user_id = auth.uid()
    and dp.is_demo = false;
end;
$$;

revoke execute on function public.get_my_doctor_profile() from public, anon;
grant execute on function public.get_my_doctor_profile() to authenticated;

-- =====================================================================
-- 5. Security-definer RPC for doctor profile editor
--    Updates ONLY bio (<=300), languages, speciality, consultation_mode, city,
--    and accepting_new_bookings. Registration number and clinic address stay untouched.
-- =====================================================================
drop function if exists public.update_my_doctor_profile(text, text[], text, text, text, boolean);

create or replace function public.update_my_doctor_profile(
  p_bio text,
  p_languages text[],
  p_speciality text,
  p_consultation_mode text,
  p_city text,
  p_accepting_new_bookings boolean
)
returns table (
  user_id uuid,
  speciality text,
  city text,
  languages text[],
  consultation_mode text,
  bio text,
  accepting_new_bookings boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_bio text := trim(coalesce(p_bio, ''));
  v_spec text := trim(coalesce(p_speciality, ''));
  v_city text := trim(coalesce(p_city, ''));
  v_mode text := lower(trim(coalesce(p_consultation_mode, '')));
  v_langs text[];
begin
  if v_uid is null then
    raise exception 'You must be signed in as a doctor.';
  end if;

  if char_length(v_bio) > 300 then
    raise exception 'Bio must be 300 characters or fewer.';
  end if;
  if v_spec = '' then
    raise exception 'Speciality is required.';
  end if;
  if v_city = '' then
    raise exception 'City is required.';
  end if;
  if v_mode not in ('in_person', 'online', 'both') then
    raise exception 'Invalid consultation mode.';
  end if;

  select coalesce(array_agg(distinct trim(val)), '{}')
  into v_langs
  from unnest(coalesce(p_languages, '{}')) as val
  where trim(val) <> '';

  if array_length(v_langs, 1) is null then
    raise exception 'Add at least one language you speak.';
  end if;

  update public.doctor_profiles dp
  set
    bio = v_bio,
    languages = v_langs,
    speciality = v_spec,
    consultation_mode = v_mode,
    city = v_city,
    accepting_new_bookings = coalesce(p_accepting_new_bookings, true)
  where dp.user_id = v_uid
    and dp.is_demo = false;

  if not found then
    raise exception 'Real doctor profile not found.';
  end if;

  return query
  select
    dp.user_id,
    dp.speciality,
    dp.city,
    dp.languages,
    dp.consultation_mode,
    dp.bio,
    dp.accepting_new_bookings
  from public.doctor_profiles dp
  where dp.user_id = v_uid;
end;
$$;

revoke execute on function public.update_my_doctor_profile(text, text[], text, text, text, boolean) from public, anon;
grant execute on function public.update_my_doctor_profile(text, text[], text, text, text, boolean) to authenticated;

-- =====================================================================
-- 6. Update book_appointment:
--    Preserves ALL 012 checks (48h auto-cancel, advisory lock, 5-booking cap,
--    60-day horizon, multi-window IST check) AND additionally blocks:
--    - doctors with accepting_new_bookings = false
--    - dates falling inside doctor_time_off
-- =====================================================================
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
  v_avail record;
  v_jitsi_url text := null;
  v_row public.appointments;
  v_ist_start timestamp;
  v_ist_end timestamp;
  v_dow smallint;
  v_active integer;
begin
  if v_uid is null then
    raise exception 'You must be signed in to book an appointment.';
  end if;

  -- Cleanup pending appointments older than 48 hours (no cron needed)
  update public.appointments a
  set
    status = 'cancelled',
    doctor_note = case
      when coalesce(trim(a.doctor_note), '') = ''
      then 'Cancelled automatically because the doctor did not respond within 48 hours.'
      else a.doctor_note
    end,
    suggested_start = null,
    suggested_end = null
  where a.status = 'pending'
    and a.created_at < now() - interval '48 hours'
    and (a.doctor_user_id = p_doctor_user_id or a.patient_user_id = v_uid);

  if p_visit_type not in ('clinic', 'online', 'follow_up') then
    raise exception 'Invalid visit type. Choose clinic, online, or follow_up.';
  end if;

  if p_slot_start is null or p_slot_end is null or p_slot_end <= p_slot_start then
    raise exception 'Please choose a valid appointment start and end time.';
  end if;

  if p_slot_start <= now() then
    raise exception 'Please choose a future appointment slot.';
  end if;

  if p_slot_start > now() + interval '60 days' then
    raise exception 'You can book up to 60 days ahead.';
  end if;

  select dp.user_id, dp.status, dp.is_demo, dp.consultation_mode, dp.accepting_new_bookings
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
  if v_doc.accepting_new_bookings = false then
    raise exception 'This doctor is not accepting new bookings right now.';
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

  -- Multi-window availability check in India time (Asia/Kolkata).
  v_ist_start := p_slot_start at time zone 'Asia/Kolkata';
  v_ist_end := p_slot_end at time zone 'Asia/Kolkata';

  if v_ist_start::date <> v_ist_end::date then
    raise exception 'An appointment must start and end on the same day.';
  end if;

  -- Block bookings on doctor time-off dates (never expose private leave note)
  if exists (
    select 1
    from public.doctor_time_off dto
    where dto.doctor_user_id = p_doctor_user_id
      and dto.start_date <= v_ist_start::date
      and dto.end_date >= v_ist_start::date
  ) then
    raise exception 'This doctor is on leave on that date. Please choose another date.';
  end if;

  v_dow := extract(dow from v_ist_start)::smallint;

  if not exists (
    select 1
    from public.doctor_availability da
    where da.doctor_user_id = p_doctor_user_id
      and da.day_of_week = v_dow
      and da.is_active = true
  ) then
    raise exception 'This doctor is not available on that day.';
  end if;

  select da.start_time, da.end_time, da.slot_length_minutes
    into v_avail
  from public.doctor_availability da
  where da.doctor_user_id = p_doctor_user_id
    and da.day_of_week = v_dow
    and da.is_active = true
    and v_ist_start::time >= da.start_time
    and v_ist_end::time <= da.end_time
  limit 1;

  if not found then
    raise exception 'That time is outside the doctor''s hours.';
  end if;

  if extract(epoch from (p_slot_end - p_slot_start)) <> v_avail.slot_length_minutes * 60 then
    raise exception 'Please choose a standard slot of % minutes.', v_avail.slot_length_minutes;
  end if;

  if mod(
       extract(epoch from (v_ist_start::time - v_avail.start_time))::integer,
       v_avail.slot_length_minutes * 60
     ) <> 0 then
    raise exception 'Please choose one of the listed slot times.';
  end if;

  -- Serialize concurrent bookings per patient
  perform pg_advisory_xact_lock(hashtext(v_uid::text));

  select count(*) into v_active
  from public.appointments a
  where a.patient_user_id = v_uid
    and a.status in ('pending', 'accepted', 'reschedule_suggested')
    and a.slot_end > now();

  if v_active >= 5 then
    raise exception 'You already have 5 upcoming appointments. Cancel one before booking another.';
  end if;

  if p_visit_type = 'online' then
    v_jitsi_url := 'https://meet.jit.si/paracetamol-' || replace(gen_random_uuid()::text, '-', '');
  end if;

  begin
    insert into public.appointments (
      patient_user_id, doctor_user_id, visit_type, slot_start, slot_end,
      status, patient_note, jitsi_meeting_url
    )
    values (
      v_uid, p_doctor_user_id, p_visit_type, p_slot_start, p_slot_end,
      'pending', left(trim(coalesce(p_patient_note, '')), 500), v_jitsi_url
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
