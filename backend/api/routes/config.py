"""Non-sensitive backend configuration status endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from config import Settings, get_settings
from schemas.common import ConfigStatusResponse

router = APIRouter()


@router.get("/config/status", response_model=ConfigStatusResponse)
async def config_status(
    settings: Settings = Depends(get_settings),
) -> ConfigStatusResponse:
    """Report backend readiness and Gemini configuration status without exposing secrets."""
    configured = settings.gemini_configured
    message = (
        f"Gemini API is configured and ready (model: {settings.gemini_model})."
        if configured
        else (
            "Backend is running, but GEMINI_API_KEY is not configured. "
            "Add a valid GEMINI_API_KEY in backend/.env to enable live AI requests."
        )
    )
    return ConfigStatusResponse(
        service=settings.app_name,
        environment=settings.app_env,
        gemini_configured=configured,
        gemini_model=settings.gemini_model,
        ready_for_ai_requests=configured,
        storage_mode="in_memory",
        orchestrator_enabled=True,
        agents_registered=[
            "assessment_agent",
            "barrier_analysis_agent",
            "intervention_agent",
        ],
        message=message,
    )
