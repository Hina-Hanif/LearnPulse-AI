"""Schemas for alternative-format generation and barrier-aware classification."""

from __future__ import annotations

from pydantic import BaseModel, Field, model_validator

from schemas.assessment import RubricCriterion, StudentAnswer
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    ConfidenceLevel,
)


class AlternativeQuestion(BaseModel):
    """Equivalent alternative-format question preserving the learning objective."""

    original_question: str = Field(min_length=1, max_length=2000)
    learning_objective: str = Field(min_length=1, max_length=500)
    alternative_text: str = Field(
        min_length=1,
        max_length=2000,
        description="Alternative-format question text with comparable rigor.",
    )
    target_format: BarrierFormat = Field(
        description="Alternative format used to reduce non-conceptual barriers."
    )
    target_language: str = Field(
        default="en",
        min_length=2,
        max_length=32,
        description="Language of the alternative question (e.g., en, ur, hi).",
    )
    difficulty_alignment_note: str = Field(
        min_length=1,
        max_length=500,
        description="How conceptual difficulty and cognitive demand are preserved.",
    )
    objective_preserved_note: str = Field(
        min_length=1,
        max_length=500,
        description="How the teacher-approved learning objective remains intact.",
    )


class BarrierAnalysisRequest(BaseModel):
    """Input payload for POST /api/barrier/analyze and BarrierAnalysisAgent."""

    original_question: str = Field(min_length=1, max_length=2000)
    learning_objective: str = Field(min_length=1, max_length=500)
    rubric: list[RubricCriterion] = Field(min_length=1, max_length=20)
    original_answer: StudentAnswer = Field(
        description="Student's response to the original question."
    )
    target_format: BarrierFormat = Field(
        default=BarrierFormat.SIMPLIFIED_WORDING,
        description="Desired alternative format if generating an alternative question.",
    )
    alternative_question: AlternativeQuestion | None = Field(
        default=None,
        description="Pre-existing equivalent alternative question, if already generated.",
    )
    alternative_answer: StudentAnswer | None = Field(
        default=None,
        description="Student's response to the alternative-format question, if available.",
    )


class BarrierAnalysisResult(BaseModel):
    """Structured output of the Barrier Analysis Agent."""

    classification: ClassificationOutcome = Field(
        description="One of the four agreed LearnPulse AI classifications."
    )
    confidence: ConfidenceLevel = Field(
        description="Clarity of comparative evidence (never diagnostic proof)."
    )
    alternative_question: AlternativeQuestion = Field(
        description="Equivalent alternative-format question used or recommended."
    )
    evidence_comparison: list[str] = Field(
        default_factory=list,
        description="Side-by-side observations comparing original and alternative responses.",
    )
    explanation: str = Field(
        min_length=1,
        max_length=1500,
        description="Teacher-facing explanation grounded in response evidence.",
    )
    uncertainty_notes: list[str] = Field(
        default_factory=list,
        description="Limitations such as practice effects, cueing, or incomplete evidence.",
    )
    teacher_review_required: bool = Field(
        default=True,
        description="Indicates whether teacher review is strongly recommended or required.",
    )
    status: AnalysisStatus = Field(
        default=AnalysisStatus.COMPLETED,
        description="Completion or pending state of the barrier analysis.",
    )
    disclaimer: str = Field(
        default=NON_DIAGNOSTIC_DISCLAIMER,
        description="Mandatory non-diagnostic responsible-AI notice.",
    )

    @model_validator(mode="after")
    def enforce_teacher_review_on_unclear(self) -> BarrierAnalysisResult:
        if (
            self.classification == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
            or self.confidence == ConfidenceLevel.LOW
        ):
            self.teacher_review_required = True
        return self
