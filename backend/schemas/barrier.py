"""Schemas for alternative-format generation and barrier-aware classification."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field, field_validator, model_validator

from schemas.assessment import AssessmentResult, RubricCriterion, StudentAnswer
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    ConfidenceLevel,
)


class AlternativeFormatType(StrEnum):
    """Presentation formats supported for equivalent alternative questions."""

    SHORTER_SEPARATED_INSTRUCTIONS = "shorter_separated_instructions"
    STEP_BY_STEP = "step_by_step"
    STRUCTURED_BULLETS = "structured_bullets"
    VISUAL_FRIENDLY_DESCRIPTION = "visual_friendly_description"
    AUDIO_FRIENDLY_WORDING = "audio_friendly_wording"


class BarrierClassificationCode(StrEnum):
    """Exact four machine-readable classification codes for barrier analysis."""

    CONCEPT_GAP = "concept_gap"
    POSSIBLE_FORMAT_BARRIER = "possible_format_barrier"
    BOTH = "both"
    UNCLEAR_TEACHER_REVIEW_REQUIRED = "unclear_teacher_review_required"


def to_classification_code(outcome: ClassificationOutcome) -> BarrierClassificationCode:
    """Map display ClassificationOutcome to exact BarrierClassificationCode."""
    mapping = {
        ClassificationOutcome.CONCEPT_GAP: BarrierClassificationCode.CONCEPT_GAP,
        ClassificationOutcome.POSSIBLE_FORMAT_BARRIER: BarrierClassificationCode.POSSIBLE_FORMAT_BARRIER,
        ClassificationOutcome.BOTH: BarrierClassificationCode.BOTH,
        ClassificationOutcome.UNCLEAR_TEACHER_REVIEW: BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED,
    }
    return mapping[outcome]


def to_classification_outcome(code: BarrierClassificationCode) -> ClassificationOutcome:
    """Map BarrierClassificationCode back to display ClassificationOutcome."""
    mapping = {
        BarrierClassificationCode.CONCEPT_GAP: ClassificationOutcome.CONCEPT_GAP,
        BarrierClassificationCode.POSSIBLE_FORMAT_BARRIER: ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
        BarrierClassificationCode.BOTH: ClassificationOutcome.BOTH,
        BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED: ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
    }
    return mapping[code]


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


class AlternativeQuestionGenerateRequest(BaseModel):
    """Input payload for POST /api/barrier/generate-alternative."""

    original_question: str = Field(min_length=1, max_length=2000)
    learning_objective: str = Field(min_length=1, max_length=500)
    rubric: list[RubricCriterion] = Field(
        default_factory=list,
        max_length=20,
        description="Optional rubric criteria providing conceptual context.",
    )
    preferred_format: AlternativeFormatType = Field(
        default=AlternativeFormatType.STEP_BY_STEP,
        description="Requested presentation format for the alternative question.",
    )
    target_language: str = Field(
        default="en",
        min_length=2,
        max_length=32,
        description="Language of the alternative question (default: en).",
    )

    @field_validator("original_question", "learning_objective")
    @classmethod
    def require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class AlternativeQuestionResponse(BaseModel):
    """Structured response for POST /api/barrier/generate-alternative."""

    original_question: str = Field(min_length=1, max_length=2000)
    alternative_question: str = Field(
        min_length=1,
        max_length=2500,
        description="Generated alternative-format question preserving the objective.",
    )
    format_type: AlternativeFormatType
    format_description: str = Field(
        min_length=1,
        max_length=400,
        description="Clear description of how the question format was adjusted.",
    )
    learning_objective: str = Field(min_length=1, max_length=500)
    equivalence_explanation: str = Field(
        min_length=1,
        max_length=1000,
        description="Brief explanation of how concept and difficulty equivalence were maintained.",
    )
    equivalence_confident: bool = Field(
        default=True,
        description="False when equivalence cannot be maintained confidently without teacher review.",
    )
    teacher_review_warning: str | None = Field(
        default=None,
        max_length=600,
        description="Warning shown when teacher review of equivalence is recommended.",
    )
    disclaimer: str = Field(default=NON_DIAGNOSTIC_DISCLAIMER)

    @model_validator(mode="after")
    def ensure_warning_when_equivalence_uncertain(self) -> AlternativeQuestionResponse:
        if not self.equivalence_confident and not self.teacher_review_warning:
            self.teacher_review_warning = (
                "Equivalence to the original question could not be confirmed confidently. "
                "Please review and edit the alternative question before using it with a student."
            )
        return self


class RubricComparisonItem(BaseModel):
    """Criterion-by-criterion comparison across original and alternative answers."""

    criterion_id: str = Field(min_length=1, max_length=64)
    original_status: str = Field(
        min_length=1,
        max_length=120,
        description="How the original answer performed on this criterion (e.g., Met, Partial, Missing).",
    )
    alternative_status: str = Field(
        min_length=1,
        max_length=120,
        description="How the alternative-format answer performed on this criterion.",
    )
    note: str = Field(
        min_length=1,
        max_length=500,
        description="Brief comparison grounded in both responses.",
    )


class BarrierComparisonRequest(BaseModel):
    """Input payload for POST /api/barrier/compare."""

    original_question: str = Field(min_length=1, max_length=2000)
    alternative_question: str = Field(min_length=1, max_length=2500)
    learning_objective: str = Field(min_length=1, max_length=500)
    original_student_answer: str = Field(min_length=1, max_length=4000)
    alternative_student_answer: str = Field(min_length=1, max_length=4000)
    rubric: list[RubricCriterion] = Field(min_length=1, max_length=20)
    original_assessment_result: AssessmentResult | None = Field(
        default=None,
        description="Initial AssessmentResult from the original answer, when available.",
    )
    format_type: AlternativeFormatType | None = Field(
        default=None,
        description="Alternative question format used.",
    )
    equivalence_confident: bool = Field(
        default=True,
        description="Whether the teacher/generator confirmed the two questions are equivalent.",
    )

    @field_validator(
        "original_question",
        "alternative_question",
        "learning_objective",
        "original_student_answer",
        "alternative_student_answer",
    )
    @classmethod
    def require_non_blank_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class BarrierComparisonResponse(BaseModel):
    """Structured response for POST /api/barrier/compare."""

    classification: BarrierClassificationCode = Field(
        description=(
            "Exact four-way classification: concept_gap, possible_format_barrier, "
            "both, or unclear_teacher_review_required."
        )
    )
    short_explanation: str = Field(
        min_length=1,
        max_length=1500,
        description="Concise teacher-facing explanation grounded in both answers.",
    )
    original_answer_evidence: list[str] = Field(
        default_factory=list,
        description="Evidence observations or quotes from the original student answer.",
    )
    alternative_answer_evidence: list[str] = Field(
        default_factory=list,
        description="Evidence observations or quotes from the alternative-format answer.",
    )
    rubric_comparison: list[RubricComparisonItem] = Field(
        default_factory=list,
        description="Criterion-by-criterion comparison across both attempts.",
    )
    confidence_score: int = Field(
        ge=0,
        le=100,
        description="Evidence clarity score (0-100). Never proof of a learning disability.",
    )
    uncertainty_notes: list[str] = Field(
        default_factory=list,
        description="Limitations such as practice effects, cueing, non-equivalence, or brief responses.",
    )
    teacher_review_recommendation: str = Field(
        min_length=1,
        max_length=800,
        description="Actionable teacher review guidance.",
    )
    questions_comparable: bool = Field(
        default=True,
        description="Whether the original and alternative questions were judged sufficiently comparable.",
    )
    teacher_review_required: bool = Field(
        default=True,
        description="True whenever teacher verification is required before acting.",
    )
    disclaimer: str = Field(default=NON_DIAGNOSTIC_DISCLAIMER)

    @model_validator(mode="after")
    def enforce_safeguards(self) -> BarrierComparisonResponse:
        if not self.questions_comparable:
            self.classification = (
                BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED
            )
            self.confidence_score = min(self.confidence_score, 45)
            self.teacher_review_required = True
        if (
            self.classification
            == BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED
            or self.confidence_score < 60
        ):
            self.teacher_review_required = True
        return self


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
    """Structured output of the Barrier Analysis Agent (Task 3/Orchestrator contract)."""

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
