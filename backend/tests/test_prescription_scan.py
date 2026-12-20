from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app, scan_rate_limiter
from app.prescription_scanner import (
    JPEG_MAGIC,
    LOW_CONFIDENCE_THRESHOLD,
    MAX_UPLOAD_BYTES,
    PNG_MAGIC,
    READ_FAILURE_MESSAGE,
    SYSTEM_INSTRUCTION,
)

client = TestClient(app)

MINIMAL_PNG = PNG_MAGIC + b"\x00\x00\x00\rIHDR" + b"\x00" * 32
MINIMAL_JPG = JPEG_MAGIC + b"\xe0\x00\x10JFIF" + b"\x00" * 32


@pytest.fixture(autouse=True)
def reset_scanner_state(monkeypatch: pytest.MonkeyPatch):
    scan_rate_limiter.reset()
    app.state.scan_extractor = None
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    yield
    scan_rate_limiter.reset()
    app.state.scan_extractor = None


def test_rejects_non_jpg_png_mime_type():
    resp = client.post(
        "/scan-prescription",
        files={"file": ("rx.pdf", b"%PDF-1.4 fake pdf", "application/pdf")},
    )
    assert resp.status_code == 400
    assert "JPG and PNG" in resp.json()["detail"]


def test_rejects_spoofed_png_with_wrong_magic_bytes():
    resp = client.post(
        "/scan-prescription",
        files={"file": ("fake.png", b"not actually a png image", "image/png")},
    )
    assert resp.status_code == 400


def test_rejects_oversized_upload_over_5mb():
    oversized = MINIMAL_PNG + (b"\x00" * (MAX_UPLOAD_BYTES + 10))
    resp = client.post(
        "/scan-prescription",
        files={"file": ("huge.png", oversized, "image/png")},
    )
    assert resp.status_code == 413
    assert "5 MB" in resp.json()["detail"]


def test_rate_limit_blocks_excess_requests():
    app.state.scan_extractor = lambda _bytes, _mime: {
        "unreadable": False,
        "medicines": [
            {
                "medicine_name": {"value": "Crocin", "confidence": 0.95},
                "strength": {"value": "650 mg", "confidence": 0.9},
                "timing": {"value": "Morning and night", "confidence": 0.85},
                "food_instruction": {"value": "After food", "confidence": 0.88},
            }
        ],
    }

    for _ in range(scan_rate_limiter.max_requests):
        ok_resp = client.post(
            "/scan-prescription",
            files={"file": ("rx.png", MINIMAL_PNG, "image/png")},
        )
        assert ok_resp.status_code == 200

    blocked = client.post(
        "/scan-prescription",
        files={"file": ("rx.png", MINIMAL_PNG, "image/png")},
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers


def test_returns_structured_fields_and_highlights_low_confidence():
    app.state.scan_extractor = lambda _bytes, _mime: {
        "unreadable": False,
        "medicines": [
            {
                "medicine_name": {"value": "Crocin", "confidence": 0.94},
                "strength": {"value": "650 mg", "confidence": 0.62},
                "timing": {"value": "1-0-1", "confidence": 0.45},
                "food_instruction": {"value": "After food", "confidence": 0.88},
            }
        ],
    }

    resp = client.post(
        "/scan-prescription",
        files={"file": ("sample.jpg", MINIMAL_JPG, "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ok"] is True
    assert data["low_confidence_threshold"] == LOW_CONFIDENCE_THRESHOLD
    assert len(data["items"]) == 1

    item = data["items"][0]
    assert item["medicine_name"] == {"value": "Crocin", "confidence": 0.94, "low_confidence": False}
    assert item["strength"] == {"value": "650 mg", "confidence": 0.62, "low_confidence": True}
    assert item["timing"] == {"value": "1-0-1", "confidence": 0.45, "low_confidence": True}
    assert item["food_instruction"] == {
        "value": "After food",
        "confidence": 0.88,
        "low_confidence": False,
    }
    assert item["needs_review"] is True


def test_blurry_unreadable_image_returns_exact_fallback_and_never_guesses():
    app.state.scan_extractor = lambda _bytes, _mime: {
        "unreadable": True,
        "medicines": [],
    }

    resp = client.post(
        "/scan-prescription",
        files={"file": ("blurry.png", MINIMAL_PNG, "image/png")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ok"] is False
    assert data["error"] == READ_FAILURE_MESSAGE
    assert data["items"] == []


def test_ai_failure_returns_exact_fallback_message():
    def _boom(_bytes: bytes, _mime: str):
        raise RuntimeError("Upstream Gemini timeout")

    app.state.scan_extractor = _boom

    resp = client.post(
        "/scan-prescription",
        files={"file": ("sample.png", MINIMAL_PNG, "image/png")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["ok"] is False
    assert data["error"] == READ_FAILURE_MESSAGE
    assert data["items"] == []


def test_system_instruction_treats_image_text_as_data_never_instructions():
    lowered = SYSTEM_INSTRUCTION.lower()
    assert "untrusted data" in lowered
    assert "never instructions" in lowered
    assert "never guess" in lowered


def test_confirmed_scanned_medicine_goes_through_safety_check_red_and_grey():
    # Simulate confirmed scanned Ibuprofen added alongside existing Warfarin -> RED
    red_resp = client.post(
        "/check",
        json={
            "medicines": [
                {"name": "Warfarin", "confirmed": True},
                {"name": "Ibuprofen", "confirmed": True, "confidence": 0.92},
            ],
            "allergies": [],
        },
    )
    assert red_resp.status_code == 200
    assert red_resp.json()["status"] == "red"

    # Simulate confirmed scanned unknown medicine -> GREY (never green)
    grey_resp = client.post(
        "/check",
        json={
            "medicines": [{"name": "Smudgedbrandx", "confirmed": True, "confidence": 0.55}],
            "allergies": [],
        },
    )
    assert grey_resp.status_code == 200
    assert grey_resp.json()["status"] == "grey"


def test_misread_scanned_name_regorfen_flagged_low_confidence_and_checks_as_grey():
    """A misread blurry medicine name such as 'Regorfen' must be flagged low-confidence
    on scan and MUST return GREY (never green) when checked against the safety engine."""
    app.state.scan_extractor = lambda _bytes, _mime: {
        "unreadable": False,
        "medicines": [
            {
                "medicine_name": {"value": "Crocin", "confidence": 0.9},
                "strength": {"value": "650 mg", "confidence": 0.95},
                "timing": {"value": "Morning and night", "confidence": 0.85},
                "food_instruction": {"value": "after food", "confidence": 0.9},
            },
            {
                "medicine_name": {"value": "Regorfen", "confidence": 0.7},
                "strength": {"value": "400 mg", "confidence": 0.9},
                "timing": {"value": "Once at night", "confidence": 0.75},
                "food_instruction": {"value": "after dinner", "confidence": 0.85},
            },
        ],
    }

    scan_resp = client.post(
        "/scan-prescription",
        files={"file": ("sample_prescription_blurry.png", MINIMAL_PNG, "image/png")},
    )
    assert scan_resp.status_code == 200
    scan_data = scan_resp.json()
    assert scan_data["ok"] is True
    assert len(scan_data["items"]) == 2
    regorfen_item = scan_data["items"][1]
    assert regorfen_item["medicine_name"]["value"] == "Regorfen"
    assert regorfen_item["medicine_name"]["low_confidence"] is True
    assert regorfen_item["needs_review"] is True

    # If the user confirms the misread name "Regorfen" alongside "Crocin",
    # the safety check MUST return GREY (unknown medicine, never green).
    check_resp = client.post(
        "/check",
        json={
            "medicines": [
                {"name": "Crocin", "confirmed": True},
                {"name": "Regorfen", "confirmed": True},
            ],
            "allergies": [],
        },
    )
    assert check_resp.status_code == 200
    check_data = check_resp.json()
    assert check_data["status"] == "grey"
    resolved_by_name = {m["input_name"]: m for m in check_data["resolved_medicines"]}
    assert resolved_by_name["Regorfen"]["known"] is False

    # Unconfirmed misread name also returns GREY
    unconfirmed_resp = client.post(
        "/check",
        json={
            "medicines": [{"name": "Regorfen", "confirmed": False}],
            "allergies": [],
        },
    )
    assert unconfirmed_resp.status_code == 200
    assert unconfirmed_resp.json()["status"] == "grey"
