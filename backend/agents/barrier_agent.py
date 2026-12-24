"""Barrier Analysis Agent: alternative-format generation and 4-way classification."""

from __future__ import annotations

import re

from pydantic import BaseModel, Field

from agents.base import BaseAgent
from prompts.barrier_analysis_v1 import (
    ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION,
    BARRIER_COMPARISON_SYSTEM_INSTRUCTION,
    DETAILED_BARRIER_COMPARISON_SYSTEM_INSTRUCTION,
    FORMAT_DESCRIPTIONS,
    build_alternative_generation_prompt,
    build_alternative_question_prompt,
    build_barrier_comparison_prompt,
    build_detailed_comparison_prompt,
)
from schemas.barrier import (
    AlternativeQuestion,
    AlternativeQuestionGenerateRequest,
    AlternativeQuestionResponse,
    BarrierAnalysisRequest,
    BarrierAnalysisResult,
    BarrierClassificationCode,
    BarrierComparisonRequest,
    BarrierComparisonResponse,
    RubricComparisonItem,
)
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    ClassificationOutcome,
    ConfidenceLevel,
)
from services.gemini_service import GeminiService

_ALNUM_RE = re.compile(r"[A-Za-z0-9\u0600-\u06FF\u0900-\u097F]+")


class _BarrierComparisonLLMOutput(BaseModel):
    """Focused schema returned by Gemini for the Task 3 cross-attempt comparison step."""

    classification: ClassificationOutcome
    confidence: ConfidenceLevel
    evidence_comparison: list[str] = Field(default_factory=list)
    explanation: str = Field(min_length=1, max_length=1500)
    uncertainty_notes: list[str] = Field(default_factory=list)
    teacher_review_required: bool = Field(default=True)


class _AlternativeGenerationLLMOutput(BaseModel):
    """Focused schema returned by Gemini for POST /api/barrier/generate-alternative."""

    alternative_question: str = Field(min_length=1, max_length=2500)
    format_description: str = Field(min_length=1, max_length=400)
    equivalence_explanation: str = Field(min_length=1, max_length=1000)
    equivalence_confident: bool = Field(default=True)
    teacher_review_warning: str | None = Field(default=None, max_length=600)


class _DetailedComparisonLLMOutput(BaseModel):
    """Focused schema returned by Gemini for POST /api/barrier/compare."""

    classification: BarrierClassificationCode
    short_explanation: str = Field(min_length=1, max_length=1500)
    original_answer_evidence: list[str] = Field(default_factory=list)
    alternative_answer_evidence: list[str] = Field(default_factory=list)
    rubric_comparison: list[RubricComparisonItem] = Field(default_factory=list)
    confidence_score: int = Field(ge=0, le=100)
    uncertainty_notes: list[str] = Field(default_factory=list)
    teacher_review_recommendation: str = Field(min_length=1, max_length=800)
    questions_comparable: bool = Field(default=True)
    teacher_review_required: bool = Field(default=True)


class BarrierAnalysisAgent(BaseAgent[BarrierAnalysisRequest, BarrierAnalysisResult]):
    """Generates equivalent alternative questions and compares cross-format responses."""

    name = "barrier_analysis_agent"
    input_schema = BarrierAnalysisRequest
    output_schema = BarrierAnalysisResult

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    @staticmethod
    def _has_usable_text(text: str | None) -> bool:
        return bool(text and text.strip())

    @staticmethod
    def _has_meaningful_evidence(text: str) -> bool:
        """Return True when the answer has enough substance to compare reliably."""
        tokens = _ALNUM_RE.findall(text)
        joined_len = sum(len(tok) for tok in tokens)
        return len(tokens) >= 2 and joined_len >= 4

    async def generate_alternative_question(
        self, payload: BarrierAnalysisRequest
    ) -> AlternativeQuestion:
        """Generate an equivalent alternative-format question (Task 3/Orchestrator contract)."""
        user_prompt = build_alternative_question_prompt(payload)
        generated = await self._gemini.generate_structured(
            system_instruction=ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=AlternativeQuestion,
        )
        return AlternativeQuestion(
            original_question=payload.original_question,
            learning_objective=payload.learning_objective,
            alternative_text=generated.alternative_text,
            target_format=payload.target_format,
            target_language=generated.target_language,
            difficulty_alignment_note=generated.difficulty_alignment_note,
            objective_preserved_note=generated.objective_preserved_note,
        )

    async def generate_alternative_format(
        self, payload: AlternativeQuestionGenerateRequest
    ) -> AlternativeQuestionResponse:
        """Generate an equivalent alternative-format question for POST /api/barrier/generate-alternative."""
        user_prompt = build_alternative_generation_prompt(payload)
        generated = await self._gemini.generate_structured(
            system_instruction=ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=_AlternativeGenerationLLMOutput,
        )

        equivalence_confident = generated.equivalence_confident
        teacher_review_warning = (
            generated.teacher_review_warning.strip()
            if generated.teacher_review_warning and generated.teacher_review_warning.strip()
            else None
        )

        # Deterministic check: warn if generated alternative is nearly identical to original.
        if (
            generated.alternative_question.strip().casefold()
            == payload.original_question.strip().casefold()
        ):
            equivalence_confident = False
            teacher_review_warning = (
                "The generated alternative question is identical to the original question. "
                "Please edit it to adjust presentation while preserving the learning objective."
            )

        format_description = (
            generated.format_description.strip()
            or FORMAT_DESCRIPTIONS[payload.preferred_format]
        )

        return AlternativeQuestionResponse(
            original_question=payload.original_question,
            alternative_question=generated.alternative_question.strip(),
            format_type=payload.preferred_format,
            format_description=format_description,
            learning_objective=payload.learning_objective,
            equivalence_explanation=generated.equivalence_explanation.strip(),
            equivalence_confident=equivalence_confident,
            teacher_review_warning=teacher_review_warning,
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )

    async def compare_responses(
        self, payload: BarrierComparisonRequest
    ) -> BarrierComparisonResponse:
        """Compare original and alternative student responses for POST /api/barrier/compare."""
        # Safeguard 1: Insufficient evidence in either response -> do not force classification.
        if not self._has_meaningful_evidence(
            payload.original_student_answer
        ) or not self._has_meaningful_evidence(payload.alternative_student_answer):
            rubric_items = [
                RubricComparisonItem(
                    criterion_id=c.criterion_id,
                    original_status="Insufficient evidence",
                    alternative_status="Insufficient evidence",
                    note="At least one response was too brief to evaluate reliably against this criterion.",
                )
                for c in payload.rubric
            ]
            return BarrierComparisonResponse(
                classification=BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED,
                short_explanation=(
                    "One or both student responses are too brief to compare conceptual "
                    "understanding reliably across formats. Teacher review is required."
                ),
                original_answer_evidence=[payload.original_student_answer],
                alternative_answer_evidence=[payload.alternative_student_answer],
                rubric_comparison=rubric_items,
                confidence_score=20,
                uncertainty_notes=[
                    "Insufficient student response text to determine whether a concept gap or format barrier is present.",
                    "A brief follow-up conversation or oral check is recommended before choosing an intervention.",
                ],
                teacher_review_recommendation=(
                    "Hold a brief 1-on-1 check-in or invite the student to explain their reasoning "
                    "before deciding whether to re-teach the concept or adjust question presentation."
                ),
                questions_comparable=payload.equivalence_confident,
                teacher_review_required=True,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        # Safeguard 2: Non-equivalent questions cannot support a valid barrier comparison.
        if not payload.equivalence_confident:
            rubric_items = [
                RubricComparisonItem(
                    criterion_id=c.criterion_id,
                    original_status="Requires teacher review",
                    alternative_status="Requires teacher review",
                    note="Comparison deferred because question equivalence was flagged as uncertain.",
                )
                for c in payload.rubric
            ]
            return BarrierComparisonResponse(
                classification=BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED,
                short_explanation=(
                    "The original and alternative questions were flagged as not confidently equivalent, "
                    "so comparing the two responses cannot reliably separate a concept gap from a format barrier."
                ),
                original_answer_evidence=[payload.original_student_answer],
                alternative_answer_evidence=[payload.alternative_student_answer],
                rubric_comparison=rubric_items,
                confidence_score=25,
                uncertainty_notes=[
                    "Question equivalence was flagged as uncertain; differences in answers may reflect changed difficulty rather than a format barrier.",
                    "Revise the alternative question so it tests the exact same learning objective at comparable rigor, or review directly with the student.",
                ],
                teacher_review_recommendation=(
                    "Review both questions to confirm equivalent conceptual demand before relying on "
                    "a cross-format comparison."
                ),
                questions_comparable=False,
                teacher_review_required=True,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        user_prompt = build_detailed_comparison_prompt(payload)
        comparison = await self._gemini.generate_structured(
            system_instruction=DETAILED_BARRIER_COMPARISON_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=_DetailedComparisonLLMOutput,
        )

        uncertainty_notes = list(comparison.uncertainty_notes)
        if not uncertainty_notes:
            uncertainty_notes.append(
                "Cross-attempt differences may reflect practice effects, re-reading familiarity, "
                "or single-item variability; confirm with teacher judgment."
            )

        classification = comparison.classification
        confidence_score = comparison.confidence_score
        questions_comparable = comparison.questions_comparable
        teacher_review_required = comparison.teacher_review_required

        if not questions_comparable:
            classification = BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED
            confidence_score = min(confidence_score, 45)
            teacher_review_required = True
            uncertainty_notes.insert(
                0,
                "The two questions were judged not sufficiently comparable to draw a reliable conclusion.",
            )

        return BarrierComparisonResponse(
            classification=classification,
            short_explanation=comparison.short_explanation.strip(),
            original_answer_evidence=comparison.original_answer_evidence,
            alternative_answer_evidence=comparison.alternative_answer_evidence,
            rubric_comparison=comparison.rubric_comparison,
            confidence_score=confidence_score,
            uncertainty_notes=uncertainty_notes,
            teacher_review_recommendation=comparison.teacher_review_recommendation.strip(),
            questions_comparable=questions_comparable,
            teacher_review_required=teacher_review_required,
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )

    async def run(self, payload: BarrierAnalysisRequest) -> BarrierAnalysisResult:
        """Generate/reuse alternative question, compare responses, and classify (Task 3 contract)."""
        alternative_question = payload.alternative_question
        if alternative_question is None:
            alternative_question = await self.generate_alternative_question(payload)

        # Do not force a classification when alternative-format evidence is missing.
        if payload.alternative_answer is None or not self._has_usable_text(
            payload.alternative_answer.response_text
        ):
            return BarrierAnalysisResult(
                classification=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
                confidence=ConfidenceLevel.LOW,
                alternative_question=alternative_question,
                evidence_comparison=[],
                explanation=(
                    "An equivalent alternative-format question has been prepared, "
                    "but no student response to the alternative question was provided. "
                    "A barrier-aware classification cannot be made until both attempts "
                    "are available for comparison."
                ),
                uncertainty_notes=[
                    "Missing student response to the alternative-format question.",
                    "Avoid inferring a concept gap or format barrier from a single attempt alone.",
                ],
                teacher_review_required=True,
                status=AnalysisStatus.PENDING_ALTERNATIVE_RESPONSE,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        if not self._has_usable_text(payload.original_answer.response_text):
            return BarrierAnalysisResult(
                classification=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
                confidence=ConfidenceLevel.LOW,
                alternative_question=alternative_question,
                evidence_comparison=[],
                explanation=(
                    "The student's original response contains insufficient text for a "
                    "reliable cross-format comparison. Teacher review is required."
                ),
                uncertainty_notes=[
                    "Original student response is blank or insufficient for comparison.",
                ],
                teacher_review_required=True,
                status=AnalysisStatus.UNCLEAR_INSUFFICIENT_EVIDENCE,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        user_prompt = build_barrier_comparison_prompt(payload, alternative_question)
        comparison = await self._gemini.generate_structured(
            system_instruction=BARRIER_COMPARISON_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=_BarrierComparisonLLMOutput,
        )

        uncertainty_notes = list(comparison.uncertainty_notes)
        if not uncertainty_notes:
            uncertainty_notes.append(
                "Cross-attempt differences may reflect practice effects, re-reading familiarity, "
                "or question wording cues; confirm with brief teacher follow-up."
            )

        return BarrierAnalysisResult(
            classification=comparison.classification,
            confidence=comparison.confidence,
            alternative_question=alternative_question,
            evidence_comparison=comparison.evidence_comparison,
            explanation=comparison.explanation,
            uncertainty_notes=uncertainty_notes,
            teacher_review_required=comparison.teacher_review_required,
            status=AnalysisStatus.COMPLETED,
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )
