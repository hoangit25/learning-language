"""FastAPI application factory for the AI adapter."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .api import chat, health
from .config import Settings, get_settings
from .errors import AiServiceError
from .providers.openrouter import OpenRouterProvider

logger = logging.getLogger(__name__)


def _error_payload(
    code: str,
    message: str,
    details: list[dict[str, object]] | None = None,
) -> dict[str, object]:
    return {"error": {"code": code, "message": message, "details": details}}


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application; tests pass explicit settings."""
    resolved = settings or get_settings()

    app = FastAPI(
        title=f"{resolved.app_name} AI Service",
        version=resolved.app_version,
        docs_url="/docs",
        redoc_url=None,
    )

    app.state.settings = resolved
    app.state.provider = OpenRouterProvider(resolved)

    app.include_router(health.router)
    app.include_router(chat.router)

    @app.exception_handler(AiServiceError)
    async def handle_ai_service_error(request: Request, exc: AiServiceError) -> JSONResponse:
        logger.warning("ai-service error code=%s path=%s", exc.code, request.url.path)

        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(exc.code, exc.message, exc.details),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        details = [
            {
                "field": ".".join(str(part) for part in error.get("loc", ())[1:]) or "body",
                "message": str(error.get("msg", "Invalid value")),
            }
            for error in exc.errors()
        ]

        return JSONResponse(
            status_code=400,
            content=_error_payload("VALIDATION_ERROR", "Request validation failed", details),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("unhandled ai-service error path=%s", request.url.path)

        return JSONResponse(
            status_code=500,
            content=_error_payload("INTERNAL_SERVER_ERROR", "Internal server error"),
        )

    return app


app = create_app()
