-- Paracetamol 010: fixes for 009. Run AFTER 009, in a dev project first. Untested; check the results.

-- 1. Doctor directory with IDs is for signed-in users only.
revoke execute on function public.search_bookable_doctors(
  text, text, text, text, boolean, boolean, double precision, double precision, integer
) from anon;

-- 2. Booking must respect the doctor's weekly hours, slot length, a 60-day horizon,
--    and a limit of 5 upcoming appointments per patient.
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

  -- Availability check, in India time.
  v_ist_start := p_slot_start at time zone 'Asia/Kolkata';
  v_ist_end := p_slot_end at time zone 'Asia/Kolkata';

  if v_ist_start::date <> v_ist_end::date then
    raise exception 'An appointment must start and end on the same day.';
  end if;

  v_dow := extract(dow from v_ist_start)::smallint;

  select da.start_time, da.end_time, da.slot_length_minutes
    into v_avail
  from public.doctor_availability da
  where da.doctor_user_id = p_doctor_user_id
    and da.day_of_week = v_dow
    and da.is_active = true;

  if not found then
    raise exception 'This doctor is not available on that day.';
  end if;

  if v_ist_start::time < v_avail.start_time or v_ist_end::time > v_avail.end_time then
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

  -- Limit how many upcoming appointments one patient can hold.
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

-- 3. Delete my data: keep a blank profile row so the login still works and can sign in again.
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
begin
  if v_uid is null then
    raise exception 'You must be signed in to delete your data.';
  end if;

  if coalesce(trim(p_confirmation), '') <> 'DELETE' then
    raise exception 'Type DELETE in uppercase to confirm deleting your data.';
  end if;

  delete from public.appointments where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_appointments = row_count;

  delete from public.doctor_availability where doctor_user_id = v_uid;
  get diagnostics v_availability = row_count;

  delete from public.doctor_view_logs where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_view_logs = row_count;

  delete from public.doctor_share_requests where patient_user_id = v_uid or doctor_user_id = v_uid;
  get diagnostics v_requests = row_count;

  delete from public.family_invites where created_by = v_uid;
  get diagnostics v_invites = row_count;

  delete from public.family_members where patient_user_id = v_uid or caregiver_user_id = v_uid;
  get diagnostics v_members = row_count;

  delete from public.child_profiles where parent_user_id = v_uid;
  get diagnostics v_children = row_count;

  delete from public.families where created_by = v_uid;
  get diagnostics v_families = row_count;

  delete from public.dose_logs where patient_user_id = v_uid;
  get diagnostics v_doses = row_count;

  delete from public.medicines where patient_user_id = v_uid;
  get diagnostics v_meds = row_count;

  -- Reset the health profile instead of removing the row, so the app keeps working.
  update public.patient_profiles
  set age = null, city = '', blood_group = '', weight_kg = '',
      allergies = '{}', conditions = '{}', kidney_notes = '', liver_notes = '',
      emergency_contact_name = '', emergency_contact_relation = '', emergency_contact_phone = '',
      updated_at = now()
  where user_id = v_uid;
  get diagnostics v_patient_prof = row_count;

  delete from public.doctor_profiles where user_id = v_uid and is_demo = false;
  get diagnostics v_doctor_prof = row_count;

  delete from public.user_consents where user_id = v_uid;
  get diagnostics v_consents = row_count;

  -- Keep the profile row (role stays) but remove the name.
  update public.profiles set full_name = '' where id = v_uid;

  return jsonb_build_object(
    'deleted', true,
    'deleted_at', now(),
    'auth_login_deleted', false,
    'profile_kept_blank', true,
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
      'patient_profiles_reset', v_patient_prof,
      'doctor_profiles', v_doctor_prof,
      'user_consents', v_consents
    )
  );
end;
$$;

revoke execute on function public.delete_my_data(text) from public, anon;
grant execute on function public.delete_my_data(text) to authenticated;
