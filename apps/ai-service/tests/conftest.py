"""Shared fixtures for the AI adapter test suite."""

from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.providers.base import ProviderRequest, ProviderResult, ProviderUsage


class FakeProvider:
    """Records calls and returns a canned result or raises a canned error."""

    name = "fake"

    def __init__(
        self,
        result: ProviderResult | None = None,
        error: Exception | None = None,
    ) -> None:
        self.result = result or ProviderResult(
            content="Xin chào",
            model="fake-model",
            usage=ProviderUsage(input_tokens=11, output_tokens=7, total_tokens=18),
        )
        self.error = error
        self.calls: list[ProviderRequest] = []

    async def complete(self, request: ProviderRequest) -> ProviderResult:
        self.calls.append(request)

        if self.error is not None:
            raise self.error

        return self.result


@pytest.fixture()
def settings() -> Settings:
    """Settings without a provider key so tests never reach the network."""
    return Settings(openrouter_api_key=None, ai_max_retries=1)


@pytest.fixture()
def client_factory(settings: Settings) -> Iterator[Callable[..., TestClient]]:
    """Builds TestClient instances with an optional fake provider."""
    clients: list[TestClient] = []

    def _create(
        provider: FakeProvider | None = None,
        *,
        app_settings: Settings | None = None,
        raise_server_exceptions: bool = True,
    ) -> TestClient:
        app = create_app(app_settings or settings)

        if provider is not None:
            app.state.provider = provider

        client = TestClient(app, raise_server_exceptions=raise_server_exceptions)
        clients.append(client)

        return client

    yield _create

    for client in clients:
        client.close()
