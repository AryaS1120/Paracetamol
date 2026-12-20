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
