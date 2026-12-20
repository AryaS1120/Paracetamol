-- Paracetamol 012: Hardening 1 — Booking Polish
-- authenticated has SELECT only on appointments; all writes go through security-definer functions. Do not grant INSERT or UPDATE.
-- Paste and run in the Supabase SQL Editor AFTER 009, 010, and 011.
-- Implements:
--   1. Auto-cancel pending appointments older than 48 hours inside book_appointment
--      and get_doctor_booked_slots (volatile, no cron needed).
--   2. Doctor cancellation of an accepted appointment with a required reason note
--      via security-definer RPC doctor_cancel_appointment (patient sees the reason).
--   3. Relax enforce_appointment_rules trigger for cancel transitions ONLY so a patient
--      can always cancel their own open appointment even if the doctor was later rejected.
--   4. Multiple availability windows per day (e.g. 10:00-13:00 and 16:00-19:00) with a
--      database no-overlap exclusion constraint, atomic save RPC, and booking validation
--      accepting a slot inside any active window on that day (in India time).

create extension if not exists btree_gist;

-- =====================================================================
-- 1. Multiple availability windows per day with no-overlap GiST constraint
-- =====================================================================
create or replace function public.time_to_seconds(p_time time)
returns integer
language sql
immutable
strict
as $$
  select (
    extract(hour from p_time)::integer * 3600
    + extract(minute from p_time)::integer * 60
    + floor(extract(second from p_time))::integer
  );
$$;

revoke execute on function public.time_to_seconds(time) from public, anon;
grant execute on function public.time_to_seconds(time) to authenticated;

-- Remove the old 1-window-per-day unique constraint
alter table public.doctor_availability
  drop constraint if exists doctor_availability_unique_day;

-- Enforce slot_length_minutes between 10 and 120 and window length >= one slot
alter table public.doctor_availability
  drop constraint if exists doctor_availability_slot_length_minutes_check;

alter table public.doctor_availability
  drop constraint if exists doctor_availability_slot_length_range;

alter table public.doctor_availability
  add constraint doctor_availability_slot_length_range
  check (slot_length_minutes between 10 and 120);

alter table public.doctor_availability
  drop constraint if exists doctor_availability_window_min_one_slot;

alter table public.doctor_availability
  add constraint doctor_availability_window_min_one_slot
  check (
    public.time_to_seconds(end_time) - public.time_to_seconds(start_time)
      >= slot_length_minutes * 60
  );

-- Prevent overlapping active time windows on the same day for the same doctor
alter table public.doctor_availability
  drop constraint if exists doctor_availability_no_overlapping_windows;

alter table public.doctor_availability
  add constraint doctor_availability_no_overlapping_windows
  exclude using gist (
    doctor_user_id with =,
    day_of_week with =,
    int4range(public.time_to_seconds(start_time), public.time_to_seconds(end_time), '[)') with &&
  )
  where (is_active = true);

-- Atomic RPC for a doctor to replace their weekly availability windows in one transaction
-- (if any two windows overlap, the entire transaction rolls back cleanly).
drop function if exists public.save_my_doctor_availability(jsonb);

create or replace function public.save_my_doctor_availability(
  p_windows jsonb
)
returns setof public.doctor_availability
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_dow smallint;
  v_start time;
  v_end time;
  v_len smallint;
  v_active boolean;
begin
  if v_uid is null then
    raise exception 'You must be signed in as a doctor to save weekly availability.';
  end if;

  if not exists (
    select 1
    from public.doctor_profiles dp
    where dp.user_id = v_uid
      and dp.is_demo = false
  ) then
    raise exception 'Weekly availability can only be set for real doctor accounts.';
  end if;

  if p_windows is null or jsonb_typeof(p_windows) <> 'array' then
    raise exception 'Availability windows must be provided as a list.';
  end if;

  if jsonb_array_length(p_windows) > 42 then
    raise exception 'Too many weekly availability windows.';
  end if;

  delete from public.doctor_availability
  where doctor_user_id = v_uid;

  for v_item in select * from jsonb_array_elements(p_windows)
  loop
    v_dow := (v_item ->> 'day_of_week')::smallint;
    v_start := (v_item ->> 'start_time')::time;
    v_end := (v_item ->> 'end_time')::time;
    v_len := coalesce((v_item ->> 'slot_length_minutes')::smallint, 30);
    v_active := coalesce((v_item ->> 'is_active')::boolean, true);

    if v_dow < 0 or v_dow > 6 then
      raise exception 'Invalid day of week.';
    end if;
    if v_len is null or v_len < 10 or v_len > 120 then
      raise exception 'Slot length must be between 10 and 120 minutes.';
    end if;
    if v_end <= v_start then
      raise exception 'End time must be after start time for every availability window.';
    end if;
    if public.time_to_seconds(v_end) - public.time_to_seconds(v_start) < v_len * 60 then
      raise exception 'Each availability window must be at least one slot length long.';
    end if;

    begin
      insert into public.doctor_availability (
        doctor_user_id,
        day_of_week,
        start_time,
        end_time,
        slot_length_minutes,
        is_active
      )
      values (
        v_uid,
        v_dow,
        v_start,
        v_end,
        v_len,
        v_active
      );
    exception
      when exclusion_violation then
        raise exception 'Two availability windows on the same day cannot overlap.';
    end;
  end loop;

  return query
  select *
  from public.doctor_availability da
  where da.doctor_user_id = v_uid
  order by da.day_of_week asc, da.start_time asc;
end;
$$;

revoke execute on function public.save_my_doctor_availability(jsonb) from public, anon;
grant execute on function public.save_my_doctor_availability(jsonb) to authenticated;

-- =====================================================================
-- 2. Relax enforce_appointment_rules trigger for CANCEL ONLY
--    A patient (or 48h auto-cleanup / doctor cancel) can ALWAYS cancel an open
--    appointment even if the doctor was later rejected or removed.
--    All bookings and non-cancel updates still strictly require an approved real doctor.
-- =====================================================================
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
  if tg_op = 'UPDATE' then
    if new.patient_user_id <> old.patient_user_id or new.doctor_user_id <> old.doctor_user_id then
      raise exception 'Appointment participants cannot be changed.';
    end if;
    if old.status in ('declined', 'cancelled') and new.status <> old.status then
      raise exception 'Closed appointments cannot be reopened.';
    end if;

    -- Allow cancelling an open appointment even if the doctor was later rejected/removed,
    -- provided slot times and visit_type are not altered.
    if old.status in ('pending', 'accepted', 'reschedule_suggested')
       and new.status = 'cancelled'
       and new.slot_start = old.slot_start
       and new.slot_end = old.slot_end
       and new.visit_type = old.visit_type then
      new.updated_at := now();
      return new;
    end if;
  end if;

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

  new.updated_at := now();
  return new;
end;
$$;

-- Ensure cancel_my_appointment clears any suggested reschedule times cleanly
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
  set
    status = 'cancelled',
    suggested_start = null,
    suggested_end = null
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

-- =====================================================================
-- 3. Doctor cancels an accepted appointment with a required reason note
--    (patient sees doctor_note on their appointment card).
-- =====================================================================
drop function if exists public.doctor_cancel_appointment(uuid, text);

create or replace function public.doctor_cancel_appointment(
  p_appointment_id uuid,
  p_reason text
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_reason text := left(trim(coalesce(p_reason, '')), 500);
  v_existing public.appointments;
  v_updated public.appointments;
begin
  if v_uid is null then
    raise exception 'You must be signed in as a doctor to cancel an appointment.';
  end if;

  if v_reason = '' then
    raise exception 'Please add a short reason so the patient knows why the appointment was cancelled.';
  end if;

  select * into v_existing
  from public.appointments a
  where a.id = p_appointment_id
    and a.doctor_user_id = v_uid;

  if not found then
    raise exception 'Appointment not found for your doctor account.';
  end if;

  if v_existing.status <> 'accepted' then
    raise exception 'Only accepted appointments can be cancelled here. Decline pending requests instead.';
  end if;

  update public.appointments
  set
    status = 'cancelled',
    doctor_note = v_reason,
    suggested_start = null,
    suggested_end = null
  where id = p_appointment_id
    and doctor_user_id = v_uid
    and status = 'accepted'
  returning * into v_updated;

  return v_updated;
end;
$$;

revoke execute on function public.doctor_cancel_appointment(uuid, text) from public, anon;
grant execute on function public.doctor_cancel_appointment(uuid, text) to authenticated;

-- =====================================================================
-- 4. Update book_appointment:
--    - Auto-cancels pending appointments older than 48 hours (no cron).
--    - Accepts a slot inside ANY active availability window on that IST weekday.
--    - Preserves all 010 limits (IST, slot length, alignment, 60-day horizon, max 5 upcoming).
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

  -- Multi-window availability check in India time (Asia/Kolkata).
  v_ist_start := p_slot_start at time zone 'Asia/Kolkata';
  v_ist_end := p_slot_end at time zone 'Asia/Kolkata';

  if v_ist_start::date <> v_ist_end::date then
    raise exception 'An appointment must start and end on the same day.';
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

  -- Match whichever non-overlapping active window contains the requested slot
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

  -- Serialize concurrent bookings per patient so two requests cannot race past the 5-booking cap
  perform pg_advisory_xact_lock(hashtext(v_uid::text));

  -- Limit how many upcoming appointments one patient can hold (after 48h stale cleanup)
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

-- =====================================================================
-- 5. Update get_doctor_booked_slots:
--    - Make VOLATILE so it can expire pending appointments older than 48h inline.
--    - Still returns ONLY (slot_start, slot_end) — ZERO patient data.
-- =====================================================================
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
volatile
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

  -- Cancel pending bookings older than 48 hours so expired requests free their slots immediately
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
  where a.doctor_user_id = p_doctor_user_id
    and a.status = 'pending'
    and a.created_at < now() - interval '48 hours';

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
