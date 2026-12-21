"""Schemas for targeted educational intervention recommendations."""

from __future__ import annotations

from pydantic import BaseModel, Field

from schemas.assessment import AssessmentResult
from schemas.barrier import BarrierAnalysisResult
from schemas.common import ClassificationOutcome, ConfidenceLevel


class InterventionRequest(BaseModel):
    """Input payload for POST /api/intervention/recommend and InterventionAgent."""

    learning_objective: str = Field(min_length=1, max_length=500)
    assessment_result: AssessmentResult
    barrier_analysis: BarrierAnalysisResult | None = Field(
        default=None,
        description="Optional barrier analysis result if available.",
    )


class InterventionRecommendation(BaseModel):
    """Actionable instructional recommendation linked to the learning objective."""

    learning_objective: str = Field(min_length=1, max_length=500)
    classification_basis: ClassificationOutcome = Field(
        description="Classification guiding this instructional recommendation."
    )
    next_learning_activity: str = Field(
        min_length=1,
        max_length=1000,
        description="Concrete next classroom or support activity for the student.",
    )
    targeted_explanation: str = Field(
        min_length=1,
        max_length=1200,
        description="Focused conceptual or format-scaffolded explanation.",
    )
    practice_question: str = Field(
        min_length=1,
        max_length=1000,
        description="Targeted practice question aligned to the learning objective.",
    )
    reassessment_recommendation: str = Field(
        min_length=1,
        max_length=1000,
        description="Guidance for verifying progress in a follow-up check.",
    )
    teacher_guidance: str = Field(
        min_length=1,
        max_length=1000,
        description="Practical teacher facilitation note (non-diagnostic).",
    )
    confidence: ConfidenceLevel = Field(
        default=ConfidenceLevel.MEDIUM,
        description="Confidence in recommendation fit based on available evidence.",
    )
