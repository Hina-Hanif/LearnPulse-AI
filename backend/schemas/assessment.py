"""Schemas for rubric-based student response assessment."""

from __future__ import annotations

from pydantic import BaseModel, Field, model_validator

from schemas.common import ConfidenceLevel


class RubricCriterion(BaseModel):
    """Single teacher-approved rubric criterion."""

    criterion_id: str = Field(min_length=1, max_length=64, description="Short criterion identifier.")
    description: str = Field(min_length=1, max_length=500, description="What the criterion evaluates.")
    max_points: float = Field(gt=0, le=100, description="Maximum points for this criterion.")
    expected_concepts: list[str] = Field(
        default_factory=list,
        description="Key concepts expected for full mastery of this criterion.",
    )


class StudentAnswer(BaseModel):
    """Student response to an original or alternative-format question."""

    student_id: str = Field(
        default="demo-student",
        min_length=1,
        max_length=64,
        description="Fictional or anonymized student identifier.",
    )
    student_label: str = Field(
        default="Student (Illustrative demo data)",
        min_length=1,
        max_length=120,
        description="Display label for the teacher UI.",
    )
    response_text: str = Field(
        min_length=1,
        max_length=4000,
        description="Exact text of the student's response.",
    )
    response_format: str = Field(
        default="standard_written",
        min_length=1,
        max_length=64,
        description="Format in which the student answered (e.g., standard_written, simplified_wording).",
    )
    language: str = Field(
        default="en",
        min_length=2,
        max_length=32,
        description="Language of the student's response (e.g., en, ur, hi).",
    )


class EvidenceItem(BaseModel):
    """Short verbatim evidence quote extracted from the student's response."""

    quote: str = Field(
        min_length=1,
        max_length=400,
        description="Exact short quotation taken directly from the student's answer.",
    )
    criterion_id: str | None = Field(
        default=None,
        max_length=64,
        description="Rubric criterion linked to this evidence quote.",
    )
    supports_concept: bool = Field(
        description="True if the quote shows partial/full understanding; False if it reflects a misconception.",
    )
    note: str = Field(
        min_length=1,
        max_length=400,
        description="Brief teacher-facing explanation of what this quote indicates.",
    )


class AssessmentRequest(BaseModel):
    """Input payload for POST /api/assessment/evaluate and AssessmentAgent."""

    question: str = Field(min_length=1, max_length=2000, description="Original assessment question.")
    learning_objective: str = Field(
        min_length=1,
        max_length=500,
        description="Teacher-approved learning objective being assessed.",
    )
    rubric: list[RubricCriterion] = Field(
        min_length=1,
        max_length=20,
        description="Teacher-approved rubric criteria.",
    )
    student_answer: StudentAnswer = Field(description="Student answer to evaluate.")


class AssessmentResult(BaseModel):
    """Structured rubric evaluation produced by the Assessment Agent."""

    student_id: str = Field(min_length=1, max_length=64)
    question: str = Field(min_length=1, max_length=2000)
    learning_objective: str = Field(min_length=1, max_length=500)
    score: float = Field(ge=0, description="Total score earned against the rubric.")
    max_score: float = Field(gt=0, description="Maximum possible score from the rubric.")
    concepts_demonstrated: list[str] = Field(
        default_factory=list,
        description="Concepts evidenced in the student's response.",
    )
    concepts_missing: list[str] = Field(
        default_factory=list,
        description="Expected concepts missing or inaccurate in the response.",
    )
    evidence: list[EvidenceItem] = Field(
        default_factory=list,
        description="Short verbatim quotations from the student's answer.",
    )
    summary: str = Field(
        min_length=1,
        max_length=1000,
        description="Concise teacher-facing summary of the rubric evaluation.",
    )
    confidence: ConfidenceLevel = Field(
        default=ConfidenceLevel.MEDIUM,
        description="Clarity of evidence in the student's response (not a diagnostic claim).",
    )
    teacher_review_required: bool = Field(
        default=False,
        description="True when the response is ambiguous or requires manual teacher review.",
    )

    @model_validator(mode="after")
    def validate_score_bounds(self) -> AssessmentResult:
        if self.score > self.max_score:
            raise ValueError("score cannot exceed max_score")
        return self
