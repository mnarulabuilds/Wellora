"""In-memory fixed-window rate limiter.

Suitable for a single API process. Multiple uvicorn workers or replicas do not
share this map; put a reverse-proxy limiter in front of a scaled deployment.
"""

from __future__ import annotations

import time
from collections import defaultdict

from fastapi import HTTPException, Request, status

from wellora.core.config import settings

_buckets: dict[str, list[float]] = defaultdict(list)


def reset_rate_limits() -> None:
    _buckets.clear()


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip() or "unknown"
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_rate_limit(key: str, limit: int, window_sec: int | None = None) -> None:
    window = window_sec if window_sec is not None else settings.rate_limit_window_sec
    now = time.monotonic()
    hits = [stamp for stamp in _buckets[key] if now - stamp < window]
    if len(hits) >= limit:
        _buckets[key] = hits
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Try again later.",
        )
    hits.append(now)
    _buckets[key] = hits
