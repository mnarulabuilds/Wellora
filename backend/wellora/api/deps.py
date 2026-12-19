"""Shared query-parameter and authentication dependencies."""

from datetime import date
from typing import Annotated

from fastapi import Cookie, Depends, Header, Query, Request

from wellora.core.errors import UnauthorizedError
from wellora.repositories import auth as auth_repo

OptionalDate = Annotated[date | None, Query(description="YYYY-MM-DD; defaults to today")]
SESSION_COOKIE = "wellora_session"


def _extract_token(authorization: str | None, cookie_token: str | None) -> str | None:
    if authorization:
        scheme, _, value = authorization.partition(" ")
        if scheme.lower() == "bearer" and value.strip():
            return value.strip()
    if cookie_token:
        return cookie_token
    return None


def require_user(
    request: Request,
    authorization: Annotated[str | None, Header()] = None,
    wellora_session: Annotated[str | None, Cookie()] = None,
) -> str:
    token = _extract_token(authorization, wellora_session)
    if not token:
        raise UnauthorizedError("Authentication required")
    user_id = auth_repo.resolve_user_id(token)
    if not user_id:
        raise UnauthorizedError("Invalid or expired token")
    request.state.user_id = user_id
    return user_id


CurrentUser = Annotated[str, Depends(require_user)]
