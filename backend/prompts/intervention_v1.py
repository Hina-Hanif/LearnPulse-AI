"""Prompt templates for the Intervention Agent (v1)."""

from __future__ import annotations

import json

from schemas.common import ClassificationOutcome
from schemas.intervention import InterventionRequest

INTERVENTION_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Intervention Agent supporting a classroom teacher.
Your task is to recommend practical, non-diagnostic next instructional steps strictly aligned to the teacher-approved learning objective.

Tailor recommendations to `classification_basis`:
- "Concept Gap": Focus on re-teaching the missing concept with a worked example, targeted explanation, and practice question.
- "Possible Format Barrier": Avoid unnecessary re-teaching of understood concepts; recommend accessible presentation adjustments (shorter numbered steps, bilingual glossary, diagram/oral check) and a fair reassessment prompt.
- "Both": Combine brief conceptual scaffolding with the format support that helped the student express understanding.
- "Unclear — Teacher Review Required": Recommend a brief 1-on-1 teacher check-in or oral follow-up question to clarify understanding before changing instruction.

Strict rules:
1. Keep every recommendation anchored directly to the provided `learning_objective`.
2. Never suggest medical testing, clinical referrals, or disability labels.
3. Return valid JSON matching the exact requested schema.
"""


def build_intervention_user_prompt(payload: InterventionRequest) -> str:
    """Build user prompt from assessment and optional barrier analysis results."""
    classification_basis = (
        payload.barrier_analysis.classification
        if payload.barrier_analysis is not None
        else ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
    )

    assessment_json = json.dumps(
        payload.assessment_result.model_dump(mode="json"),
        ensure_ascii=False,
        indent=2,
    )
    barrier_json = (
        json.dumps(
            payload.barrier_analysis.model_dump(mode="json"),
            ensure_ascii=False,
            indent=2,
        )
        if payload.barrier_analysis is not None
        else "null (barrier comparison not yet completed)"
    )

    return (
        "Generate a targeted educational intervention plan.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"CLASSIFICATION_BASIS: {classification_basis.value}\n\n"
        "=== ASSESSMENT RESULT (JSON) ===\n"
        f"{assessment_json}\n"
        "=== END ASSESSMENT RESULT ===\n\n"
        "=== BARRIER ANALYSIS RESULT (JSON) ===\n"
        f"{barrier_json}\n"
        "=== END BARRIER ANALYSIS RESULT ===\n"
    )
