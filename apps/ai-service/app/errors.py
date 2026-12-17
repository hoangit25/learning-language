"""Domain errors mapped to the approved API error codes (DEC-013).

The adapter never returns raw provider payloads: failures are translated into one of the
codes below so NestJS can map them to a user-safe response.
"""


class AiServiceError(Exception):
    """Base class for errors that are safe to expose to the calling service."""

    code: str = "INTERNAL_SERVER_ERROR"
    status_code: int = 500

    def __init__(
        self,
        message: str,
        *,
        details: list[dict[str, str]] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.details = details


class ProviderNotConfiguredError(AiServiceError):
    """No provider API key is configured, so AI features cannot run."""

    code = "SERVICE_UNAVAILABLE"
    status_code = 503

    def __init__(self) -> None:
        super().__init__("AI provider is not configured")


class ProviderTimeoutError(AiServiceError):
    """The provider did not answer within the configured timeout."""

    code = "EXTERNAL_PROVIDER_TIMEOUT"
    status_code = 504

    def __init__(self, message: str = "AI provider timed out") -> None:
        super().__init__(message)


class ProviderError(AiServiceError):
    """The provider returned an error, a rate limit or an unusable payload."""

    code = "EXTERNAL_PROVIDER_ERROR"
    status_code = 502

    def __init__(self, message: str = "AI provider error") -> None:
        super().__init__(message)
