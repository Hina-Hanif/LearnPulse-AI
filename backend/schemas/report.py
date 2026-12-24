"""Schemas for orchestrated end-to-end LearnPulse AI reports."""

from __future__ import annotations

from uuid import uuid4

from pydantic import BaseModel, Field, field_validator

from schemas.assessment import AssessmentResult, RubricCriterion, StudentAnswer
from schemas.barrier import AlternativeQuestion, BarrierAnalysisResult
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    TeacherReviewStatus,
)
from schemas.intervention import InterventionRecommendation


class OrchestratorAnalyzeRequest(BaseModel):
    """Input payload for POST /api/orchestrator/analyze."""

    question: str = Field(min_length=1, max_length=2000)
    learning_objective: str = Field(min_length=1, max_length=500)
    rubric: list[RubricCriterion] = Field(min_length=1, max_length=20)
    original_answer: StudentAnswer
    target_format: BarrierFormat = Field(default=BarrierFormat.SIMPLIFIED_WORDING)
    alternative_question: AlternativeQuestion | None = None
    alternative_answer: StudentAnswer | None = None
    skip_barrier_analysis: bool = Field(
        default=False,
        description="When true, skips BarrierAnalysisAgent and runs InterventionAgent using assessment evidence only.",
    )
    teacher_notes: str | None = Field(
        default=None,
        max_length=1500,
        description="Optional teacher notes forwarded to the Intervention Agent.",
    )

    @field_validator("question", "learning_objective")
    @classmethod
    def require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class LearningPulseReport(BaseModel):
    """Final teacher-facing report produced by the LearnPulse AI Orchestrator."""

    report_id: str = Field(default_factory=lambda: str(uuid4()))
    student_id: str = Field(min_length=1, max_length=64)
    student_label: str = Field(min_length=1, max_length=120)
    learning_objective: str = Field(min_length=1, max_length=500)
    status: AnalysisStatus = Field(
        description="Workflow completion status (e.g., completed, pending_alternative_response)."
    )
    assessment: AssessmentResult | None = None
    barrier_analysis: BarrierAnalysisResult | None = None
    intervention: InterventionRecommendation | None = None
    final_classification: ClassificationOutcome = Field(
        default=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
        description="Final barrier-aware classification (subject to teacher override).",
    )
    teacher_review_status: TeacherReviewStatus = Field(
        default=TeacherReviewStatus.PENDING
    )
    teacher_review_required: bool = Field(default=True)
    warnings: list[str] = Field(default_factory=list)
    disclaimer: str = Field(default=NON_DIAGNOSTIC_DISCLAIMER)
