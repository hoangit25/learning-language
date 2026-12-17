"""OpenRouter adapter: retries, timeouts, payload normalisation (no network)."""

import asyncio
from collections.abc import Callable

import httpx
import pytest

from app.config import Settings
from app.errors import ProviderError, ProviderNotConfiguredError, ProviderTimeoutError
from app.providers.base import ProviderMessage, ProviderRequest
from app.providers.openrouter import OpenRouterProvider


def _settings(**overrides: object) -> Settings:
    values: dict[str, object] = {
        "openrouter_api_key": "sk-test-key",
        "ai_max_retries": 1,
        "ai_timeout_ms": 1000,
    }
    values.update(overrides)

    return Settings(**values)  # type: ignore[arg-type]


def _request(model: str = "openai/gpt-4o-mini") -> ProviderRequest:
    return ProviderRequest(
        messages=[ProviderMessage(role="user", content="xin chào")],
        model=model,
        temperature=0.3,
        max_tokens=64,
    )


def _success_payload() -> dict[str, object]:
    return {
        "model": "openai/gpt-4o-mini",
        "choices": [{"message": {"content": "  Nội dung trả lời  "}}],
        "usage": {"prompt_tokens": 5, "completion_tokens": 6, "total_tokens": 11},
    }


@pytest.fixture()
def make_provider() -> Callable[..., OpenRouterProvider]:
    """Creates providers backed by an httpx MockTransport; closes clients afterwards."""
    clients: list[httpx.AsyncClient] = []

    def _make(
        handler: Callable[[httpx.Request], httpx.Response],
        settings: Settings | None = None,
    ) -> OpenRouterProvider:
        client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        clients.append(client)

        return OpenRouterProvider(settings or _settings(), client=client)

    yield _make

    for client in clients:
        asyncio.run(client.aclose())


def _complete(provider: OpenRouterProvider, request: ProviderRequest | None = None):
    return asyncio.run(provider.complete(request or _request()))


def test_retries_retryable_status_then_succeeds(make_provider: Callable[..., OpenRouterProvider]) -> None:
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)

        if len(calls) == 1:
            return httpx.Response(503, json={"error": "unavailable"})

        return httpx.Response(200, json=_success_payload())

    result = _complete(make_provider(handler))

    assert len(calls) == 2
    assert result.content == "Nội dung trả lời"
    assert result.model == "openai/gpt-4o-mini"
    assert result.usage.input_tokens == 5
    assert result.usage.output_tokens == 6
    assert result.usage.total_tokens == 11


def test_sends_bearer_token_and_no_secret_in_result(
    make_provider: Callable[..., OpenRouterProvider],
) -> None:
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)

        return httpx.Response(200, json=_success_payload())

    result = _complete(make_provider(handler))
    sent = captured[0]

    assert sent.headers["authorization"] == "Bearer sk-test-key"
    assert str(sent.url) == "https://openrouter.ai/api/v1/chat/completions"
    assert "sk-test-key" not in str(result)


def test_does_not_retry_client_errors(make_provider: Callable[..., OpenRouterProvider]) -> None:
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)

        return httpx.Response(400, json={"error": "bad request"})

    with pytest.raises(ProviderError):
        _complete(make_provider(handler))

    assert len(calls) == 1


def test_timeout_is_retried_then_mapped(make_provider: Callable[..., OpenRouterProvider]) -> None:
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        raise httpx.ReadTimeout("timed out", request=request)

    with pytest.raises(ProviderTimeoutError):
        _complete(make_provider(handler))

    assert len(calls) == 2


def test_missing_key_raises_not_configured() -> None:
    provider = OpenRouterProvider(_settings(openrouter_api_key=None))

    with pytest.raises(ProviderNotConfiguredError):
        _complete(provider)


def test_empty_choices_are_rejected(make_provider: Callable[..., OpenRouterProvider]) -> None:
    provider = make_provider(lambda request: httpx.Response(200, json={"choices": []}))

    with pytest.raises(ProviderError):
        _complete(provider)


def test_blank_content_is_rejected(make_provider: Callable[..., OpenRouterProvider]) -> None:
    provider = make_provider(
        lambda request: httpx.Response(
            200,
            json={"choices": [{"message": {"content": "   "}}]},
        )
    )

    with pytest.raises(ProviderError):
        _complete(provider)


def test_invalid_json_is_rejected(make_provider: Callable[..., OpenRouterProvider]) -> None:
    provider = make_provider(
        lambda request: httpx.Response(200, content=b"not-json", headers={"content-type": "application/json"})
    )

    with pytest.raises(ProviderError):
        _complete(provider)
