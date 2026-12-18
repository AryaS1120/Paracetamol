from __future__ import annotations

from dataclasses import asdict
from typing import Literal, Union

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.engine import MedicineInputItem, SafetyRulesEngine


class MedicineItemPayload(BaseModel):
    name: str
    confirmed: bool = True
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)


class CheckRequest(BaseModel):
    medicines: list[Union[str, MedicineItemPayload]] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)


class ReasonResponse(BaseModel):
    type: Literal["interaction", "duplicate", "allergy", "unknown", "unconfirmed", "empty"]
    severity: Literal["red", "yellow", "grey"]
    title: str
    what: str
    why: str
    what_to_do: str
    medicines: list[str]
    source_link: str
    verified: bool


class ResolvedMedicineResponse(BaseModel):
    input_name: str
    ingredient: str | None
    known: bool
    confirmed: bool


class CheckResponse(BaseModel):
    status: Literal["red", "yellow", "green", "grey"]
    message: str
    reasons: list[ReasonResponse]
    resolved_medicines: list[ResolvedMedicineResponse]


engine = SafetyRulesEngine()

app = FastAPI(
    title="Paracetamol Safety Engine",
    version="0.1.0",
    description="Deterministic CSV-backed medication safety rules engine.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/check", response_model=CheckResponse)
def check_medicines(payload: CheckRequest) -> CheckResponse:
    items: list[MedicineInputItem] = []
    for entry in payload.medicines:
        if isinstance(entry, str):
            items.append(MedicineInputItem(name=entry))
        else:
            items.append(
                MedicineInputItem(
                    name=entry.name,
                    confirmed=entry.confirmed,
                    confidence=entry.confidence,
                )
            )

    result = engine.check(medicines=items, allergies=payload.allergies)
    return CheckResponse(
        status=result.status,
        message=result.message,
        reasons=[ReasonResponse(**asdict(r)) for r in result.reasons],
        resolved_medicines=[
            ResolvedMedicineResponse(**asdict(m)) for m in result.resolved_medicines
        ],
    )
