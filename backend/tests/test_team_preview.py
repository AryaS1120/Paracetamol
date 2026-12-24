from __future__ import annotations

import re
from types import SimpleNamespace

from app.main import DEFAULT_LOCALHOST_ORIGIN_REGEX, get_client_ip, parse_cors_settings


def _fake_request(peer_host: str, headers: dict[str, str] | None = None):
    raw_headers = {k.lower(): v for k, v in (headers or {}).items()}
    return SimpleNamespace(
        client=SimpleNamespace(host=peer_host),
        headers=raw_headers,
    )


def test_parse_cors_settings_reads_allowed_origins_and_keeps_localhost():
    origins, regex = parse_cors_settings(
        {
            "ALLOWED_ORIGINS": "https://demo-abc.trycloudflare.com/, http://192.168.1.25:5173, *",
        }
    )
    assert origins == [
        "https://demo-abc.trycloudflare.com",
        "http://192.168.1.25:5173",
    ]
    assert regex == DEFAULT_LOCALHOST_ORIGIN_REGEX
    assert re.match(regex, "http://localhost:5173") is not None
    assert re.match(regex, "http://127.0.0.1:5173") is not None


def test_parse_cors_settings_merges_allowed_origins_and_cors_allowed_origins_without_wildcard():
    origins, regex = parse_cors_settings(
        {
            "ALLOWED_ORIGINS": "https://team.trycloudflare.com",
            "CORS_ALLOWED_ORIGINS": "https://paracetamol.vercel.app/, *, https://team.trycloudflare.com",
        }
    )
    assert origins == [
        "https://team.trycloudflare.com",
        "https://paracetamol.vercel.app",
    ]
    assert regex is None


def test_get_client_ip_trusts_xff_from_local_loopback_proxy_only():
    # Behind local Vite proxy (127.0.0.1), teammate IPs in X-Forwarded-For are separated
    req_a = _fake_request("127.0.0.1", {"x-forwarded-for": "192.168.1.42"})
    req_b = _fake_request("::1", {"cf-connecting-ip": "203.0.113.77", "x-forwarded-for": "10.0.0.1"})
    assert get_client_ip(req_a, env={}) == "192.168.1.42"
    assert get_client_ip(req_b, env={}) == "203.0.113.77"

    # Direct non-loopback caller cannot spoof X-Forwarded-For when TRUST_PROXY_HEADERS is unset
    spoof_req = _fake_request("198.51.100.9", {"x-forwarded-for": "1.2.3.4"})
    assert get_client_ip(spoof_req, env={}) == "198.51.100.9"

    # Explicit TRUST_PROXY_HEADERS=false disables proxy trust even on loopback
    assert get_client_ip(req_a, env={"TRUST_PROXY_HEADERS": "false"}) == "127.0.0.1"
