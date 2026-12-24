"""Task 7 tests: Intervention Agent personalized recommendations & reassessment.

All tests use deterministic mocked Gemini responses; zero live API calls required.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from agents.intervention_agent import _ReassessmentLLMOutput
from api.dependencies import get_gemini_service
from main import create_app
from schemas.common import ClassificationOutcome, ConfidenceLevel
from schemas.intervention import (
    ImprovementStatus,
    InterventionRecommendation,
    PracticeQuestion,
    ReassessmentResult,
)
from tests.conftest import MockGeminiService


def _sample_rubric() -> list[dict[str, object]]:
    return [
        {
            "criterion_id": "Sunlight Energy",
            "description": "Identifies sunlight as the energy source.",
            "max_points": 2.0,
            "expected_concepts": ["sunlight energy"],
        },
        {
            "criterion_id": "Glucose Production",
            "description": "Connects energy to glucose/sugar production.",
            "max_points": 2.0,
            "expected_concepts": ["glucose production"],
        },
    ]


def _sample_assessment_dict(*, with_evidence: bool = True) -> dict[str, object]:
    return {
        "student_id": "student-b",
        "question": "Explain how sunlight contributes to glucose production in photosynthesis.",
        "learning_objective": "Explain how sunlight provides energy for glucose production.",
        "score": 2.0 if with_evidence else 0.0,
        "max_score": 4.0,
        "concepts_demonstrated": ["sunlight energy"] if with_evidence else [],
        "concepts_missing": ["glucose production"] if with_evidence else [],
        "evidence": (
            [
                {
                    "quote": "Plants use sunlight in leaves.",
                    "criterion_id": "Sunlight Energy",
                    "supports_concept": True,
                    "note": "Mentions sunlight in leaves.",
                }
            ]
            if with_evidence
            else []
        ),
        "summary": (
            "Mentions sunlight but omits glucose production."
            if with_evidence
            else "Very brief response with limited evidence."
        ),
        "confidence": "medium" if with_evidence else "low",
        "teacher_review_required": not with_evidence,
    }


def _sample_barrier_comparison_dict() -> dict[str, object]:
    return {
        "classification": "possible_format_barrier",
        "short_explanation": "Clearer conceptual link appeared in step-by-step format.",
        "original_answer_evidence": ["Original omitted glucose."],
        "alternative_answer_evidence": ["Alternative linked sunlight energy to sugar (glucose)."],
        "rubric_comparison": [
            {
                "criterion_id": "Glucose Production",
                "original_status": "Missing",
                "alternative_status": "Met",
                "note": "Explained sugar production in step-by-step format.",
            }
        ],
        "confidence_score": 76,
        "uncertainty_notes": ["Possible re-reading familiarity effect."],
        "teacher_review_recommendation": "Confirm with a brief oral check.",
        "questions_comparable": True,
        "teacher_review_required": False,
    }


def _three_practice_questions(
    *, repeat_original_first: bool = False
) -> list[PracticeQuestion]:
    first_text = (
        "Explain how sunlight contributes to glucose production in photosynthesis."
        if repeat_original_first
        else "In one short sentence, what does sunlight supply to a green leaf during daytime?"
    )
    return [
        PracticeQuestion(
            question_number=1,
            question_text=first_text,
            difficulty_level="foundational",
            expected_answer="Sunlight supplies light energy to the green leaf.",
            key_concepts=["sunlight energy"],
            explanation="Chlorophyll in green leaves absorbs light energy from the sun.",
        ),
        PracticeQuestion(
            question_number=2,
            question_text="What food substance does a leaf make when it uses light energy with water and carbon dioxide?",
            difficulty_level="core",
            expected_answer="Glucose (sugar).",
            key_concepts=["glucose production"],
            explanation="Leaves convert light energy into chemical energy stored in glucose.",
        ),
        PracticeQuestion(
            question_number=3,
            question_text="A potted plant is kept in a dark cupboard for several days. Explain how the lack of sunlight affects its ability to make glucose.",
            difficulty_level="application",
            expected_answer="Without sunlight energy, the plant cannot drive photosynthesis to produce glucose.",
            key_concepts=["sunlight energy", "glucose production"],
            explanation="Light energy is required for the chemical reactions that produce glucose.",
        ),
    ]


def _mock_recommendation(
    *, repeat_original_first: bool = False
) -> InterventionRecommendation:
    pqs = _three_practice_questions(repeat_original_first=repeat_original_first)
    return InterventionRecommendation(
        learning_objective="Explain how sunlight provides energy for glucose production.",
        classification_basis=ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
        concepts_needing_improvement=["glucose production"],
        concepts_already_understood=["sunlight energy"],
        simple_explanation="Leaves act like solar kitchens: sunlight supplies energy used to build sugar (glucose).",
        step_by_step_guidance=[
            "Identify what the sun provides to green leaves (energy).",
            "Connect that energy to the food made by the leaf (glucose/sugar).",
            "Express both parts in two short sentences.",
        ],
        next_learning_activity="Complete a two-step cause-and-effect diagram showing sunlight -> leaf -> glucose.",
        targeted_explanation="Keep conceptual explanation concise and present questions in numbered steps.",
        practice_question=pqs[0].question_text,
        practice_questions=pqs,
        expected_learning_outcome="Student explains in clear steps how light energy enables leaves to make glucose.",
        reassessment_recommendation="Evaluate the three progressive practice prompts against the original rubric.",
        teacher_guidance="Allow the student to attempt all three prompts before reviewing expected answers.",
        confidence=ConfidenceLevel.MEDIUM,
    )


def test_improvement_status_enum_matches_exact_four_values() -> None:
    assert [s.value for s in ImprovementStatus] == [
        "improved",
        "partially_improved",
        "no_clear_improvement",
        "insufficient_evidence",
    ]


def test_recommend_valid_with_barrier_analysis_and_three_practice_questions() -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {InterventionRecommendation: _mock_recommendation(repeat_original_first=True)}
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    original_q = "Explain how sunlight contributes to glucose production in photosynthesis."
    response = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_question": original_q,
            "rubric": _sample_rubric(),
            "original_student_answer": "Plants use sunlight in leaves.",
            "assessment_result": _sample_assessment_dict(with_evidence=True),
            "barrier_comparison": _sample_barrier_comparison_dict(),
            "teacher_notes": "Student explains better when steps are separated.",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["barrier_analysis_available"] is True
    assert body["classification_basis"] == ClassificationOutcome.POSSIBLE_FORMAT_BARRIER.value
    assert len(body["practice_questions"]) == 3
    # Verbatim repetition of original worksheet question is prevented.
    assert body["practice_questions"][0]["question_text"].strip().casefold() != original_q.casefold()
    assert all(q["expected_answer"] and q["explanation"] for q in body["practice_questions"])
    assert len(body["step_by_step_guidance"]) >= 1
    assert body["expected_learning_outcome"]
    assert "not diagnose" in body["disclaimer"].lower()


def test_recommend_works_without_barrier_analysis_and_flags_note() -> None:
    app = create_app()
    mock_gemini = MockGeminiService({InterventionRecommendation: _mock_recommendation()})
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "assessment_result": _sample_assessment_dict(with_evidence=True),
            "rubric": _sample_rubric(),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["barrier_analysis_available"] is False
    assert "not performed" in body["barrier_analysis_note"].lower()
    assert body["classification_basis"] == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW.value
    assert len(body["practice_questions"]) == 3


def test_recommend_handles_missing_assessment_evidence_honestly() -> None:
    app = create_app()
    rec = _mock_recommendation()
    rec.confidence = ConfidenceLevel.HIGH
    mock_gemini = MockGeminiService({InterventionRecommendation: rec})
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "assessment_result": _sample_assessment_dict(with_evidence=False),
            "rubric": _sample_rubric(),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["confidence"] == ConfidenceLevel.LOW.value
    assert "limited rubric evidence" in body["teacher_guidance"].lower()


def test_recommend_validation_and_missing_api_key(api_client: TestClient) -> None:
    # Missing/blank learning objective -> 422
    res_blank_obj = api_client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "   ",
            "assessment_result": _sample_assessment_dict(),
        },
    )
    assert res_blank_obj.status_code == 422

    # Missing Gemini API key -> 503
    res_no_key = api_client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "assessment_result": _sample_assessment_dict(),
        },
    )
    assert res_no_key.status_code == 503
    assert res_no_key.json()["error_code"] == "GEMINI_NOT_CONFIGURED"


def test_practice_questions_schema_rejects_non_three_count() -> None:
    two_questions = _three_practice_questions()[:2]
    with pytest.raises(ValidationError, match="exactly 3"):
        InterventionRecommendation(
            learning_objective="Explain photosynthesis.",
            classification_basis=ClassificationOutcome.CONCEPT_GAP,
            next_learning_activity="Review worked example.",
            targeted_explanation="Sunlight drives glucose production.",
            practice_question=two_questions[0].question_text,
            practice_questions=two_questions,
            reassessment_recommendation="Short exit ticket.",
            teacher_guidance="Check understanding.",
        )


@pytest.mark.parametrize(
    "status",
    [
        ImprovementStatus.IMPROVED,
        ImprovementStatus.PARTIALLY_IMPROVED,
        ImprovementStatus.NO_CLEAR_IMPROVEMENT,
        ImprovementStatus.INSUFFICIENT_EVIDENCE,
    ],
)
def test_reassess_supports_all_four_improvement_statuses(
    status: ImprovementStatus,
) -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _ReassessmentLLMOutput: _ReassessmentLLMOutput(
                reassessment_score=3.5 if status == ImprovementStatus.IMPROVED else 2.0,
                concepts_demonstrated=["sunlight energy", "glucose production"],
                concepts_still_needing_support=(
                    [] if status == ImprovementStatus.IMPROVED else ["glucose production"]
                ),
                comparison_with_original=f"Mocked reassessment comparison ({status.value}).",
                improvement_status=status,
                evidence_from_new_answers=["Sunlight supplies energy to make glucose."],
                recommended_next_step="Follow up with an independent exit check.",
                comparable_to_original=True,
                uncertainty_notes=["Guided practice occurred immediately prior."],
                teacher_review_required=False,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    rec = _mock_recommendation()
    response = client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_assessment_result": _sample_assessment_dict(),
            "intervention_recommendation": rec.model_dump(mode="json"),
            "practice_questions": [q.model_dump(mode="json") for q in rec.practice_questions],
            "student_new_answers": [
                {
                    "question_number": 1,
                    "answer_text": "Sunlight supplies energy to the green leaf.",
                },
                {
                    "question_number": 2,
                    "answer_text": "The leaf makes glucose sugar.",
                },
            ],
            "rubric": _sample_rubric(),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["improvement_status"] == status.value
    assert body["original_score"] == 2.0
    assert body["reassessment_max_score"] == 4.0
    if status == ImprovementStatus.INSUFFICIENT_EVIDENCE:
        assert body["teacher_review_required"] is True


def test_reassess_insufficient_evidence_and_non_comparable_safeguards(
    api_client: TestClient,
) -> None:
    rec = _mock_recommendation()

    # 1. Insufficient brief answers -> insufficient_evidence without calling Gemini
    res_brief = api_client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_assessment_result": _sample_assessment_dict(),
            "intervention_recommendation": rec.model_dump(mode="json"),
            "practice_questions": [q.model_dump(mode="json") for q in rec.practice_questions],
            "student_new_answers": [{"question_number": 1, "answer_text": "?"}],
            "rubric": _sample_rubric(),
        },
    )
    assert res_brief.status_code == 200
    assert res_brief.json()["improvement_status"] == ImprovementStatus.INSUFFICIENT_EVIDENCE.value
    assert res_brief.json()["teacher_review_required"] is True

    # 2. Non-comparable objective mismatch -> insufficient_evidence without calling Gemini
    res_mismatch = api_client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": "Describe volcanic rock formation.",
            "original_assessment_result": _sample_assessment_dict(),
            "intervention_recommendation": rec.model_dump(mode="json"),
            "practice_questions": [q.model_dump(mode="json") for q in rec.practice_questions],
            "student_new_answers": [
                {"question_number": 1, "answer_text": "Volcanoes cool lava into igneous rock."}
            ],
            "rubric": _sample_rubric(),
        },
    )
    assert res_mismatch.status_code == 200
    assert res_mismatch.json()["improvement_status"] == ImprovementStatus.INSUFFICIENT_EVIDENCE.value
    assert res_mismatch.json()["comparable_to_original"] is False
    assert res_mismatch.json()["teacher_review_required"] is True

    # 3. Valid comparable answers when Gemini key is missing -> 503
    res_no_key = api_client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_assessment_result": _sample_assessment_dict(),
            "intervention_recommendation": rec.model_dump(mode="json"),
            "practice_questions": [q.model_dump(mode="json") for q in rec.practice_questions],
            "student_new_answers": [
                {
                    "question_number": 1,
                    "answer_text": "Sunlight gives energy so green leaves produce glucose.",
                }
            ],
            "rubric": _sample_rubric(),
        },
    )
    assert res_no_key.status_code == 503
    assert res_no_key.json()["error_code"] == "GEMINI_NOT_CONFIGURED"


def test_reassess_invalid_payloads_rejected(api_client: TestClient) -> None:
    rec = _mock_recommendation()
    # Fewer than 3 practice questions -> 422
    res_bad_qs = api_client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_assessment_result": _sample_assessment_dict(),
            "intervention_recommendation": rec.model_dump(mode="json"),
            "practice_questions": [q.model_dump(mode="json") for q in rec.practice_questions[:2]],
            "student_new_answers": [{"question_number": 1, "answer_text": "Sunlight gives energy."}],
            "rubric": _sample_rubric(),
        },
    )
    assert res_bad_qs.status_code == 422

    # Score exceeding max_score in ReassessmentResult schema -> ValidationError
    with pytest.raises(ValidationError, match="reassessment_score cannot exceed"):
        ReassessmentResult(
            learning_objective="Explain photosynthesis.",
            original_score=1.0,
            original_max_score=4.0,
            reassessment_score=5.0,
            reassessment_max_score=4.0,
            comparison_with_original="Invalid.",
            improvement_status=ImprovementStatus.IMPROVED,
            recommended_next_step="Next.",
        )
