"""Barrier Analysis Agent: alternative-format generation and 4-way classification."""

from __future__ import annotations

from pydantic import BaseModel, Field

from agents.base import BaseAgent
from prompts.barrier_analysis_v1 import (
    ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION,
    BARRIER_COMPARISON_SYSTEM_INSTRUCTION,
    build_alternative_question_prompt,
    build_barrier_comparison_prompt,
)
from schemas.barrier import (
    AlternativeQuestion,
    BarrierAnalysisRequest,
    BarrierAnalysisResult,
)
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    ClassificationOutcome,
    ConfidenceLevel,
)
from services.gemini_service import GeminiService


class _BarrierComparisonLLMOutput(BaseModel):
    """Focused schema returned by Gemini for the cross-attempt comparison step."""

    classification: ClassificationOutcome
    confidence: ConfidenceLevel
    evidence_comparison: list[str] = Field(default_factory=list)
    explanation: str = Field(min_length=1, max_length=1500)
    uncertainty_notes: list[str] = Field(default_factory=list)
    teacher_review_required: bool = Field(default=True)


class BarrierAnalysisAgent(BaseAgent[BarrierAnalysisRequest, BarrierAnalysisResult]):
    """Generates equivalent alternative questions and compares cross-format responses."""

    name = "barrier_analysis_agent"
    input_schema = BarrierAnalysisRequest
    output_schema = BarrierAnalysisResult

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    async def generate_alternative_question(
        self, payload: BarrierAnalysisRequest
    ) -> AlternativeQuestion:
        """Generate an equivalent alternative-format question preserving the objective."""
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

    @staticmethod
    def _has_usable_text(text: str | None) -> bool:
        return bool(text and text.strip())

    async def run(self, payload: BarrierAnalysisRequest) -> BarrierAnalysisResult:
        """Generate/reuse alternative question, compare responses, and classify."""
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
