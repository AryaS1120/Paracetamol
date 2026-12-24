from fastapi.testclient import TestClient

from app.main import app, engine

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_demo_case_1_warfarin_and_ibuprofen_returns_red():
    res = client.post(
        "/check",
        json={"medicines": ["Warfarin", "Ibuprofen"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    assert any(r["type"] == "interaction" and r["severity"] == "red" for r in body["reasons"])
    assert all(r["verified"] is False for r in body["reasons"])


def test_demo_case_2_crocin_and_dolo_650_duplicate_returns_yellow():
    res = client.post(
        "/check",
        json={"medicines": ["Crocin", "Dolo 650"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "yellow"
    dup_reasons = [r for r in body["reasons"] if r["type"] == "duplicate"]
    assert len(dup_reasons) == 1
    assert dup_reasons[0]["severity"] == "yellow"
    assert "paracetamol" in dup_reasons[0]["what"].lower()


def test_demo_case_3_penicillin_allergy_and_amoxicillin_returns_red():
    res = client.post(
        "/check",
        json={"medicines": ["amoxicillin"], "allergies": ["Penicillin"]},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    allergy_reasons = [r for r in body["reasons"] if r["type"] == "allergy"]
    assert len(allergy_reasons) == 1
    assert allergy_reasons[0]["severity"] == "red"
    assert "penicillin" in allergy_reasons[0]["what"].lower()


def test_demo_case_4_smudged_or_unconfirmed_prescription_returns_grey():
    res = client.post(
        "/check",
        json={
            "medicines": [{"name": "Dolo 650", "confirmed": False, "confidence": 0.42}],
            "allergies": [],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "grey"
    assert body["status"] != "green"
    assert any(r["type"] == "unconfirmed" for r in body["reasons"])


def test_demo_case_5_made_up_medicine_returns_grey_never_green():
    res = client.post(
        "/check",
        json={"medicines": ["Zorblax 500"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "grey"
    assert body["status"] != "green"
    assert any(r["type"] == "unknown" for r in body["reasons"])


def test_unknown_mixed_with_known_never_returns_green():
    res = client.post(
        "/check",
        json={"medicines": ["Calpol", "NotARealDrug"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "grey"
    assert body["status"] != "green"


def test_empty_input_never_returns_green():
    for payload in [
        {"medicines": [], "allergies": []},
        {"medicines": ["   "], "allergies": []},
    ]:
        res = client.post("/check", json=payload)
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "grey"
        assert body["status"] != "green"
        assert any(r["type"] == "empty" for r in body["reasons"])


def test_known_safe_medicines_return_green_with_exact_message():
    res = client.post(
        "/check",
        json={"medicines": ["Calpol", "amoxicillin"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    expected_count = len(engine.interactions)
    assert body["status"] == "green"
    assert (
        body["message"]
        == f"No known problem found in our checked list of {expected_count} pairs. This is not a complete check."
    )
    assert body["reasons"] == []


def test_warfarin_ibuprofen_and_unknown_returns_red_with_unchecked_note():
    res = client.post(
        "/check",
        json={"medicines": ["Warfarin", "Ibuprofen", "Zorblax 500"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    reason_types = {r["type"] for r in body["reasons"]}
    assert "interaction" in reason_types
    assert "unknown" in reason_types
    unknown_reasons = [r for r in body["reasons"] if r["type"] == "unknown"]
    assert "zorblax 500" in unknown_reasons[0]["what"].lower()


def test_cors_allows_localhost():
    res = client.options(
        "/check",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_evaluation_endpoint_runs_cases_csv_with_zero_false_greens():
    res = client.get("/evaluation")
    assert res.status_code == 200
    body = res.json()
    assert body["total_cases"] >= 10
    assert body["failed_cases"] == 0
    assert body["false_greens"] == 0
    assert body["red_precision"] == 1.0
    assert body["red_recall"] == 1.0
    assert body["unknown_grey_passed"] == body["unknown_grey_total"]
    assert len(body["cases"]) == body["total_cases"]


def test_cors_reads_allowed_origins_from_env_and_rejects_wildcard_and_unlisted():
    from fastapi import FastAPI
    from app.main import configure_cors, parse_cors_settings

    origins, regex = parse_cors_settings(
        {
            "CORS_ALLOWED_ORIGINS": "https://paracetamol.vercel.app/, *, http://localhost:5173",
        }
    )
    assert origins == ["https://paracetamol.vercel.app", "http://localhost:5173"]
    assert regex is None

    test_app = FastAPI()
    configure_cors(
        test_app,
        {"CORS_ALLOWED_ORIGINS": "https://paracetamol.vercel.app"},
    )

    @test_app.get("/health")
    def _health():
        return {"status": "ok"}

    env_client = TestClient(test_app)

    allowed = env_client.options(
        "/health",
        headers={
            "Origin": "https://paracetamol.vercel.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "https://paracetamol.vercel.app"

    blocked = env_client.options(
        "/health",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert blocked.headers.get("access-control-allow-origin") is None


def test_frontend_reads_api_url_from_env_and_contains_no_secrets():
    from pathlib import Path

    repo_root = Path(__file__).resolve().parents[2]
    frontend_src = repo_root / "frontend" / "src"

    api_cfg = (frontend_src / "lib" / "apiConfig.ts").read_text(encoding="utf-8")
    assert "VITE_API_BASE_URL" in api_cfg

    for file_path in frontend_src.rglob("*.ts*"):
        text = file_path.read_text(encoding="utf-8")
        assert "GEMINI_API_KEY" not in text
        assert "SUPABASE_SERVICE_ROLE_KEY" not in text
        if file_path.name != "apiConfig.ts":
            assert "http://localhost:8000" not in text


def test_rate_limiter_client_ip_handles_render_proxy_and_resists_spoofing(monkeypatch):
    from starlette.requests import Request
    from app.main import get_client_ip, medicine_info_rate_limiter

    def _make_request(headers: dict[str, str], client_host: str = "10.0.0.5") -> Request:
        scope = {
            "type": "http",
            "method": "POST",
            "path": "/medicine-info",
            "headers": [(k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in headers.items()],
            "client": (client_host, 12345),
        }
        return Request(scope)

    # 1. Direct non-loopback caller (neither RENDER nor TRUST_PROXY_HEADERS set): ignore forwarded headers
    req_direct = _make_request(
        {"True-Client-IP": "203.0.113.10", "X-Forwarded-For": "198.51.100.7"},
        client_host="198.51.100.55",
    )
    assert get_client_ip(req_direct, env={}) == "198.51.100.55"

    # Explicit TRUST_PROXY_HEADERS=false ignores forwarded headers even from local loopback
    req_local_disabled = _make_request(
        {"True-Client-IP": "203.0.113.10", "X-Forwarded-For": "198.51.100.7"},
        client_host="127.0.0.1",
    )
    assert get_client_ip(req_local_disabled, env={"TRUST_PROXY_HEADERS": "false"}) == "127.0.0.1"

    # 2. Behind Render (RENDER=true): True-Client-IP / CF-Connecting-IP beats spoofed X-Forwarded-For
    req_render = _make_request(
        {"True-Client-IP": "203.0.113.10", "X-Forwarded-For": "1.2.3.4, 203.0.113.10"},
        client_host="10.0.0.5",
    )
    assert get_client_ip(req_render, env={"RENDER": "true"}) == "203.0.113.10"

    req_cf = _make_request(
        {"CF-Connecting-IP": "203.0.113.22", "X-Forwarded-For": "1.2.3.4"},
        client_host="10.0.0.5",
    )
    assert get_client_ip(req_cf, env={"TRUST_PROXY_HEADERS": "true"}) == "203.0.113.22"

    # 3. X-Forwarded-For fallback picks from the right by TRUSTED_PROXY_HOPS (defeating spoofed leftmost IP)
    req_xff = _make_request(
        {"X-Forwarded-For": "1.1.1.1, 203.0.113.9"},
        client_host="10.0.0.5",
    )
    assert get_client_ip(req_xff, env={"RENDER": "true"}) == "203.0.113.9"

    req_xff_2hops = _make_request(
        {"X-Forwarded-For": "1.1.1.1, 203.0.113.9, 10.20.0.1"},
        client_host="10.0.0.5",
    )
    assert (
        get_client_ip(req_xff_2hops, env={"RENDER": "true", "TRUSTED_PROXY_HOPS": "2"})
        == "203.0.113.9"
    )

    # 4. Garbage header values fall back safely to request.client.host
    req_bad = _make_request(
        {"True-Client-IP": "not-an-ip", "X-Forwarded-For": "also-invalid"},
        client_host="10.0.0.5",
    )
    assert get_client_ip(req_bad, env={"RENDER": "true"}) == "10.0.0.5"

    # 5. End-to-end rate limiter isolates two users behind Render's proxy
    monkeypatch.setenv("RENDER", "true")
    old_max = medicine_info_rate_limiter.max_requests
    medicine_info_rate_limiter.max_requests = 1
    medicine_info_rate_limiter._hits.clear()
    app.state.medicine_info_responder = lambda _p: {
        "purpose": "Fever and pain relief.",
        "common_side_effects": "Usually well tolerated.",
        "food_timing": "With or without food.",
    }
    try:
        # User A hits limit on 2nd request even if trying to spoof X-Forwarded-For
        r1 = client.post(
            "/medicine-info",
            json={"medicine_name": "Dolo 650"},
            headers={"True-Client-IP": "203.0.113.50", "X-Forwarded-For": "9.9.9.1"},
        )
        assert r1.status_code == 200
        r2 = client.post(
            "/medicine-info",
            json={"medicine_name": "Dolo 650"},
            headers={"True-Client-IP": "203.0.113.50", "X-Forwarded-For": "9.9.9.2"},
        )
        assert r2.status_code == 429

        # User B (different real IP behind same proxy) is NOT blocked by User A
        r3 = client.post(
            "/medicine-info",
            json={"medicine_name": "Dolo 650"},
            headers={"True-Client-IP": "203.0.113.51"},
        )
        assert r3.status_code == 200
    finally:
        medicine_info_rate_limiter.max_requests = old_max
        medicine_info_rate_limiter._hits.clear()
        app.state.medicine_info_responder = None
