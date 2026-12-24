"""Schemas for PDF worksheet upload, extraction, and assessment integration."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field, field_validator

from schemas.assessment import AssessmentResult, RubricCriterion, StudentAnswer


class ExtractionStatus(StrEnum):
    """Outcome status of PDF text extraction and question segmentation."""

    SUCCESS = "success"
    NEEDS_TEACHER_REVIEW = "needs_teacher_review"
    NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED = "no_extractable_text_ocr_unsupported"


class WorksheetPage(BaseModel):
    """Extracted text and metadata for a single PDF page."""

    page_number: int = Field(ge=1, description="1-indexed page number.")
    text: str = Field(default="", description="Preserved text extracted from this page.")
    has_images: bool = Field(
        default=False,
        description="Whether this page contains embedded images.",
    )


class WorksheetQuestion(BaseModel):
    """Question-like section detected during worksheet segmentation."""

    question_number: str = Field(
        min_length=1,
        max_length=32,
        description="Detected question number identifier (e.g., '1', 'Q1', 'Question 2').",
    )
    label: str = Field(
        min_length=1,
        max_length=64,
        description="Original numbering marker found in the worksheet text.",
    )
    text: str = Field(
        min_length=1,
        description="Preserved original question text.",
    )
    page_number: int | None = Field(
        default=None,
        ge=1,
        description="1-indexed page where this question starts.",
    )


class ExtractedWorksheet(BaseModel):
    """Structured result of in-memory PDF worksheet text extraction."""

    filename: str = Field(min_length=1, max_length=255)
    page_count: int = Field(ge=1)
    extracted_text: str = Field(
        default="",
        description="Full extracted worksheet text across all pages.",
    )
    pages: list[WorksheetPage] = Field(
        default_factory=list,
        description="Page-wise extracted text.",
    )
    questions: list[WorksheetQuestion] = Field(
        default_factory=list,
        description="Segmented questions detected in the worksheet (never fabricated).",
    )
    extraction_status: ExtractionStatus = Field(
        description="Whether extraction and segmentation succeeded cleanly or need review."
    )
    segmentation_uncertain: bool = Field(
        default=False,
        description="True when automatic question boundaries could not be reliably determined.",
    )
    teacher_review_required: bool = Field(
        default=False,
        description="True when the teacher should inspect extracted text or question boundaries.",
    )
    warnings: list[str] = Field(default_factory=list)


class WorksheetUploadResponse(ExtractedWorksheet):
    """Response model for POST /api/worksheet/upload."""

    message: str = Field(
        min_length=1,
        max_length=500,
        description="Teacher-facing status summary of the PDF extraction.",
    )


class WorksheetAnalysisRequest(BaseModel):
    """Validated assessment parameters accompanying an uploaded worksheet PDF."""

    learning_objective: str = Field(
        min_length=1,
        max_length=500,
        description="Teacher-approved learning objective for evaluating the response.",
    )
    rubric: list[RubricCriterion] = Field(
        min_length=1,
        max_length=20,
        description="Teacher-approved rubric criteria.",
    )
    student_answer: StudentAnswer = Field(
        description="Student response to evaluate against the worksheet question and rubric."
    )
    selected_question_number: str | None = Field(
        default=None,
        max_length=32,
        description="Optional question number to pick from segmented worksheet questions.",
    )
    question_text_override: str | None = Field(
        default=None,
        max_length=2000,
        description="Optional teacher-supplied question text overriding automatic selection.",
    )

    @field_validator("learning_objective")
    @classmethod
    def require_non_blank_objective(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("learning_objective cannot be blank")
        return cleaned

    @field_validator("selected_question_number", "question_text_override")
    @classmethod
    def normalize_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class WorksheetAnalysisResponse(BaseModel):
    """Combined worksheet extraction and Assessment Agent output for POST /api/worksheet/analyze."""

    worksheet: ExtractedWorksheet
    selected_question: str = Field(
        min_length=1,
        description="Question text passed to the Assessment Agent.",
    )
    question_source: str = Field(
        min_length=1,
        max_length=64,
        description="How selected_question was chosen (teacher_provided, selected_question_number, first_detected_question, or full_extracted_text).",
    )
    assessment: AssessmentResult
    warnings: list[str] = Field(default_factory=list)
