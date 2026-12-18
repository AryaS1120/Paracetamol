from __future__ import annotations

import csv
import time
from dataclasses import dataclass
from pathlib import Path

from app.engine import MedicineInputItem, SafetyRulesEngine, Status


@dataclass(frozen=True)
class EvaluationCaseResult:
    id: str
    medicines: list[str]
    allergies: list[str]
    expected_status: Status
    actual_status: Status
    passed: bool
    note: str
    response_ms: float


@dataclass(frozen=True)
class EvaluationReport:
    total_cases: int
    passed_cases: int
    failed_cases: int
    red_precision: float
    red_recall: float
    false_greens: int
    unknown_grey_passed: int
    unknown_grey_total: int
    avg_response_ms: float
    cases: list[EvaluationCaseResult]


def _parse_pipe_list(raw: str) -> list[str]:
    if not raw or not raw.strip():
        return []
    return [part.strip() for part in raw.split("|") if part.strip()]


def _parse_medicine_items(raw_list: list[str]) -> list[MedicineInputItem]:
    items: list[MedicineInputItem] = []
    for token in raw_list:
        if token.lower().endswith("?unconfirmed"):
            clean_name = token[: -len("?unconfirmed")].strip()
            items.append(
                MedicineInputItem(name=clean_name, confirmed=False, confidence=0.45)
            )
        else:
            items.append(MedicineInputItem(name=token, confirmed=True))
    return items


def run_evaluation(
    engine: SafetyRulesEngine | None = None,
    cases_path: Path | None = None,
) -> EvaluationReport:
    active_engine = engine or SafetyRulesEngine()
    csv_path = cases_path or (
        Path(__file__).resolve().parent.parent / "tests" / "cases.csv"
    )

    results: list[EvaluationCaseResult] = []
    red_tp = 0
    red_fp = 0
    red_fn = 0
    false_greens = 0
    grey_total = 0
    grey_passed = 0
    total_ms = 0.0

    with csv_path.open("r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            case_id = (row.get("id") or "").strip()
            raw_meds = _parse_pipe_list(row.get("medicines") or "")
            allergies = _parse_pipe_list(row.get("allergies") or "")
            expected_raw = (row.get("expected_status") or "grey").strip().lower()
            expected: Status = (
                expected_raw
                if expected_raw in ("red", "yellow", "green", "grey")
                else "grey"
            )
            note = (row.get("note") or "").strip()

            med_items = _parse_medicine_items(raw_meds)

            start = time.perf_counter()
            outcome = active_engine.check(medicines=med_items, allergies=allergies)
            elapsed_ms = (time.perf_counter() - start) * 1000.0
            total_ms += elapsed_ms

            actual = outcome.status
            passed = actual == expected

            if expected == "red" and actual == "red":
                red_tp += 1
            elif expected != "red" and actual == "red":
                red_fp += 1
            elif expected == "red" and actual != "red":
                red_fn += 1

            if expected != "green" and actual == "green":
                false_greens += 1

            if expected == "grey":
                grey_total += 1
                if actual == "grey":
                    grey_passed += 1

            results.append(
                EvaluationCaseResult(
                    id=case_id,
                    medicines=raw_meds,
                    allergies=allergies,
                    expected_status=expected,
                    actual_status=actual,
                    passed=passed,
                    note=note,
                    response_ms=round(elapsed_ms, 3),
                )
            )

    total = len(results)
    passed_cases = sum(1 for r in results if r.passed)
    failed_cases = total - passed_cases
    red_precision = red_tp / (red_tp + red_fp) if (red_tp + red_fp) > 0 else 1.0
    red_recall = red_tp / (red_tp + red_fn) if (red_tp + red_fn) > 0 else 1.0
    avg_ms = total_ms / total if total > 0 else 0.0

    return EvaluationReport(
        total_cases=total,
        passed_cases=passed_cases,
        failed_cases=failed_cases,
        red_precision=round(red_precision, 4),
        red_recall=round(red_recall, 4),
        false_greens=false_greens,
        unknown_grey_passed=grey_passed,
        unknown_grey_total=grey_total,
        avg_response_ms=round(avg_ms, 3),
        cases=results,
    )
