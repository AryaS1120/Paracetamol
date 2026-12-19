-- Paracetamol 003: security fixes for 001 + 002.
-- Run AFTER 001 and 002, in a dev project first. Then repeat the RLS tests.

-- 1. Doctors may read patient data only after the request is ACCEPTED (not pending).
--    (profiles stays as is so a doctor can see the patient's NAME on a pending request.)
drop policy if exists "patient_profiles_select_own_or_shared" on public.patient_profiles;
create policy "patient_profiles_select_own_or_shared"
  on public.patient_profiles for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = patient_profiles.user_id
        and fm.caregiver_user_id = auth.uid()
        and (fm.share_profile = true or fm.share_records = true)
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = patient_profiles.user_id
        and r.doctor_user_id = auth.uid()
        and r.status = 'accepted'
        and r.expires_at > now()
        and r.share_profile = true
    )
  );

drop policy if exists "medicines_select_own_or_shared" on public.medicines;
create policy "medicines_select_own_or_shared"
  on public.medicines for select
  using (
    auth.uid() = patient_user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = medicines.patient_user_id
        and fm.caregiver_user_id = auth.uid()
        and fm.share_medicines = true
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = medicines.patient_user_id
        and r.doctor_user_id = auth.uid()
        and r.status = 'accepted'
        and r.expires_at > now()
        and r.share_medicines = true
    )
  );

drop policy if exists "dose_logs_select_own_or_shared" on public.dose_logs;
create policy "dose_logs_select_own_or_shared"
  on public.dose_logs for select
  using (
    auth.uid() = patient_user_id
    or exists (
      select 1 from public.family_members fm
      where fm.patient_user_id = dose_logs.patient_user_id
        and fm.caregiver_user_id = auth.uid()
        and fm.share_dose_logs = true
    )
    or exists (
      select 1 from public.doctor_share_requests r
      where r.patient_user_id = dose_logs.patient_user_id
        and r.doctor_user_id = auth.uid()
        and r.status = 'accepted'
        and r.expires_at > now()
        and r.share_dose_logs = true
    )
  );

drop policy if exists "doctor_view_logs_insert_doctor_active_share" on public.doctor_view_logs;
create policy "doctor_view_logs_insert_doctor_active_share"
  on public.doctor_view_logs for insert
  with check (
    auth.uid() = doctor_user_id
    and exists (
      select 1 from public.doctor_share_requests r
      where r.id = doctor_view_logs.request_id
        and r.doctor_user_id = auth.uid()
        and r.patient_user_id = doctor_view_logs.patient_user_id
        and r.status = 'accepted'
        and r.expires_at > now()
    )
  );

-- 2. Sharing requests: only the STATUS may change.
--    Patient may only withdraw. Doctor may only accept or decline. Closed requests stay closed.
create or replace function public.guard_doctor_request_update()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'authenticated' then
    if new.patient_user_id is distinct from old.patient_user_id
       or new.doctor_user_id is distinct from old.doctor_user_id
       or new.share_profile is distinct from old.share_profile
       or new.share_medicines is distinct from old.share_medicines
       or new.share_dose_logs is distinct from old.share_dose_logs
       or new.expires_at is distinct from old.expires_at
       or new.note is distinct from old.note
       or new.created_at is distinct from old.created_at then
      raise exception 'Only the status of a sharing request can change.';
    end if;

    if old.status in ('withdrawn', 'declined') then
      raise exception 'This request is closed.';
    end if;

    if auth.uid() = old.patient_user_id then
      if new.status <> 'withdrawn' then
        raise exception 'Patients can only withdraw a request.';
      end if;
    elsif auth.uid() = old.doctor_user_id then
      if old.expires_at <= now() then
        raise exception 'This request has expired.';
      end if;
      if new.status not in ('accepted', 'declined') then
        raise exception 'Doctors can only accept or decline a request.';
      end if;
    else
      raise exception 'Not allowed.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- 3. New requests: maximum 31 days, patient or caregiver accounts only.
drop policy if exists "doctor_requests_insert_patient_approved_doc" on public.doctor_share_requests;
create policy "doctor_requests_insert_patient_approved_doc"
  on public.doctor_share_requests for insert
  with check (
    auth.uid() = patient_user_id
    and status = 'pending'
    and expires_at > now()
    and expires_at <= now() + interval '31 days'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('patient', 'caregiver')
    )
    and exists (
      select 1 from public.doctor_profiles dp
      where dp.user_id = doctor_share_requests.doctor_user_id
        and dp.status = 'approved'
    )
  );

-- 4. An approved doctor cannot quietly change name, speciality or registration number.
create or replace function public.lock_approved_doctor_identity()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'authenticated'
     and not public.is_admin(auth.uid())
     and old.status = 'approved'
     and (new.full_name is distinct from old.full_name
          or new.speciality is distinct from old.speciality
          or new.registration_number is distinct from old.registration_number) then
    raise exception 'These details can only change after a new admin review.';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_doctor_identity on public.doctor_profiles;
create trigger lock_doctor_identity
  before update on public.doctor_profiles
  for each row execute function public.lock_approved_doctor_identity();

-- 5. Doctor directory: signed-in users only (not anonymous visitors).
drop policy if exists "doctor_profiles_select_approved_own_or_admin" on public.doctor_profiles;
create policy "doctor_profiles_select_approved_own_or_admin"
  on public.doctor_profiles for select
  to authenticated
  using (
    status = 'approved'
    or auth.uid() = user_id
    or public.is_admin(auth.uid())
  );

-- 6. Family links: nobody can re-point a link row or insert one directly.
--    Links are created only by accept_family_invite().
--    If the app breaks when creating a family, route that step through a function too.
drop policy if exists "family_members_insert_by_patient" on public.family_members;

create or replace function public.lock_family_member_links()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'authenticated'
     and (new.family_id is distinct from old.family_id
          or new.patient_user_id is distinct from old.patient_user_id
          or new.caregiver_user_id is distinct from old.caregiver_user_id) then
    raise exception 'A family link cannot be re-pointed.';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_family_links on public.family_members;
create trigger lock_family_links
  before update on public.family_members
  for each row execute function public.lock_family_member_links();

-- 7. Invite codes: random 12-character default, and only signed-in users can call the function.
--    The app must NOT send its own code; it should read the generated code back.
alter table public.family_invites
  alter column code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

revoke execute on function public.accept_family_invite(text, boolean, boolean, boolean) from public, anon;
grant execute on function public.accept_family_invite(text, boolean, boolean, boolean) to authenticated;
