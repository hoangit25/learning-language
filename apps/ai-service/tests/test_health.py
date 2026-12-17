"""Health endpoint behaviour."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.config import Settings


def test_reports_degraded_without_provider_key(
    client_factory: Callable[..., TestClient],
) -> None:
    response = client_factory().get("/health")
    body = response.json()

    assert response.status_code == 200
    assert body["status"] == "degraded"
    assert body["service"] == "ai-service"
    assert body["provider"]["name"] == "openrouter"
    assert body["provider"]["configured"] is False


def test_reports_ok_with_provider_key_and_never_returns_the_key(
    client_factory: Callable[..., TestClient],
) -> None:
    secret = "sk-or-v1-super-secret-value"
    client = client_factory(app_settings=Settings(openrouter_api_key=secret))

    response = client.get("/health")
    body = response.json()

    assert response.status_code == 200
    assert body["status"] == "ok"
    assert body["provider"]["configured"] is True
    assert secret not in response.text
