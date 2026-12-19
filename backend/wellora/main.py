"""ASGI entrypoint: ``uvicorn wellora.main:app``."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from wellora.api.router import api_router
from wellora.core.config import settings
from wellora.core.errors import register_exception_handlers
from wellora.core.logging import configure_logging, logger
from wellora.core.security import SecurityHeadersMiddleware
from wellora.db.seed import init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    configure_logging()
    init_db()
    logger.info("Wellora API %s ready (db=%s)", settings.app_version, settings.db_path)
    yield


def create_app() -> FastAPI:
    docs = "/docs" if settings.enable_docs else None
    redoc = "/redoc" if settings.enable_docs else None
    openapi = "/openapi.json" if settings.enable_docs else None
    app = FastAPI(
        title=settings.app_title,
        description=settings.app_description,
        version=settings.app_version,
        lifespan=lifespan,
        docs_url=docs,
        redoc_url=redoc,
        openapi_url=openapi,
    )
    origins = [origin for origin in settings.cors_origins if origin != "*"]
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["http://localhost:8080"],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    register_exception_handlers(app)
    app.include_router(api_router)
    return app


app = create_app()
