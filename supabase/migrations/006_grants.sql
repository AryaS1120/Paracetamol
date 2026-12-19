-- Paracetamol 006: Least-privilege table & function GRANTs and dangerous-privilege REVOKEs.
-- Paste and run in the Supabase SQL Editor AFTER 001, 002, 003, 004, and 005.
-- Never uses GRANT ALL. Preserves column-level SELECT on doctor_profiles from 005.
-- Keeps Row Level Security enabled on every table without weakening any policy.

-- =====================================================================
-- 1. Schema usage (no CREATE on public)
-- =====================================================================
revoke create on schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;

-- =====================================================================
-- 2. Revoke ALL table privileges from PUBLIC and anon, and revoke
--    TRUNCATE, TRIGGER, REFERENCES (plus stale table grants) from authenticated
--    on EVERY public table. TRUNCATE bypasses RLS and must never be held.
-- =====================================================================
revoke all on table
  public.profiles,
  public.patient_profiles,
  public.medicines,
  public.dose_logs,
  public.families,
  public.family_members,
  public.family_invites,
  public.child_profiles,
  public.doctor_profiles,
  public.doctor_share_requests,
  public.doctor_view_logs
from public, anon, authenticated;

-- Explicitly ensure TRUNCATE, TRIGGER, REFERENCES are revoked from anon & authenticated
revoke truncate, trigger, references on table
  public.profiles,
  public.patient_profiles,
  public.medicines,
  public.dose_logs,
  public.families,
  public.family_members,
  public.family_invites,
  public.child_profiles,
  public.doctor_profiles,
  public.doctor_share_requests,
  public.doctor_view_logs
from anon, authenticated;

-- =====================================================================
-- 3. Least-privilege table GRANTs for authenticated ONLY
--    (anon receives ZERO table privileges — public landing uses RPC only)
-- =====================================================================

-- profiles: signed-in users read their own or linked profile names (created via auth trigger)
grant select on table public.profiles to authenticated;

-- patient_profiles: patients manage their own health profile; shared family/accepted doctors read via RLS
grant select, insert, update, delete on table public.patient_profiles to authenticated;

-- medicines: patients manage their own medicines; shared family/accepted doctors read via RLS
grant select, insert, update, delete on table public.medicines to authenticated;

-- dose_logs: patients log/edit/delete their own doses; shared family/accepted doctors read via RLS
grant select, insert, update, delete on table public.dose_logs to authenticated;

-- families: adults create/update/delete their own family groups and linked members read family names
grant select, insert, update, delete on table public.families to authenticated;

-- family_members: participants read/leave and patients update sharing flags; NO INSERT (RPC accept_family_invite only)
grant select, update, delete on table public.family_members to authenticated;

-- family_invites: family creators read, create, and revoke 48-hour invite codes (no DELETE policy)
grant select, insert, update on table public.family_invites to authenticated;

-- child_profiles: parents create, view, edit, and remove their own under-18 child profiles
grant select, insert, update, delete on table public.child_profiles to authenticated;

-- doctor_profiles: KEEP 005 column-level SELECT (hides registration_number, clinic_address, latitude, longitude)
--                  plus INSERT (pending sign-up) and UPDATE (own non-locked fields or admin review)
grant select (
  user_id,
  full_name,
  speciality,
  city,
  languages,
  consultation_mode,
  status,
  created_at
) on table public.doctor_profiles to authenticated;
grant insert, update on table public.doctor_profiles to authenticated;

-- doctor_share_requests: patients create/withdraw requests; doctors read and accept/decline (no DELETE policy)
grant select, insert, update on table public.doctor_share_requests to authenticated;

-- doctor_view_logs: append-only audit log — doctors insert on accepted shares, participants read (no UPDATE/DELETE)
grant select, insert on table public.doctor_view_logs to authenticated;

-- =====================================================================
-- 4. Function EXECUTE privileges
-- =====================================================================

-- Helper functions referenced inside RLS policies for authenticated users
revoke execute on function public.is_admin(uuid) from public, anon;
grant execute on function public.is_admin(uuid) to authenticated;

revoke execute on function public.is_caregiver(uuid) from public, anon;
grant execute on function public.is_caregiver(uuid) to authenticated;

-- Doctor own-profile RPC (signed-in users only)
revoke execute on function public.get_my_doctor_profile() from public, anon;
grant execute on function public.get_my_doctor_profile() to authenticated;

-- Admin doctor-review list RPC (signed-in users only; function itself enforces is_admin)
revoke execute on function public.admin_list_doctors() from public, anon;
grant execute on function public.admin_list_doctors() to authenticated;

-- Public approved-doctor search RPC (used by public Landing chatbot [anon] and signed-in directory [authenticated])
revoke execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) from public;
grant execute on function public.search_approved_doctors(text, text, text, double precision, double precision, integer) to anon, authenticated;

-- Family invite acceptance RPC (handles both 4-arg 002 signature and 5-arg separate share_profile signature)
do $$
begin
  if to_regprocedure('public.accept_family_invite(text, boolean, boolean, boolean)') is not null then
    execute 'revoke execute on function public.accept_family_invite(text, boolean, boolean, boolean) from public, anon';
    execute 'grant execute on function public.accept_family_invite(text, boolean, boolean, boolean) to authenticated';
  end if;

  if to_regprocedure('public.accept_family_invite(text, boolean, boolean, boolean, boolean)') is not null then
    execute 'revoke execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean) from public, anon';
    execute 'grant execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean) to authenticated';
  end if;
end;
$$;

-- =====================================================================
-- 5. Confirm Row Level Security stays enabled on EVERY public table
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.patient_profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.dose_logs enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
alter table public.child_profiles enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.doctor_share_requests enable row level security;
alter table public.doctor_view_logs enable row level security;
