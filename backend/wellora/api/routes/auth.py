from fastapi import APIRouter, Request, Response

from wellora.api.deps import SESSION_COOKIE, CurrentUser
from wellora.core.config import settings
from wellora.core.rate_limit import client_ip, enforce_rate_limit
from wellora.repositories import auth as auth_repo

router = APIRouter(prefix="/auth", tags=["Auth"])


def _set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
        max_age=60 * 60 * 24 * 365,
    )


@router.post("/bootstrap")
def bootstrap(request: Request, response: Response):
    enforce_rate_limit(f"auth:{client_ip(request)}", settings.rate_limit_auth)
    user_id, token = auth_repo.issue_device()
    _set_session_cookie(response, token)
    return {"user_id": user_id, "token": token, "token_type": "bearer"}


@router.get("/me")
def me(user_id: CurrentUser):
    return {"user_id": user_id}
