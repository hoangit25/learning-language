"""Provider-agnostic request/response types and the provider protocol."""

from dataclasses import dataclass, field
from typing import Protocol, Sequence


@dataclass(frozen=True)
class ProviderMessage:
    """Minimal message shape forwarded to a provider."""

    role: str
    content: str


@dataclass(frozen=True)
class ProviderRequest:
    """Normalised completion request."""

    messages: Sequence[ProviderMessage]
    model: str
    temperature: float | None = None
    max_tokens: int | None = None


@dataclass(frozen=True)
class ProviderUsage:
    """Token usage as reported by the provider."""

    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0


@dataclass(frozen=True)
class ProviderResult:
    """Normalised completion result."""

    content: str
    model: str
    usage: ProviderUsage = field(default_factory=ProviderUsage)


class ChatProvider(Protocol):
    """Any provider adapter must implement this interface."""

    name: str

    async def complete(self, request: ProviderRequest) -> ProviderResult:
        """Return a normalised completion or raise an :class:`AiServiceError`."""
        ...
