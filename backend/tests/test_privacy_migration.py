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


MIGRATION_014 = REPO_ROOT / "supabase" / "migrations" / "014_phase8_extras.sql"

PHASE8_NEW_TABLES = (
    "vitals_logs",
    "medicine_inventory",
    "insurance_policies",
    "insurance_claims",
    "family_alerts",
    "child_routine_stickers",
)


def _read_sql_014() -> str:
    assert MIGRATION_014.exists(), f"Missing Phase 8 migration: {MIGRATION_014}"
    return MIGRATION_014.read_text(encoding="utf-8")


def _extract_fn(sql: str, fn_name: str) -> str:
    pattern = re.compile(
        rf"create\s+or\s+replace\s+function\s+public\.{re.escape(fn_name)}\b.*?^\$\$;",
        re.IGNORECASE | re.DOTALL | re.MULTILINE,
    )
    match = pattern.search(sql)
    assert match is not None, f"Function public.{fn_name} not found"
    return match.group(0)


def test_014_phase8_every_new_table_has_rls_and_explicit_minimal_grants():
    sql = _read_sql_014()
    sql_no_comments = re.sub(r"--[^\n]*", "", sql)
    lower = sql_no_comments.lower()

    # Never use GRANT ALL anywhere in SQL statements
    assert not re.search(r"\bgrant\s+all\b", lower)

    for tbl in PHASE8_NEW_TABLES:
        assert f"alter table public.{tbl} enable row level security;" in lower, (
            f"RLS must be enabled on public.{tbl}"
        )
        assert f"revoke all on table public.{tbl} from public, anon, authenticated;" in lower, (
            f"Must revoke all on public.{tbl}"
        )
        assert (
            f"revoke truncate, trigger, references on table public.{tbl} from anon, authenticated;"
            in lower
        ), f"Must revoke truncate/trigger/references on public.{tbl}"
        assert (
            f"grant select, insert, update, delete on table public.{tbl} to authenticated;"
            in lower
        ), f"Must grant minimal DML only to authenticated on public.{tbl}"
        assert not re.search(
            rf"grant\s+[^;]*on\s+table\s+public\.{tbl}\s+to\s+[^;]*anon", lower
        ), f"anon must receive zero table grants on public.{tbl}"
        assert f"on public.{tbl} for select" in lower, f"Missing SELECT policy on public.{tbl}"
        assert f"on public.{tbl} for insert" in lower, f"Missing INSERT policy on public.{tbl}"
        assert f"on public.{tbl} for update" in lower, f"Missing UPDATE policy on public.{tbl}"
        assert f"on public.{tbl} for delete" in lower, f"Missing DELETE policy on public.{tbl}"


def test_014_phase8_all_new_tables_in_export_and_delete_my_data():
    sql = _read_sql_014()
    lower = re.sub(r"--[^\n]*", "", sql).lower()

    export_fn = _extract_fn(sql, "export_my_data")
    assert re.search(r"function\s+public\.export_my_data\s*\(\s*\)", export_fn, re.I)
    assert "v_uid uuid := auth.uid();" in export_fn
    assert "revoke execute on function public.export_my_data() from public, anon;" in lower
    assert "grant execute on function public.export_my_data() to authenticated;" in lower

    delete_fn = _extract_fn(sql, "delete_my_data")
    assert re.search(
        r"function\s+public\.delete_my_data\s*\(\s*p_confirmation\s+text\s*\)",
        delete_fn,
        re.I,
    )
    assert "<> 'DELETE'" in delete_fn
    assert "v_uid uuid := auth.uid();" in delete_fn
    assert "and is_demo = false" in delete_fn.lower()
    assert "'profile_kept_blank', true" in delete_fn.lower()
    assert "revoke execute on function public.delete_my_data(text) from public, anon;" in lower
    assert "grant execute on function public.delete_my_data(text) to authenticated;" in lower

    for tbl in PHASE8_NEW_TABLES:
        assert f"'{tbl}'" in export_fn.lower(), f"{tbl} missing from export_my_data()"
        assert f"from public.{tbl}" in export_fn.lower(), f"public.{tbl} not queried in export_my_data()"
        assert f"delete from public.{tbl}" in delete_fn.lower(), f"public.{tbl} missing from delete_my_data()"


def test_014_insurance_stores_only_last4_and_family_sharing_flags_follow_existing_rules():
    sql = _read_sql_014()
    lower = re.sub(r"--[^\n]*", "", sql).lower()

    # Insurance policies store strictly last 4 alphanumeric characters, never full number
    assert "policy_number_last4 text not null" in lower
    assert "check (policy_number_last4 ~ '^[a-za-z0-9]{1,4}$')" in lower
    assert "full_policy_number" not in lower

    # Insurance tables are strictly owner-only (never shared with family or doctors)
    assert "on public.insurance_policies for select\n  using (auth.uid() = patient_user_id);" in lower
    assert "on public.insurance_claims for select\n  using (auth.uid() = patient_user_id);" in lower

    # Family sharing flags for vitals and alerts default to false
    assert "add column if not exists share_vitals boolean not null default false;" in lower
    assert "add column if not exists share_alerts boolean not null default false;" in lower

    # Vitals and alerts RLS gate caregiver reads strictly on share_vitals / share_alerts
    assert "and fm.share_vitals = true" in lower
    assert "and fm.share_alerts = true" in lower

    # accept_family_invite uses p_-prefixed params, revokes public/anon, grants authenticated only
    accept_fn = _extract_fn(sql, "accept_family_invite").lower()
    for param in (
        "p_invite_code",
        "p_share_medicines",
        "p_share_doses",
        "p_share_profile",
        "p_share_records",
        "p_share_vitals",
        "p_share_alerts",
    ):
        assert param in accept_fn
    assert (
        "revoke execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean, boolean, boolean) from public, anon;"
        in lower
    )
    assert (
        "grant execute on function public.accept_family_invite(text, boolean, boolean, boolean, boolean, boolean, boolean) to authenticated;"
        in lower
    )
