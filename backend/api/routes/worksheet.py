"""Worksheet PDF upload, text extraction, and assessment integration routes."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends, File, Form, UploadFile
from pydantic import ValidationError

from agents.assessment_agent import AssessmentAgent
from api.dependencies import get_assessment_agent, get_pdf_service
from schemas.assessment import AssessmentRequest, RubricCriterion, StudentAnswer
from schemas.worksheet import (
    ExtractedWorksheet,
    ExtractionStatus,
    WorksheetAnalysisRequest,
    WorksheetAnalysisResponse,
    WorksheetUploadResponse,
)
from services.pdf_service import (
    PDFProcessingError,
    PDFWorksheetService,
    normalize_question_key,
)

router = APIRouter()


def _parse_rubric_json(raw_rubric: str) -> list[RubricCriterion]:
    if not raw_rubric or not raw_rubric.strip():
        raise PDFProcessingError(
            "Rubric criteria are required (provide a non-empty JSON array in 'rubric').",
            error_code="MISSING_RUBRIC",
            status_code=422,
        )
    try:
        parsed: Any = json.loads(raw_rubric)
    except json.JSONDecodeError as exc:
        raise PDFProcessingError(
            "Invalid JSON format for 'rubric'. Expected a JSON array of rubric criteria.",
            error_code="INVALID_RUBRIC_JSON",
            status_code=422,
        ) from exc

    if not isinstance(parsed, list) or len(parsed) == 0:
        raise PDFProcessingError(
            "Rubric must be a non-empty JSON array of rubric criteria.",
            error_code="MISSING_RUBRIC",
            status_code=422,
        )

    try:
        return [RubricCriterion.model_validate(item) for item in parsed]
    except ValidationError as exc:
        raise PDFProcessingError(
            "One or more rubric criteria failed validation.",
            error_code="INVALID_RUBRIC",
            status_code=422,
            details={"validation_errors": len(exc.errors())},
        ) from exc


def _parse_student_answer(
    raw_answer: str,
    *,
    student_id: str,
    student_label: str,
    response_format: str,
    language: str,
) -> StudentAnswer:
    if not raw_answer or not raw_answer.strip():
        raise PDFProcessingError(
            "Student answer is required.",
            error_code="MISSING_STUDENT_ANSWER",
            status_code=422,
        )

    stripped = raw_answer.strip()
    if stripped.startswith("{"):
        try:
            parsed = json.loads(stripped)
            if isinstance(parsed, dict):
                return StudentAnswer.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError) as exc:
            raise PDFProcessingError(
                "Invalid JSON format for 'student_answer'.",
                error_code="INVALID_STUDENT_ANSWER",
                status_code=422,
            ) from exc

    try:
        return StudentAnswer(
            student_id=student_id,
            student_label=student_label,
            response_text=stripped,
            response_format=response_format,
            language=language,
        )
    except ValidationError as exc:
        raise PDFProcessingError(
            "Student answer failed validation.",
            error_code="INVALID_STUDENT_ANSWER",
            status_code=422,
            details={"validation_errors": len(exc.errors())},
        ) from exc


def _select_question_for_assessment(
    extracted: ExtractedWorksheet,
    analysis_req: WorksheetAnalysisRequest,
) -> tuple[str, str, list[str]]:
    """Determine which question text to pass to the Assessment Agent."""
    extra_warnings: list[str] = []

    if analysis_req.question_text_override:
        return analysis_req.question_text_override, "teacher_provided", extra_warnings

    if extracted.extraction_status == ExtractionStatus.NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED:
        msg = (
            extracted.warnings[0]
            if extracted.warnings
            else (
                "No extractable text was found in the uploaded PDF. OCR is not supported "
                "in this task; please upload a text-selectable PDF or provide 'question_text_override'."
            )
        )
        raise PDFProcessingError(
            msg,
            error_code="NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED",
            status_code=422,
        )

    if analysis_req.selected_question_number:
        target_key = normalize_question_key(analysis_req.selected_question_number)
        for question in extracted.questions:
            if (
                normalize_question_key(question.question_number) == target_key
                or normalize_question_key(question.label) == target_key
            ):
                return question.text, "selected_question_number", extra_warnings

        raise PDFProcessingError(
            f"Question '{analysis_req.selected_question_number}' was not found in the uploaded worksheet.",
            error_code="QUESTION_NOT_FOUND",
            status_code=422,
            details={
                "available_questions": [q.question_number for q in extracted.questions]
            },
        )

    if extracted.questions:
        if len(extracted.questions) > 1:
            extra_warnings.append(
                f"Multiple questions ({len(extracted.questions)}) were detected; "
                f"question '{extracted.questions[0].question_number}' was selected by default. "
                "Specify 'selected_question_number' or 'question_text_override' to evaluate a different question."
            )
        return extracted.questions[0].text, "first_detected_question", extra_warnings

    extra_warnings.append(
        "Automatic question segmentation was uncertain; the full extracted worksheet text "
        "was used for assessment and requires teacher review."
    )
    return extracted.extracted_text, "full_extracted_text", extra_warnings


@router.post("/worksheet/upload", response_model=WorksheetUploadResponse)
async def upload_worksheet(
    file: UploadFile = File(..., description="Worksheet PDF file (max 10 MB)."),
    pdf_service: PDFWorksheetService = Depends(get_pdf_service),
) -> WorksheetUploadResponse:
    """Validate and extract text and question sections from an uploaded PDF in memory."""
    extracted = await pdf_service.process_upload(file)

    if extracted.extraction_status == ExtractionStatus.NO_EXTRACTABLE_TEXT_OCR_UNSUPPORTED:
        message = (
            "PDF uploaded, but no extractable text was found. "
            "OCR is not supported in this task."
        )
    elif extracted.extraction_status == ExtractionStatus.NEEDS_TEACHER_REVIEW:
        message = (
            f"Extracted text from {extracted.page_count} page(s), "
            "but automatic question segmentation requires teacher review."
        )
    else:
        message = (
            f"Successfully extracted {extracted.page_count} page(s) and "
            f"detected {len(extracted.questions)} question(s)."
        )

    return WorksheetUploadResponse(**extracted.model_dump(), message=message)


@router.post("/worksheet/analyze", response_model=WorksheetAnalysisResponse)
async def analyze_worksheet(
    file: UploadFile = File(..., description="Worksheet PDF file (max 10 MB)."),
    learning_objective: str = Form(
        default="", description="Teacher-approved learning objective."
    ),
    rubric: str = Form(
        default="", description="JSON array of RubricCriterion objects."
    ),
    student_answer: str = Form(
        default="",
        description="Student response text or JSON string matching StudentAnswer.",
    ),
    student_id: str = Form(default="demo-student"),
    student_label: str = Form(default="Student (Illustrative demo data)"),
    response_format: str = Form(default="standard_written"),
    language: str = Form(default="en"),
    selected_question_number: str | None = Form(default=None),
    question_text_override: str | None = Form(default=None),
    pdf_service: PDFWorksheetService = Depends(get_pdf_service),
    assessment_agent: AssessmentAgent = Depends(get_assessment_agent),
) -> WorksheetAnalysisResponse:
    """Extract a worksheet PDF and evaluate a student answer via the Assessment Agent."""
    # Validate assessment metadata first and ensure upload handle is closed on error.
    try:
        if not learning_objective or not learning_objective.strip():
            raise PDFProcessingError(
                "A teacher-approved 'learning_objective' is required.",
                error_code="MISSING_LEARNING_OBJECTIVE",
                status_code=422,
            )

        parsed_rubric = _parse_rubric_json(rubric)
        parsed_answer = _parse_student_answer(
            student_answer,
            student_id=student_id,
            student_label=student_label,
            response_format=response_format,
            language=language,
        )

        try:
            analysis_req = WorksheetAnalysisRequest(
                learning_objective=learning_objective,
                rubric=parsed_rubric,
                student_answer=parsed_answer,
                selected_question_number=selected_question_number,
                question_text_override=question_text_override,
            )
        except ValidationError as exc:
            raise PDFProcessingError(
                "Worksheet analysis parameters failed validation.",
                error_code="INVALID_ANALYSIS_REQUEST",
                status_code=422,
                details={"validation_errors": len(exc.errors())},
            ) from exc
    except Exception:
        await file.close()
        raise

    # Step 1: Extract worksheet PDF strictly in memory (no Gemini calls).
    extracted = await pdf_service.process_upload(file)

    # Step 2: Select question from worksheet or teacher override.
    selected_question, question_source, selection_warnings = (
        _select_question_for_assessment(extracted, analysis_req)
    )

    # Step 3: Evaluate via the existing Assessment Agent.
    assessment_request = AssessmentRequest(
        question=selected_question,
        learning_objective=analysis_req.learning_objective,
        rubric=analysis_req.rubric,
        student_answer=analysis_req.student_answer,
    )
    assessment_result = await assessment_agent.run(assessment_request)

    combined_warnings = [*extracted.warnings, *selection_warnings]

    return WorksheetAnalysisResponse(
        worksheet=extracted,
        selected_question=selected_question,
        question_source=question_source,
        assessment=assessment_result,
        warnings=combined_warnings,
    )
