-- Paracetamol Phase 5B-2b: Doctor clinic location & public approved-doctor search RPC.
-- Paste and run this in the Supabase SQL Editor AFTER 001, 002, and 003.

-- =====================================================================
-- 1. Add clinic location columns to public.doctor_profiles
-- =====================================================================
alter table public.doctor_profiles
  add column if not exists latitude double precision
    check (latitude is null or (latitude >= -90 and latitude <= 90)),
  add column if not exists longitude double precision
    check (longitude is null or (longitude >= -180 and longitude <= 180)),
  add column if not exists clinic_address text not null default '';

create index if not exists idx_doctor_profiles_approved_city
  on public.doctor_profiles (status, city);

-- =====================================================================
-- 2. Update handle_new_user() to store clinic_address, latitude, longitude
--    on doctor sign-up (still always 'pending'; still NEVER 'admin')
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
      clinic_address,
      latitude,
      longitude,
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
      coalesce(trim(new.raw_user_meta_data ->> 'clinic_address'), ''),
      parsed_lat,
      parsed_lng,
      'pending'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

-- =====================================================================
-- 3. Security-definer public search RPC for approved doctors ONLY.
--    Returns ONLY: name, speciality, city, languages, consultation_mode, distance_km.
--    NEVER returns registration_number, user_id, clinic_address, or coordinates.
--    Callable by both anon and authenticated.
-- =====================================================================
drop function if exists public.search_approved_doctors(text, text, text, double precision, double precision, integer);

create or replace function public.search_approved_doctors(
  speciality text default null,
  city text default null,
  language text default null,
  lat double precision default null,
  lng double precision default null,
  "limit" integer default 5
)
returns table (
  name text,
  speciality text,
  city text,
  languages text[],
  consultation_mode text,
  distance_km double precision
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_speciality text := nullif(trim(coalesce(search_approved_doctors.speciality, '')), '');
  v_city text := nullif(trim(coalesce(search_approved_doctors.city, '')), '');
  v_language text := nullif(trim(coalesce(search_approved_doctors.language, '')), '');
  v_lat double precision := search_approved_doctors.lat;
  v_lng double precision := search_approved_doctors.lng;
  v_limit integer := least(greatest(coalesce(search_approved_doctors."limit", 5), 1), 20);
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
      dp.full_name as doc_name,
      dp.speciality as doc_speciality,
      dp.city as doc_city,
      dp.languages as doc_languages,
      dp.consultation_mode as doc_consultation_mode,
      case
        when v_lat is not null
         and v_lng is not null
         and dp.latitude is not null
         and dp.longitude is not null
        then round((
          6371.0 * 2.0 * asin(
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
        )::numeric, 1)::double precision
        else null
      end as doc_distance_km
    from public.doctor_profiles dp
    where dp.status = 'approved'
      and (v_speciality is null or dp.speciality ilike '%' || v_speciality || '%')
      and (v_city is null or dp.city ilike '%' || v_city || '%')
      and (
        v_language is null
        or exists (
          select 1
          from unnest(dp.languages) as lang_item
          where lower(lang_item) like '%' || lower(v_language) || '%'
        )
      )
  )
  select
    c.doc_name as name,
    c.doc_speciality as speciality,
    c.doc_city as city,
    c.doc_languages as languages,
    c.doc_consultation_mode as consultation_mode,
    c.doc_distance_km as distance_km
  from candidates c
  order by c.doc_distance_km asc nulls last, c.doc_name asc
  limit v_limit;
end;
$$;

revoke execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) from public;
grant execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) to anon, authenticated;
