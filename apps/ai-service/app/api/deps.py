"""Shared FastAPI dependencies."""

from typing import Annotated

from fastapi import Depends, Request

from ..config import Settings, get_settings
from ..providers.base import ChatProvider


def get_provider(request: Request) -> ChatProvider:
    """Provider instance bound to the application state (swappable in tests)."""
    return request.app.state.provider


def get_app_settings(request: Request) -> Settings:
    """Settings resolved when the app was created, falling back to the cached instance."""
    resolved = getattr(request.app.state, "settings", None)

    return resolved if isinstance(resolved, Settings) else get_settings()


SettingsDep = Annotated[Settings, Depends(get_app_settings)]
ProviderDep = Annotated[ChatProvider, Depends(get_provider)]
