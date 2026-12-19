"""Device tokens hashed at rest. The raw token is returned only at bootstrap."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import uuid

from wellora.core.dates import now_iso
from wellora.db.connection import get_connection


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def issue_device() -> tuple[str, str]:
    user_id = str(uuid.uuid4())
    token = secrets.token_urlsafe(32)
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO device_tokens (user_id, token_hash, created_at) VALUES (?, ?, ?)",
            (user_id, hash_token(token), now_iso()),
        )
    return user_id, token


def resolve_user_id(token: str) -> str | None:
    digest = hash_token(token)
    with get_connection() as conn:
        row = conn.execute(
            "SELECT user_id, token_hash FROM device_tokens WHERE token_hash = ?",
            (digest,),
        ).fetchone()
    if not row:
        return None
    if not hmac.compare_digest(row["token_hash"], digest):
        return None
    return str(row["user_id"])


def revoke_user(user_id: str) -> None:
    with get_connection() as conn:
        conn.execute("DELETE FROM device_tokens WHERE user_id = ?", (user_id,))
