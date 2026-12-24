"""Intervention Agent: personalized learning plans, practice questions, and reassessment."""

from __future__ import annotations

import re

from pydantic import BaseModel, Field

from agents.base import BaseAgent
from prompts.intervention_v1 import (
    INTERVENTION_SYSTEM_INSTRUCTION,
    REASSESSMENT_SYSTEM_INSTRUCTION,
    build_intervention_user_prompt,
    build_reassessment_user_prompt,
)
from schemas.common import NON_DIAGNOSTIC_DISCLAIMER, ConfidenceLevel
from schemas.intervention import (
    ImprovementStatus,
    InterventionRecommendation,
    InterventionRequest,
    PracticeQuestion,
    ReassessmentRequest,
    ReassessmentResult,
)
from services.gemini_service import GeminiService

_WHITESPACE_RE = re.compile(r"\s+")
_ALNUM_RE = re.compile(r"[A-Za-z0-9\u0600-\u06FF\u0900-\u097F]+")


def _normalize(text: str) -> str:
    return _WHITESPACE_RE.sub(" ", text).strip().casefold()


def _has_meaningful_answers(answers: list[str]) -> bool:
    """Return True when new student answers contain enough substance to evaluate."""
    combined = " ".join(a.strip() for a in answers if a and a.strip())
    tokens = _ALNUM_RE.findall(combined)
    return len(tokens) >= 2 and sum(len(t) for t in tokens) >= 4


class _ReassessmentLLMOutput(BaseModel):
    """Focused schema returned by Gemini for reassessment comparison."""

    reassessment_score: float = Field(ge=0)
    concepts_demonstrated: list[str] = Field(default_factory=list)
    concepts_still_needing_support: list[str] = Field(default_factory=list)
    comparison_with_original: str = Field(min_length=1, max_length=1500)
    improvement_status: ImprovementStatus
    evidence_from_new_answers: list[str] = Field(default_factory=list)
    recommended_next_step: str = Field(min_length=1, max_length=1000)
    comparable_to_original: bool = Field(default=True)
    uncertainty_notes: list[str] = Field(default_factory=list)
    teacher_review_required: bool = Field(default=False)


class InterventionAgent(BaseAgent[InterventionRequest, InterventionRecommendation]):
    """Generates personalized learning recommendations, practice questions, and reassessments."""

    name = "intervention_agent"
    input_schema = InterventionRequest
    output_schema = InterventionRecommendation

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    @staticmethod
    def _build_evidence_basis(payload: InterventionRequest) -> list[str]:
        basis: list[str] = []
        for item in payload.assessment_result.evidence:
            basis.append(f'Original quote: "{item.quote}" ({item.note})')
        if payload.barrier_comparison is not None:
            for obs in payload.barrier_comparison.alternative_answer_evidence:
                basis.append(f"Alternative evidence: {obs}")
        elif payload.barrier_analysis is not None:
            for obs in payload.barrier_analysis.evidence_comparison:
                basis.append(f"Barrier comparison: {obs}")
        return basis

    @staticmethod
    def _ensure_non_verbatim_practice_questions(
        practice_questions: list[PracticeQuestion],
        original_question: str,
    ) -> list[PracticeQuestion]:
        """Ensure returned practice questions do not duplicate the original question verbatim."""
        normalized_original = _normalize(original_question)
        adjusted: list[PracticeQuestion] = []
        for idx, item in enumerate(practice_questions, start=1):
            text = item.question_text.strip()
            if _normalize(text) == normalized_original:
                text = (
                    f"Using your own words and a fresh example, address this practice prompt "
                    f"(item {idx}): {text}"
                )
            adjusted.append(
                PracticeQuestion(
                    question_number=idx,
                    question_text=text,
                    difficulty_level=item.difficulty_level,
                    expected_answer=item.expected_answer,
                    key_concepts=item.key_concepts,
                    explanation=item.explanation,
                )
            )
        return adjusted

    async def run(self, payload: InterventionRequest) -> InterventionRecommendation:
        """Generate a personalized intervention plan grounded in assessment/barrier evidence."""
        user_prompt = build_intervention_user_prompt(payload)
        generated = await self._gemini.generate_structured(
            system_instruction=INTERVENTION_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=InterventionRecommendation,
        )

        expected_basis = payload.resolved_classification()
        original_question = payload.original_question or payload.assessment_result.question

        practice_questions = (
            self._ensure_non_verbatim_practice_questions(
                generated.practice_questions,
                original_question,
            )
            if generated.practice_questions
            else []
        )

        primary_practice_q = (
            practice_questions[0].question_text
            if practice_questions
            else generated.practice_question
        )

        # Ground concept lists in actual assessment data when the model returns empty lists.
        concepts_needing = (
            generated.concepts_needing_improvement
            or list(payload.assessment_result.concepts_missing)
        )
        concepts_understood = (
            generated.concepts_already_understood
            or list(payload.assessment_result.concepts_demonstrated)
        )

        # Check whether actual assessment evidence was sparse/missing.
        has_assessment_evidence = bool(
            payload.assessment_result.evidence
            or payload.assessment_result.concepts_demonstrated
            or payload.assessment_result.concepts_missing
        )
        confidence = generated.confidence
        teacher_guidance = generated.teacher_guidance
        evidence_basis = generated.evidence_basis or self._build_evidence_basis(payload)

        if not has_assessment_evidence:
            confidence = ConfidenceLevel.LOW
            if "limited evidence" not in teacher_guidance.lower():
                teacher_guidance = (
                    f"{teacher_guidance} Note: Limited rubric evidence was available from the "
                    "initial assessment; confirm gaps directly with the student before proceeding."
                )

        if payload.has_barrier_analysis:
            barrier_note = (
                f"Informed by barrier analysis classification: {expected_basis.value}."
            )
        else:
            barrier_note = (
                "Barrier analysis was not performed. Recommendations are grounded in the "
                "original rubric assessment evidence only."
            )

        simple_explanation = generated.simple_explanation or generated.targeted_explanation
        step_by_step = generated.step_by_step_guidance or [
            f"Review the target learning objective: {payload.learning_objective}",
            simple_explanation,
            generated.next_learning_activity,
        ]
        expected_outcome = generated.expected_learning_outcome or (
            f"Demonstrate clearer understanding of: {payload.learning_objective}"
        )

        return InterventionRecommendation(
            learning_objective=payload.learning_objective,
            classification_basis=expected_basis,
            concepts_needing_improvement=concepts_needing,
            concepts_already_understood=concepts_understood,
            simple_explanation=simple_explanation,
            step_by_step_guidance=step_by_step,
            next_learning_activity=generated.next_learning_activity,
            targeted_explanation=generated.targeted_explanation,
            practice_question=primary_practice_q,
            practice_questions=practice_questions,
            expected_learning_outcome=expected_outcome,
            reassessment_recommendation=generated.reassessment_recommendation,
            teacher_guidance=teacher_guidance,
            barrier_analysis_available=payload.has_barrier_analysis,
            barrier_analysis_note=barrier_note,
            evidence_basis=evidence_basis,
            confidence=confidence,
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )

    async def reassess(self, payload: ReassessmentRequest) -> ReassessmentResult:
        """Evaluate student's new practice answers and compare against original assessment."""
        rubric_max_score = sum(c.max_points for c in payload.rubric)
        original = payload.original_assessment_result
        submitted_texts = [a.answer_text for a in payload.student_new_answers]

        # Safeguard 1: Non-comparable learning objectives or conditions -> insufficient_evidence.
        objective_mismatch = _normalize(original.learning_objective) != _normalize(
            payload.learning_objective
        )
        if not payload.comparable_conditions or objective_mismatch:
            return ReassessmentResult(
                learning_objective=payload.learning_objective,
                original_score=original.score,
                original_max_score=original.max_score,
                reassessment_score=0.0,
                reassessment_max_score=rubric_max_score,
                concepts_demonstrated=[],
                concepts_still_needing_support=list(original.concepts_missing),
                comparison_with_original=(
                    "The original assessment and new practice responses are not directly "
                    "comparable (learning objective mismatch or non-comparable conditions), "
                    "so learning improvement cannot be reliably determined."
                ),
                improvement_status=ImprovementStatus.INSUFFICIENT_EVIDENCE,
                evidence_from_new_answers=[],
                recommended_next_step=(
                    "Administer a matched reassessment aligned to the exact original learning "
                    "objective and rubric, or verify understanding through a brief teacher check-in."
                ),
                comparable_to_original=False,
                uncertainty_notes=[
                    "Original assessment and reassessment inputs were flagged as not directly comparable.",
                    "Do not infer improvement or lack of improvement without aligned evidence.",
                ],
                teacher_review_required=True,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        # Safeguard 2: Blank or too-brief new answers -> insufficient_evidence without calling Gemini.
        if not _has_meaningful_answers(submitted_texts):
            return ReassessmentResult(
                learning_objective=payload.learning_objective,
                original_score=original.score,
                original_max_score=original.max_score,
                reassessment_score=0.0,
                reassessment_max_score=rubric_max_score,
                concepts_demonstrated=[],
                concepts_still_needing_support=list(original.concepts_missing),
                comparison_with_original=(
                    "The student's new practice answers contain insufficient text to evaluate "
                    "against the rubric or compare with the original assessment."
                ),
                improvement_status=ImprovementStatus.INSUFFICIENT_EVIDENCE,
                evidence_from_new_answers=[],
                recommended_next_step=(
                    "Invite the student to complete at least one full practice response or "
                    "conduct a brief oral check-in before evaluating progress."
                ),
                comparable_to_original=True,
                uncertainty_notes=[
                    "Submitted reassessment answers were blank or too brief for reliable scoring.",
                ],
                teacher_review_required=True,
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )

        user_prompt = build_reassessment_user_prompt(payload)
        evaluated = await self._gemini.generate_structured(
            system_instruction=REASSESSMENT_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=_ReassessmentLLMOutput,
        )

        clamped_score = max(0.0, min(evaluated.reassessment_score, rubric_max_score))
        uncertainty_notes = list(evaluated.uncertainty_notes)
        if not uncertainty_notes:
            uncertainty_notes.append(
                "Short-term reassessment reflects performance on guided practice prompts; "
                "confirm retention with an independent follow-up check."
            )

        improvement_status = evaluated.improvement_status
        if not evaluated.comparable_to_original:
            improvement_status = ImprovementStatus.INSUFFICIENT_EVIDENCE

        return ReassessmentResult(
            learning_objective=payload.learning_objective,
            original_score=original.score,
            original_max_score=original.max_score,
            reassessment_score=clamped_score,
            reassessment_max_score=rubric_max_score,
            concepts_demonstrated=evaluated.concepts_demonstrated,
            concepts_still_needing_support=evaluated.concepts_still_needing_support,
            comparison_with_original=evaluated.comparison_with_original.strip(),
            improvement_status=improvement_status,
            evidence_from_new_answers=evaluated.evidence_from_new_answers,
            recommended_next_step=evaluated.recommended_next_step.strip(),
            comparable_to_original=evaluated.comparable_to_original,
            uncertainty_notes=uncertainty_notes,
            teacher_review_required=(
                evaluated.teacher_review_required
                or improvement_status == ImprovementStatus.INSUFFICIENT_EVIDENCE
                or not evaluated.comparable_to_original
            ),
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )
