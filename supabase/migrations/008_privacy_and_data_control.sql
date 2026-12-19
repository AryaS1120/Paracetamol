-- Paracetamol 008: Privacy & Data Control
-- First sign-in consent (timestamped), Export my data RPC, Delete my data RPC,
-- and patient-visible Doctor access log RPC.
-- Paste and run in the Supabase SQL Editor AFTER 001 through 007.
-- Never uses GRANT ALL; keeps RLS enabled on every table.

-- =====================================================================
-- 1. First sign-in consent table (timestamped, no pre-ticked acceptance)
-- =====================================================================
create table if not exists public.user_consents (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  consent_version text not null default 'v1',
  accepted_storage_and_sharing boolean not null default false
    check (accepted_storage_and_sharing = true),
  accepted_ai_processing boolean not null default false
    check (accepted_ai_processing = true),
  consented_at timestamptz not null default now()
);

alter table public.user_consents enable row level security;

drop policy if exists "user_consents_select_own" on public.user_consents;
create policy "user_consents_select_own"
  on public.user_consents for select
  using (auth.uid() = user_id);

drop policy if exists "user_consents_insert_own" on public.user_consents;
create policy "user_consents_insert_own"
  on public.user_consents for insert
  with check (
    auth.uid() = user_id
    and accepted_storage_and_sharing = true
    and accepted_ai_processing = true
  );

drop policy if exists "user_consents_update_own" on public.user_consents;
create policy "user_consents_update_own"
  on public.user_consents for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and accepted_storage_and_sharing = true
    and accepted_ai_processing = true
  );

drop policy if exists "user_consents_delete_own" on public.user_consents;
create policy "user_consents_delete_own"
  on public.user_consents for delete
  using (auth.uid() = user_id);

-- Least-privilege table grants (matching 006_grants.sql)
revoke all on table public.user_consents from public, anon, authenticated;
revoke truncate, trigger, references on table public.user_consents from anon, authenticated;
grant select, insert, update, delete on table public.user_consents to authenticated;

-- =====================================================================
-- 2. Export my data RPC (strictly scoped to auth.uid(); takes NO user_id param)
--    Returns ONLY the signed-in user's own rows as JSON.
-- =====================================================================
drop function if exists public.export_my_data();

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

-- =====================================================================
-- 3. Delete my data RPC (strictly scoped to auth.uid(); requires 'DELETE')
--    Removes the signed-in user's rows from EVERY public table.
--    Note: Does NOT remove the auth.users login record itself (that requires
--    a server-side Supabase service_role key via Auth Admin API).
-- =====================================================================
drop function if exists public.delete_my_data(text);

create or replace function public.delete_my_data(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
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

  -- Null out any reviewed_by references if this user was an admin before deleting profiles row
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

-- =====================================================================
-- 4. Patient-visible doctor access log RPC (strictly scoped to auth.uid())
--    Returns ONLY doctor display name, speciality, city, and viewed_at.
--    NEVER returns registration_number, clinic_address, or coordinates.
-- =====================================================================
drop function if exists public.get_my_doctor_access_log();

create or replace function public.get_my_doctor_access_log()
returns table (
  log_id uuid,
  doctor_name text,
  doctor_speciality text,
  doctor_city text,
  viewed_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    dvl.id as log_id,
    coalesce(dp.full_name, p.full_name, 'Doctor') as doctor_name,
    coalesce(dp.speciality, '') as doctor_speciality,
    coalesce(dp.city, '') as doctor_city,
    dvl.viewed_at as viewed_at
  from public.doctor_view_logs dvl
  left join public.doctor_profiles dp on dp.user_id = dvl.doctor_user_id
  left join public.profiles p on p.id = dvl.doctor_user_id
  where dvl.patient_user_id = auth.uid()
  order by dvl.viewed_at desc
  limit 100;
$$;

revoke execute on function public.get_my_doctor_access_log() from public, anon;
grant execute on function public.get_my_doctor_access_log() to authenticated;
