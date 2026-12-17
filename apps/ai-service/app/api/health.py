"""Health endpoint for the AI adapter.

Reports whether a provider key is configured. No secret, token or key fragment is ever
included in the response.
"""

from fastapi import APIRouter

from ..schemas import HealthResponse, ProviderInfo
from .deps import SettingsDep

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health(settings: SettingsDep) -> HealthResponse:
    """Liveness plus provider readiness."""
    configured = settings.provider_configured

    return HealthResponse(
        status="ok" if configured else "degraded",
        version=settings.app_version,
        environment=settings.ai_service_env,
        provider=ProviderInfo(
            name="openrouter",
            configured=configured,
            base_url=settings.openrouter_base_url,
            default_model=settings.ai_default_model,
        ),
    )
