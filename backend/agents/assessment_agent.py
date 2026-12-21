"""Assessment Agent: rubric-based scoring and verbatim evidence extraction."""

from __future__ import annotations

import re

from agents.base import BaseAgent
from prompts.assessment_v1 import (
    ASSESSMENT_SYSTEM_INSTRUCTION,
    build_assessment_user_prompt,
)
from schemas.assessment import AssessmentRequest, AssessmentResult, EvidenceItem
from schemas.common import ConfidenceLevel
from services.gemini_service import GeminiService

_WHITESPACE_RE = re.compile(r"\s+")


def _normalize_text(text: str) -> str:
    return _WHITESPACE_RE.sub(" ", text).strip().casefold()


def filter_verified_evidence(
    evidence_items: list[EvidenceItem],
    student_response_text: str,
) -> tuple[list[EvidenceItem], int]:
    """Keep only evidence quotes that genuinely appear in the student's answer."""
    normalized_answer = _normalize_text(student_response_text)
    verified: list[EvidenceItem] = []
    removed_count = 0

    for item in evidence_items:
        normalized_quote = _normalize_text(item.quote)
        if normalized_quote and normalized_quote in normalized_answer:
            verified.append(item)
        else:
            removed_count += 1

    return verified, removed_count


class AssessmentAgent(BaseAgent[AssessmentRequest, AssessmentResult]):
    """Evaluates a student answer against a teacher-approved rubric."""

    name = "assessment_agent"
    input_schema = AssessmentRequest
    output_schema = AssessmentResult

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    async def run(self, payload: AssessmentRequest) -> AssessmentResult:
        """Score the student response and extract verified verbatim evidence."""
        user_prompt = build_assessment_user_prompt(payload)
        raw_result = await self._gemini.generate_structured(
            system_instruction=ASSESSMENT_SYSTEM_INSTRUCTION,
            user_prompt=user_prompt,
            response_schema=AssessmentResult,
        )

        expected_max_score = sum(c.max_points for c in payload.rubric)
        clamped_score = max(0.0, min(raw_result.score, expected_max_score))

        verified_evidence, removed_quotes = filter_verified_evidence(
            raw_result.evidence,
            payload.student_answer.response_text,
        )

        teacher_review_required = raw_result.teacher_review_required
        confidence = raw_result.confidence
        if removed_quotes > 0:
            teacher_review_required = True
            if confidence == ConfidenceLevel.HIGH:
                confidence = ConfidenceLevel.MEDIUM

        return AssessmentResult(
            student_id=payload.student_answer.student_id,
            question=payload.question,
            learning_objective=payload.learning_objective,
            score=clamped_score,
            max_score=expected_max_score,
            concepts_demonstrated=raw_result.concepts_demonstrated,
            concepts_missing=raw_result.concepts_missing,
            evidence=verified_evidence,
            summary=raw_result.summary,
            confidence=confidence,
            teacher_review_required=teacher_review_required,
        )
