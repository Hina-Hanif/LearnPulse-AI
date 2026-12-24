"""Schemas for targeted educational interventions, practice questions, and reassessment."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field, field_validator, model_validator

from schemas.assessment import AssessmentResult, RubricCriterion
from schemas.barrier import (
    BarrierAnalysisResult,
    BarrierComparisonResponse,
    to_classification_outcome,
)
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    ClassificationOutcome,
    ConfidenceLevel,
)


class ImprovementStatus(StrEnum):
    """Exact four improvement statuses for post-intervention reassessment."""

    IMPROVED = "improved"
    PARTIALLY_IMPROVED = "partially_improved"
    NO_CLEAR_IMPROVEMENT = "no_clear_improvement"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"


class PracticeQuestion(BaseModel):
    """Single targeted practice question aligned to the learning objective."""

    question_number: int = Field(ge=1, le=3, description="1-indexed practice item number (1 to 3).")
    question_text: str = Field(
        min_length=1,
        max_length=1200,
        description="Practice question prompt targeting the learning gap.",
    )
    difficulty_level: str = Field(
        default="foundational",
        min_length=1,
        max_length=64,
        description="Appropriate difficulty stage (e.g., foundational, core, application).",
    )
    expected_answer: str = Field(
        min_length=1,
        max_length=1000,
        description="Expected answer or solution guide for teacher review only.",
    )
    key_concepts: list[str] = Field(
        default_factory=list,
        description="Key concepts the teacher should look for in the student's response.",
    )
    explanation: str = Field(
        min_length=1,
        max_length=1000,
        description="Brief explanation of why the expected answer is correct.",
    )


class StudentPracticeAnswer(BaseModel):
    """Student's new answer to a generated practice question."""

    question_number: int = Field(ge=1, le=3)
    answer_text: str = Field(max_length=4000)


class InterventionRequest(BaseModel):
    """Input payload for POST /api/intervention/recommend and InterventionAgent."""

    learning_objective: str = Field(min_length=1, max_length=500)
    assessment_result: AssessmentResult
    barrier_analysis: BarrierAnalysisResult | None = Field(
        default=None,
        description="Optional Task 3 BarrierAnalysisResult if available.",
    )
    barrier_comparison: BarrierComparisonResponse | None = Field(
        default=None,
        description="Optional Task 6 BarrierComparisonResponse if available.",
    )
    original_question: str | None = Field(
        default=None,
        max_length=2000,
        description="Original worksheet question (falls back to assessment_result.question).",
    )
    rubric: list[RubricCriterion] = Field(
        default_factory=list,
        max_length=20,
        description="Original rubric criteria and expected concepts.",
    )
    original_student_answer: str | None = Field(
        default=None,
        max_length=4000,
        description="Student's original answer text.",
    )
    teacher_notes: str | None = Field(
        default=None,
        max_length=1500,
        description="Optional teacher notes or review observations.",
    )

    @field_validator("learning_objective")
    @classmethod
    def require_non_blank_objective(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("learning_objective cannot be blank")
        return cleaned

    def resolved_classification(self) -> ClassificationOutcome:
        """Resolve classification basis from Task 6 comparison or Task 3 barrier result."""
        if self.barrier_comparison is not None:
            return to_classification_outcome(self.barrier_comparison.classification)
        if self.barrier_analysis is not None:
            return self.barrier_analysis.classification
        return ClassificationOutcome.UNCLEAR_TEACHER_REVIEW

    @property
    def has_barrier_analysis(self) -> bool:
        return self.barrier_comparison is not None or self.barrier_analysis is not None


class InterventionRecommendation(BaseModel):
    """Personalized learning plan and targeted practice items linked to evidence."""

    learning_objective: str = Field(min_length=1, max_length=500)
    classification_basis: ClassificationOutcome = Field(
        description="Classification guiding this instructional recommendation."
    )
    concepts_needing_improvement: list[str] = Field(
        default_factory=list,
        description="Evidence-backed concepts the student needs support with.",
    )
    concepts_already_understood: list[str] = Field(
        default_factory=list,
        description="Evidence-backed concepts already demonstrated by the student.",
    )
    simple_explanation: str = Field(
        default="",
        max_length=1500,
        description="Personalized explanation in clear, simple language.",
    )
    step_by_step_guidance: list[str] = Field(
        default_factory=list,
        description="Ordered step-by-step learning guidance for the student and teacher.",
    )
    next_learning_activity: str = Field(
        min_length=1,
        max_length=1000,
        description="Concrete recommended learning activity for the student.",
    )
    targeted_explanation: str = Field(
        min_length=1,
        max_length=1500,
        description="Focused conceptual or format-scaffolded explanation.",
    )
    practice_question: str = Field(
        min_length=1,
        max_length=1200,
        description="Primary targeted practice question (first of the three practice questions).",
    )
    practice_questions: list[PracticeQuestion] = Field(
        default_factory=list,
        description="Exactly three targeted practice questions for teacher review and student practice.",
    )
    expected_learning_outcome: str = Field(
        default="",
        max_length=1000,
        description="What the student should be able to demonstrate after the intervention.",
    )
    reassessment_recommendation: str = Field(
        min_length=1,
        max_length=1000,
        description="Suggested reassessment approach to verify conceptual progress.",
    )
    teacher_guidance: str = Field(
        min_length=1,
        max_length=1000,
        description="Practical teacher facilitation note (non-diagnostic).",
    )
    barrier_analysis_available: bool = Field(
        default=False,
        description="Whether barrier analysis results were included when generating this plan.",
    )
    barrier_analysis_note: str = Field(
        default="",
        max_length=500,
        description="Explicit note stating whether barrier analysis informed the plan.",
    )
    evidence_basis: list[str] = Field(
        default_factory=list,
        description="Actual evidence items from the student's responses grounding this plan.",
    )
    confidence: ConfidenceLevel = Field(
        default=ConfidenceLevel.MEDIUM,
        description="Confidence in recommendation fit based on available evidence.",
    )
    disclaimer: str = Field(default=NON_DIAGNOSTIC_DISCLAIMER)

    @model_validator(mode="after")
    def validate_practice_questions_and_sync_fields(self) -> InterventionRecommendation:
        if self.practice_questions and len(self.practice_questions) != 3:
            raise ValueError("practice_questions must contain exactly 3 items when provided")
        if not self.simple_explanation:
            self.simple_explanation = self.targeted_explanation
        return self


class ReassessmentRequest(BaseModel):
    """Input payload for POST /api/intervention/reassess."""

    learning_objective: str = Field(min_length=1, max_length=500)
    original_assessment_result: AssessmentResult
    intervention_recommendation: InterventionRecommendation
    practice_questions: list[PracticeQuestion] = Field(
        min_length=3,
        max_length=3,
        description="The three targeted practice questions attempted by the student.",
    )
    student_new_answers: list[StudentPracticeAnswer] = Field(
        min_length=1,
        max_length=3,
        description="Student's new responses to the practice questions.",
    )
    rubric: list[RubricCriterion] = Field(
        min_length=1,
        max_length=20,
        description="Original teacher-approved rubric used for comparison.",
    )
    comparable_conditions: bool = Field(
        default=True,
        description="Set to false if reassessment conditions were not comparable to original assessment.",
    )

    @field_validator("learning_objective")
    @classmethod
    def require_non_blank_objective(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("learning_objective cannot be blank")
        return cleaned


class ReassessmentResult(BaseModel):
    """Structured comparison between original assessment and post-intervention answers."""

    learning_objective: str = Field(min_length=1, max_length=500)
    original_score: float = Field(ge=0)
    original_max_score: float = Field(gt=0)
    reassessment_score: float = Field(ge=0)
    reassessment_max_score: float = Field(gt=0)
    concepts_demonstrated: list[str] = Field(default_factory=list)
    concepts_still_needing_support: list[str] = Field(default_factory=list)
    comparison_with_original: str = Field(min_length=1, max_length=1500)
    improvement_status: ImprovementStatus
    evidence_from_new_answers: list[str] = Field(default_factory=list)
    recommended_next_step: str = Field(min_length=1, max_length=1000)
    comparable_to_original: bool = Field(default=True)
    uncertainty_notes: list[str] = Field(default_factory=list)
    teacher_review_required: bool = Field(default=False)
    disclaimer: str = Field(default=NON_DIAGNOSTIC_DISCLAIMER)

    @model_validator(mode="after")
    def enforce_reassessment_safeguards(self) -> ReassessmentResult:
        if self.reassessment_score > self.reassessment_max_score:
            raise ValueError("reassessment_score cannot exceed reassessment_max_score")
        if not self.comparable_to_original:
            self.improvement_status = ImprovementStatus.INSUFFICIENT_EVIDENCE
            self.teacher_review_required = True
        if self.improvement_status == ImprovementStatus.INSUFFICIENT_EVIDENCE:
            self.teacher_review_required = True
        return self
