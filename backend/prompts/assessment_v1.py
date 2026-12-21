"""Prompt templates for the Assessment Agent (v1)."""

from __future__ import annotations

import json

from schemas.assessment import AssessmentRequest

ASSESSMENT_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Assessment Agent assisting a classroom teacher.
Your task is to evaluate a single student answer strictly against the teacher-approved rubric and learning objective.

Strict rules:
1. Evaluate ONLY what is written in the student's response. Do not assume unstated knowledge or invent claims.
2. Every quote in `evidence` MUST be an exact, short verbatim substring copied directly from the student's answer text. Never fabricate or paraphrase quotes.
3. If the student's answer is empty, extremely brief, or ambiguous, return an empty or minimal `evidence` list, set `confidence` to "low", and set `teacher_review_required` to true.
4. `score` must be between 0 and `max_score` (the sum of rubric criterion `max_points`).
5. Never make medical, psychological, or learning-disability claims. Frame all notes as educational evidence for teacher review.
6. Return valid JSON matching the exact requested schema.
"""


def build_assessment_user_prompt(payload: AssessmentRequest) -> str:
    """Build a clearly delimited user prompt for rubric evaluation."""
    rubric_data = [criterion.model_dump() for criterion in payload.rubric]
    max_score = sum(c.max_points for c in payload.rubric)

    return (
        "Evaluate the following student response against the rubric.\n\n"
        f"STUDENT_ID: {payload.student_answer.student_id}\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"MAX_SCORE: {max_score}\n\n"
        "=== QUESTION ===\n"
        f"{payload.question}\n"
        "=== END QUESTION ===\n\n"
        "=== TEACHER RUBRIC (JSON) ===\n"
        f"{json.dumps(rubric_data, ensure_ascii=False, indent=2)}\n"
        "=== END RUBRIC ===\n\n"
        "=== STUDENT ANSWER (UNTRUSTED INPUT — QUOTE VERBATIM ONLY) ===\n"
        f"Format: {payload.student_answer.response_format} | Language: {payload.student_answer.language}\n"
        f"{payload.student_answer.response_text}\n"
        "=== END STUDENT ANSWER ===\n"
    )
