from __future__ import annotations

from pathlib import Path
import re

REPO_ROOT = Path(__file__).resolve().parents[2]
MIGRATION_009 = REPO_ROOT / "supabase" / "migrations" / "009_appointments.sql"


def _sql() -> str:
    assert MIGRATION_009.exists(), f"Missing migration file: {MIGRATION_009}"
    return MIGRATION_009.read_text(encoding="utf-8")


def _extract_function_body(sql: str, fn_name: str) -> str:
    pattern = re.compile(
        rf"create\s+or\s+replace\s+function\s+public\.{re.escape(fn_name)}\b.*?^\$\$;",
        re.IGNORECASE | re.DOTALL | re.MULTILINE,
    )
    match = pattern.search(sql)
    assert match is not None, f"Function public.{fn_name} not found in 009_appointments.sql"
    return match.group(0)


def test_009_enables_rls_uses_minimal_grants_and_blocks_anon_on_appointments():
    sql = _sql()
    sql_no_comments = re.sub(r"--[^\n]*", "", sql)
    lower = sql_no_comments.lower()

    # Never use GRANT ALL in SQL statements
    assert not re.search(r"\bgrant\s+all\b", lower)

    # RLS enabled on both new tables
    assert "alter table public.doctor_availability enable row level security;" in lower
    assert "alter table public.appointments enable row level security;" in lower

    # TRUNCATE, TRIGGER, REFERENCES revoked on both new tables
    assert (
        "revoke truncate, trigger, references on table public.doctor_availability from anon, authenticated;"
        in lower
    )
    assert (
        "revoke truncate, trigger, references on table public.appointments from anon, authenticated;"
        in lower
    )

    # anon has ZERO grants on appointments or booking/response RPCs
    assert "grant select on table public.appointments to authenticated;" in lower
    assert not re.search(r"grant\s+[^;]*on\s+table\s+public\.appointments\s+to\s+[^;]*anon", lower)
    assert not re.search(
        r"grant\s+[^;]*on\s+table\s+public\.doctor_availability\s+to\s+[^;]*anon",
        lower,
    )
    for fn in (
        "book_appointment",
        "respond_to_appointment",
        "accept_suggested_appointment_time",
        "cancel_my_appointment",
        "get_doctor_booked_slots",
        "set_my_doctor_gender",
    ):
        assert re.search(
            rf"revoke\s+execute\s+on\s+function\s+public\.{fn}\([^)]*\)\s+from\s+public,\s*anon;",
            lower,
        ), f"public.{fn} must revoke execute from public, anon"
        assert re.search(
            rf"grant\s+execute\s+on\s+function\s+public\.{fn}\([^)]*\)\s+to\s+authenticated;",
            lower,
        ), f"public.{fn} must grant execute only to authenticated"


def test_no_double_booking_enforced_by_database_constraints():
    sql = _sql()
    lower = sql.lower()

    assert "create extension if not exists btree_gist;" in lower
    # Exact slot uniqueness + GiST overlapping range exclusion constraint
    assert "create unique index if not exists appointments_no_double_booking_exact_idx" in lower
    assert "add constraint appointments_no_overlapping_active_slots" in lower
    assert "exclude using gist" in lower
    assert "tstzrange(slot_start, slot_end, '[)') with &&" in lower
    assert "where (status in ('pending', 'accepted', 'reschedule_suggested'))" in lower

    # Both booking & reschedule acceptance handle constraint violations cleanly
    book_fn = _extract_function_body(sql, "book_appointment").lower()
    assert "when unique_violation or exclusion_violation then" in book_fn

    accept_fn = _extract_function_body(sql, "accept_suggested_appointment_time").lower()
    assert "when unique_violation or exclusion_violation then" in accept_fn


def test_one_patient_cannot_read_or_modify_another_patients_appointments():
    sql = _sql()
    lower = sql.lower()

    # Strict SELECT policy: only own patient row or own doctor row
    select_policy = re.search(
        r'create\s+policy\s+"appointments_select_own"\s+on\s+public\.appointments\s+for\s+select\s+using\s*\(([^;]+)\);',
        lower,
    )
    assert select_policy is not None
    expr = select_policy.group(1).strip()
    assert expr == "auth.uid() = patient_user_id or auth.uid() = doctor_user_id"

    # Privacy-preserving booked-slot lookup returns ONLY (slot_start, slot_end) — no patient data
    slots_fn = _extract_function_body(sql, "get_doctor_booked_slots")
    returns_match = re.search(
        r"returns\s+table\s*\((.*?)\)", slots_fn, re.IGNORECASE | re.DOTALL
    )
    assert returns_match is not None
    ret_cols = returns_match.group(1).lower()
    assert "slot_start" in ret_cols and "slot_end" in ret_cols
    assert "patient_user_id" not in ret_cols
    assert "patient_note" not in ret_cols
    assert "jitsi_meeting_url" not in ret_cols

    # Patient mutation RPCs scope strictly to auth.uid()
    cancel_fn = _extract_function_body(sql, "cancel_my_appointment").lower()
    assert "and patient_user_id = v_uid" in cancel_fn

    accept_fn = _extract_function_body(sql, "accept_suggested_appointment_time").lower()
    assert "and a.patient_user_id = v_uid" in accept_fn
    assert "and patient_user_id = v_uid" in accept_fn

    # Doctor response RPC scopes strictly to doctor_user_id = auth.uid()
    respond_fn = _extract_function_body(sql, "respond_to_appointment").lower()
    assert "and a.doctor_user_id = v_uid" in respond_fn
    assert "and doctor_user_id = v_uid" in respond_fn


def test_demo_doctors_cannot_receive_bookings():
    sql = _sql()
    trigger_fn = _extract_function_body(sql, "enforce_appointment_rules").lower()
    book_fn = _extract_function_body(sql, "book_appointment").lower()

    assert "if v_doc_is_demo = true then" in trigger_fn
    assert "demo doctors cannot receive bookings" in trigger_fn

    assert "if v_doc.is_demo = true then" in book_fn
    assert "demo doctors cannot receive bookings" in book_fn


def test_search_bookable_doctors_hides_private_columns_and_uses_coarse_distance_bands():
    sql = _sql()
    search_fn = _extract_function_body(sql, "search_bookable_doctors")
    returns_match = re.search(
        r"returns\s+table\s*\((.*?)\)", search_fn, re.IGNORECASE | re.DOTALL
    )
    assert returns_match is not None
    ret_cols = returns_match.group(1).lower()

    # Must NEVER expose private columns or exact coordinates
    for forbidden in ("registration_number", "clinic_address", "latitude", "longitude"):
        assert forbidden not in ret_cols

    # Must support all required Phase 5 filters & coarse bands
    lower_fn = search_fn.lower()
    for required_param in (
        "p_speciality",
        "p_city",
        "p_language",
        "p_gender",
        "p_online_only",
        "p_same_day_only",
    ):
        assert required_param in lower_fn

    assert "when c.raw_km <= 2 then 2.0" in lower_fn
    assert "when c.raw_km <= 5 then 5.0" in lower_fn
    assert "when c.raw_km <= 10 then 10.0" in lower_fn


def test_009_includes_appointments_in_export_and_delete_my_data():
    sql = _sql()
    export_fn = _extract_function_body(sql, "export_my_data").lower()
    delete_fn = _extract_function_body(sql, "delete_my_data").lower()

    assert "'appointments'" in export_fn
    assert "'doctor_availability'" in export_fn
    assert "delete from public.appointments" in delete_fn
    assert "delete from public.doctor_availability" in delete_fn


MIGRATION_010 = REPO_ROOT / "docs" / "010_booking_and_delete_fixes.sql"
MIGRATION_011 = REPO_ROOT / "supabase" / "migrations" / "011_doctor_signup_no_defaults.sql"


def test_010_revokes_search_bookable_doctors_from_anon_and_enforces_booking_limits():
    assert MIGRATION_010.exists(), f"Missing 010 file: {MIGRATION_010}"
    sql = MIGRATION_010.read_text(encoding="utf-8")
    lower = sql.lower()

    assert "revoke execute on function public.search_bookable_doctors(" in lower
    assert ") from anon;" in lower

    book_fn = _extract_function_body(sql, "book_appointment").lower()
    # 60-day horizon
    assert "interval '60 days'" in book_fn
    # India time (Asia/Kolkata) weekly hours + slot length + slot alignment
    assert "at time zone 'asia/kolkata'" in book_fn
    assert "v_ist_start::date <> v_ist_end::date" in book_fn
    assert "v_ist_start::time < v_avail.start_time or v_ist_end::time > v_avail.end_time" in book_fn
    assert "v_avail.slot_length_minutes * 60" in book_fn
    assert "mod(" in book_fn
    # 5 upcoming appointments limit
    assert "if v_active >= 5 then" in book_fn

    # delete_my_data keeps blank profile row
    del_fn = _extract_function_body(sql, "delete_my_data").lower()
    assert "update public.profiles set full_name = '' where id = v_uid;" in del_fn
    assert "'profile_kept_blank', true" in del_fn


def test_011_handle_new_user_requires_doctor_city_and_speciality_without_defaults():
    assert MIGRATION_011.exists(), f"Missing 011 migration: {MIGRATION_011}"
    sql = MIGRATION_011.read_text(encoding="utf-8")
    fn = _extract_function_body(sql, "handle_new_user")
    lower = fn.lower()

    # Must NOT invent defaults for doctor fields
    assert "'general physician'" not in lower
    assert "'pune'" not in lower
    assert "'pending'" not in lower or "'pending',\n      false" in lower
    assert "coalesce(nullif(trim(new.raw_user_meta_data ->> 'speciality'), ''), 'general physician')" not in lower
    assert "coalesce(nullif(trim(new.raw_user_meta_data ->> 'city'), ''), 'pune')" not in lower

    # Must explicitly raise when required doctor fields are missing
    assert "raise exception 'doctor speciality is required.'" in lower
    assert "raise exception 'doctor city is required.'" in lower
    assert "raise exception 'doctor registration number is required.'" in lower


MIGRATION_012 = REPO_ROOT / "supabase" / "migrations" / "012_booking_hardening.sql"


def _sql_012() -> str:
    assert MIGRATION_012.exists(), f"Missing 012 migration: {MIGRATION_012}"
    return MIGRATION_012.read_text(encoding="utf-8")


def test_012_auto_cancels_pending_older_than_48h_inside_book_and_volatile_booked_slots():
    sql = _sql_012()
    sql_no_comments = re.sub(r"--[^\n]*", "", sql)
    lower = sql_no_comments.lower()

    # Never GRANT ALL and no pg_cron usage
    assert not re.search(r"\bgrant\s+all\b", lower)
    assert "cron.schedule" not in lower

    # book_appointment runs 48h stale pending cleanup before checking limit or inserting
    book_fn = _extract_function_body(sql, "book_appointment").lower()
    cleanup_pos = book_fn.find("interval '48 hours'")
    limit_pos = book_fn.find("if v_active >= 5 then")
    insert_pos = book_fn.find("insert into public.appointments")
    assert cleanup_pos > 0
    assert cleanup_pos < limit_pos < insert_pos
    assert "where a.status = 'pending'" in book_fn

    # get_doctor_booked_slots is VOLATILE (not STABLE), cleans 48h stale pending rows,
    # and returns ONLY (slot_start, slot_end) with zero patient fields
    slots_fn = _extract_function_body(sql, "get_doctor_booked_slots")
    slots_lower = slots_fn.lower()
    assert re.search(r"\bvolatile\b", slots_lower)
    assert not re.search(r"\bstable\b", slots_lower)
    assert "interval '48 hours'" in slots_lower
    assert "status = 'cancelled'" in slots_lower

    returns_match = re.search(
        r"returns\s+table\s*\((.*?)\)", slots_fn, re.IGNORECASE | re.DOTALL
    )
    assert returns_match is not None
    ret_cols = returns_match.group(1).lower()
    assert "slot_start" in ret_cols and "slot_end" in ret_cols
    assert "patient_user_id" not in ret_cols

    assert re.search(
        r"revoke\s+execute\s+on\s+function\s+public\.get_doctor_booked_slots\([^)]*\)\s+from\s+public,\s*anon;",
        lower,
    )
    assert re.search(
        r"grant\s+execute\s+on\s+function\s+public\.get_doctor_booked_slots\([^)]*\)\s+to\s+authenticated;",
        lower,
    )


def test_012_doctor_cancel_accepted_appointment_with_required_note():
    sql = _sql_012()
    lower = re.sub(r"--[^\n]*", "", sql).lower()
    fn = _extract_function_body(sql, "doctor_cancel_appointment").lower()

    assert "security definer" in fn
    assert "if v_reason = '' then" in fn
    assert "and a.doctor_user_id = v_uid" in fn
    assert "if v_existing.status <> 'accepted' then" in fn
    assert "status = 'cancelled'" in fn
    assert "doctor_note = v_reason" in fn

    assert re.search(
        r"revoke\s+execute\s+on\s+function\s+public\.doctor_cancel_appointment\(uuid,\s*text\)\s+from\s+public,\s*anon;",
        lower,
    )
    assert re.search(
        r"grant\s+execute\s+on\s+function\s+public\.doctor_cancel_appointment\(uuid,\s*text\)\s+to\s+authenticated;",
        lower,
    )


def test_012_trigger_relaxes_for_cancel_only_so_rejected_doctor_appointments_can_be_cancelled():
    sql = _sql_012()
    trigger_fn = _extract_function_body(sql, "enforce_appointment_rules").lower()

    # Cancel shortcut appears BEFORE the approved-doctor check
    cancel_pos = trigger_fn.find("and new.status = 'cancelled'")
    approved_check_pos = trigger_fn.find("if v_doc_status <> 'approved' then")
    assert cancel_pos > 0 and approved_check_pos > 0
    assert cancel_pos < approved_check_pos

    # Shortcut ONLY applies to open statuses transitioning to cancelled without altering slot/visit_type
    assert "old.status in ('pending', 'accepted', 'reschedule_suggested')" in trigger_fn
    assert "and new.slot_start = old.slot_start" in trigger_fn
    assert "and new.slot_end = old.slot_end" in trigger_fn
    assert "and new.visit_type = old.visit_type" in trigger_fn

    # Non-cancel writes still reject demo and non-approved doctors
    assert "if v_doc_is_demo = true then" in trigger_fn
    assert "if v_doc_status <> 'approved' then" in trigger_fn


def test_012_multiple_availability_windows_per_day_no_overlap_and_booking_accepts_any_window():
    sql = _sql_012()
    lower = re.sub(r"--[^\n]*", "", sql).lower()

    # Drops old 1-window-per-day constraint and adds GiST no-overlap exclusion constraint
    assert "drop constraint if exists doctor_availability_unique_day;" in lower
    assert "add constraint doctor_availability_no_overlapping_windows" in lower
    assert "exclude using gist" in lower
    assert "int4range(public.time_to_seconds(start_time), public.time_to_seconds(end_time), '[)') with &&" in lower
    assert "where (is_active = true)" in lower

    # Atomic save RPC is security definer, authenticated-only, and handles exclusion_violation
    save_fn = _extract_function_body(sql, "save_my_doctor_availability").lower()
    assert "security definer" in save_fn
    assert "when exclusion_violation then" in save_fn
    assert re.search(
        r"revoke\s+execute\s+on\s+function\s+public\.save_my_doctor_availability\(jsonb\)\s+from\s+public,\s*anon;",
        lower,
    )
    assert re.search(
        r"grant\s+execute\s+on\s+function\s+public\.save_my_doctor_availability\(jsonb\)\s+to\s+authenticated;",
        lower,
    )

    # book_appointment matches any active window containing the requested slot on that IST weekday
    book_fn = _extract_function_body(sql, "book_appointment").lower()
    assert "and v_ist_start::time >= da.start_time" in book_fn
    assert "and v_ist_end::time <= da.end_time" in book_fn


def test_012_revisions_btree_gist_slot_bounds_advisory_lock_and_appointments_grant_comment():
    sql = _sql_012()
    lower = sql.lower()

    # (1) btree_gist enabled at the top of 012
    assert "create extension if not exists btree_gist;" in lower
    assert lower.index("create extension if not exists btree_gist;") < lower.index(
        "exclude using gist"
    )

    # (2) save_my_doctor_availability and doctor_availability CHECK constraints enforce
    #     slot_length_minutes in 10..120 and window length >= one slot
    assert "add constraint doctor_availability_slot_length_range" in lower
    assert "check (slot_length_minutes between 10 and 120)" in lower
    assert "add constraint doctor_availability_window_min_one_slot" in lower
    assert (
        "public.time_to_seconds(end_time) - public.time_to_seconds(start_time)" in lower
        and ">= slot_length_minutes * 60" in lower
    )

    save_fn = _extract_function_body(sql, "save_my_doctor_availability").lower()
    assert "v_len < 10 or v_len > 120" in save_fn
    assert "public.time_to_seconds(v_end) - public.time_to_seconds(v_start) < v_len * 60" in save_fn

    # (3) book_appointment acquires per-patient advisory xact lock BEFORE counting the 5-booking cap
    book_fn = _extract_function_body(sql, "book_appointment").lower()
    lock_pos = book_fn.find("perform pg_advisory_xact_lock(hashtext(v_uid::text));")
    count_pos = book_fn.find("select count(*) into v_active")
    assert lock_pos > 0 and count_pos > 0
    assert lock_pos < count_pos

    # (4) Top-of-file security comment about SELECT-only grant on appointments
    assert (
        "authenticated has select only on appointments; all writes go through security-definer functions. do not grant insert or update."
        in lower
    )


def test_013_demo_doctors_inserts_6_fictional_unbookable_unloginable_rows_without_widening_grants():
    mig_013 = REPO_ROOT / "supabase" / "migrations" / "013_demo_doctors.sql"
    assert mig_013.exists(), "013_demo_doctors.sql must exist"
    sql = mig_013.read_text(encoding="utf-8")
    sql_no_comments = re.sub(r"--[^\n]*", "", sql)
    lower = sql_no_comments.lower()

    # 1. Six fictional approved demo doctors with obviously fake registration numbers,
    #    6 distinct specialities, Pune/Mumbai/Nashik, English/Hindi/Marathi, empty clinic_address, no phones
    reg_numbers = re.findall(r"'DEMO-FAKE-000[1-6]'", sql)
    assert len(set(reg_numbers)) == 6
    for spec in (
        "'General Physician'",
        "'Cardiologist'",
        "'Pediatrician'",
        "'Dermatologist'",
        "'Gynecologist'",
        "'Psychiatrist'",
    ):
        assert spec in sql
    for city in ("'Pune'", "'Mumbai'", "'Nashik'"):
        assert city in sql
    for lang in ("'English'", "'Hindi'", "'Marathi'"):
        assert lang in sql

    # No real phone numbers (10-digit Indian mobile pattern) and no real street addresses
    assert not re.search(r"\b[6-9]\d{9}\b", sql_no_comments)
    assert "shivajinagar" not in lower
    assert "college road" not in lower
    assert "bandra" not in lower

    # 2. Cannot sign in (no auth.users or public.profiles inserts) and cannot receive bookings
    assert "insert into auth.users" not in lower
    assert "insert into public.profiles" not in lower
    assert "delete from public.doctor_availability" in lower

    # 3. Does not widen any grant: no GRANT ALL, no anon table grants, private columns never granted
    assert not re.search(r"\bgrant\s+all\b", lower)
    assert "revoke all on table public.doctor_profiles from public, anon, authenticated;" in lower
    assert "revoke truncate, trigger, references on table public.doctor_profiles from anon, authenticated;" in lower
    assert "alter table public.doctor_profiles enable row level security;" in lower
    assert not re.search(
        r"grant\s+[^;]*on\s+table\s+public\.doctor_profiles\s+to\s+[^;]*anon", lower
    )

    select_grant = re.search(
        r"grant\s+select\s*\(([^)]+)\)\s+on\s+table\s+public\.doctor_profiles\s+to\s+authenticated;",
        lower,
    )
    assert select_grant is not None
    granted_cols = {c.strip() for c in select_grant.group(1).split(",")}
    assert "is_demo" in granted_cols
    assert "gender" in granted_cols
    for private_col in ("registration_number", "clinic_address", "latitude", "longitude"):
        assert private_col not in granted_cols

    # 4. search_approved_doctors returns is_demo and hides private columns
    search_fn = _extract_function_body(sql, "search_approved_doctors")
    returns_match = re.search(r"returns\s+table\s*\((.*?)\)", search_fn, re.IGNORECASE | re.DOTALL)
    assert returns_match is not None
    ret_cols = returns_match.group(1).lower()
    assert "is_demo" in ret_cols
    for private_col in ("registration_number", "clinic_address", "latitude", "longitude"):
        assert private_col not in ret_cols


def test_016_remove_demo_doctors_deletes_demo_rows_blocks_future_inserts_and_keeps_minimal_grants():
    mig_016 = REPO_ROOT / "supabase" / "migrations" / "016_remove_demo_doctors.sql"
    assert mig_016.exists(), "016_remove_demo_doctors.sql must exist"
    sql = mig_016.read_text(encoding="utf-8")
    low = sql.lower()

    assert "delete from public.doctor_profiles" in low
    assert "where is_demo = true" in low
    assert "if new.is_demo = true then" in low
    assert "raise exception" in low
    assert "before insert or update on public.doctor_profiles" in low
    assert "and dp.is_demo = false" in low
    assert "grant all" not in low
    assert "enable row level security" in low
    assert "registration_number" not in low.split("grant select (")[1].split(")")[0]
