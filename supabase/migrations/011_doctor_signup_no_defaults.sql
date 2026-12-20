-- Paracetamol 011: Require doctor speciality, city, and registration_number on sign-up
-- (remove invented defaults 'General Physician', 'Pune', and 'PENDING' from handle_new_user).
-- Paste and run in the Supabase SQL Editor AFTER 010_booking_and_delete_fixes.sql.

-- =====================================================================
-- 1. Update handle_new_user() to reject missing doctor speciality, city,
--    or registration_number instead of inventing default values.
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
  doc_speciality text;
  doc_city text;
  doc_registration text;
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

  if safe_role = 'doctor' then
    doc_speciality := nullif(trim(coalesce(new.raw_user_meta_data ->> 'speciality', '')), '');
    doc_city := nullif(trim(coalesce(new.raw_user_meta_data ->> 'city', '')), '');
    doc_registration := nullif(trim(coalesce(new.raw_user_meta_data ->> 'registration_number', '')), '');

    if doc_speciality is null then
      raise exception 'Doctor speciality is required.';
    end if;
    if doc_city is null then
      raise exception 'Doctor city is required.';
    end if;
    if doc_registration is null then
      raise exception 'Doctor registration number is required.';
    end if;
  end if;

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
      doc_speciality,
      doc_registration,
      doc_city,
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

-- =====================================================================
-- 2. Also guard direct inserts/updates on doctor_profiles via the existing
--    enforce_doctor_profile_integrity() trigger so blank speciality/city
--    cannot be saved on new or updated real doctor profiles.
-- =====================================================================
create or replace function public.enforce_doctor_profile_integrity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Authenticated non-admins can never create or alter demo rows or flip is_demo
  if auth.role() = 'authenticated' and not public.is_admin(auth.uid()) then
    if tg_op = 'INSERT' and new.is_demo = true then
      raise exception 'Only database migrations or admins can create demo doctor profiles.';
    end if;
    if tg_op = 'UPDATE' and (old.is_demo = true or new.is_demo is distinct from old.is_demo) then
      raise exception 'Demo doctor profiles cannot be modified.';
    end if;
  end if;

  -- Real (non-demo) doctors MUST reference an existing public.profiles(id) row
  -- and MUST supply non-empty speciality, city, and registration_number.
  if new.is_demo = false then
    if not exists (select 1 from public.profiles p where p.id = new.user_id) then
      raise exception 'Real doctor profiles must reference an existing profile.';
    end if;
    if nullif(trim(coalesce(new.speciality, '')), '') is null then
      raise exception 'Doctor speciality is required.';
    end if;
    if nullif(trim(coalesce(new.city, '')), '') is null then
      raise exception 'Doctor city is required.';
    end if;
    if nullif(trim(coalesce(new.registration_number, '')), '') is null then
      raise exception 'Doctor registration number is required.';
    end if;
  end if;

  return new;
end;
$$;
