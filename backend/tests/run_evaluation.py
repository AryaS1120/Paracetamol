from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.evaluator import run_evaluation


def main() -> int:
    report = run_evaluation()
    print(f"Total cases:             {report.total_cases}")
    print(f"Passed / Failed:         {report.passed_cases} / {report.failed_cases}")
    print(f"Red alert precision:     {report.red_precision * 100:.1f}%")
    print(f"Red alert recall:        {report.red_recall * 100:.1f}%")
    print(f"False greens (target 0): {report.false_greens}")
    print(
        f"Unknown handled as grey: {report.unknown_grey_passed} / {report.unknown_grey_total}"
    )
    print(f"Average response time:   {report.avg_response_ms:.3f} ms\n")

    for c in report.cases:
        flag = "PASS" if c.passed else "FAIL"
        print(
            f"[{flag}] {c.id} expected={c.expected_status} actual={c.actual_status} "
            f"({c.response_ms:.3f} ms) — {c.note}"
        )

    return 0 if report.failed_cases == 0 and report.false_greens == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
