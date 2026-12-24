"""Task 6 tests: Alternative Format Generation & Barrier Analysis Comparison.

All tests use deterministic mocked Gemini responses; zero live API calls required.
"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from agents.barrier_agent import (
    _AlternativeGenerationLLMOutput,
    _DetailedComparisonLLMOutput,
)
from api.dependencies import get_gemini_service
from main import create_app
from schemas.barrier import (
    AlternativeFormatType,
    BarrierClassificationCode,
    BarrierComparisonResponse,
    RubricComparisonItem,
)
from tests.conftest import MockGeminiService


def _sample_rubric_payload() -> list[dict[str, object]]:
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


def test_barrier_classification_codes_match_exact_four_values() -> None:
    assert [c.value for c in BarrierClassificationCode] == [
        "concept_gap",
        "possible_format_barrier",
        "both",
        "unclear_teacher_review_required",
    ]


def test_generate_alternative_valid_mocked_response() -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _AlternativeGenerationLLMOutput: _AlternativeGenerationLLMOutput(
                alternative_question=(
                    "Step 1: What energy source does a green leaf absorb during photosynthesis?\n"
                    "Step 2: What food substance does the plant produce using that energy?"
                ),
                format_description="Split into two clear numbered steps without adding hints.",
                equivalence_explanation=(
                    "Preserves the sunlight-to-glucose causal explanation at equivalent conceptual rigor."
                ),
                equivalence_confident=True,
                teacher_review_warning=None,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Explain how sunlight contributes to glucose production in photosynthesis.",
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "rubric": _sample_rubric_payload(),
            "preferred_format": AlternativeFormatType.STEP_BY_STEP.value,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["format_type"] == "step_by_step"
    assert "Step 1:" in body["alternative_question"]
    assert body["equivalence_confident"] is True
    assert body["teacher_review_warning"] is None
    assert body["learning_objective"] == "Explain how sunlight provides energy for glucose production."
    assert len(mock_gemini.calls) == 1


def test_generate_alternative_returns_warning_when_equivalence_uncertain() -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _AlternativeGenerationLLMOutput: _AlternativeGenerationLLMOutput(
                alternative_question="Describe what the passage says about leaves.",
                format_description="Shorter phrasing.",
                equivalence_explanation="Original prompt directly tested dense reading comprehension.",
                equivalence_confident=False,
                teacher_review_warning=None,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Analyze the complex passage on leaf anatomy.",
            "learning_objective": "Interpret scientific text on leaf anatomy.",
            "preferred_format": AlternativeFormatType.SHORTER_SEPARATED_INSTRUCTIONS.value,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["equivalence_confident"] is False
    assert body["teacher_review_warning"] is not None
    assert "review" in body["teacher_review_warning"].lower()


def test_generate_alternative_flags_identical_question_warning() -> None:
    app = create_app()
    original = "Explain how sunlight contributes to glucose production."
    mock_gemini = MockGeminiService(
        {
            _AlternativeGenerationLLMOutput: _AlternativeGenerationLLMOutput(
                alternative_question=original,
                format_description="Unchanged text.",
                equivalence_explanation="Identical wording.",
                equivalence_confident=True,
                teacher_review_warning=None,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": original,
            "learning_objective": "Explain sunlight's role in glucose production.",
            "preferred_format": AlternativeFormatType.AUDIO_FRIENDLY_WORDING.value,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["equivalence_confident"] is False
    assert "identical" in body["teacher_review_warning"].lower()


def test_generate_alternative_validation_and_missing_key(api_client: TestClient) -> None:
    # Missing learning objective -> 422
    res_missing_obj = api_client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Explain photosynthesis.",
            "learning_objective": "   ",
            "preferred_format": "step_by_step",
        },
    )
    assert res_missing_obj.status_code == 422

    # Invalid format enum -> 422
    res_bad_fmt = api_client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Explain photosynthesis.",
            "learning_objective": "Explain sunlight and glucose.",
            "preferred_format": "unsupported_format",
        },
    )
    assert res_bad_fmt.status_code == 422

    # Missing Gemini API key -> 503
    res_no_key = api_client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Explain photosynthesis.",
            "learning_objective": "Explain sunlight and glucose.",
            "preferred_format": "structured_bullets",
        },
    )
    assert res_no_key.status_code == 503
    assert res_no_key.json()["error_code"] == "GEMINI_NOT_CONFIGURED"


@pytest.mark.parametrize(
    "classification",
    [
        BarrierClassificationCode.CONCEPT_GAP,
        BarrierClassificationCode.POSSIBLE_FORMAT_BARRIER,
        BarrierClassificationCode.BOTH,
        BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED,
    ],
)
def test_compare_supports_all_four_classification_codes(
    classification: BarrierClassificationCode,
) -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _DetailedComparisonLLMOutput: _DetailedComparisonLLMOutput(
                classification=classification,
                short_explanation=f"Mocked comparative explanation for {classification.value}.",
                original_answer_evidence=["Original answer mentioned sunlight only."],
                alternative_answer_evidence=["Alternative answer explained sunlight energy making sugar."],
                rubric_comparison=[
                    RubricComparisonItem(
                        criterion_id="Sunlight Energy",
                        original_status="Met",
                        alternative_status="Met",
                        note="Both answers identify sunlight.",
                    ),
                    RubricComparisonItem(
                        criterion_id="Glucose Production",
                        original_status="Missing",
                        alternative_status="Met",
                        note="Sugar/glucose appears only in the alternative response.",
                    ),
                ],
                confidence_score=74,
                uncertainty_notes=["Second attempt may reflect re-reading familiarity or practice effects."],
                teacher_review_recommendation="Verify briefly in a 1-minute oral check.",
                questions_comparable=True,
                teacher_review_required=False,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain how sunlight contributes to glucose production in photosynthesis.",
            "alternative_question": "Step 1: What does sunlight provide? Step 2: What food do leaves produce?",
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "original_student_answer": "Plants use sunlight in their leaves.",
            "alternative_student_answer": "Sunlight gives energy so green leaves can produce sugar (glucose).",
            "rubric": _sample_rubric_payload(),
            "format_type": "step_by_step",
            "equivalence_confident": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == classification.value
    assert 0 <= body["confidence_score"] <= 100
    assert len(body["original_answer_evidence"]) == 1
    assert len(body["alternative_answer_evidence"]) == 1
    assert len(body["rubric_comparison"]) == 2
    assert len(body["uncertainty_notes"]) >= 1
    assert "not diagnose" in body["disclaimer"].lower()
    if classification == BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED:
        assert body["teacher_review_required"] is True


def test_compare_rejects_invalid_or_missing_inputs(api_client: TestClient) -> None:
    # Blank alternative answer -> 422
    res_blank_alt = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain photosynthesis.",
            "alternative_question": "Step 1: Explain sunlight role.",
            "learning_objective": "Explain photosynthesis.",
            "original_student_answer": "Plants use sunlight.",
            "alternative_student_answer": "   ",
            "rubric": _sample_rubric_payload(),
        },
    )
    assert res_blank_alt.status_code == 422

    # Empty rubric -> 422
    res_empty_rubric = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain photosynthesis.",
            "alternative_question": "Step 1: Explain sunlight role.",
            "learning_objective": "Explain photosynthesis.",
            "original_student_answer": "Plants use sunlight.",
            "alternative_student_answer": "Sunlight makes glucose.",
            "rubric": [],
        },
    )
    assert res_empty_rubric.status_code == 422


def test_compare_returns_503_when_gemini_key_missing(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain how sunlight contributes to glucose production.",
            "alternative_question": "Step 1: What does sunlight provide? Step 2: What food is made?",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Sunlight gives energy to make glucose.",
            "rubric": _sample_rubric_payload(),
            "equivalence_confident": True,
        },
    )
    assert response.status_code == 503
    assert response.json()["error_code"] == "GEMINI_NOT_CONFIGURED"


def test_compare_handles_insufficient_evidence_without_forcing_classification(
    api_client: TestClient,
) -> None:
    response = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain how sunlight contributes to glucose production.",
            "alternative_question": "Step 1: What does sunlight provide? Step 2: What food is made?",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "original_student_answer": "?",
            "alternative_student_answer": "Sunlight gives energy to make glucose.",
            "rubric": _sample_rubric_payload(),
            "equivalence_confident": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED.value
    assert body["teacher_review_required"] is True
    assert body["confidence_score"] <= 30


def test_compare_overrides_to_unclear_when_equivalence_not_confident(
    api_client: TestClient,
) -> None:
    response = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain how sunlight contributes to glucose production.",
            "alternative_question": "Do plants like sun?",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Yes, plants need sunlight to grow.",
            "rubric": _sample_rubric_payload(),
            "equivalence_confident": False,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED.value
    assert body["questions_comparable"] is False
    assert body["teacher_review_required"] is True
    assert body["confidence_score"] <= 45


def test_compare_forces_unclear_when_model_flags_non_comparable_questions() -> None:
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _DetailedComparisonLLMOutput: _DetailedComparisonLLMOutput(
                classification=BarrierClassificationCode.POSSIBLE_FORMAT_BARRIER,
                short_explanation="Alternative question appeared much easier than original.",
                original_answer_evidence=["Original response was incomplete."],
                alternative_answer_evidence=["Alternative response gave a yes/no answer."],
                rubric_comparison=[],
                confidence_score=85,
                uncertainty_notes=[],
                teacher_review_recommendation="Rewrite the alternative question to match rigor.",
                questions_comparable=False,
                teacher_review_required=False,
            )
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    response = client.post(
        "/api/barrier/compare",
        json={
            "original_question": "Explain how sunlight contributes to glucose production.",
            "alternative_question": "Does sunlight help plants?",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Yes sunlight helps plants live.",
            "rubric": _sample_rubric_payload(),
            "equivalence_confident": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["classification"] == BarrierClassificationCode.UNCLEAR_TEACHER_REVIEW_REQUIRED.value
    assert body["questions_comparable"] is False
    assert body["teacher_review_required"] is True
    assert body["confidence_score"] <= 45


def test_barrier_comparison_response_validates_confidence_bounds_and_low_confidence_review() -> None:
    with pytest.raises(ValidationError):
        BarrierComparisonResponse(
            classification=BarrierClassificationCode.CONCEPT_GAP,
            short_explanation="Invalid confidence test.",
            confidence_score=105,
            teacher_review_recommendation="Review.",
        )

    low_conf = BarrierComparisonResponse(
        classification=BarrierClassificationCode.CONCEPT_GAP,
        short_explanation="Low confidence evidence.",
        confidence_score=48,
        teacher_review_recommendation="Teacher follow-up recommended.",
        teacher_review_required=False,
    )
    assert low_conf.teacher_review_required is True
