from fastapi import APIRouter

from wellora.api.deps import CurrentUser
from wellora.core.config import settings
from wellora.core.rate_limit import enforce_rate_limit
from wellora.schemas.assistant import UserQuery
from wellora.services.assistant import assistant

router = APIRouter(tags=["Assistant"])


@router.post("/analyze_query")
def analyze_query(query: UserQuery, user_id: CurrentUser):
    enforce_rate_limit(f"analyze:{user_id}", settings.rate_limit_analyze)
    return {"status": "success", **assistant.reply(query.text, user_id)}
