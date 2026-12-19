-- Paracetamol 007: Six fictional approved demo doctors (cannot sign in).
-- Paste and run in the Supabase SQL Editor AFTER 001, 002, 003, 004, 005, and 006.
-- Preserves all RLS policies, triggers, and least-privilege grants from 001-006.
-- Does NOT widen any grant; registration_number, clinic_address, latitude, and longitude stay hidden.

-- =====================================================================
-- 1. Add is_demo column to public.doctor_profiles & match 005/006 column-level SELECT
-- =====================================================================
alter table public.doctor_profiles
  add column if not exists is_demo boolean not null default false;

-- Grant column-level SELECT on is_demo to authenticated ONLY (same privilege level as other public columns).
-- anon still holds ZERO table privileges on doctor_profiles.
grant select (is_demo) on table public.doctor_profiles to authenticated;

-- =====================================================================
-- 2. Allow demo doctors without auth.users / profiles rows so they can NEVER sign in,
--    while keeping full referential integrity & cascade delete for real doctors (is_demo = false).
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
  if new.is_demo = false then
    if not exists (select 1 from public.profiles p where p.id = new.user_id) then
      raise exception 'Real doctor profiles must reference an existing profile.';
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
-- 3. Seed 6 fictional approved demo doctors (Pune, Mumbai, Nashik; EN, HI, MR)
--    No auth.users rows exist for these UUIDs -> impossible to sign in.
-- =====================================================================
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
    'Demo Clinic 1, Shivajinagar, Pune (Fictional)',
    18.5308,
    73.8475,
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
    'Demo Clinic 2, Deccan Gymkhana, Pune (Fictional)',
    18.5167,
    73.8415,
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
    'Demo Clinic 3, Dadar West, Mumbai (Fictional)',
    19.0178,
    72.8478,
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
    'Demo Clinic 4, Bandra West, Mumbai (Fictional)',
    19.0596,
    72.8295,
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
    'Demo Clinic 5, College Road, Nashik (Fictional)',
    20.0063,
    73.7611,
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
    'Demo Clinic 6, Gangapur Road, Nashik (Fictional)',
    20.0112,
    73.7735,
    'approved',
    true
  )
on conflict (user_id) do nothing;

-- =====================================================================
-- 4. Update search_approved_doctors to include is_demo (preserving 005 coarse distance bands
--    and 005/006 privacy: NO registration_number, clinic_address, or coordinates).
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
