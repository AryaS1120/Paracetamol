from __future__ import annotations

import logging
import re

# Patterns for secrets that must NEVER appear in any backend log line
_SECRET_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"AIza[0-9A-Za-z_\-]{16,}"), "[REDACTED_API_KEY]"),
    (re.compile(r"AQ\.[0-9A-Za-z_\-]{20,}"), "[REDACTED_API_KEY]"),
    (re.compile(r"sb_(?:publishable|secret)_[0-9A-Za-z_\-]+"), "[REDACTED_SUPABASE_KEY]"),
    (
        re.compile(r"eyJ[0-9A-Za-z_\-]{10,}\.[0-9A-Za-z_\-]{10,}\.[0-9A-Za-z_\-]{10,}"),
        "[REDACTED_JWT]",
    ),
    (
        re.compile(
            r"(?i)(\b(?:api[_-]?key|x-goog-api-key|authorization|bearer|secret|token|key)\s*[:=]\s*)([^\s&\"',}\]]+)"
        ),
        r"\1[REDACTED]",
    ),
)


def redact_sensitive_text(text: str) -> str:
    """Scrub API keys, tokens, and auth headers from any log string."""
    cleaned = text
    for pattern, replacement in _SECRET_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned


class PrivacyRedactingFilter(logging.Filter):
    """Logging filter that strips secrets/tokens before any record is emitted.

    Combined with metadata-only request logging (method, path without query,
    status code, duration_ms), this ensures the backend never logs chat text,
    scan contents, API keys, or patient health data.
    """

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            rendered = record.getMessage()
            redacted = redact_sensitive_text(rendered)
            record.msg = redacted
            record.args = ()
            # Never emit raw tracebacks containing local payloads or headers
            if record.exc_info is not None:
                exc_type = record.exc_info[0]
                record.msg = f"{record.msg} (exc={exc_type.__name__ if exc_type else 'Exception'})"
                record.exc_info = None
                record.exc_text = None
        except Exception:
            record.msg = "[REDACTED_LOG_RECORD]"
            record.args = ()
            record.exc_info = None
            record.exc_text = None
        return True


def configure_safe_logging(level: int = logging.INFO) -> logging.Logger:
    """Configure privacy-safe metadata-only logging for Paracetamol backend.

    - Attaches PrivacyRedactingFilter to app, root, and uvicorn loggers.
    - Silences httpx/httpcore request logging to WARNING so outbound URLs,
      headers, and payloads to Gemini/Supabase are never logged.
    - Returns the dedicated `paracetamol.http` logger used for metadata-only
      request logs (method, path, status, duration_ms).
    """
    redactor = PrivacyRedactingFilter()

    app_logger = logging.getLogger("paracetamol")
    app_logger.setLevel(level)
    app_logger.propagate = False
    if not app_logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
        )
        handler.addFilter(redactor)
        app_logger.addHandler(handler)
    else:
        for h in app_logger.handlers:
            if not any(isinstance(f, PrivacyRedactingFilter) for f in h.filters):
                h.addFilter(redactor)

    if not any(isinstance(f, PrivacyRedactingFilter) for f in app_logger.filters):
        app_logger.addFilter(redactor)

    # Attach redactor to root & uvicorn loggers and silence noisy HTTP client logs
    for name in ("", "uvicorn", "uvicorn.error", "uvicorn.access"):
        target = logging.getLogger(name)
        if not any(isinstance(f, PrivacyRedactingFilter) for f in target.filters):
            target.addFilter(redactor)
        for h in target.handlers:
            if not any(isinstance(f, PrivacyRedactingFilter) for f in h.filters):
                h.addFilter(redactor)

    for noisy in ("httpx", "httpcore"):
        noisy_logger = logging.getLogger(noisy)
        noisy_logger.setLevel(logging.WARNING)
        if not any(isinstance(f, PrivacyRedactingFilter) for f in noisy_logger.filters):
            noisy_logger.addFilter(redactor)

    return logging.getLogger("paracetamol.http")
