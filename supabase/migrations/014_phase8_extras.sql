-- Paracetamol 014: Phase 8 — Extras (Vitals, Inventory, Insurance, Child Stickers,
-- Family Alerts, and Family Sharing Flags for Vitals & Alerts)
-- Paste and run in the Supabase SQL Editor AFTER 001 through 013.
-- DO NOT run automatically from app code.
-- Security & Privacy invariants preserved:
--   1. Row Level Security enabled on EVERY new table.
--   2. Explicit minimal grants to authenticated ONLY (zero grants to anon, never GRANT ALL,
--      TRUNCATE/TRIGGER/REFERENCES explicitly revoked on every new table).
--   3. Insurance policies store ONLY the last 4 alphanumeric characters (never full policy numbers).
--   4. Family sharing flags share_vitals and share_alerts default to FALSE and follow the exact
--      same rules as existing flags (only patient_user_id can update; caregivers are read-only).
--   5. Every new table is included in export_my_data() and delete_my_data(p_confirmation),
--      strictly scoped to auth.uid() with zero user_id parameters, preserving 010 blank-profile
--      reset semantics and preserving demo doctors (is_demo = false).
--   6. All function parameters use a p_ prefix and never clash with returned column names.

-- =====================================================================
-- 1. Family sharing flags for vitals and alerts (same rules as existing flags)
-- =====================================================================
alter table public.family_members
  add column if not exists share_vitals boolean not null default false;

alter table public.family_members
  add column if not exists share_alerts boolean not null default false;

-- Update accept_family_invite() to support share_profile, share_records,
-- share_vitals, and share_alerts (all defaulting to FALSE on both sides).
drop function if exists public.accept_family_invite(text, boolean, boolean, boolean);
drop function if exists public.accept_family_invite(text, boolean, boolean, boolean, boolean);
drop function if exists public.accept_family_invite(text, boolean, boolean, boolean, boolean, boolean, boolean);

create or replace function public.accept_family_invite(
  p_invite_code text,
  p_share_medicines boolean default false,
  p_share_doses boolean default false,
  p_share_profile boolean default false,
  p_share_records boolean default false,
  p_share_vitals boolean default false,
  p_share_alerts boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv record;
  v_caller_id uuid := auth.uid();
  v_caller_role text;
begin
  if v_caller_id is null then
    raise exception 'You must be signed in to accept an invite.';
  end if;

  select p.role into v_caller_role
  from public.profiles p
  where p.id = v_caller_id;

  if v_caller_role not in ('patient', 'caregiver') then
    raise exception 'Only patients and caregivers can join a family group.';
  end if;

  select fi.id, fi.family_id, fi.created_by, fi.expires_at, fi.revoked, f.name as family_name
  into v_inv
  from public.family_invites fi
  join public.families f on f.id = fi.family_id
  where upper(fi.code) = upper(trim(coalesce(p_invite_code, '')))
  limit 1;

  if not found then
    raise exception 'Invite code not found.';
  end if;

  if v_inv.revoked or v_inv.expires_at <= now() then
    raise exception 'This invite code has expired or been revoked.';
  end if;

  if v_inv.created_by = v_caller_id then
    raise exception 'You created this invite code and are already in this family.';
  end if;

  -- Link caller -> inviter with caller's explicit per-category sharing choices
  insert into public.family_members (
    family_id,
    patient_user_id,
    caregiver_user_id,
    share_profile,
    share_medicines,
    share_dose_logs,
    share_records,
    share_vitals,
    share_alerts
  )
  values (
    v_inv.family_id,
    v_caller_id,
    v_inv.created_by,
    coalesce(p_share_profile, false),
    coalesce(p_share_medicines, false),
    coalesce(p_share_doses, false),
    coalesce(p_share_records, false),
    coalesce(p_share_vitals, false),
    coalesce(p_share_alerts, false)
  )
  on conflict (family_id, patient_user_id, caregiver_user_id) do update
  set share_profile = excluded.share_profile,
      share_medicines = excluded.share_medicines,
      share_dose_logs = excluded.share_dose_logs,
      share_records = excluded.share_records,
      share_vitals = excluded.share_vitals,
      share_alerts = excluded.share_alerts;

  -- Reverse link starts with ALL sharing flags OFF by default
  insert into public.family_members (
    family_id,
    patient_user_id,
    caregiver_user_id,
    share_profile,
    share_medicines,
    share_dose_logs,
    share_records,
    share_vitals,
    share_alerts
  )
  values (
    v_inv.family_id,
    v_inv.created_by,
    v_caller_id,
    false,
    false,
    false,
    false,
    false,
    false
  )
  on conflict (family_id, patient_user_id, caregiver_user_id) do nothing;

  return jsonb_build_object(
    'family_id', v_inv.family_id,
    'family_name', v_inv.family_name
  );
end;
$$;

revoke execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean, boolean, boolean) to authenticated;

-- =====================================================================
-- 2. Vitals tracker table (BP, blood sugar, weight, temperature, notes)
--    Stores raw numbers and user notes ONLY — never stores clinical labels.
-- =====================================================================
create table if not exists public.vitals_logs (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  member_type text not null default 'self'
    check (member_type in ('self', 'child')),
  child_profile_id uuid references public.child_profiles (id) on delete cascade,
  recorded_at timestamptz not null default now(),
  bp_systolic integer check (bp_systolic is null or (bp_systolic between 40 and 300)),
  bp_diastolic integer check (bp_diastolic is null or (bp_diastolic between 20 and 200)),
  blood_sugar_mg_dl numeric(6,1) check (blood_sugar_mg_dl is null or (blood_sugar_mg_dl between 10 and 1200)),
  sugar_context text not null default ''
    check (sugar_context in ('', 'fasting', 'after_meal', 'random')),
  weight_kg numeric(5,1) check (weight_kg is null or (weight_kg between 1 and 400)),
  temperature_c numeric(4,1) check (temperature_c is null or (temperature_c between 30.0 and 45.0)),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  constraint vitals_member_consistency check (
    (member_type = 'self' and child_profile_id is null)
    or (member_type = 'child' and child_profile_id is not null)
  ),
  constraint vitals_bp_pair check (
    (bp_systolic is null and bp_diastolic is null)
    or (bp_systolic is not null and bp_diastolic is not null)
  ),
  constraint vitals_at_least_one_reading check (
    (bp_systolic is not null and bp_diastolic is not null)
    or blood_sugar_mg_dl is not null
    or weight_kg is not null
    or temperature_c is not null
  )
);

create index if not exists idx_vitals_logs_patient_time
  on public.vitals_logs (patient_user_id, recorded_at desc);

create index if not exists idx_vitals_logs_child_time
  on public.vitals_logs (child_profile_id, recorded_at desc)
  where child_profile_id is not null;

-- Integrity trigger: ensure a child_profile_id belongs to the same parent_user_id
create or replace function public.enforce_vitals_child_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.child_profile_id is not null then
    if not exists (
      select 1
      from public.child_profiles cp
      where cp.id = new.child_profile_id
        and cp.parent_user_id = new.patient_user_id
    ) then
      raise exception 'Selected child profile does not belong to your account.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists check_vitals_child_owner on public.vitals_logs;
create trigger check_vitals_child_owner
  before insert or update on public.vitals_logs
  for each row execute function public.enforce_vitals_child_owner();

alter table public.vitals_logs enable row level security;

drop policy if exists "vitals_logs_select_own_or_shared" on public.vitals_logs;
create policy "vitals_logs_select_own_or_shared"
  on public.vitals_logs for select
  using (
    auth.uid() = patient_user_id
    or (
      member_type = 'self'
      and exists (
        select 1
        from public.family_members fm
        where fm.patient_user_id = vitals_logs.patient_user_id
          and fm.caregiver_user_id = auth.uid()
          and fm.share_vitals = true
      )
    )
  );

drop policy if exists "vitals_logs_insert_own" on public.vitals_logs;
create policy "vitals_logs_insert_own"
  on public.vitals_logs for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "vitals_logs_update_own" on public.vitals_logs;
create policy "vitals_logs_update_own"
  on public.vitals_logs for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "vitals_logs_delete_own" on public.vitals_logs;
create policy "vitals_logs_delete_own"
  on public.vitals_logs for delete
  using (auth.uid() = patient_user_id);

revoke all on table public.vitals_logs from public, anon, authenticated;
revoke truncate, trigger, references on table public.vitals_logs from anon, authenticated;
grant select, insert, update, delete on table public.vitals_logs to authenticated;

-- =====================================================================
-- 3. Medicine inventory and refill thresholds
-- =====================================================================
create table if not exists public.medicine_inventory (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  medicine_name text not null check (char_length(trim(medicine_name)) between 1 and 160),
  unit_label text not null default 'tablets'
    check (char_length(trim(unit_label)) between 1 and 40),
  quantity_on_hand numeric(8,2) not null default 0 check (quantity_on_hand >= 0),
  daily_usage numeric(6,2) not null default 1 check (daily_usage >= 0),
  refill_threshold numeric(8,2) not null default 5 check (refill_threshold >= 0),
  notes text not null default '' check (char_length(notes) <= 300),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_medicine_inventory_patient
  on public.medicine_inventory (patient_user_id, medicine_name);

alter table public.medicine_inventory enable row level security;

-- Owner reads all own inventory rows.
-- Linked family caregivers with share_alerts = true may read ONLY low-stock refill alert rows.
drop policy if exists "medicine_inventory_select_own_or_low_stock_alert" on public.medicine_inventory;
create policy "medicine_inventory_select_own_or_low_stock_alert"
  on public.medicine_inventory for select
  using (
    auth.uid() = patient_user_id
    or (
      quantity_on_hand <= refill_threshold
      and exists (
        select 1
        from public.family_members fm
        where fm.patient_user_id = medicine_inventory.patient_user_id
          and fm.caregiver_user_id = auth.uid()
          and fm.share_alerts = true
      )
    )
  );

drop policy if exists "medicine_inventory_insert_own" on public.medicine_inventory;
create policy "medicine_inventory_insert_own"
  on public.medicine_inventory for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "medicine_inventory_update_own" on public.medicine_inventory;
create policy "medicine_inventory_update_own"
  on public.medicine_inventory for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "medicine_inventory_delete_own" on public.medicine_inventory;
create policy "medicine_inventory_delete_own"
  on public.medicine_inventory for delete
  using (auth.uid() = patient_user_id);

revoke all on table public.medicine_inventory from public, anon, authenticated;
revoke truncate, trigger, references on table public.medicine_inventory from anon, authenticated;
grant select, insert, update, delete on table public.medicine_inventory to authenticated;

-- =====================================================================
-- 4. Insurance policies (stores ONLY last 4 chars of policy number — NEVER full number)
--    and insurance claims (strictly owner-only)
-- =====================================================================
create table if not exists public.insurance_policies (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  member_label text not null default 'Self'
    check (char_length(trim(member_label)) between 1 and 80),
  insurer_name text not null check (char_length(trim(insurer_name)) between 1 and 120),
  plan_name text not null default '' check (char_length(plan_name) <= 120),
  policy_type text not null default 'private'
    check (policy_type in ('private', 'government_scheme', 'employer', 'other')),
  policy_number_last4 text not null
    check (policy_number_last4 ~ '^[A-Za-z0-9]{1,4}$'),
  valid_until date,
  helpline_phone text not null default '' check (char_length(helpline_phone) <= 40),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_insurance_policies_patient
  on public.insurance_policies (patient_user_id, created_at desc);

alter table public.insurance_policies enable row level security;

drop policy if exists "insurance_policies_select_own" on public.insurance_policies;
create policy "insurance_policies_select_own"
  on public.insurance_policies for select
  using (auth.uid() = patient_user_id);

drop policy if exists "insurance_policies_insert_own" on public.insurance_policies;
create policy "insurance_policies_insert_own"
  on public.insurance_policies for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "insurance_policies_update_own" on public.insurance_policies;
create policy "insurance_policies_update_own"
  on public.insurance_policies for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "insurance_policies_delete_own" on public.insurance_policies;
create policy "insurance_policies_delete_own"
  on public.insurance_policies for delete
  using (auth.uid() = patient_user_id);

revoke all on table public.insurance_policies from public, anon, authenticated;
revoke truncate, trigger, references on table public.insurance_policies from anon, authenticated;
grant select, insert, update, delete on table public.insurance_policies to authenticated;

create table if not exists public.insurance_claims (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  policy_id uuid not null references public.insurance_policies (id) on delete cascade,
  claim_title text not null check (char_length(trim(claim_title)) between 1 and 140),
  hospital_or_provider text not null default '' check (char_length(hospital_or_provider) <= 140),
  submitted_date date not null,
  amount_inr numeric(12,2) check (amount_inr is null or amount_inr >= 0),
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'in_review', 'approved', 'partially_approved', 'rejected')),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_insurance_claims_patient
  on public.insurance_claims (patient_user_id, submitted_date desc);

-- Integrity trigger: prevent attaching a claim to another user's insurance policy
create or replace function public.enforce_insurance_claim_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.insurance_policies ip
    where ip.id = new.policy_id
      and ip.patient_user_id = new.patient_user_id
  ) then
    raise exception 'Selected insurance policy does not belong to your account.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists check_insurance_claim_owner on public.insurance_claims;
create trigger check_insurance_claim_owner
  before insert or update on public.insurance_claims
  for each row execute function public.enforce_insurance_claim_owner();

alter table public.insurance_claims enable row level security;

drop policy if exists "insurance_claims_select_own" on public.insurance_claims;
create policy "insurance_claims_select_own"
  on public.insurance_claims for select
  using (auth.uid() = patient_user_id);

drop policy if exists "insurance_claims_insert_own" on public.insurance_claims;
create policy "insurance_claims_insert_own"
  on public.insurance_claims for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "insurance_claims_update_own" on public.insurance_claims;
create policy "insurance_claims_update_own"
  on public.insurance_claims for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "insurance_claims_delete_own" on public.insurance_claims;
create policy "insurance_claims_delete_own"
  on public.insurance_claims for delete
  using (auth.uid() = patient_user_id);

revoke all on table public.insurance_claims from public, anon, authenticated;
revoke truncate, trigger, references on table public.insurance_claims from anon, authenticated;
grant select, insert, update, delete on table public.insurance_claims to authenticated;

-- =====================================================================
-- 5. Family alerts table (gated by family_members.share_alerts = true)
-- =====================================================================
create table if not exists public.family_alerts (
  id uuid primary key default gen_random_uuid(),
  patient_user_id uuid not null references public.profiles (id) on delete cascade,
  alert_type text not null
    check (alert_type in ('missed_dose', 'low_stock', 'refill_due', 'custom')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  detail text not null default '' check (char_length(detail) <= 500),
  is_resolved boolean not null default false,
  triggered_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_family_alerts_patient_time
  on public.family_alerts (patient_user_id, triggered_at desc);

alter table public.family_alerts enable row level security;

drop policy if exists "family_alerts_select_own_or_shared" on public.family_alerts;
create policy "family_alerts_select_own_or_shared"
  on public.family_alerts for select
  using (
    auth.uid() = patient_user_id
    or exists (
      select 1
      from public.family_members fm
      where fm.patient_user_id = family_alerts.patient_user_id
        and fm.caregiver_user_id = auth.uid()
        and fm.share_alerts = true
    )
  );

drop policy if exists "family_alerts_insert_own" on public.family_alerts;
create policy "family_alerts_insert_own"
  on public.family_alerts for insert
  with check (auth.uid() = patient_user_id);

drop policy if exists "family_alerts_update_own" on public.family_alerts;
create policy "family_alerts_update_own"
  on public.family_alerts for update
  using (auth.uid() = patient_user_id)
  with check (auth.uid() = patient_user_id);

drop policy if exists "family_alerts_delete_own" on public.family_alerts;
create policy "family_alerts_delete_own"
  on public.family_alerts for delete
  using (auth.uid() = patient_user_id);

revoke all on table public.family_alerts from public, anon, authenticated;
revoke truncate, trigger, references on table public.family_alerts from anon, authenticated;
grant select, insert, update, delete on table public.family_alerts to authenticated;

-- =====================================================================
-- 6. Child routine stickers (parent-owned gentle routine stickers;
--    never allows a child to edit medicines)
-- =====================================================================
create table if not exists public.child_routine_stickers (
  id uuid primary key default gen_random_uuid(),
  parent_user_id uuid not null references public.profiles (id) on delete cascade,
  child_profile_id uuid not null references public.child_profiles (id) on delete cascade,
  date_key date not null,
  routine_slot text not null check (routine_slot in ('morning', 'afternoon', 'evening', 'night')),
  sticker_id text not null check (sticker_id in ('sun', 'star', 'leaf', 'rainbow', 'cloud', 'smile')),
  created_at timestamptz not null default now(),
  unique (parent_user_id, child_profile_id, date_key, routine_slot)
);

create index if not exists idx_child_routine_stickers_parent
  on public.child_routine_stickers (parent_user_id, date_key desc);

create or replace function public.enforce_child_sticker_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.child_profiles cp
    where cp.id = new.child_profile_id
      and cp.parent_user_id = new.parent_user_id
  ) then
    raise exception 'Selected child profile does not belong to your account.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_child_sticker_owner on public.child_routine_stickers;
create trigger check_child_sticker_owner
  before insert or update on public.child_routine_stickers
  for each row execute function public.enforce_child_sticker_owner();

alter table public.child_routine_stickers enable row level security;

drop policy if exists "child_routine_stickers_select_own" on public.child_routine_stickers;
create policy "child_routine_stickers_select_own"
  on public.child_routine_stickers for select
  using (auth.uid() = parent_user_id);

drop policy if exists "child_routine_stickers_insert_own" on public.child_routine_stickers;
create policy "child_routine_stickers_insert_own"
  on public.child_routine_stickers for insert
  with check (auth.uid() = parent_user_id);

drop policy if exists "child_routine_stickers_update_own" on public.child_routine_stickers;
create policy "child_routine_stickers_update_own"
  on public.child_routine_stickers for update
  using (auth.uid() = parent_user_id)
  with check (auth.uid() = parent_user_id);

drop policy if exists "child_routine_stickers_delete_own" on public.child_routine_stickers;
create policy "child_routine_stickers_delete_own"
  on public.child_routine_stickers for delete
  using (auth.uid() = parent_user_id);

revoke all on table public.child_routine_stickers from public, anon, authenticated;
revoke truncate, trigger, references on table public.child_routine_stickers from anon, authenticated;
grant select, insert, update, delete on table public.child_routine_stickers to authenticated;

-- =====================================================================
-- 7. Update export_my_data() and delete_my_data(p_confirmation)
--    Include EVERY new table from Phase 8 while preserving all prior tables
--    and 010 blank-profile reset behavior.
-- =====================================================================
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
    'vitals_logs', coalesce((
      select jsonb_agg(to_jsonb(vl) order by vl.recorded_at desc)
      from public.vitals_logs vl
      where vl.patient_user_id = v_uid
    ), '[]'::jsonb),
    'medicine_inventory', coalesce((
      select jsonb_agg(to_jsonb(mi) order by mi.medicine_name asc)
      from public.medicine_inventory mi
      where mi.patient_user_id = v_uid
    ), '[]'::jsonb),
    'insurance_policies', coalesce((
      select jsonb_agg(to_jsonb(ip) order by ip.created_at desc)
      from public.insurance_policies ip
      where ip.patient_user_id = v_uid
    ), '[]'::jsonb),
    'insurance_claims', coalesce((
      select jsonb_agg(to_jsonb(ic) order by ic.submitted_date desc)
      from public.insurance_claims ic
      where ic.patient_user_id = v_uid
    ), '[]'::jsonb),
    'family_alerts', coalesce((
      select jsonb_agg(to_jsonb(fa) order by fa.triggered_at desc)
      from public.family_alerts fa
      where fa.patient_user_id = v_uid
    ), '[]'::jsonb),
    'child_profiles', coalesce((
      select jsonb_agg(to_jsonb(cp) order by cp.created_at asc)
      from public.child_profiles cp
      where cp.parent_user_id = v_uid
    ), '[]'::jsonb),
    'child_routine_stickers', coalesce((
      select jsonb_agg(to_jsonb(crs) order by crs.date_key desc)
      from public.child_routine_stickers crs
      where crs.parent_user_id = v_uid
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
    'doctor_availability', coalesce((
      select jsonb_agg(to_jsonb(da) order by da.day_of_week asc)
      from public.doctor_availability da
      where da.doctor_user_id = v_uid
    ), '[]'::jsonb),
    'appointments', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.slot_start desc)
      from public.appointments a
      where a.patient_user_id = v_uid or a.doctor_user_id = v_uid
    ), '[]'::jsonb),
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

create or replace function public.delete_my_data(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_child_stickers integer := 0;
  v_family_alerts integer := 0;
  v_insurance_claims integer := 0;
  v_insurance_policies integer := 0;
  v_inventory integer := 0;
  v_vitals integer := 0;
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

  delete from public.child_routine_stickers where parent_user_id = v_uid;
  get diagnostics v_child_stickers = row_count;

  delete from public.family_alerts where patient_user_id = v_uid;
  get diagnostics v_family_alerts = row_count;

  delete from public.insurance_claims where patient_user_id = v_uid;
  get diagnostics v_insurance_claims = row_count;

  delete from public.insurance_policies where patient_user_id = v_uid;
  get diagnostics v_insurance_policies = row_count;

  delete from public.medicine_inventory where patient_user_id = v_uid;
  get diagnostics v_inventory = row_count;

  delete from public.vitals_logs where patient_user_id = v_uid;
  get diagnostics v_vitals = row_count;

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

  -- Preserve 010 behavior: reset health profile row and keep blank profile row so login stays usable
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

  update public.doctor_profiles
  set reviewed_by = null
  where reviewed_by = v_uid;

  update public.profiles set full_name = '' where id = v_uid;

  return jsonb_build_object(
    'deleted', true,
    'deleted_at', now(),
    'auth_login_deleted', false,
    'profile_kept_blank', true,
    'counts', jsonb_build_object(
      'child_routine_stickers', v_child_stickers,
      'family_alerts', v_family_alerts,
      'insurance_claims', v_insurance_claims,
      'insurance_policies', v_insurance_policies,
      'medicine_inventory', v_inventory,
      'vitals_logs', v_vitals,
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
