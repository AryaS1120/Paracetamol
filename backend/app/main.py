from __future__ import annotations

from collections.abc import Mapping
from dataclasses import asdict
import os
from typing import Literal, Union

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.chatbot import (
    ChatRequest,
    ChatTurnResult,
    DailyCapLimiter,
    process_chat_turn,
    stream_chat_turn,
)
from app.engine import MedicineInputItem, PatientContext, SafetyRulesEngine
from app.evaluator import run_evaluation
from app.medicine_info import (
    MedicineInfoRequest,
    MedicineInfoResponse,
    get_medicine_info,
)
from app.prescription_scanner import (
    MAX_UPLOAD_BYTES,
    ScanPrescriptionResponse,
    SlidingWindowRateLimiter,
    UploadValidationError,
    load_backend_env,
    scan_prescription_image,
)

load_backend_env()


class MedicineItemPayload(BaseModel):
    name: str
    confirmed: bool = True
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)


class CheckRequest(BaseModel):
    medicines: list[Union[str, MedicineItemPayload]] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    age: int | None = Field(default=None, ge=0, le=130)
    kidney_notes: str = ""
    liver_notes: str = ""
    conditions: list[str] = Field(default_factory=list)
    pregnant: bool | None = None
    breastfeeding: bool | None = None
    alcohol_use: bool | None = None


class ReasonResponse(BaseModel):
    type: Literal[
        "interaction",
        "duplicate",
        "allergy",
        "contraindication",
        "food_alcohol",
        "unknown",
        "unconfirmed",
        "empty",
    ]
    severity: Literal["red", "yellow", "grey"]
    title: str
    what: str
    why: str
    what_to_do: str
    medicines: list[str]
    source_link: str
    verified: bool
    is_example: bool = False


class FoodAlcoholCautionResponse(BaseModel):
    medicine: str
    ingredient: str
    trigger_type: Literal["food", "alcohol"]
    trigger_label: str
    severity: Literal["red", "yellow", "grey"]
    message: str
    what_to_do: str
    is_example: bool
    source_link: str
    verified: bool


class GenericAlternativeResponse(BaseModel):
    medicine: str
    generic_name: str
    note: str
    is_example: bool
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
    food_alcohol_cautions: list[FoodAlcoholCautionResponse] = Field(default_factory=list)
    generic_alternatives: list[GenericAlternativeResponse] = Field(default_factory=list)


engine = SafetyRulesEngine()

scan_rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.environ.get("SCAN_RATE_LIMIT_MAX", "10")),
    window_seconds=int(os.environ.get("SCAN_RATE_LIMIT_WINDOW_SECONDS", "60")),
)

chat_rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.environ.get("CHAT_RATE_LIMIT_MAX", "15")),
    window_seconds=int(os.environ.get("CHAT_RATE_LIMIT_WINDOW_SECONDS", "60")),
)

chat_daily_limiter = DailyCapLimiter(
    max_per_day=int(os.environ.get("CHAT_DAILY_LIMIT", "50")),
)

medicine_info_rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.environ.get("MEDICINE_INFO_RATE_LIMIT_MAX", "20")),
    window_seconds=int(os.environ.get("MEDICINE_INFO_RATE_LIMIT_WINDOW_SECONDS", "60")),
)

DEFAULT_LOCALHOST_ORIGIN_REGEX = r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"


def parse_cors_settings(
    env: Mapping[str, str] | None = None,
) -> tuple[list[str], str | None]:
    """Read allowed CORS origins from CORS_ALLOWED_ORIGINS (comma-separated)
    and optional CORS_ALLOW_ORIGIN_REGEX.

    Rejects wildcard '*' because credentials are enabled. Falls back to
    localhost-only regex when neither variable is set (local development).
    """
    source = os.environ if env is None else env
    raw_origins = (source.get("CORS_ALLOWED_ORIGINS") or "").strip()
    raw_regex = (source.get("CORS_ALLOW_ORIGIN_REGEX") or "").strip()

    origins: list[str] = []
    if raw_origins:
        for item in raw_origins.split(","):
            cleaned = item.strip().rstrip("/")
            if not cleaned or cleaned == "*":
                continue
            if cleaned.startswith("http://") or cleaned.startswith("https://"):
                origins.append(cleaned)

    origin_regex: str | None = raw_regex or None
    if not origins and not origin_regex:
        origin_regex = DEFAULT_LOCALHOST_ORIGIN_REGEX

    return origins, origin_regex


def configure_cors(
    target_app: FastAPI,
    env: Mapping[str, str] | None = None,
) -> tuple[list[str], str | None]:
    origins, origin_regex = parse_cors_settings(env)
    target_app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_origin_regex=origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    return origins, origin_regex


app = FastAPI(
    title="Paracetamol Safety Engine",
    version="0.1.0",
    description="Deterministic CSV-backed medication safety rules engine.",
)
app.state.scan_extractor = None
app.state.chat_responder = None
app.state.doctor_search_fn = None
app.state.medicine_info_responder = None

configure_cors(app)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/evaluation")
def get_evaluation() -> dict[str, object]:
    report = run_evaluation(engine=engine)
    return {
        "total_cases": report.total_cases,
        "passed_cases": report.passed_cases,
        "failed_cases": report.failed_cases,
        "red_precision": report.red_precision,
        "red_recall": report.red_recall,
        "false_greens": report.false_greens,
        "unknown_grey_passed": report.unknown_grey_passed,
        "unknown_grey_total": report.unknown_grey_total,
        "avg_response_ms": report.avg_response_ms,
        "cases": [asdict(c) for c in report.cases],
    }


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

    patient = PatientContext(
        age=payload.age,
        kidney_notes=payload.kidney_notes,
        liver_notes=payload.liver_notes,
        conditions=payload.conditions,
        pregnant=payload.pregnant,
        breastfeeding=payload.breastfeeding,
        alcohol_use=payload.alcohol_use,
    )
    result = engine.check(medicines=items, allergies=payload.allergies, patient=patient)
    return CheckResponse(
        status=result.status,
        message=result.message,
        reasons=[ReasonResponse(**asdict(r)) for r in result.reasons],
        resolved_medicines=[
            ResolvedMedicineResponse(**asdict(m)) for m in result.resolved_medicines
        ],
        food_alcohol_cautions=[
            FoodAlcoholCautionResponse(**asdict(c)) for c in result.food_alcohol_cautions
        ],
        generic_alternatives=[
            GenericAlternativeResponse(**asdict(g)) for g in result.generic_alternatives
        ],
    )


@app.post("/medicine-info", response_model=MedicineInfoResponse)
def medicine_info(
    request: Request,
    payload: MedicineInfoRequest,
) -> MedicineInfoResponse:
    client_ip = request.client.host if request.client else "unknown"
    allowed, retry_after = medicine_info_rate_limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many medicine info requests right now. Please wait a minute and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    return get_medicine_info(
        payload=payload,
        responder=getattr(app.state, "medicine_info_responder", None),
    )


@app.post("/scan-prescription", response_model=ScanPrescriptionResponse)
async def scan_prescription(
    request: Request,
    file: UploadFile = File(...),
) -> ScanPrescriptionResponse:
    client_ip = request.client.host if request.client else "unknown"
    allowed, retry_after = scan_rate_limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many prescription scans. Please wait a minute and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    # Read at most MAX_UPLOAD_BYTES + 1 byte to reject oversized uploads safely
    image_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    await file.close()

    try:
        return scan_prescription_image(
            image_bytes=image_bytes,
            declared_content_type=file.content_type,
            extractor=getattr(app.state, "scan_extractor", None),
        )
    except UploadValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


def _enforce_chat_limits(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    allowed, retry_after = chat_rate_limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many questions right now. Please wait a minute and try again.",
            headers={"Retry-After": str(retry_after)},
        )
    if not chat_daily_limiter.check(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Daily question limit reached for today. Please try again tomorrow or speak with a doctor or pharmacist.",
        )


@app.post("/chat", response_model=ChatTurnResult)
def health_chat(request: Request, payload: ChatRequest) -> ChatTurnResult:
    _enforce_chat_limits(request)
    return process_chat_turn(
        payload=payload,
        engine=engine,
        responder=getattr(app.state, "chat_responder", None),
        doctor_search_fn=getattr(app.state, "doctor_search_fn", None),
    )


@app.post("/chat/stream")
def health_chat_stream(request: Request, payload: ChatRequest) -> StreamingResponse:
    _enforce_chat_limits(request)
    result = process_chat_turn(
        payload=payload,
        engine=engine,
        responder=getattr(app.state, "chat_responder", None),
        doctor_search_fn=getattr(app.state, "doctor_search_fn", None),
    )
    return StreamingResponse(
        stream_chat_turn(result),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
