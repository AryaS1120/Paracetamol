from __future__ import annotations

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
from app.engine import MedicineInputItem, SafetyRulesEngine
from app.evaluator import run_evaluation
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

app = FastAPI(
    title="Paracetamol Safety Engine",
    version="0.1.0",
    description="Deterministic CSV-backed medication safety rules engine.",
)
app.state.scan_extractor = None
app.state.chat_responder = None
app.state.doctor_search_fn = None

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

    result = engine.check(medicines=items, allergies=payload.allergies)
    return CheckResponse(
        status=result.status,
        message=result.message,
        reasons=[ReasonResponse(**asdict(r)) for r in result.reasons],
        resolved_medicines=[
            ResolvedMedicineResponse(**asdict(m)) for m in result.resolved_medicines
        ],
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
