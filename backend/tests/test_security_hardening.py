import json
from pathlib import Path

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.logging_config import redact_sensitive_text
from app.main import app


REPO_ROOT = Path(__file__).resolve().parents[2]
VERCEL_JSON_PATH = REPO_ROOT / "frontend" / "vercel.json"


def test_vercel_security_headers_are_strict_and_complete():
    assert VERCEL_JSON_PATH.exists(), "frontend/vercel.json must exist"
    config = json.loads(VERCEL_JSON_PATH.read_text(encoding="utf-8"))

    header_rules = config.get("headers", [])
    assert header_rules, "vercel.json must define headers"
    all_headers = {
        item["key"].lower(): item["value"]
        for rule in header_rules
        for item in rule.get("headers", [])
    }

    assert all_headers.get("x-frame-options") == "DENY"
    assert all_headers.get("x-content-type-options") == "nosniff"
    assert all_headers.get("referrer-policy") in {
        "strict-origin-when-cross-origin",
        "same-origin",
        "no-referrer",
    }

    permissions = all_headers.get("permissions-policy", "")
    assert "camera=(self)" in permissions
    assert "microphone=(self)" in permissions
    assert "geolocation=(self)" in permissions

    csp = all_headers.get("content-security-policy", "")
    assert "default-src 'self'" in csp
    assert "script-src 'self'" in csp
    assert "'unsafe-eval'" not in csp
    assert "https://*.supabase.co" in csp
    assert "https://tile.openstreetmap.org" in csp
    assert "font-src 'self'" in csp
    assert "frame-ancestors 'none'" in csp
    assert "object-src 'none'" in csp
    # Must never open wildcard internet access in default-src or script-src
    assert "script-src *" not in csp
    assert "default-src *" not in csp


def test_fastapi_debug_mode_is_disabled():
    assert app.debug is False


def test_404_error_has_no_stack_trace_or_internals():
    client = TestClient(app, raise_server_exceptions=False)
    res = client.get("/does-not-exist-hardening3")
    assert res.status_code == 404
    body = res.json()
    text = json.dumps(body)
    assert "Traceback" not in text
    assert ".py" not in text
    assert isinstance(body.get("detail"), str) and len(body["detail"]) < 80


def test_422_validation_error_never_echoes_raw_input_or_internals():
    client = TestClient(app, raise_server_exceptions=False)
    secret_canary = "MY_PRIVATE_HEALTH_NOTE_999"
    res = client.post(
        "/check",
        json={"medicines": secret_canary, "allergies": []},
    )
    assert res.status_code == 422
    text = res.text
    assert secret_canary not in text
    assert "Traceback" not in text
    assert "pydantic" not in text.lower()
    body = res.json()
    assert isinstance(body.get("detail"), list)
    assert all(item.get("msg") == "Invalid value" for item in body["detail"])


def test_500_unhandled_exception_returns_plain_error_only(monkeypatch):
    def boom(*_args, **_kwargs):
        raise RuntimeError("psycopg2 FATAL: secret_db_password_123 at /app/internal.py line 42")

    monkeypatch.setattr("app.main.engine.check", boom)
    client = TestClient(app, raise_server_exceptions=False)
    res = client.post("/check", json={"medicines": ["Crocin"], "allergies": []})

    assert res.status_code == 500
    body = res.json()
    text = res.text
    assert body == {"detail": "An internal error occurred. Please try again later."}
    assert "Traceback" not in text
    assert "secret_db_password_123" not in text
    assert "psycopg2" not in text
    assert "internal.py" not in text


def test_500_http_exception_strips_internal_detail(monkeypatch):
    def boom(*_args, **_kwargs):
        raise HTTPException(
            status_code=500,
            detail="Traceback (most recent call last): File /srv/secret.py",
        )

    monkeypatch.setattr("app.main.engine.check", boom)
    client = TestClient(app, raise_server_exceptions=False)
    res = client.post("/check", json={"medicines": ["Crocin"], "allergies": []})

    assert res.status_code == 500
    assert res.json() == {
        "detail": "An internal error occurred. Please try again later."
    }
    assert "Traceback" not in res.text
    assert "secret.py" not in res.text


def test_4xx_http_exception_with_traceback_detail_is_stripped(monkeypatch):
    def boom(*_args, **_kwargs):
        raise HTTPException(
            status_code=400,
            detail='Traceback (most recent call last):\n  File "/srv/secret.py", line 9',
        )

    monkeypatch.setattr("app.main.engine.check", boom)
    client = TestClient(app, raise_server_exceptions=False)
    res = client.post("/check", json={"medicines": ["Crocin"], "allergies": []})

    assert res.status_code == 400
    assert res.json() == {
        "detail": "The request could not be completed. Please try again."
    }
    assert "Traceback" not in res.text
    assert "secret.py" not in res.text


def test_logging_sanitizer_redacts_google_aq_and_ai_keys():
    fake_aq = "AQ.Ab8RN6FAKEKEYTOKEN1234567890ABCDEFGHIJKLMNOPQRST"
    fake_aiza = "AIzaSyFakeKeyToken1234567890ABCDEFGH"
    fake_sb = "sb_secret_superSecretValue123456"

    cleaned = redact_sensitive_text(f"gemini={fake_aq} aiza={fake_aiza} sb={fake_sb}")
    assert fake_aq not in cleaned
    assert fake_aiza not in cleaned
    assert fake_sb not in cleaned
    assert "[REDACTED_API_KEY]" in cleaned
    assert "[REDACTED_SUPABASE_KEY]" in cleaned
