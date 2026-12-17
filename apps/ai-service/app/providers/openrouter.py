"""OpenRouter adapter (DEC-010).

OpenRouter exposes an OpenAI-compatible HTTP API, so a small httpx client is enough and
no provider SDK is locked in. The API key is read from settings and never logged.
"""

import asyncio
import logging

import httpx

from ..config import Settings
from ..errors import ProviderError, ProviderNotConfiguredError, ProviderTimeoutError
from .base import ChatProvider, ProviderRequest, ProviderResult, ProviderUsage

logger = logging.getLogger(__name__)

RETRYABLE_STATUS_CODES = frozenset({429, 500, 502, 503, 504})
BASE_BACKOFF_SECONDS = 0.25


def _as_int(value: object) -> int:
    """Convert a provider usage value to a non-negative int without raising."""
    try:
        number = int(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return 0

    return number if number > 0 else 0


class OpenRouterProvider(ChatProvider):
    """Calls `POST /chat/completions` on OpenRouter."""

    name = "openrouter"

    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        self._settings = settings
        self._client = client

    async def complete(self, request: ProviderRequest) -> ProviderResult:
        if not self._settings.provider_configured:
            raise ProviderNotConfiguredError()

        url = f"{self._settings.openrouter_base_url.rstrip('/')}/chat/completions"
        payload: dict[str, object] = {
            "model": request.model,
            "messages": [{"role": message.role, "content": message.content} for message in request.messages],
        }

        if request.temperature is not None:
            payload["temperature"] = request.temperature
        if request.max_tokens is not None:
            payload["max_tokens"] = request.max_tokens

        headers = {
            "Authorization": f"Bearer {self._settings.openrouter_api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

        owns_client = self._client is None
        client = self._client or httpx.AsyncClient(timeout=self._settings.timeout_seconds)
        attempts = max(1, self._settings.ai_max_retries + 1)

        try:
            for attempt in range(1, attempts + 1):
                try:
                    response = await client.post(
                        url,
                        json=payload,
                        headers=headers,
                        timeout=self._settings.timeout_seconds,
                    )
                except httpx.TimeoutException as exc:
                    if attempt < attempts:
                        await self._backoff(attempt)
                        continue
                    raise ProviderTimeoutError() from exc
                except httpx.HTTPError as exc:
                    raise ProviderError("AI provider request failed") from exc

                if response.status_code == httpx.codes.OK:
                    return self._parse(response, request.model)

                if response.status_code in RETRYABLE_STATUS_CODES and attempt < attempts:
                    logger.warning(
                        "provider retryable status %s (attempt %s/%s)",
                        response.status_code,
                        attempt,
                        attempts,
                    )
                    await self._backoff(attempt)
                    continue

                raise ProviderError(f"AI provider returned status {response.status_code}")
        finally:
            if owns_client:
                await client.aclose()

        raise ProviderError("AI provider request failed")

    async def _backoff(self, attempt: int) -> None:
        await asyncio.sleep(BASE_BACKOFF_SECONDS * (2 ** (attempt - 1)))

    def _parse(self, response: httpx.Response, requested_model: str) -> ProviderResult:
        try:
            data = response.json()
        except ValueError as exc:
            raise ProviderError("AI provider returned an invalid payload") from exc

        if not isinstance(data, dict):
            raise ProviderError("AI provider returned an unexpected payload")

        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            raise ProviderError("AI provider returned an unexpected payload")

        first_choice = choices[0]
        message = first_choice.get("message") if isinstance(first_choice, dict) else None
        content = message.get("content") if isinstance(message, dict) else None

        if not isinstance(content, str) or not content.strip():
            raise ProviderError("AI provider returned an empty response")

        usage_raw = data.get("usage")
        usage_data = usage_raw if isinstance(usage_raw, dict) else {}
        usage = ProviderUsage(
            input_tokens=_as_int(usage_data.get("prompt_tokens")),
            output_tokens=_as_int(usage_data.get("completion_tokens")),
            total_tokens=_as_int(usage_data.get("total_tokens")),
        )

        model = data.get("model")
        return ProviderResult(
            content=content.strip(),
            model=model if isinstance(model, str) and model else requested_model,
            usage=usage,
        )
