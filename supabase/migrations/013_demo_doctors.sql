-- Paracetamol 013: Six fictional approved demo doctors (is_demo = true).
-- Paste and run in the Supabase SQL Editor AFTER 001 through 012.
-- Safe to run whether or not 007_demo_doctors.sql was run previously (idempotent upsert).
--
-- Security and privacy invariants (matching 005, 006, 009, 011, 012):
--   1. Never widens any grant and never uses GRANT ALL.
--   2. anon holds ZERO table privileges on public.doctor_profiles.
--   3. authenticated holds column-level SELECT only on public columns; registration_number,
--      clinic_address, latitude, and longitude remain hidden from patients.
--   4. Demo doctors have NO auth.users and NO public.profiles rows, so they can NEVER sign in.
--   5. Demo doctors have NO availability rows and can NEVER receive bookings (blocked by
--      enforce_appointment_rules() and book_appointment() for is_demo = true).
--   6. Obviously fake registration numbers (DEMO-FAKE-0001..0006), no real phone numbers,
--      no real clinic addresses (empty string), and coarse city-hub coordinates only.

-- =====================================================================
-- 1. Ensure is_demo and gender columns exist and follow 006 column-level grants
-- =====================================================================
alter table public.doctor_profiles
  add column if not exists is_demo boolean not null default false;

alter table public.doctor_profiles
  add column if not exists gender text not null default 'not_specified';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'doctor_profiles_gender_check'
      and conrelid = 'public.doctor_profiles'::regclass
  ) then
    alter table public.doctor_profiles
      add constraint doctor_profiles_gender_check
      check (gender in ('female', 'male', 'non_binary', 'not_specified'));
  end if;
end;
$$;

-- Re-assert 006 least-privilege table grants on public.doctor_profiles (zero widening):
-- revoke all from public/anon; revoke dangerous privileges from anon/authenticated;
-- keep column-level SELECT on public columns ONLY (never registration_number/address/lat/lng).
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
  gender
) on table public.doctor_profiles to authenticated;
grant insert, update on table public.doctor_profiles to authenticated;

alter table public.doctor_profiles enable row level security;

-- =====================================================================
-- 2. Keep demo doctors impossible to sign in (no auth.users / profiles rows)
--    while keeping 011 integrity checks for all real doctors (is_demo = false).
-- =====================================================================
alter table public.doctor_profiles
  drop constraint if exists doctor_profiles_user_id_fkey;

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

drop trigger if exists check_doctor_profile_integrity on public.doctor_profiles;
create trigger check_doctor_profile_integrity
  before insert or update on public.doctor_profiles
  for each row execute function public.enforce_doctor_profile_integrity();

create or replace function public.cascade_delete_real_doctor_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.doctor_profiles
  where user_id = old.id
    and is_demo = false;
  return old;
end;
$$;

drop trigger if exists cascade_doctor_profile_on_profile_delete on public.profiles;
create trigger cascade_doctor_profile_on_profile_delete
  after delete on public.profiles
  for each row execute function public.cascade_delete_real_doctor_profile();

-- =====================================================================
-- 3. Insert (or cleanly refresh) 6 fictional approved demo doctors
--    - 6 different specialities
--    - Cities: Pune (2), Mumbai (2), Nashik (2)
--    - Languages: English, Hindi, Marathi
--    - Fake names, obviously fake registration numbers (DEMO-FAKE-0001..0006)
--    - Empty clinic_address (no real street addresses), no phone numbers
--    - Coarse public city-center coordinates only (exact coordinates stay hidden)
--    - No auth.users / public.profiles rows -> cannot sign in
-- =====================================================================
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
values
  (
    '00000000-0000-4000-8000-000000000001',
    'Dr. Ananya Gokhale',
    'General Physician',
    'DEMO-FAKE-0001',
    'Pune',
    array['English', 'Marathi', 'Hindi'],
    'both',
    'female',
    '',
    18.5204,
    73.8567,
    'approved',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'Dr. Arvind Kulkarni',
    'Cardiologist',
    'DEMO-FAKE-0002',
    'Pune',
    array['English', 'Marathi'],
    'in_person',
    'male',
    '',
    18.5204,
    73.8567,
    'approved',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    'Dr. Priya Sawant',
    'Pediatrician',
    'DEMO-FAKE-0003',
    'Mumbai',
    array['English', 'Hindi', 'Marathi'],
    'both',
    'female',
    '',
    19.0760,
    72.8777,
    'approved',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    'Dr. Farhan Qureshi',
    'Dermatologist',
    'DEMO-FAKE-0004',
    'Mumbai',
    array['English', 'Hindi'],
    'online',
    'male',
    '',
    19.0760,
    72.8777,
    'approved',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000005',
    'Dr. Snehal Joshi',
    'Gynecologist',
    'DEMO-FAKE-0005',
    'Nashik',
    array['Marathi', 'Hindi', 'English'],
    'in_person',
    'female',
    '',
    19.9975,
    73.7898,
    'approved',
    true
  ),
  (
    '00000000-0000-4000-8000-000000000006',
    'Dr. Vivek Patwardhan',
    'Psychiatrist',
    'DEMO-FAKE-0006',
    'Nashik',
    array['English', 'Marathi', 'Hindi'],
    'both',
    'male',
    '',
    19.9975,
    73.7898,
    'approved',
    true
  )
on conflict (user_id) do update
set
  full_name = excluded.full_name,
  speciality = excluded.speciality,
  registration_number = excluded.registration_number,
  city = excluded.city,
  languages = excluded.languages,
  consultation_mode = excluded.consultation_mode,
  gender = excluded.gender,
  clinic_address = excluded.clinic_address,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  status = 'approved',
  is_demo = true
where public.doctor_profiles.is_demo = true;

-- Ensure demo doctors hold ZERO availability windows (and 009/010/012 block bookings on is_demo = true)
delete from public.doctor_availability
where doctor_user_id in (
  select user_id from public.doctor_profiles where is_demo = true
);

-- =====================================================================
-- 4. Keep search_approved_doctors returning is_demo + coarse distance bands only
--    (never registration_number, clinic_address, latitude, or longitude)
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
