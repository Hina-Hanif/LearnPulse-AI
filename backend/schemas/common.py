"""Core domain enums and shared API response schemas."""

from __future__ import annotations

from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field


class VerdictType(StrEnum):
    """Four-way barrier-aware misconception classification."""

    CONCEPT_GAP = "concept_gap"
    POSSIBLE_FORMAT_BARRIER = "possible_format_barrier"
    BOTH = "both"
    UNCLEAR_TEACHER_REVIEW = "unclear_teacher_review"


class BarrierFormat(StrEnum):
    """Supported equivalent alternative question formats."""

    SIMPLIFIED_WORDING = "simplified_wording"
    URDU_LANGUAGE = "urdu_language"
    HINDI_LANGUAGE = "hindi_language"
    VISUAL_OR_SPOKEN_STYLE = "visual_or_spoken_style"


class ConfidenceLevel(StrEnum):
    """Agreement-based confidence derived from repeated classification runs."""

    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TeacherReviewStatus(StrEnum):
    """Human-in-the-loop review state controlled by the teacher."""

    PENDING = "pending"
    ACCEPTED = "accepted"
    OVERRIDDEN = "overridden"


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


class ErrorResponse(BaseModel):
    """Standard error envelope for REST API failures."""

    error_code: str = Field(description="Machine-readable error identifier.")
    message: str = Field(description="Human-readable error description.")
    details: dict[str, Any] | None = Field(
        default=None,
        description="Optional non-sensitive diagnostic details.",
    )
