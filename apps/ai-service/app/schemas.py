"""Request and response models for the AI adapter.

These models describe the internal contract between NestJS and FastAPI. Quota and
entitlement decisions belong to NestJS (docs/08 section 2); the adapter performs
validation, provider normalisation and error mapping only.
"""

from typing import Literal

from pydantic import BaseModel, Field

ChatRole = Literal["system", "user", "assistant"]


class ChatMessage(BaseModel):
    """A single conversation message."""

    role: ChatRole
    content: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    """Normalised request coming from the NestJS AI gateway."""

    messages: list[ChatMessage] = Field(min_length=1, max_length=50)
    request_type: str = Field(default="chat", min_length=1, max_length=50)
    request_id: str | None = Field(default=None, max_length=100)
    model: str | None = Field(default=None, max_length=100)
    temperature: float | None = Field(default=None, ge=0, le=2)
    max_tokens: int | None = Field(default=None, ge=1, le=8192)


class Usage(BaseModel):
    """Token usage reported by the provider (zero when the provider omits it)."""

    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0


class ChatResponse(BaseModel):
    """Normalised provider response."""

    content: str
    model: str
    provider: str
    request_id: str | None = None
    usage: Usage
    latency_ms: int


class ProviderInfo(BaseModel):
    """Non-secret provider metadata for the health endpoint."""

    name: str
    configured: bool
    base_url: str
    default_model: str


class HealthResponse(BaseModel):
    """Liveness and readiness information for the adapter."""

    status: Literal["ok", "degraded"]
    service: str = "ai-service"
    version: str
    environment: str
    provider: ProviderInfo


class ErrorDetail(BaseModel):
    """Field-level problem entry."""

    field: str | None = None
    message: str


class ErrorBody(BaseModel):
    """Error payload using the approved error codes (DEC-013)."""

    code: str
    message: str
    details: list[ErrorDetail] | None = None


class ErrorResponse(BaseModel):
    """Envelope returned for every failed request."""

    error: ErrorBody
