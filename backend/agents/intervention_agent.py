"""Intervention Agent: targeted instructional activities and reassessment plans."""

from __future__ import annotations

from agents.base import BaseAgent
from prompts.intervention_v1 import (
    INTERVENTION_SYSTEM_INSTRUCTION,
    build_intervention_user_prompt,
)
from schemas.common import ClassificationOutcome
from schemas.intervention import InterventionRecommendation, InterventionRequest
from services.gemini_service import GeminiService


class InterventionAgent(BaseAgent[InterventionRequest, InterventionRecommendation]):
    """Recommends learning activities, explanations, practice, and reassessment."""

    name = "intervention_agent"
    input_schema = InterventionRequest
    output_schema = InterventionRecommendation

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    async def run(self, payload: InterventionRequest) -> InterventionRecommendation:
        """Generate a structured intervention aligned to the learning objective."""
        user_prompt = build_intervention_user_prompt(payload)
        generated = await self._gemini.generate_structured(
            system_instruction=INTERVENTION_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=InterventionRecommendation,
        )

        expected_basis = (
            payload.barrier_analysis.classification
            if payload.barrier_analysis is not None
            else ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
        )

        return InterventionRecommendation(
            learning_objective=payload.learning_objective,
            classification_basis=expected_basis,
            next_learning_activity=generated.next_learning_activity,
            targeted_explanation=generated.targeted_explanation,
            practice_question=generated.practice_question,
            reassessment_recommendation=generated.reassessment_recommendation,
            teacher_guidance=generated.teacher_guidance,
            confidence=generated.confidence,
        )
