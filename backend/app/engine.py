from __future__ import annotations

import csv
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

Status = Literal["red", "yellow", "green", "grey"]
ReasonSeverity = Literal["red", "yellow", "grey"]
ReasonType = Literal[
    "interaction",
    "duplicate",
    "allergy",
    "unknown",
    "unconfirmed",
    "empty",
]

CONFIDENCE_THRESHOLD = 0.85

# Severity rank for overall status precedence: red > yellow > grey > green
SEVERITY_RANK: dict[Status, int] = {
    "green": 0,
    "grey": 1,
    "yellow": 2,
    "red": 3,
}


def normalize_name(raw: str) -> str:
    """Normalize a medicine or allergy string for deterministic lookup."""
    cleaned = raw.strip().lower()
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned


def parse_bool(value: str) -> bool:
    return value.strip().lower() == "true"


@dataclass(frozen=True)
class BrandRule:
    brand: str
    ingredient: str
    source_link: str
    verified: bool


@dataclass(frozen=True)
class InteractionRule:
    ingredient_a: str
    ingredient_b: str
    severity: ReasonSeverity
    message: str
    source_link: str
    verified: bool


@dataclass(frozen=True)
class AllergyGroupRule:
    ingredient: str
    allergy_group: str
    source_link: str
    verified: bool


@dataclass(frozen=True)
class MedicineInputItem:
    name: str
    confirmed: bool = True
    confidence: float | None = None


@dataclass(frozen=True)
class ResolvedMedicine:
    input_name: str
    ingredient: str | None
    known: bool
    confirmed: bool


@dataclass(frozen=True)
class SafetyReason:
    type: ReasonType
    severity: ReasonSeverity
    title: str
    what: str
    why: str
    what_to_do: str
    medicines: list[str]
    source_link: str
    verified: bool


@dataclass(frozen=True)
class SafetyCheckResult:
    status: Status
    message: str
    reasons: list[SafetyReason]
    resolved_medicines: list[ResolvedMedicine]


class SafetyRulesEngine:
    """Deterministic CSV-backed medication safety rules engine.

    Fixed rules decide every safety outcome. Unknown, empty, or unconfirmed
    medicines always return grey (or higher if a red/yellow risk is also found)
    and never return green.
    """

    def __init__(self, data_dir: Path | None = None) -> None:
        self.data_dir = data_dir or (Path(__file__).resolve().parent.parent / "data")
        self.brands: dict[str, BrandRule] = {}
        self.interactions: dict[tuple[str, str], InteractionRule] = {}
        self.allergy_groups: dict[str, list[AllergyGroupRule]] = {}
        self.known_ingredients: set[str] = set()
        self._load_csv_data()

    def _load_csv_data(self) -> None:
        brands_path = self.data_dir / "brands.csv"
        with brands_path.open("r", encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                brand_key = normalize_name(row["brand"])
                ingredient_key = normalize_name(row["ingredient"])
                if not brand_key or not ingredient_key:
                    continue
                self.brands[brand_key] = BrandRule(
                    brand=row["brand"].strip(),
                    ingredient=ingredient_key,
                    source_link=row.get("source_link", "").strip(),
                    verified=parse_bool(row.get("verified", "false")),
                )
                self.known_ingredients.add(ingredient_key)

        interactions_path = self.data_dir / "interactions.csv"
        with interactions_path.open("r", encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                a = normalize_name(row["ingredient_a"])
                b = normalize_name(row["ingredient_b"])
                if not a or not b:
                    continue
                pair = tuple(sorted((a, b)))
                sev_raw = normalize_name(row.get("severity", "red"))
                severity: ReasonSeverity = (
                    sev_raw if sev_raw in ("red", "yellow", "grey") else "red"
                )
                self.interactions[(pair[0], pair[1])] = InteractionRule(
                    ingredient_a=a,
                    ingredient_b=b,
                    severity=severity,
                    message=row.get("message", "").strip(),
                    source_link=row.get("source_link", "").strip(),
                    verified=parse_bool(row.get("verified", "false")),
                )
                self.known_ingredients.add(a)
                self.known_ingredients.add(b)

        allergy_path = self.data_dir / "allergy_groups.csv"
        with allergy_path.open("r", encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                ingredient = normalize_name(row["ingredient"])
                group = normalize_name(row["allergy_group"])
                if not ingredient or not group:
                    continue
                rule = AllergyGroupRule(
                    ingredient=ingredient,
                    allergy_group=group,
                    source_link=row.get("source_link", "").strip(),
                    verified=parse_bool(row.get("verified", "false")),
                )
                self.allergy_groups.setdefault(ingredient, []).append(rule)
                self.known_ingredients.add(ingredient)

    def green_message(self) -> str:
        pair_count = len(self.interactions)
        return (
            f"No known problem found in our checked list of {pair_count} pairs. "
            "This is not a complete check."
        )

    def _resolve_medicine(self, item: MedicineInputItem) -> ResolvedMedicine:
        norm = normalize_name(item.name)
        is_confirmed = item.confirmed and (
            item.confidence is None or item.confidence >= CONFIDENCE_THRESHOLD
        )

        if not norm:
            return ResolvedMedicine(
                input_name=item.name,
                ingredient=None,
                known=False,
                confirmed=False,
            )

        if norm in self.brands:
            return ResolvedMedicine(
                input_name=item.name.strip(),
                ingredient=self.brands[norm].ingredient,
                known=True,
                confirmed=is_confirmed,
            )

        if norm in self.known_ingredients:
            return ResolvedMedicine(
                input_name=item.name.strip(),
                ingredient=norm,
                known=True,
                confirmed=is_confirmed,
            )

        return ResolvedMedicine(
            input_name=item.name.strip(),
            ingredient=None,
            known=False,
            confirmed=is_confirmed,
        )

    def check(
        self,
        medicines: list[MedicineInputItem],
        allergies: list[str] | None = None,
    ) -> SafetyCheckResult:
        cleaned_items = [m for m in medicines if m.name and m.name.strip()]
        if not cleaned_items:
            return SafetyCheckResult(
                status="grey",
                message="No medicines were provided to check.",
                reasons=[
                    SafetyReason(
                        type="empty",
                        severity="grey",
                        title="No medicines provided",
                        what="There are no medicine names to check.",
                        why="A safety check cannot return green without at least one confirmed, known medicine.",
                        what_to_do="Add at least one medicine name and run the check again.",
                        medicines=[],
                        source_link="",
                        verified=False,
                    )
                ],
                resolved_medicines=[],
            )

        normalized_allergies = {
            normalize_name(a) for a in (allergies or []) if a and a.strip()
        }

        resolved = [self._resolve_medicine(item) for item in cleaned_items]
        reasons: list[SafetyReason] = []

        # 1. Unconfirmed / smudged / low-confidence medicines -> grey
        for med in resolved:
            if not med.confirmed:
                reasons.append(
                    SafetyReason(
                        type="unconfirmed",
                        severity="grey",
                        title="Medicine name needs confirmation",
                        what=f'"{med.input_name}" is unclear or not yet confirmed.',
                        why="Unclear or smudged names can lead to checking the wrong medicine.",
                        what_to_do="Confirm the exact medicine name from the pack or prescription before relying on this check.",
                        medicines=[med.input_name],
                        source_link="",
                        verified=False,
                    )
                )

        # 2. Unknown medicines -> grey (never green)
        for med in resolved:
            if not med.known:
                reasons.append(
                    SafetyReason(
                        type="unknown",
                        severity="grey",
                        title="We could not check this medicine",
                        what=f'"{med.input_name}" is not in our checked medicine list.',
                        why="Missing or unknown medicines cannot be assumed safe.",
                        what_to_do="Ask your doctor or pharmacist to check this medicine for you.",
                        medicines=[med.input_name],
                        source_link="",
                        verified=False,
                    )
                )

        known_confirmed = [m for m in resolved if m.known and m.confirmed and m.ingredient]

        # 3. Allergy checks -> red
        for med in known_confirmed:
            assert med.ingredient is not None
            # Direct ingredient match against user's allergy list
            if med.ingredient in normalized_allergies:
                reasons.append(
                    SafetyReason(
                        type="allergy",
                        severity="red",
                        title="Allergy alert",
                        what=f"{med.input_name} contains {med.ingredient}, which is listed in your allergies.",
                        why="Taking a medicine you are allergic to can cause a serious reaction.",
                        what_to_do="Do not take this medicine until you speak with your doctor or pharmacist.",
                        medicines=[med.input_name],
                        source_link="",
                        verified=False,
                    )
                )

            # Allergy group match (e.g., amoxicillin -> penicillin)
            for group_rule in self.allergy_groups.get(med.ingredient, []):
                if group_rule.allergy_group in normalized_allergies:
                    reasons.append(
                        SafetyReason(
                            type="allergy",
                            severity="red",
                            title="Allergy alert",
                            what=f"{med.input_name} ({med.ingredient}) belongs to the {group_rule.allergy_group} group, which is in your allergies.",
                            why=f"People with a {group_rule.allergy_group} allergy can react to medicines in the same group.",
                            what_to_do="Do not take this medicine until you speak with your doctor or pharmacist.",
                            medicines=[med.input_name],
                            source_link=group_rule.source_link,
                            verified=group_rule.verified,
                        )
                    )

        # 4. Drug-drug interaction checks (pairwise) -> rule severity (red/yellow)
        seen_pairs: set[tuple[str, str]] = set()
        for i in range(len(known_confirmed)):
            for j in range(i + 1, len(known_confirmed)):
                ing_a = known_confirmed[i].ingredient
                ing_b = known_confirmed[j].ingredient
                assert ing_a is not None and ing_b is not None
                if ing_a == ing_b:
                    continue
                pair = (min(ing_a, ing_b), max(ing_a, ing_b))
                if pair in seen_pairs:
                    continue
                rule = self.interactions.get(pair)
                if rule:
                    seen_pairs.add(pair)
                    reasons.append(
                        SafetyReason(
                            type="interaction",
                            severity=rule.severity,
                            title="Medicines that clash",
                            what=f"{known_confirmed[i].input_name} and {known_confirmed[j].input_name} clash.",
                            why=rule.message or f"{ing_a} and {ing_b} have a recorded interaction.",
                            what_to_do="Do not take these together until you speak with your doctor or pharmacist.",
                            medicines=[
                                known_confirmed[i].input_name,
                                known_confirmed[j].input_name,
                            ],
                            source_link=rule.source_link,
                            verified=rule.verified,
                        )
                    )

        # 5. Duplicate ingredient checks -> yellow
        by_ingredient: dict[str, list[ResolvedMedicine]] = {}
        for med in known_confirmed:
            assert med.ingredient is not None
            by_ingredient.setdefault(med.ingredient, []).append(med)

        for ingredient, meds in by_ingredient.items():
            if len(meds) > 1:
                names = [m.input_name for m in meds]
                brand_rule = self.brands.get(normalize_name(names[0]))
                reasons.append(
                    SafetyReason(
                        type="duplicate",
                        severity="yellow",
                        title="Same ingredient twice",
                        what=f"{' and '.join(names)} both contain {ingredient}.",
                        why=f"Taking more than one medicine with {ingredient} can accidentally double your dose.",
                        what_to_do="Check with your pharmacist or doctor before taking both.",
                        medicines=names,
                        source_link=brand_rule.source_link if brand_rule else "",
                        verified=brand_rule.verified if brand_rule else False,
                    )
                )

        if not reasons:
            return SafetyCheckResult(
                status="green",
                message=self.green_message(),
                reasons=[],
                resolved_medicines=resolved,
            )

        # Overall status: highest severity among reasons (red > yellow > grey)
        overall: Status = "grey"
        for reason in reasons:
            if SEVERITY_RANK[reason.severity] > SEVERITY_RANK[overall]:
                overall = reason.severity

        summary_messages: dict[Status, str] = {
            "red": "Do not take these together until you speak with your doctor or pharmacist.",
            "yellow": "Check with your doctor or pharmacist before taking these.",
            "grey": "We could not check every medicine. Confirm with your doctor or pharmacist.",
            "green": self.green_message(),
        }

        return SafetyCheckResult(
            status=overall,
            message=summary_messages[overall],
            reasons=reasons,
            resolved_medicines=resolved,
        )
