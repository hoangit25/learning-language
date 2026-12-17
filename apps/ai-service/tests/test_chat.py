"""Chat completion endpoint behaviour (provider mocked, no network)."""

from collections.abc import Callable

from fastapi.testclient import TestClient

from conftest import FakeProvider

VALID_BODY = {"messages": [{"role": "user", "content": "Giải thích thì hiện tại đơn"}]}


def test_returns_normalised_response(client_factory: Callable[..., TestClient]) -> None:
    provider = FakeProvider()
    client = client_factory(provider)

    response = client.post("/ai/chat", json={**VALID_BODY, "request_id": "req-1"})
    body = response.json()

    assert response.status_code == 200
    assert body["content"] == "Xin chào"
    assert body["provider"] == "fake"
    assert body["model"] == "fake-model"
    assert body["request_id"] == "req-1"
    assert body["usage"] == {"input_tokens": 11, "output_tokens": 7, "total_tokens": 18}
    assert body["latency_ms"] >= 0
    assert len(provider.calls) == 1


def test_applies_service_defaults(client_factory: Callable[..., TestClient]) -> None:
    provider = FakeProvider()
    client_factory(provider).post("/ai/chat", json=VALID_BODY)
    call = provider.calls[0]

    assert call.model == "openai/gpt-4o-mini"
    assert call.temperature == 0.7
    assert call.max_tokens == 4096
    assert call.messages[0].role == "user"


def test_forwards_explicit_overrides(client_factory: Callable[..., TestClient]) -> None:
    provider = FakeProvider()
    client_factory(provider).post(
        "/ai/chat",
        json={**VALID_BODY, "model": "google/gemini-2.0-flash", "temperature": 0.2, "max_tokens": 128},
    )
    call = provider.calls[0]

    assert call.model == "google/gemini-2.0-flash"
    assert call.temperature == 0.2
    assert call.max_tokens == 128
