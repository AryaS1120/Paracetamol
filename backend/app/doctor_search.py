from __future__ import annotations

import logging
import os
from typing import Any, Callable
from urllib.parse import urlsplit

import httpx
from pydantic import BaseModel, Field

from app.prescription_scanner import load_backend_env

logger = logging.getLogger("paracetamol.doctor_search")


class PublicDoctorCard(BaseModel):
    """Strict public doctor projection — NEVER includes registration_number or coordinates."""

    name: str
    speciality: str
    city: str
    languages: list[str] = Field(default_factory=list)
    consultation_mode: str = "both"
    distance_km: float | None = None
    is_demo: bool = False


class DoctorSearchParams(BaseModel):
    speciality: str | None = None
    city: str | None = None
    language: str | None = None
    lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    limit: int = Field(default=5, ge=1, le=20)


class DoctorSearchMeta(BaseModel):
    performed: bool = False
    speciality: str | None = None
    city: str | None = None
    language: str | None = None
    used_location: bool = False
    requested_specific_name: str | None = None
    total_found: int = 0
    error: str | None = None


DoctorSearchFn = Callable[[DoctorSearchParams], list[dict[str, Any]]]


def to_coarse_distance_band(raw_km: Any) -> float | None:
    """Quantize distance to coarse bands (2, 5, 10, 25, 50, 100 km); None beyond 100 km."""
    if not isinstance(raw_km, (int, float)) or raw_km != raw_km or raw_km < 0:
        return None
    val = float(raw_km)
    if val <= 2.0:
        return 2.0
    if val <= 5.0:
        return 5.0
    if val <= 10.0:
        return 10.0
    if val <= 25.0:
        return 25.0
    if val <= 50.0:
        return 50.0
    if val <= 100.0:
        return 100.0
    return None


def sanitize_public_doctor_rows(raw_rows: list[dict[str, Any]]) -> list[PublicDoctorCard]:
    """Strictly project only public fields for real approved doctors — defensively strip demo rows, registration_number, address, coords."""
    cards: list[PublicDoctorCard] = []
    for row in raw_rows:
        if not isinstance(row, dict):
            continue
        # Never return fictional demo doctors in real search results
        if bool(row.get("is_demo", False)):
            continue
        # Never allow unapproved rows if a test/source ever supplies a status column
        status_val = row.get("status")
        if status_val is not None and str(status_val).strip().lower() != "approved":
            continue

        name = str(row.get("name") or row.get("full_name") or "").strip()
        if not name:
            continue

        raw_langs = row.get("languages")
        langs = (
            [str(x).strip() for x in raw_langs if str(x).strip()]
            if isinstance(raw_langs, list)
            else []
        )

        dist = to_coarse_distance_band(row.get("distance_km"))

        cards.append(
            PublicDoctorCard(
                name=name,
                speciality=str(row.get("speciality") or "").strip(),
                city=str(row.get("city") or "").strip(),
                languages=langs,
                consultation_mode=str(row.get("consultation_mode") or "both").strip(),
                distance_km=dist,
                is_demo=bool(row.get("is_demo", False)),
            )
        )
    return cards


def normalize_supabase_project_url(raw_url: str) -> str:
    """Normalize SUPABASE_URL to the project origin (scheme://host[:port]).

    Strips accidental trailing paths such as '/rest/v1/' or '/auth/v1' so
    appending '/rest/v1/rpc/search_approved_doctors' never doubles '/rest/v1'.
    """
    cleaned = (raw_url or "").strip().strip('"').strip("'").rstrip("/")
    if not cleaned:
        return ""
    parsed = urlsplit(cleaned)
    if parsed.scheme in ("http", "https") and parsed.netloc:
        return f"{parsed.scheme}://{parsed.netloc}"
    return cleaned


def call_supabase_search_approved_doctors(
    params: DoctorSearchParams,
    timeout_seconds: float = 10.0,
) -> list[dict[str, Any]]:
    """Call public.search_approved_doctors via Supabase REST RPC using the publishable key only."""
    load_backend_env()
    supabase_url = normalize_supabase_project_url(
        os.environ.get("SUPABASE_URL") or os.environ.get("VITE_SUPABASE_URL") or ""
    )
    publishable_key = (
        os.environ.get("SUPABASE_PUBLISHABLE_KEY")
        or os.environ.get("VITE_SUPABASE_PUBLISHABLE_KEY")
        or ""
    ).strip()

    if not supabase_url or not publishable_key:
        logger.warning("doctor_search_unconfigured")
        return []

    url = f"{supabase_url}/rest/v1/rpc/search_approved_doctors"
    body: dict[str, Any] = {
        "p_speciality": params.speciality,
        "p_city": params.city,
        "p_language": params.language,
        "p_lat": params.lat,
        "p_lng": params.lng,
        "p_limit": params.limit,
    }

    with httpx.Client(timeout=timeout_seconds) as client:
        resp = client.post(
            url,
            headers={
                "apikey": publishable_key,
                "Authorization": f"Bearer {publishable_key}",
                "Content-Type": "application/json",
            },
            json=body,
        )
        resp.raise_for_status()
        data = resp.json()

    return data if isinstance(data, list) else []


def run_find_doctors(
    params: DoctorSearchParams,
    search_fn: DoctorSearchFn | None = None,
) -> tuple[list[PublicDoctorCard], str | None]:
    """Execute doctor lookup and return strictly sanitized public cards.

    Never hides errors silently: keeps the plain fallback message for users,
    and logs ONLY the HTTP status code (or exception type) with no secrets or bodies.
    """
    try:
        raw_rows = (
            search_fn(params)
            if search_fn is not None
            else call_supabase_search_approved_doctors(params)
        )
        return sanitize_public_doctor_rows(raw_rows), None
    except httpx.HTTPStatusError as exc:
        logger.warning("doctor_search_http_error status=%s", exc.response.status_code)
        return [], "Could not search the doctor directory right now."
    except Exception as exc:
        logger.warning("doctor_search_failed exc_type=%s", type(exc).__name__)
        return [], "Could not search the doctor directory right now."
