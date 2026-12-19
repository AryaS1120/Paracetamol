from __future__ import annotations

from pathlib import Path
import re

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
MIGRATION_008 = REPO_ROOT / "supabase" / "migrations" / "008_privacy_and_data_control.sql"
CONSENT_SCREEN = REPO_ROOT / "frontend" / "src" / "components" / "auth" / "FirstSignInConsentScreen.tsx"


def _read_sql() -> str:
    return MIGRATION_008.read_text(encoding="utf-8")


def test_008_has_no_grant_all_and_enables_rls_on_user_consents():
    raw = _read_sql().lower()
    sql_without_comments = "\n".join(
        line for line in raw.splitlines() if not line.strip().startswith("--")
    )
    assert "grant all" not in sql_without_comments
    assert "alter table public.user_consents enable row level security;" in sql_without_comments
    assert (
        "revoke truncate, trigger, references on table public.user_consents from anon, authenticated;"
        in sql_without_comments
    )
    assert "revoke all on table public.user_consents from public, anon, authenticated;" in sql_without_comments


def test_export_my_data_takes_no_user_id_and_scopes_strictly_to_auth_uid():
    sql = _read_sql()
    # Signature has zero arguments -> impossible for one user to pass another user's ID
    assert re.search(r"create\s+or\s+replace\s+function\s+public\.export_my_data\s*\(\s*\)", sql, re.I)
    assert "v_uid uuid := auth.uid();" in sql
    assert "revoke execute on function public.export_my_data() from public, anon;" in sql.lower()
    assert "grant execute on function public.export_my_data() to authenticated;" in sql.lower()


def test_delete_my_data_requires_delete_confirmation_scopes_to_auth_uid_and_clears_all_tables():
    sql = _read_sql()
    # Signature accepts ONLY p_confirmation text — never a target user_id
    assert re.search(
        r"create\s+or\s+replace\s+function\s+public\.delete_my_data\s*\(\s*p_confirmation\s+text\s*\)",
        sql,
        re.I,
    )
    assert "<> 'DELETE'" in sql
    assert "revoke execute on function public.delete_my_data(text) from public, anon;" in sql.lower()
    assert "grant execute on function public.delete_my_data(text) to authenticated;" in sql.lower()

    expected_tables = [
        "public.doctor_view_logs",
        "public.doctor_share_requests",
        "public.family_invites",
        "public.family_members",
        "public.child_profiles",
        "public.families",
        "public.dose_logs",
        "public.medicines",
        "public.patient_profiles",
        "public.doctor_profiles",
        "public.user_consents",
        "public.profiles",
    ]
    for tbl in expected_tables:
        assert f"delete from {tbl}" in sql.lower(), f"Missing delete for {tbl}"

    # Demo doctors must never be deleted by delete_my_data
    assert "and is_demo = false" in sql.lower()


def test_doctor_access_log_scopes_to_auth_uid_and_hides_private_doctor_columns():
    sql = _read_sql()
    match = re.search(
        r"create\s+or\s+replace\s+function\s+public\.get_my_doctor_access_log\s*\(\s*\)(.*?)\$\$;",
        sql,
        re.I | re.S,
    )
    assert match is not None
    fn_body = match.group(1).lower()
    assert "where dvl.patient_user_id = auth.uid()" in fn_body
    for forbidden in ("registration_number", "clinic_address", "latitude", "longitude"):
        assert forbidden not in fn_body
    assert "revoke execute on function public.get_my_doctor_access_log() from public, anon;" in sql.lower()
    assert "grant execute on function public.get_my_doctor_access_log() to authenticated;" in sql.lower()


def test_first_sign_in_consent_screen_has_no_preticked_checkboxes():
    src = CONSENT_SCREEN.read_text(encoding="utf-8")
    assert "useState(false)" in src
    assert "setStorageChecked" in src
    assert "setAiChecked" in src
    # Verify neither consent checkbox initializes to true
    assert not re.search(r"storageChecked.*useState\(true\)", src)
    assert not re.search(r"aiChecked.*useState\(true\)", src)
