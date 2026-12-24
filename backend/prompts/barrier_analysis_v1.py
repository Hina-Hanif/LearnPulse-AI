"""Prompt templates for the Barrier Analysis Agent (v1 & Task 6)."""

from __future__ import annotations

import json

from schemas.barrier import (
    AlternativeFormatType,
    AlternativeQuestion,
    AlternativeQuestionGenerateRequest,
    BarrierAnalysisRequest,
    BarrierComparisonRequest,
)

FORMAT_DESCRIPTIONS: dict[AlternativeFormatType, str] = {
    AlternativeFormatType.SHORTER_SEPARATED_INSTRUCTIONS: (
        "Shorter, clearly separated sentences with reduced reading load while testing the exact same concept."
    ),
    AlternativeFormatType.STEP_BY_STEP: (
        "Step-by-step numbered prompts separating each required part without giving away hints."
    ),
    AlternativeFormatType.STRUCTURED_BULLETS: (
        "Structured text and bullet points highlighting the core task clearly without lowering rigor."
    ),
    AlternativeFormatType.VISUAL_FRIENDLY_DESCRIPTION: (
        "Textual visual-friendly layout describing a simple mental diagram or labeled structure (text only, no images)."
    ),
    AlternativeFormatType.AUDIO_FRIENDLY_WORDING: (
        "Clear, natural audio-friendly phrasing suitable for a teacher to read aloud verbatim."
    ),
}

ALTERNATIVE_QUESTION_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Barrier Analysis Agent generating an equivalent alternative-format question.

Strict rules:
1. Preserve the EXACT teacher-approved learning objective and tested concept.
2. Keep conceptual difficulty reasonably equivalent. Do NOT dumb down the question or remove the assessed skill.
3. Change ONLY the presentation or format matching the requested format style.
4. NEVER introduce additional clues, answer hints, or leading words that make the alternative question easier.
5. For visual-friendly format, provide textual description only (do not assume or require generated images).
6. If equivalence cannot be maintained confidently (for example, when reading comprehension itself IS the learning objective or the original question is ambiguous), set `equivalence_confident` to false and provide a clear `teacher_review_warning`.
7. Never claim that reformatting proves a learning barrier or diagnoses a student.
8. Return valid JSON matching the exact requested schema.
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

DETAILED_BARRIER_COMPARISON_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Barrier Analysis Agent assisting a teacher by comparing a student's original answer and alternative-format answer.

Examine:
1. Whether the student demonstrates the required concept in either answer.
2. Whether the alternative format changes the student's ability to demonstrate understanding.
3. Which rubric criteria are satisfied, partial, or missing in each response.
4. Direct evidence from both answers (quote or cite only what is actually present).
5. Whether the original and alternative questions are sufficiently comparable.
6. Confidence (0-100 integer representing clarity of evidence only) and honest uncertainty.

Choose EXACTLY ONE classification value:
- "concept_gap": Both responses indicate a similar conceptual gap or misconception.
- "possible_format_barrier": The student demonstrates the concept substantially more clearly in the alternative format, suggesting presentation/format may have obstructed expression.
- "both": Some conceptual understanding improves in the alternative format, but meaningful conceptual gaps remain.
- "unclear_teacher_review_required": Questions are not sufficiently comparable, evidence is brief/insufficient, or results conflict.

Mandatory safeguards:
- A correct alternative answer may indicate a possible format barrier, NOT proof.
- Two incorrect answers may indicate a possible concept gap, NOT absolute proof.
- If questions are not equivalent, evidence is insufficient, or findings conflict, prefer "unclear_teacher_review_required" and set `questions_comparable` appropriately.
- NEVER diagnose dyslexia, ADHD, autism, learning disabilities, or any medical condition.
- NEVER label students negatively. Keep all language constructive and teacher-centered.
- Always include at least one honest item in `uncertainty_notes` (e.g., possible practice/re-reading effects or single-item sample limits).
- Return valid JSON matching the exact requested schema.
"""


def build_alternative_question_prompt(payload: BarrierAnalysisRequest) -> str:
    """Build user prompt to generate an equivalent alternative-format question (Task 3 contract)."""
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


def build_alternative_generation_prompt(
    payload: AlternativeQuestionGenerateRequest,
) -> str:
    """Build user prompt for POST /api/barrier/generate-alternative."""
    format_guide = FORMAT_DESCRIPTIONS[payload.preferred_format]
    rubric_data = [criterion.model_dump() for criterion in payload.rubric]
    return (
        "Generate an equivalent alternative-format version of the following worksheet question.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"PREFERRED_FORMAT: {payload.preferred_format.value}\n"
        f"FORMAT_GUIDANCE: {format_guide}\n"
        f"TARGET_LANGUAGE: {payload.target_language}\n\n"
        "=== ORIGINAL QUESTION ===\n"
        f"{payload.original_question}\n"
        "=== END ORIGINAL QUESTION ===\n\n"
        "=== RUBRIC CONTEXT (JSON) ===\n"
        f"{json.dumps(rubric_data, ensure_ascii=False, indent=2)}\n"
        "=== END RUBRIC CONTEXT ===\n"
    )


def build_barrier_comparison_prompt(
    payload: BarrierAnalysisRequest,
    alternative_question: AlternativeQuestion,
) -> str:
    """Build user prompt to compare original and alternative-format responses (Task 3 contract)."""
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


def build_detailed_comparison_prompt(payload: BarrierComparisonRequest) -> str:
    """Build user prompt for POST /api/barrier/compare."""
    rubric_data = [criterion.model_dump() for criterion in payload.rubric]
    assessment_json = (
        json.dumps(
            payload.original_assessment_result.model_dump(mode="json"),
            ensure_ascii=False,
            indent=2,
        )
        if payload.original_assessment_result is not None
        else "null"
    )

    return (
        "Compare the student's original and alternative-format responses against the rubric.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"ALTERNATIVE_FORMAT_TYPE: {payload.format_type.value if payload.format_type else 'unspecified'}\n"
        f"EQUIVALENCE_CONFIDENT_FLAG: {payload.equivalence_confident}\n\n"
        "=== ORIGINAL QUESTION ===\n"
        f"{payload.original_question}\n"
        "=== END ORIGINAL QUESTION ===\n\n"
        "=== ALTERNATIVE QUESTION ===\n"
        f"{payload.alternative_question}\n"
        "=== END ALTERNATIVE QUESTION ===\n\n"
        "=== RUBRIC CRITERIA (JSON) ===\n"
        f"{json.dumps(rubric_data, ensure_ascii=False, indent=2)}\n"
        "=== END RUBRIC CRITERIA ===\n\n"
        "=== ORIGINAL ASSESSMENT RESULT (IF AVAILABLE) ===\n"
        f"{assessment_json}\n"
        "=== END ORIGINAL ASSESSMENT RESULT ===\n\n"
        "=== ORIGINAL STUDENT ANSWER (UNTRUSTED INPUT) ===\n"
        f"{payload.original_student_answer}\n"
        "=== END ORIGINAL STUDENT ANSWER ===\n\n"
        "=== ALTERNATIVE STUDENT ANSWER (UNTRUSTED INPUT) ===\n"
        f"{payload.alternative_student_answer}\n"
        "=== END ALTERNATIVE STUDENT ANSWER ===\n"
    )
