-- Paracetamol 016: Remove fictional demo doctors and block future is_demo = true rows.
-- Note: 014_phase8_extras.sql and 015_doctor_time_off_and_profile.sql already exist,
-- so this migration is numbered 016. Paste and run in the Supabase SQL Editor AFTER 015.
--
-- Security and privacy invariants:
--   1. Keeps the is_demo column (default false) on public.doctor_profiles.
--   2. Deletes all existing rows where is_demo = true (they have no auth.users/profiles rows).
--   3. Enforces via BEFORE INSERT OR UPDATE trigger that NO row can ever be inserted or
--      updated with is_demo = true.
--   4. Filters is_demo = false in search_approved_doctors() and search_bookable_doctors().
--   5. Keeps RLS enabled and preserves exact minimal column-level grants (zero widening).

-- =====================================================================
-- 1. Delete all fictional demo doctor rows and any orphan schedule rows
-- =====================================================================
delete from public.doctor_time_off
where doctor_user_id in (
  select user_id from public.doctor_profiles where is_demo = true
);

delete from public.doctor_availability
where doctor_user_id in (
  select user_id from public.doctor_profiles where is_demo = true
);

delete from public.doctor_profiles
where is_demo = true;

-- =====================================================================
-- 2. Trigger: permanently forbid inserting or updating is_demo = true
--    and keep real-doctor profile integrity rules from 011/013.
-- =====================================================================
create or replace function public.enforce_doctor_profile_integrity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_demo = true then
    raise exception 'Demo doctor profiles are disabled; is_demo must be false.';
  end if;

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

  return new;
end;
$$;

drop trigger if exists check_doctor_profile_integrity on public.doctor_profiles;
create trigger check_doctor_profile_integrity
  before insert or update on public.doctor_profiles
  for each row execute function public.enforce_doctor_profile_integrity();

-- =====================================================================
-- 3. Update search_approved_doctors() to return real approved doctors only
--    (never is_demo = true, never registration_number/address/lat/lng)
-- =====================================================================
drop function if exists public.search_approved_doctors(text, text, text, double precision, double precision, integer);

create or replace function public.search_approved_doctors(
  p_speciality text default null,
  p_city text default null,
  p_language text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_limit integer default 5
)
returns table (
  name text,
  speciality text,
  city text,
  languages text[],
  consultation_mode text,
  distance_km double precision,
  is_demo boolean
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
  v_lat double precision := p_lat;
  v_lng double precision := p_lng;
  v_limit integer := least(greatest(coalesce(p_limit, 5), 1), 20);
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
      dp.is_demo as doc_is_demo,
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
      and dp.is_demo = false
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
    c.doc_is_demo as is_demo
  from candidates c
  order by c.raw_km asc nulls last, c.doc_name asc
  limit v_limit;
end;
$$;

revoke execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) from public;
grant execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) to anon, authenticated;

-- =====================================================================
-- 4. Update search_bookable_doctors() to return real approved doctors only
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
  slot_length_minutes integer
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
  v_gender text := nullif(trim(coalesce(p_gender, '')), '');
  v_lat double precision := p_lat;
  v_lng double precision := p_lng;
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 50);
  v_today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  v_today_dow smallint := extract(dow from (now() at time zone 'Asia/Kolkata'))::smallint;
begin
  if auth.uid() is null then
    raise exception 'Sign in to search bookable doctors.';
  end if;

  if v_lat is not null and (v_lat < -90 or v_lat > 90) then
    v_lat := null;
  end if;
  if v_lng is not null and (v_lng < -180 or v_lng > 180) then
    v_lng := null;
  end if;

  return query
  with candidates as (
    select
      dp.user_id as doc_user_id,
      dp.full_name as doc_name,
      dp.speciality as doc_speciality,
      dp.city as doc_city,
      dp.languages as doc_languages,
      dp.consultation_mode as doc_consultation_mode,
      coalesce(dp.gender, 'not_specified') as doc_gender,
      dp.is_demo as doc_is_demo,
      (dp.consultation_mode in ('online', 'both')) as doc_online,
      (
        dp.is_demo = false
        and coalesce(dp.accepting_new_bookings, true) = true
        and not exists (
          select 1
          from public.doctor_time_off dto
          where dto.doctor_user_id = dp.user_id
            and v_today_ist between dto.start_date and dto.end_date
        )
        and exists (
          select 1
          from public.doctor_availability da
          where da.doctor_user_id = dp.user_id
            and da.day_of_week = v_today_dow
            and da.is_active = true
        )
      ) as doc_same_day,
      coalesce(
        (
          select min(da.slot_length_minutes)
          from public.doctor_availability da
          where da.doctor_user_id = dp.user_id
            and da.is_active = true
        ),
        30
      ) as doc_slot_len,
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
      and dp.is_demo = false
      and (v_speciality is null or dp.speciality ilike '%' || v_speciality || '%')
      and (v_city is null or dp.city ilike '%' || v_city || '%')
      and (v_gender is null or coalesce(dp.gender, 'not_specified') = v_gender)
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
    c.doc_user_id as doctor_user_id,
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
    c.doc_online as online_available,
    c.doc_same_day as same_day_available,
    c.doc_slot_len as slot_length_minutes
  from candidates c
  where (not coalesce(p_online_only, false) or c.doc_online)
    and (not coalesce(p_same_day_only, false) or c.doc_same_day)
  order by c.raw_km asc nulls last, c.doc_name asc
  limit v_limit;
end;
$$;

revoke execute on function public.search_bookable_doctors(text, text, text, text, boolean, boolean, double precision, double precision, integer) from public, anon;
grant execute on function public.search_bookable_doctors(text, text, text, text, boolean, boolean, double precision, double precision, integer) to authenticated;

-- Re-assert RLS & minimal column-level privileges on public.doctor_profiles (zero widening)
alter table public.doctor_profiles enable row level security;
revoke all on table public.doctor_profiles from public, anon, authenticated;
revoke truncate, trigger, references on table public.doctor_profiles from anon, authenticated;

grant select (
  user_id,
  full_name,
  speciality,
  city,
  languages,
  consultation_mode,
  status,
  created_at,
  is_demo,
  gender,
  bio,
  accepting_new_bookings
) on table public.doctor_profiles to authenticated;
grant insert, update on table public.doctor_profiles to authenticated;
