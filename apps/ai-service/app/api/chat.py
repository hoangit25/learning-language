"""Chat completion endpoint.

NestJS has already authenticated the learner, checked the entitlement and reserved quota
before calling this endpoint. The adapter only validates, forwards and normalises.
"""

import time

from fastapi import APIRouter

from ..providers.base import ProviderMessage, ProviderRequest
from ..schemas import ChatRequest, ChatResponse, Usage
from .deps import ProviderDep, SettingsDep

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/chat", response_model=ChatResponse)
async def create_chat_completion(
    payload: ChatRequest,
    provider: ProviderDep,
    settings: SettingsDep,
) -> ChatResponse:
    """Return a normalised completion from the configured provider."""
    started = time.perf_counter()
    model = payload.model or settings.ai_default_model

    result = await provider.complete(
        ProviderRequest(
            messages=[
                ProviderMessage(role=message.role, content=message.content)
                for message in payload.messages
            ],
            model=model,
            temperature=payload.temperature if payload.temperature is not None else settings.ai_temperature,
            max_tokens=payload.max_tokens if payload.max_tokens is not None else settings.ai_max_tokens,
        )
    )

    latency_ms = int((time.perf_counter() - started) * 1000)

    return ChatResponse(
        content=result.content,
        model=result.model or model,
        provider=provider.name,
        request_id=payload.request_id,
        usage=Usage(
            input_tokens=result.usage.input_tokens,
            output_tokens=result.usage.output_tokens,
            total_tokens=result.usage.total_tokens,
        ),
        latency_ms=latency_ms,
    )
