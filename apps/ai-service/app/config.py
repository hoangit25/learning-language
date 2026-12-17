"""Environment-driven configuration for the AI adapter.

Provider choice is OpenRouter (DEC-010). Quota, retry and timeout *policy* values are
still pending OD-AI-10, so the defaults below are configurable placeholders that mirror
the existing repository `.env.example`.
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Settings read from environment variables (case-insensitive)."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    ai_service_env: str = "development"
    app_name: str = "Polyglot Academy"
    app_version: str = "0.0.0"
    app_url: str = "http://localhost:3000"

    # Provider credentials. The key must never be logged or returned to a caller.
    openrouter_api_key: str | None = None
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    ai_default_model: str = "openai/gpt-4o-mini"
    ai_max_tokens: int = 4096
    ai_temperature: float = 0.7

    # Reliability knobs (final policy pending OD-AI-10).
    ai_timeout_ms: int = 30_000
    ai_max_retries: int = 3

    @property
    def provider_configured(self) -> bool:
        """True when a provider API key is available."""
        return bool(self.openrouter_api_key and self.openrouter_api_key.strip())

    @property
    def timeout_seconds(self) -> float:
        """Timeout expressed in seconds for httpx."""
        return self.ai_timeout_ms / 1000


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance used by the application and by dependency injection."""
    return Settings()
