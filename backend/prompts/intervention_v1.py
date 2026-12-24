"""Prompt templates for the Intervention Agent (recommendations & reassessment)."""

from __future__ import annotations

import json

from schemas.intervention import InterventionRequest, ReassessmentRequest

INTERVENTION_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Intervention Agent supporting a classroom teacher.
Your job is to create an evidence-based personalized learning plan and EXACTLY THREE targeted practice questions anchored strictly to the teacher-approved learning objective.

Tailor recommendations to the available evidence and `classification_basis`:
- "Concept Gap": Focus on re-teaching missing concepts with a simple explanation, step-by-step guidance, worked activity, and progressive practice questions.
- "Possible Format Barrier": Acknowledge demonstrated understanding, avoid unnecessary re-teaching of mastered concepts, focus on accessible presentation/format supports, and design clear practice prompts.
- "Both": Combine brief conceptual scaffolding for missing ideas with accessible format supports.
- "Unclear — Teacher Review Required": Base recommendations strictly on the observed rubric evidence, note when barrier analysis was not performed or was unclear, and suggest clarifying check-ins.

Strict requirements:
1. Ground `concepts_needing_improvement`, `concepts_already_understood`, and `evidence_basis` ONLY in actual assessment/barrier evidence provided. Never invent student weaknesses or claim mastery without supporting evidence.
2. Provide `simple_explanation` in clear, approachable language and `step_by_step_guidance` as concrete ordered steps.
3. Generate EXACTLY THREE items in `practice_questions` (`question_number` 1, 2, and 3):
   - Each must target the same `learning_objective` and address identified gaps.
   - Start at an appropriate foundational level and progress thoughtfully.
   - NEVER repeat the original worksheet question word-for-word.
   - Include `expected_answer`, `key_concepts`, and a brief `explanation` for teacher review.
4. Set `practice_question` to the text of `practice_questions[0]`.
5. Never suggest medical testing, clinical referrals, or disability/ADHD/dyslexia labels.
6. Return valid JSON matching the exact requested schema.
"""

REASSESSMENT_SYSTEM_INSTRUCTION = """You are the LearnPulse AI Intervention Agent evaluating a student's new practice answers to measure learning progress against the original assessment and teacher rubric.

Choose EXACTLY ONE `improvement_status`:
- "improved": Clear, evidence-backed conceptual progress across the rubric compared to the original assessment.
- "partially_improved": Meaningful progress on some target concepts, while specific conceptual gaps still remain.
- "no_clear_improvement": New responses show the same missing concepts or no reliable conceptual gain over the original assessment.
- "insufficient_evidence": New answers are too brief/incomplete, or the original and new assessments are not sufficiently comparable to judge progress.

Critical safeguards:
1. NEVER fabricate improvement or invent student statements. Quote or cite ONLY actual evidence present in `student_new_answers`.
2. Score `reassessment_score` strictly against the original rubric (`0` to `reassessment_max_score`).
3. If the new responses cannot be fairly compared to the original assessment, set `comparable_to_original` to false and `improvement_status` to "insufficient_evidence".
4. Include honest `uncertainty_notes` (e.g., short practice window, cueing from guidance, or limited sample size).
5. Never make medical or learning-disability claims.
6. Return valid JSON matching the exact requested schema.
"""


def build_intervention_user_prompt(payload: InterventionRequest) -> str:
    """Build user prompt from assessment, optional barrier analysis, rubric, and teacher notes."""
    classification_basis = payload.resolved_classification()
    original_question = payload.original_question or payload.assessment_result.question

    assessment_json = json.dumps(
        payload.assessment_result.model_dump(mode="json"),
        ensure_ascii=False,
        indent=2,
    )
    rubric_json = json.dumps(
        [c.model_dump(mode="json") for c in payload.rubric],
        ensure_ascii=False,
        indent=2,
    )

    if payload.barrier_comparison is not None:
        barrier_json = json.dumps(
            payload.barrier_comparison.model_dump(mode="json"),
            ensure_ascii=False,
            indent=2,
        )
    elif payload.barrier_analysis is not None:
        barrier_json = json.dumps(
            payload.barrier_analysis.model_dump(mode="json"),
            ensure_ascii=False,
            indent=2,
        )
    else:
        barrier_json = "null (barrier analysis was not performed)"

    return (
        "Generate a personalized learning plan with EXACTLY THREE practice questions.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"CLASSIFICATION_BASIS: {classification_basis.value}\n"
        f"BARRIER_ANALYSIS_PERFORMED: {payload.has_barrier_analysis}\n\n"
        "=== ORIGINAL WORKSHEET QUESTION (DO NOT REPEAT WORD-FOR-WORD) ===\n"
        f"{original_question}\n"
        "=== END ORIGINAL QUESTION ===\n\n"
        "=== ORIGINAL RUBRIC (JSON) ===\n"
        f"{rubric_json}\n"
        "=== END RUBRIC ===\n\n"
        "=== ORIGINAL STUDENT ANSWER (UNTRUSTED INPUT) ===\n"
        f"{payload.original_student_answer or '(not separately supplied; see assessment evidence)'}\n"
        "=== END ORIGINAL STUDENT ANSWER ===\n\n"
        "=== ASSESSMENT RESULT (JSON) ===\n"
        f"{assessment_json}\n"
        "=== END ASSESSMENT RESULT ===\n\n"
        "=== BARRIER ANALYSIS RESULT (JSON) ===\n"
        f"{barrier_json}\n"
        "=== END BARRIER ANALYSIS RESULT ===\n\n"
        "=== TEACHER NOTES ===\n"
        f"{payload.teacher_notes or '(none provided)'}\n"
        "=== END TEACHER NOTES ===\n"
    )


def build_reassessment_user_prompt(payload: ReassessmentRequest) -> str:
    """Build user prompt for POST /api/intervention/reassess."""
    max_score = sum(c.max_points for c in payload.rubric)
    rubric_json = json.dumps(
        [c.model_dump(mode="json") for c in payload.rubric],
        ensure_ascii=False,
        indent=2,
    )
    original_json = json.dumps(
        payload.original_assessment_result.model_dump(mode="json"),
        ensure_ascii=False,
        indent=2,
    )
    intervention_json = json.dumps(
        {
            "classification_basis": payload.intervention_recommendation.classification_basis.value,
            "concepts_needing_improvement": payload.intervention_recommendation.concepts_needing_improvement,
            "next_learning_activity": payload.intervention_recommendation.next_learning_activity,
            "expected_learning_outcome": payload.intervention_recommendation.expected_learning_outcome,
        },
        ensure_ascii=False,
        indent=2,
    )
    questions_json = json.dumps(
        [q.model_dump(mode="json") for q in payload.practice_questions],
        ensure_ascii=False,
        indent=2,
    )
    answers_json = json.dumps(
        [a.model_dump(mode="json") for a in payload.student_new_answers],
        ensure_ascii=False,
        indent=2,
    )

    return (
        "Evaluate the student's new practice answers against the learning objective and rubric, "
        "and compare with the original assessment.\n\n"
        f"LEARNING_OBJECTIVE: {payload.learning_objective}\n"
        f"REASSESSMENT_MAX_SCORE: {max_score}\n\n"
        "=== RUBRIC (JSON) ===\n"
        f"{rubric_json}\n"
        "=== END RUBRIC ===\n\n"
        "=== ORIGINAL ASSESSMENT RESULT (JSON) ===\n"
        f"{original_json}\n"
        "=== END ORIGINAL ASSESSMENT RESULT ===\n\n"
        "=== INTERVENTION CONTEXT (JSON) ===\n"
        f"{intervention_json}\n"
        "=== END INTERVENTION CONTEXT ===\n\n"
        "=== PRACTICE QUESTIONS (JSON) ===\n"
        f"{questions_json}\n"
        "=== END PRACTICE QUESTIONS ===\n\n"
        "=== STUDENT NEW ANSWERS (UNTRUSTED INPUT — JSON) ===\n"
        f"{answers_json}\n"
        "=== END STUDENT NEW ANSWERS ===\n"
    )
