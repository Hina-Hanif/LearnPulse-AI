"""Health and readiness endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from config import get_settings
from schemas.common import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Return service liveness and non-sensitive configuration status."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        gemini_configured=settings.gemini_configured,
        storage_mode="in_memory",
    )
