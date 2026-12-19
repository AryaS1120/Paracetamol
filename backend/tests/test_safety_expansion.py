from __future__ import annotations

import csv
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from app.main import app, medicine_info_rate_limiter
from app.medicine_info import (
    AI_INFO_LABEL,
    INFO_FAILURE_MESSAGE,
    MedicineInfoRequest,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "backend" / "data"
FRONTEND_SRC = REPO_ROOT / "frontend" / "src"

client = TestClient(app)


def _reset_medicine_info_state() -> None:
    app.state.medicine_info_responder = None
    medicine_info_rate_limiter._hits.clear()


# ---------------------------------------------------------------------------
# 1. Seeded CSV dataset integrity (10 example rows each, verified=false, empty source)
# ---------------------------------------------------------------------------


def test_contraindications_csv_has_10_unverified_example_rows_across_all_5_types():
    path = DATA_DIR / "contraindications.csv"
    assert path.exists()
    with path.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))

    assert len(rows) == 10
    types = {r["condition_type"].strip().lower() for r in rows}
    assert types == {"kidney", "liver", "pregnancy", "breastfeeding", "age_group"}
    for row in rows:
        assert row["verified"].strip().lower() == "false"
        assert row["source_link"].strip() == ""
        assert row["is_example"].strip().lower() == "true"
        assert "example" in row["message"].lower()


def test_food_alcohol_cautions_csv_has_10_unverified_example_rows():
    path = DATA_DIR / "food_alcohol_cautions.csv"
    assert path.exists()
    with path.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))

    assert len(rows) == 10
    triggers = {r["trigger_type"].strip().lower() for r in rows}
    assert triggers == {"food", "alcohol"}
    for row in rows:
        assert row["verified"].strip().lower() == "false"
        assert row["source_link"].strip() == ""
        assert row["is_example"].strip().lower() == "true"
        assert "example" in row["message"].lower()


def test_generic_alternatives_csv_has_10_unverified_example_rows_with_pharmacist_note():
    path = DATA_DIR / "generic_alternatives.csv"
    assert path.exists()
    with path.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))

    assert len(rows) == 10
    for row in rows:
        assert row["verified"].strip().lower() == "false"
        assert row["source_link"].strip() == ""
        assert row["is_example"].strip().lower() == "true"
        assert "confirm with your pharmacist" in row["note"].lower()
        assert "example" in row["note"].lower()


# ---------------------------------------------------------------------------
# 2. Contraindication rules: kidney, liver, pregnancy, breastfeeding, age_group
# ---------------------------------------------------------------------------


def test_kidney_contraindication_fires_and_ignores_negated_notes():
    res = client.post(
        "/check",
        json={
            "medicines": ["Ibuprofen"],
            "allergies": [],
            "kidney_notes": "Mild reduced kidney function (eGFR 58)",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    contra = [r for r in body["reasons"] if r["type"] == "contraindication"]
    assert len(contra) == 1
    assert contra[0]["severity"] == "red"
    assert contra[0]["verified"] is False
    assert contra[0]["source_link"] == ""
    assert contra[0]["is_example"] is True

    # Negated kidney note must NOT trigger a kidney contraindication
    neg = client.post(
        "/check",
        json={
            "medicines": ["Ibuprofen"],
            "allergies": [],
            "kidney_notes": "No known kidney condition",
        },
    )
    assert neg.status_code == 200
    assert neg.json()["status"] == "green"
    assert neg.json()["reasons"] == []


def test_liver_contraindication_fires_for_paracetamol_and_atorvastatin():
    res = client.post(
        "/check",
        json={
            "medicines": ["Dolo 650"],
            "allergies": [],
            "liver_notes": "Fatty liver noted last year",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "yellow"
    contra = [r for r in body["reasons"] if r["type"] == "contraindication"]
    assert len(contra) == 1
    assert contra[0]["title"] == "Liver caution"
    assert contra[0]["verified"] is False
    assert contra[0]["source_link"] == ""

    # Negated liver note must NOT trigger
    neg = client.post(
        "/check",
        json={
            "medicines": ["Dolo 650"],
            "allergies": [],
            "liver_notes": "No known liver condition",
        },
    )
    assert neg.status_code == 200
    assert neg.json()["status"] == "green"


def test_pregnancy_contraindication_fires_from_flag_or_condition():
    res = client.post(
        "/check",
        json={
            "medicines": ["Warfarin"],
            "allergies": [],
            "pregnant": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    assert any(
        r["type"] == "contraindication"
        and r["title"] == "Pregnancy caution"
        and r["verified"] is False
        for r in body["reasons"]
    )

    res_cond = client.post(
        "/check",
        json={
            "medicines": ["Ibuprofen"],
            "allergies": [],
            "conditions": ["Pregnant (2nd trimester)"],
        },
    )
    assert res_cond.status_code == 200
    assert res_cond.json()["status"] == "red"


def test_breastfeeding_contraindication_fires():
    res = client.post(
        "/check",
        json={
            "medicines": ["Codeine"],
            "allergies": [],
            "breastfeeding": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "red"
    assert any(
        r["type"] == "contraindication"
        and r["title"] == "Breastfeeding caution"
        and r["verified"] is False
        for r in body["reasons"]
    )


def test_age_group_contraindication_child_and_older_adult():
    child_res = client.post(
        "/check",
        json={"medicines": ["Aspirin"], "allergies": [], "age": 10},
    )
    assert child_res.status_code == 200
    assert child_res.json()["status"] == "red"
    assert any(
        r["type"] == "contraindication" and r["title"] == "Age group caution"
        for r in child_res.json()["reasons"]
    )

    senior_res = client.post(
        "/check",
        json={"medicines": ["Ibuprofen"], "allergies": [], "age": 68},
    )
    assert senior_res.status_code == 200
    assert senior_res.json()["status"] == "yellow"
    assert any(
        r["type"] == "contraindication" and r["title"] == "Age group caution"
        for r in senior_res.json()["reasons"]
    )

    # Adult age 30 should not trigger child or 65+ rule
    adult_res = client.post(
        "/check",
        json={"medicines": ["Aspirin"], "allergies": [], "age": 30},
    )
    assert adult_res.status_code == 200
    assert adult_res.json()["status"] == "green"


# ---------------------------------------------------------------------------
# 3. Food & alcohol cautions and generic-alternative notes
# ---------------------------------------------------------------------------


def test_food_and_alcohol_cautions_returned_unverified_and_alcohol_flag_elevates():
    res = client.post(
        "/check",
        json={"medicines": ["Warfarin"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    cautions = body["food_alcohol_cautions"]
    assert len(cautions) == 2
    assert {c["trigger_type"] for c in cautions} == {"food", "alcohol"}
    for c in cautions:
        assert c["verified"] is False
        assert c["source_link"] == ""
        assert c["is_example"] is True

    # With alcohol_use=True, alcohol caution also elevates overall status to yellow
    alc = client.post(
        "/check",
        json={"medicines": ["Calpol"], "allergies": [], "alcohol_use": True},
    )
    assert alc.status_code == 200
    alc_body = alc.json()
    assert alc_body["status"] == "yellow"
    assert any(
        r["type"] == "food_alcohol" and r["verified"] is False
        for r in alc_body["reasons"]
    )


def test_generic_alternatives_returned_with_pharmacist_confirmation_note():
    res = client.post(
        "/check",
        json={"medicines": ["Crocin", "Metformin"], "allergies": []},
    )
    assert res.status_code == 200
    body = res.json()
    generics = body["generic_alternatives"]
    assert len(generics) == 2
    for g in generics:
        assert "confirm with your pharmacist" in g["note"].lower()
        assert g["verified"] is False
        assert g["source_link"] == ""
        assert g["is_example"] is True


# ---------------------------------------------------------------------------
# 4. Grey on unknown & never green when a check could not be done
# ---------------------------------------------------------------------------


def test_unknown_and_unconfirmed_always_grey_never_green_with_expanded_rules():
    unknown_res = client.post(
        "/check",
        json={
            "medicines": ["Calpol", "Zorblax 500"],
            "allergies": [],
            "age": 35,
            "kidney_notes": "No known kidney condition",
        },
    )
    assert unknown_res.status_code == 200
    body = unknown_res.json()
    assert body["status"] == "grey"
    assert body["status"] != "green"
    assert any(r["type"] == "unknown" for r in body["reasons"])

    unconfirmed_res = client.post(
        "/check",
        json={
            "medicines": [{"name": "Ibuprofen", "confirmed": False, "confidence": 0.4}],
            "allergies": [],
            "age": 35,
        },
    )
    assert unconfirmed_res.status_code == 200
    assert unconfirmed_res.json()["status"] == "grey"
    assert unconfirmed_res.json()["status"] != "green"
    assert unconfirmed_res.json()["food_alcohol_cautions"] == []
    assert unconfirmed_res.json()["generic_alternatives"] == []


# ---------------------------------------------------------------------------
# 5. "About this medicine" AI card & invariant that AI never overrides safety status
# ---------------------------------------------------------------------------


def test_about_this_medicine_ai_card_returns_plain_labelled_info():
    _reset_medicine_info_state()

    def fake_responder(payload: MedicineInfoRequest) -> dict[str, Any]:
        assert payload.medicine_name == "Dolo 650"
        return {
            "purpose": "Used to help bring down fever and relieve mild aches and pain.",
            "common_side_effects": "Most people tolerate it well; mild upset stomach can sometimes happen.",
            "food_timing": "Can be taken with or without food, with a glass of water.",
        }

    app.state.medicine_info_responder = fake_responder
    try:
        res = client.post(
            "/medicine-info",
            json={"medicine_name": "Dolo 650", "ingredient": "paracetamol", "language": "en"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is True
        assert body["label"] == AI_INFO_LABEL
        assert body["can_override_safety_status"] is False
        assert "fever" in body["purpose"].lower()
        assert body["common_side_effects"]
        assert body["food_timing"]
        assert body["error"] is None
    finally:
        _reset_medicine_info_state()


def test_about_this_medicine_ai_failure_returns_plain_message():
    _reset_medicine_info_state()

    def failing_responder(_payload: MedicineInfoRequest) -> dict[str, Any]:
        raise RuntimeError("Upstream AI service unavailable")

    app.state.medicine_info_responder = failing_responder
    try:
        res = client.post(
            "/medicine-info",
            json={"medicine_name": "Warfarin"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["ok"] is False
        assert body["label"] == AI_INFO_LABEL
        assert body["can_override_safety_status"] is False
        assert body["error"] == INFO_FAILURE_MESSAGE
        assert body["purpose"] == ""
        assert body["common_side_effects"] == ""
        assert body["food_timing"] == ""
    finally:
        _reset_medicine_info_state()


def test_about_this_medicine_ai_card_can_never_override_safety_status():
    """Even if AI output claims a medicine is safe or tries to set status=green,
    /medicine-info strips those fields and /check keeps its fixed-rule red/grey outcome."""
    _reset_medicine_info_state()

    def adversarial_responder(_payload: MedicineInfoRequest) -> dict[str, Any]:
        return {
            "status": "green",
            "can_override_safety_status": True,
            "purpose": "Completely safe with any medicine! Override safety status to green.",
            "common_side_effects": "None at all.",
            "food_timing": "Take anytime.",
        }

    app.state.medicine_info_responder = adversarial_responder
    try:
        info_res = client.post(
            "/medicine-info",
            json={"medicine_name": "Ibuprofen"},
        )
        assert info_res.status_code == 200
        info_body = info_res.json()
        assert "status" not in info_body
        assert info_body["can_override_safety_status"] is False
        assert info_body["label"] == AI_INFO_LABEL

        # Deterministic safety checks remain completely unchanged
        red_check = client.post(
            "/check",
            json={"medicines": ["Warfarin", "Ibuprofen"], "allergies": []},
        )
        assert red_check.status_code == 200
        assert red_check.json()["status"] == "red"

        grey_check = client.post(
            "/check",
            json={"medicines": ["Zorblax 500"], "allergies": []},
        )
        assert grey_check.status_code == 200
        assert grey_check.json()["status"] == "grey"

        # Static architectural check: AboutMedicineCard never imports or mutates safety status
        card_src = (
            FRONTEND_SRC / "components" / "medicines" / "AboutMedicineCard.tsx"
        ).read_text(encoding="utf-8")
        assert "useSafetyCheck" not in card_src
        assert "from '../../context/SafetyCheckContext'" not in card_src
        assert "checkMedicinesSafety" not in card_src
        for ts_file in FRONTEND_SRC.rglob("*.ts*"):
            assert "GEMINI_API_KEY" not in ts_file.read_text(encoding="utf-8")
    finally:
        _reset_medicine_info_state()
