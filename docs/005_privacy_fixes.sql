-- Paracetamol 005: privacy fixes. Run AFTER 001, 002, 003 and 004, in a dev project first.
-- The frontend must stop using select('*') on doctor_profiles (see the agent prompt).

-- 1. Private columns are no longer readable from the table.
--    Registration number, clinic address, latitude and longitude stay hidden from every API user.
revoke select on public.doctor_profiles from anon, authenticated;

grant select (user_id, full_name, speciality, city, languages, consultation_mode, status, created_at)
  on public.doctor_profiles to authenticated;

-- 2. A doctor reads their own full profile through a function.
create or replace function public.get_my_doctor_profile()
returns setof public.doctor_profiles
language sql
stable
security definer
set search_path = public
as $$
  select dp.* from public.doctor_profiles dp where dp.user_id = auth.uid();
$$;

revoke execute on function public.get_my_doctor_profile() from public, anon;
grant execute on function public.get_my_doctor_profile() to authenticated;

-- 3. Only an admin can list all doctors with registration numbers (needed for review).
create or replace function public.admin_list_doctors()
returns setof public.doctor_profiles
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only.';
  end if;
  return query select dp.* from public.doctor_profiles dp order by dp.created_at desc;
end;
$$;

revoke execute on function public.admin_list_doctors() from public, anon;
grant execute on function public.admin_list_doctors() to authenticated;

-- 4. Public search: distance is returned as a coarse band (2, 5, 10, 25, 50, 100 km), not exact.
--    Sorting still uses the true distance internally. Beyond 100 km the distance is null.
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
  distance_km double precision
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
    end)::double precision as distance_km
  from candidates c
  order by c.raw_km asc nulls last, c.doc_name asc
  limit v_limit;
end;
$$;

revoke execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) from public;
grant execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) to anon, authenticated;
