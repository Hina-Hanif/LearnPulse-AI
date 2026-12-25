"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env", override=False)

_PLACEHOLDER_KEYS = {
    "",
    "your_gemini_api_key_here",
    "changeme",
    "replace_me",
}


def _parse_cors_origins(raw: str) -> list[str]:
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


class Settings(BaseModel):
    """Typed runtime settings for the LearnPulse AI backend."""

    app_name: str = "LearnPulse AI API"
    app_env: str = Field(default="development")
    app_version: str = Field(default="0.1.0")
    gemini_api_key: str | None = Field(default=None, repr=False)
    gemini_model: str = Field(default="gemini-3.5-flash-lite")
    gemini_temperature: float = Field(default=0.2, ge=0.0, le=1.0)
    gemini_timeout_seconds: float = Field(default=30.0, ge=5.0, le=120.0)
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])
    max_pdf_size_mb: int = Field(default=10, ge=1, le=50)
    max_pdf_pages: int = Field(default=15, ge=1, le=100)

    @property
    def gemini_configured(self) -> bool:
        """Return True when a non-placeholder Gemini API key is present."""
        if not self.gemini_api_key:
            return False
        key = self.gemini_api_key.strip()
        return key.lower() not in _PLACEHOLDER_KEYS


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Build and cache application settings from environment variables."""
    return Settings(
        app_env=os.getenv("APP_ENV", "development"),
        app_version=os.getenv("APP_VERSION", "0.1.0"),
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
        gemini_temperature=float(os.getenv("GEMINI_TEMPERATURE", "0.2")),
        gemini_timeout_seconds=float(os.getenv("GEMINI_TIMEOUT_SECONDS", "30.0")),
        cors_origins=_parse_cors_origins(
            os.getenv("CORS_ORIGINS", "http://localhost:3000")
        ),
        max_pdf_size_mb=int(os.getenv("MAX_PDF_SIZE_MB", "10")),
        max_pdf_pages=int(os.getenv("MAX_PDF_PAGES", "15")),
    )


def clear_settings_cache() -> None:
    """Clear cached settings (useful for tests that override env vars)."""
    get_settings.cache_clear()
