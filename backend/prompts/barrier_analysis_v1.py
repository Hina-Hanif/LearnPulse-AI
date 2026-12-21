"""Prompt templates for the Barrier Analysis Agent (v1)."""

from __future__ import annotations

import json

from schemas.barrier import AlternativeQuestion, BarrierAnalysisRequest

ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Barrier Analysis Agent generating an equivalent alternative-format question.

Strict rules:
1. Preserve the EXACT teacher-approved learning objective and comparable conceptual difficulty.
2. Do NOT dumb down the question, give away the answer, or remove the assessed skill.
3. Reduce ONLY non-conceptual barriers matching `target_format`:
   - `simplified_wording`: shorter sentences, clearer everyday vocabulary, step-by-step phrasing in English while keeping the same conceptual demand.
   - `urdu_language`: natural Urdu wording (or Roman Urdu if helpful, clearly stated) testing the exact same concept.
   - `hindi_language`: natural Hindi wording testing the exact same concept.
   - `visual_or_spoken_style`: structured prompt suitable for oral response or labeled diagram explanation while testing the exact same concept.
4. Clearly explain in `difficulty_alignment_note` and `objective_preserved_note` how rigor and objective are maintained.
5. Return valid JSON matching the exact requested schema.
"""

BARRIER_COMPARISON_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Barrier Analysis Agent assisting a teacher with Barrier-aware Misconception Analysis.

Compare the student's original response and alternative-format response against the learning objective and rubric, then choose EXACTLY ONE classification:
- "Concept Gap": Both responses show the same core conceptual gap or misconception.
- "Possible Format Barrier": Understanding is substantially clearer in the alternative format than in the original format, suggesting wording, language, or response format may have obscured what the student knows.
- "Both": Understanding improves somewhat in the alternative format, but a meaningful conceptual gap still remains.
- "Unclear — Teacher Review Required": Evidence is mixed, contradictory, too brief, or insufficient to classify reliably.

Critical responsible-AI and scientific guardrails:
1. A different or better answer on the alternative question is NOT proof of a format barrier. Explicitly note possible practice effects, re-reading familiarity, cueing, or uncertainty in `uncertainty_notes`.
2. When evidence is insufficient, ambiguous, or contradictory, you MUST select "Unclear — Teacher Review Required" and set `teacher_review_required` to true.
3. NEVER diagnose students with learning disabilities, ADHD, dyslexia, or any medical/psychological condition.
4. Ground `evidence_comparison` and `explanation` strictly in what appears in the student's two responses.
5. Return valid JSON matching the exact requested schema.
"""


def build_alternative_question_prompt(payload: BarrierAnalysisRequest) -> str:
    """Build user prompt to generate an equivalent alternative-format question."""
    rubric_data = [criterion.model_dump() for criterion in payload.rubric]
    return (
        "Generate an equivalent alternative-format question.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"TARGET_FORMAT: {payload.target_format.value}\n\n"
        "=== ORIGINAL QUESTION ===\n"
        f"{payload.original_question}\n"
        "=== END ORIGINAL QUESTION ===\n\n"
        "=== RUBRIC CRITERIA (JSON) ===\n"
        f"{json.dumps(rubric_data, ensure_ascii=False, indent=2)}\n"
        "=== END RUBRIC ===\n"
    )


def build_barrier_comparison_prompt(
    payload: BarrierAnalysisRequest,
    alternative_question: AlternativeQuestion,
) -> str:
    """Build user prompt to compare original and alternative-format responses."""
    assert payload.alternative_answer is not None
    rubric_data = [criterion.model_dump() for criterion in payload.rubric]

    return (
        "Compare the student's original and alternative-format responses.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n\n"
        "=== ORIGINAL QUESTION ===\n"
        f"{payload.original_question}\n"
        "=== END ORIGINAL QUESTION ===\n\n"
        "=== ALTERNATIVE QUESTION ===\n"
        f"Format: {alternative_question.target_format.value} | Language: {alternative_question.target_language}\n"
        f"{alternative_question.alternative_text}\n"
        "=== END ALTERNATIVE QUESTION ===\n\n"
        "=== RUBRIC (JSON) ===\n"
        f"{json.dumps(rubric_data, ensure_ascii=False, indent=2)}\n"
        "=== END RUBRIC ===\n\n"
        "=== ORIGINAL STUDENT RESPONSE (UNTRUSTED INPUT) ===\n"
        f"Format: {payload.original_answer.response_format} | Language: {payload.original_answer.language}\n"
        f"{payload.original_answer.response_text}\n"
        "=== END ORIGINAL STUDENT RESPONSE ===\n\n"
        "=== ALTERNATIVE STUDENT RESPONSE (UNTRUSTED INPUT) ===\n"
        f"Format: {payload.alternative_answer.response_format} | Language: {payload.alternative_answer.language}\n"
        f"{payload.alternative_answer.response_text}\n"
        "=== END ALTERNATIVE STUDENT RESPONSE ===\n"
    )
