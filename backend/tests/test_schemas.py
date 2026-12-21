"""Tests for Pydantic domain schemas and classification constraints."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from schemas.assessment import (
    AssessmentRequest,
    AssessmentResult,
    EvidenceItem,
    RubricCriterion,
    StudentAnswer,
)
from schemas.barrier import AlternativeQuestion, BarrierAnalysisResult
from schemas.common import (
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    ConfidenceLevel,
)
from schemas.intervention import InterventionRecommendation
from schemas.report import LearningPulseReport


def test_classification_outcomes_match_exact_four_values() -> None:
    values = [item.value for item in ClassificationOutcome]
    assert values == [
        "Concept Gap",
        "Possible Format Barrier",
        "Both",
        "Unclear — Teacher Review Required",
    ]


def test_rubric_criterion_rejects_non_positive_max_points() -> None:
    with pytest.raises(ValidationError):
        RubricCriterion(
            criterion_id="c1",
            description="Valid description",
            max_points=0,
        )


def test_student_answer_rejects_empty_response() -> None:
    with pytest.raises(ValidationError):
        StudentAnswer(student_id="s1", response_text="")


def test_assessment_request_requires_non_empty_rubric(
    sample_original_answer: StudentAnswer,
) -> None:
    with pytest.raises(ValidationError):
        AssessmentRequest(
            question="Explain photosynthesis.",
            learning_objective="Explain role of sunlight in glucose production.",
            rubric=[],
            student_answer=sample_original_answer,
        )


def test_assessment_result_rejects_score_above_max_score() -> None:
    with pytest.raises(ValidationError, match="score cannot exceed max_score"):
        AssessmentResult(
            student_id="s1",
            question="Explain photosynthesis.",
            learning_objective="Explain role of sunlight.",
            score=5.0,
            max_score=4.0,
            summary="Invalid score.",
        )


def test_barrier_result_enforces_teacher_review_when_unclear() -> None:
    alt_q = AlternativeQuestion(
        original_question="Explain how sunlight drives glucose synthesis.",
        learning_objective="Explain sunlight's role in glucose production.",
        alternative_text="Step 1: What does sunlight give a plant? Step 2: What food does it help make?",
        target_format=BarrierFormat.SIMPLIFIED_WORDING,
        target_language="en",
        difficulty_alignment_note="Tests the same causal link from energy to sugar.",
        objective_preserved_note="Still requires explaining sunlight -> glucose.",
    )
    result = BarrierAnalysisResult(
        classification=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
        confidence=ConfidenceLevel.MEDIUM,
        alternative_question=alt_q,
        explanation="Mixed evidence across responses.",
        teacher_review_required=False,
    )
    assert result.teacher_review_required is True
    assert "not diagnose" in result.disclaimer.lower()


def test_intervention_and_report_schema_construction() -> None:
    intervention = InterventionRecommendation(
        learning_objective="Explain sunlight's role in glucose production.",
        classification_basis=ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
        next_learning_activity="Provide numbered two-step prompts with a bilingual glossary.",
        targeted_explanation="Review key terms without re-teaching the already understood concept.",
        practice_question="In two short sentences, explain what sunlight provides and what the leaf makes.",
        reassessment_recommendation="Use a short oral or simplified written exit check.",
        teacher_guidance="Confirm understanding briefly during independent work.",
    )
    report = LearningPulseReport(
        student_id="student-b",
        student_label="Student B (Illustrative demo data)",
        learning_objective="Explain sunlight's role in glucose production.",
        status=AnalysisStatus.COMPLETED,
        intervention=intervention,
        final_classification=ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
    )
    assert report.report_id
    assert report.evidence if hasattr(report, "evidence") else True
    assert EvidenceItem(
        quote="Plants use sunlight",
        criterion_id="c1",
        supports_concept=True,
        note="Identifies sunlight.",
    ).supports_concept is True
