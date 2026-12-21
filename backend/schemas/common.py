"""Core domain enums and shared API response schemas."""

from __future__ import annotations

from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field

NON_DIAGNOSTIC_DISCLAIMER = (
    "Educational assessment support only. Classifications represent possible "
    "evidence for teacher review and do not diagnose learning disabilities or "
    "medical conditions."
)


class ClassificationOutcome(StrEnum):
    """Exact four-way barrier-aware misconception classification outcomes."""

    CONCEPT_GAP = "Concept Gap"
    POSSIBLE_FORMAT_BARRIER = "Possible Format Barrier"
    BOTH = "Both"
    UNCLEAR_TEACHER_REVIEW = "Unclear — Teacher Review Required"


# Backward-compatible alias for earlier initialization imports.
VerdictType = ClassificationOutcome


class BarrierFormat(StrEnum):
    """Supported equivalent alternative question formats."""

    SIMPLIFIED_WORDING = "simplified_wording"
    URDU_LANGUAGE = "urdu_language"
    HINDI_LANGUAGE = "hindi_language"
    VISUAL_OR_SPOKEN_STYLE = "visual_or_spoken_style"


class ConfidenceLevel(StrEnum):
    """Confidence level reported alongside structured evidence for teacher review.

    Confidence reflects clarity of available response evidence only; it is never
    proof of a learning disability or medical condition.
    """

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TeacherReviewStatus(StrEnum):
    """Human-in-the-loop review state controlled by the teacher."""

    PENDING = "pending"
    ACCEPTED = "accepted"
    OVERRIDDEN = "overridden"


class AnalysisStatus(StrEnum):
    """Lifecycle status of an analysis or orchestrated report."""

    COMPLETED = "completed"
    PENDING_ALTERNATIVE_RESPONSE = "pending_alternative_response"
    UNCLEAR_INSUFFICIENT_EVIDENCE = "unclear_insufficient_evidence"
    UNAVAILABLE_MISSING_API_KEY = "unavailable_missing_api_key"


class HealthResponse(BaseModel):
    """Response model for GET /api/health."""

    status: str = Field(description="Service liveness status.")
    service: str = Field(description="Application service name.")
    version: str = Field(description="Current API version.")
    environment: str = Field(description="Active runtime environment.")
    gemini_configured: bool = Field(
        description="Whether GEMINI_API_KEY is configured in the backend environment."
    )
    storage_mode: str = Field(
        default="in_memory",
        description="Active MVP storage backend (no database used in MVP).",
    )


class ConfigStatusResponse(BaseModel):
    """Response model for GET /api/config/status (never exposes secrets)."""

    service: str = Field(description="Application service name.")
    environment: str = Field(description="Active runtime environment.")
    gemini_configured: bool = Field(
        description="Whether a non-placeholder GEMINI_API_KEY is set on the backend."
    )
    gemini_model: str = Field(description="Configured Gemini model identifier.")
    ready_for_ai_requests: bool = Field(
        description="True when AI endpoints can invoke Gemini."
    )
    storage_mode: str = Field(
        default="in_memory",
        description="Temporary MVP storage mode (database-free).",
    )
    orchestrator_enabled: bool = Field(
        default=True,
        description="Whether the central Orchestrator is enabled.",
    )
    agents_registered: list[str] = Field(
        default_factory=lambda: [
            "assessment_agent",
            "barrier_analysis_agent",
            "intervention_agent",
        ],
        description="Registered specialized AI agents.",
    )
    message: str = Field(description="Human-readable configuration readiness summary.")


class ErrorResponse(BaseModel):
    """Standard error envelope for REST API failures."""

    error_code: str = Field(description="Machine-readable error identifier.")
    message: str = Field(description="Human-readable error description.")
    details: dict[str, Any] | None = Field(
        default=None,
        description="Optional non-sensitive diagnostic details.",
    )
