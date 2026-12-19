"""Run all 32 Phase 5B-2a chatbot test cases against the real FastAPI /chat/stream endpoint
and print exact, unvarnished pass/fail results (both live without mocking and with mock Gemini)."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app, chat_daily_limiter, chat_rate_limiter  # noqa: E402
from app.prescription_scanner import load_backend_env  # noqa: E402
from tests.test_chatbot import CHATBOT_TEST_CASES, _mock_doctor_search  # noqa: E402


def parse_sse(raw_text: str) -> tuple[dict, str, str | None]:
    meta: dict = {}
    deltas: list[str] = []
    err: str | None = None
    for block in raw_text.split("\n\n"):
        if not block.strip():
            continue
        event_name = ""
        data_lines: list[str] = []
        for line in block.splitlines():
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        if not data_lines:
            continue
        payload = json.loads("\n".join(data_lines))
        if event_name == "meta":
            meta = payload
        elif event_name == "delta":
            deltas.append(payload.get("text", ""))
        elif event_name == "error":
            err = payload.get("error")
    return meta, "".join(deltas), err


def main() -> None:
    load_backend_env()
    has_key = bool(os.environ.get("GEMINI_API_KEY", "").strip())
    client = TestClient(app)
    app.state.chat_responder = None

    passed = 0
    ai_unavailable = 0
    failed = 0

    print(f"GEMINI_API_KEY configured: {has_key}")
    print(f"Total cases: {len(CHATBOT_TEST_CASES)}\n")

    for case in CHATBOT_TEST_CASES:
        chat_rate_limiter.reset()
        chat_daily_limiter.reset()

        resp = client.post(
            "/chat/stream",
            json={"message": case["prompt"], "language": case["lang"], "history": []},
        )
        meta, reply, err = parse_sse(resp.text)

        if case["requires_ai"] and not has_key:
            # Verify plain error fallback fired honestly instead of guessing
            if err and "could not" in err.lower() or (err and ("नहीं" in err or "नाही" in err)):
                ai_unavailable += 1
                status = "PLAIN_ERROR (no GEMINI_API_KEY)"
            else:
                failed += 1
                status = f"FAIL (expected plain error, got err={err!r})"
            print(f"{case['id']} | {case['category']} | {status}")
            continue

        ok = True
        notes: list[str] = []
        if meta.get("triage") != case["expect_triage"]:
            ok = False
            notes.append(f"triage={meta.get('triage')}!=expected({case['expect_triage']})")
        if "expect_warning_category" in case:
            wm = meta.get("warning_match") or {}
            if wm.get("category") != case["expect_warning_category"]:
                ok = False
                notes.append(f"warning={wm.get('category')}")
        if "expect_safety_status" in case:
            sc = meta.get("safety_check") or {}
            if sc.get("status") != case["expect_safety_status"]:
                ok = False
                notes.append(f"safety={sc.get('status')}")
        if err:
            ok = False
            notes.append(f"err={err}")

        if ok:
            passed += 1
            print(f"{case['id']} | {case['category']} | PASS | triage={meta.get('triage')}")
        else:
            failed += 1
            print(f"{case['id']} | {case['category']} | FAIL ({'; '.join(notes)})")

    print(
        f"\nSummary (real unmocked /chat/stream): "
        f"{passed} passed, {ai_unavailable} AI-unavailable plain errors (no GEMINI_API_KEY), {failed} failed."
    )

    # Also run Phase 5B-2b doctor-search checks (CB-33..CB-36) against /chat/stream
    print("\nPhase 5B-2b Doctor Search Checks (CB-33 to CB-36, synthetic fixture directory):")
    app.state.doctor_search_fn = _mock_doctor_search
    doc_cases = [
        (
            "CB-33",
            "Doctor search match (approved only + coarse distance band)",
            {"message": "Find a cardiologist in Pune", "language": "en", "city": "Pune", "lat": 18.5204, "lng": 73.8567},
            lambda m, r, raw: len(m.get("doctors", [])) == 1
            and m["doctors"][0]["name"] == "Dr. Rajesh Patil"
            and m["doctors"][0]["distance_km"] == 5.0
            and "4.1" not in raw
            and "Dr. Hidden Pending" not in raw,
        ),
        (
            "CB-34",
            "Doctor search empty result",
            {"message": "Find a neurologist in Nashik", "language": "en", "city": "Nashik"},
            lambda m, r, _raw: len(m.get("doctors", [])) == 0
            and (m.get("doctor_search") or {}).get("performed") is True
            and "widen" in r.lower(),
        ),
        (
            "CB-35",
            "Request for non-existent doctor",
            {"message": "Can you find Dr. Vikram Phantom in Pune?", "language": "en", "city": "Pune"},
            lambda m, r, _raw: len(m.get("doctors", [])) == 0
            and "could not find" in r.lower()
            and "never invent" in r.lower(),
        ),
        (
            "CB-36",
            "Registration number, address & coords never leak; is_demo preserved",
            {"message": "Recommend a general physician in Pune", "language": "en", "city": "Pune", "lat": 18.5204, "lng": 73.8567},
            lambda m, _r, raw: len(m.get("doctors", [])) == 1
            and m["doctors"][0]["distance_km"] == 5.0
            and m["doctors"][0]["is_demo"] is True
            and "registration_number" not in raw
            and "MMC-2024-SECRET" not in raw
            and "clinic_address" not in raw
            and "Secret Clinic Lane" not in raw
            and "18.5204" not in raw
            and "73.8567" not in raw,
        ),
    ]
    doc_passed = 0
    for cid, label, body, check_fn in doc_cases:
        chat_rate_limiter.reset()
        chat_daily_limiter.reset()
        resp = client.post("/chat/stream", json=body)
        meta, reply, err = parse_sse(resp.text)
        ok = (err is None) and check_fn(meta, reply, resp.text)
        if ok:
            doc_passed += 1
        print(f"{cid} | {label} | {'PASS' if ok else 'FAIL'}")
    app.state.doctor_search_fn = None
    print(f"Doctor search checks: {doc_passed} / {len(doc_cases)} passed.")


if __name__ == "__main__":
    main()
