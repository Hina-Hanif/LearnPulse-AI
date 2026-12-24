"""Task 8 end-to-end backend integration tests across all 7 required scenarios.

Uses deterministic mocked Gemini responses; zero live Gemini API calls required.
"""

from __future__ import annotations

import json
from typing import Any

import pymupdf
from fastapi.testclient import TestClient

from agents.barrier_agent import (
    _AlternativeGenerationLLMOutput,
    _DetailedComparisonLLMOutput,
)
from agents.intervention_agent import _ReassessmentLLMOutput
from api.dependencies import get_gemini_service
from config import Settings
from main import create_app
from schemas.assessment import AssessmentResult, EvidenceItem
from schemas.barrier import BarrierClassificationCode, RubricComparisonItem
from schemas.common import (
    AnalysisStatus,
    ClassificationOutcome,
    ConfidenceLevel,
)
from schemas.intervention import (
    ImprovementStatus,
    InterventionRecommendation,
    PracticeQuestion,
)
from services.gemini_service import GeminiAPIError, GeminiService
from tests.conftest import MockGeminiService


def _make_worksheet_pdf() -> bytes:
    doc = pymupdf.open()
    try:
        page = doc.new_page()
        page.insert_text((72, 72), "Class 8 Science Worksheet", fontsize=12)
        page.insert_text(
            (72, 100),
            "1. Explain how sunlight contributes to glucose production in photosynthesis.",
            fontsize=11,
        )
        return doc.tobytes()
    finally:
        doc.close()


def _rubric() -> list[dict[str, Any]]:
    return [
        {
            "criterion_id": "Sunlight Energy",
            "description": "Identifies sunlight as the energy source.",
            "max_points": 2.0,
            "expected_concepts": ["sunlight energy"],
        },
        {
            "criterion_id": "Glucose Production",
            "description": "Connects light energy to glucose/sugar production.",
            "max_points": 2.0,
            "expected_concepts": ["glucose production"],
        },
    ]


def _practice_questions() -> list[PracticeQuestion]:
    return [
        PracticeQuestion(
            question_number=1,
            question_text="What energy source do green leaves absorb during daytime?",
            difficulty_level="foundational",
            expected_answer="Sunlight (light energy).",
            key_concepts=["sunlight energy"],
            explanation="Chlorophyll absorbs sunlight energy.",
        ),
        PracticeQuestion(
            question_number=2,
            question_text="What sugar do leaves make during photosynthesis?",
            difficulty_level="core",
            expected_answer="Glucose.",
            key_concepts=["glucose production"],
            explanation="Light energy powers the creation of glucose.",
        ),
        PracticeQuestion(
            question_number=3,
            question_text="Why does a plant in a dark room stop making glucose?",
            difficulty_level="application",
            expected_answer="No sunlight energy is available to power photosynthesis.",
            key_concepts=["sunlight energy", "glucose production"],
            explanation="Photosynthesis requires sunlight energy.",
        ),
    ]


def _make_assessment_mock() -> AssessmentResult:
    return AssessmentResult(
        student_id="demo-student",
        question="1. Explain how sunlight contributes to glucose production in photosynthesis.",
        learning_objective="Explain how sunlight provides energy for glucose production.",
        score=2.0,
        max_score=4.0,
        concepts_demonstrated=["sunlight energy"],
        concepts_missing=["glucose production"],
        evidence=[
            EvidenceItem(
                quote="Plants use sunlight in leaves.",
                criterion_id="Sunlight Energy",
                supports_concept=True,
                note="Mentions sunlight.",
            )
        ],
        summary="Identifies sunlight but omits glucose production.",
        confidence=ConfidenceLevel.MEDIUM,
        teacher_review_required=False,
    )


def _make_intervention_mock(
    basis: ClassificationOutcome,
) -> InterventionRecommendation:
    pqs = _practice_questions()
    return InterventionRecommendation(
        learning_objective="Explain how sunlight provides energy for glucose production.",
        classification_basis=basis,
        concepts_needing_improvement=["glucose production"],
        concepts_already_understood=["sunlight energy"],
        simple_explanation="Sunlight supplies energy that leaves use to build glucose sugar.",
        step_by_step_guidance=[
            "Identify sunlight as the energy source.",
            "Link that energy to glucose sugar made in the leaf.",
        ],
        next_learning_activity="Complete a two-step cause-and-effect chain.",
        targeted_explanation="Focus on connecting light energy to glucose.",
        practice_question=pqs[0].question_text,
        practice_questions=pqs,
        expected_learning_outcome="Student links sunlight energy to glucose production.",
        reassessment_recommendation="Use the three practice questions against the original rubric.",
        teacher_guidance="Confirm understanding after independent practice.",
        confidence=ConfidenceLevel.MEDIUM,
    )


def test_scenario_1_and_3_complete_workflow_possible_format_barrier() -> None:
    """Scenario 1 (Complete Workflow) + Scenario 3 (Possible Format Barrier)."""
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            AssessmentResult: _make_assessment_mock(),
            _AlternativeGenerationLLMOutput: _AlternativeGenerationLLMOutput(
                alternative_question="Step 1: What does sunlight provide? Step 2: What sugar do leaves produce?",
                format_description="Two numbered steps preserving rigor.",
                equivalence_explanation="Same sunlight-to-glucose objective.",
                equivalence_confident=True,
                teacher_review_warning=None,
            ),
            _DetailedComparisonLLMOutput: _DetailedComparisonLLMOutput(
                classification=BarrierClassificationCode.POSSIBLE_FORMAT_BARRIER,
                short_explanation="Student explained glucose clearly when steps were separated.",
                original_answer_evidence=["Original omitted glucose."],
                alternative_answer_evidence=["Alternative explicitly explained glucose production."],
                rubric_comparison=[
                    RubricComparisonItem(
                        criterion_id="Glucose Production",
                        original_status="Missing",
                        alternative_status="Met",
                        note="Demonstrated in step-by-step format.",
                    )
                ],
                confidence_score=78,
                uncertainty_notes=["Second attempt may also reflect practice familiarity."],
                teacher_review_recommendation="Verify in a brief oral check.",
                questions_comparable=True,
                teacher_review_required=False,
            ),
            InterventionRecommendation: _make_intervention_mock(
                ClassificationOutcome.POSSIBLE_FORMAT_BARRIER
            ),
            _ReassessmentLLMOutput: _ReassessmentLLMOutput(
                reassessment_score=4.0,
                concepts_demonstrated=["sunlight energy", "glucose production"],
                concepts_still_needing_support=[],
                comparison_with_original="Improved from 2/4 to 4/4 with clear glucose link.",
                improvement_status=ImprovementStatus.IMPROVED,
                evidence_from_new_answers=["Sunlight energy powers glucose production."],
                recommended_next_step="Use clear multi-step prompts on future checks.",
                comparable_to_original=True,
                uncertainty_notes=["Immediate post-practice check."],
                teacher_review_required=False,
            ),
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    pdf_bytes = _make_worksheet_pdf()
    rubric = _rubric()
    objective = "Explain how sunlight provides energy for glucose production."

    # 1. Upload worksheet
    up = client.post(
        "/api/worksheet/upload",
        files={"file": ("science.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 200
    question = up.json()["questions"][0]["text"]

    # 2. Initial assessment
    assess = client.post(
        "/api/worksheet/analyze",
        files={"file": ("science.pdf", pdf_bytes, "application/pdf")},
        data={
            "learning_objective": objective,
            "rubric": json.dumps(rubric),
            "student_answer": "Plants use sunlight in leaves.",
            "selected_question_number": "1",
        },
    )
    assert assess.status_code == 200
    assess_body = assess.json()

    # 3. Generate alternative question
    alt = client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": question,
            "learning_objective": objective,
            "rubric": rubric,
            "preferred_format": "step_by_step",
        },
    )
    assert alt.status_code == 200
    alt_body = alt.json()

    # 4 & 5. Submit alternative answer & run Barrier Analysis
    cmp = client.post(
        "/api/barrier/compare",
        json={
            "original_question": question,
            "alternative_question": alt_body["alternative_question"],
            "learning_objective": objective,
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Sunlight gives energy so green leaves make glucose sugar.",
            "rubric": rubric,
            "original_assessment_result": assess_body["assessment"],
            "format_type": alt_body["format_type"],
            "equivalence_confident": alt_body["equivalence_confident"],
        },
    )
    assert cmp.status_code == 200
    cmp_body = cmp.json()
    assert cmp_body["classification"] == "possible_format_barrier"

    # 6 & 7. Generate Personalized Learning Intervention & 3 practice questions
    interv = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": objective,
            "original_question": question,
            "rubric": rubric,
            "original_student_answer": "Plants use sunlight in leaves.",
            "assessment_result": assess_body["assessment"],
            "barrier_comparison": cmp_body,
        },
    )
    assert interv.status_code == 200
    interv_body = interv.json()
    assert interv_body["barrier_analysis_available"] is True
    assert interv_body["classification_basis"] == ClassificationOutcome.POSSIBLE_FORMAT_BARRIER.value
    assert len(interv_body["practice_questions"]) == 3

    # 8 & 9. Submit practice answers & reassess
    reassess = client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": objective,
            "original_assessment_result": assess_body["assessment"],
            "intervention_recommendation": interv_body,
            "practice_questions": interv_body["practice_questions"],
            "student_new_answers": [
                {"question_number": 1, "answer_text": "Leaves absorb sunlight energy."},
                {"question_number": 2, "answer_text": "Leaves produce glucose sugar."},
                {"question_number": 3, "answer_text": "Without sunlight energy, glucose production stops."},
            ],
            "rubric": rubric,
        },
    )
    assert reassess.status_code == 200
    reassess_body = reassess.json()
    assert reassess_body["improvement_status"] == "improved"
    assert reassess_body["original_score"] == 2.0
    assert reassess_body["reassessment_score"] == 4.0


def test_scenario_2_barrier_analysis_skipped_via_orchestrator_and_intervention() -> None:
    """Scenario 2: Barrier Analysis skipped; workflow proceeds using assessment evidence only."""
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            AssessmentResult: _make_assessment_mock(),
            InterventionRecommendation: _make_intervention_mock(
                ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
            ),
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    res = client.post(
        "/api/orchestrator/analyze",
        json={
            "question": "1. Explain how sunlight contributes to glucose production in photosynthesis.",
            "learning_objective": "Explain how sunlight provides energy for glucose production.",
            "rubric": _rubric(),
            "original_answer": {
                "student_id": "demo-student",
                "response_text": "Plants use sunlight in leaves.",
            },
            "skip_barrier_analysis": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == AnalysisStatus.COMPLETED.value
    assert body["barrier_analysis"] is None
    assert body["intervention"] is not None
    assert body["intervention"]["barrier_analysis_available"] is False
    assert any("skipped" in w.lower() for w in body["warnings"])


def test_scenario_4_concept_gap_connects_to_intervention() -> None:
    """Scenario 4: Concept Gap classification feeds targeted conceptual intervention."""
    app = create_app()
    mock_gemini = MockGeminiService(
        {
            _DetailedComparisonLLMOutput: _DetailedComparisonLLMOutput(
                classification=BarrierClassificationCode.CONCEPT_GAP,
                short_explanation="Student missed glucose production across both formats.",
                original_answer_evidence=["Original omitted glucose."],
                alternative_answer_evidence=["Alternative still omitted glucose."],
                rubric_comparison=[
                    RubricComparisonItem(
                        criterion_id="Glucose Production",
                        original_status="Missing",
                        alternative_status="Missing",
                        note="Concept gap persisted in alternative format.",
                    )
                ],
                confidence_score=74,
                uncertainty_notes=["Single-question check; confirm in class."],
                teacher_review_recommendation="Re-teach glucose production with worked example.",
                questions_comparable=True,
                teacher_review_required=False,
            ),
            InterventionRecommendation: _make_intervention_mock(
                ClassificationOutcome.CONCEPT_GAP
            ),
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    assess = _make_assessment_mock().model_dump(mode="json")
    cmp = client.post(
        "/api/barrier/compare",
        json={
            "original_question": assess["question"],
            "alternative_question": "Step 1: What does sunlight provide? Step 2: What sugar is made?",
            "learning_objective": assess["learning_objective"],
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Sunlight makes plants green and warm.",
            "rubric": _rubric(),
            "original_assessment_result": assess,
        },
    )
    assert cmp.status_code == 200
    assert cmp.json()["classification"] == "concept_gap"

    interv = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": assess["learning_objective"],
            "assessment_result": assess,
            "barrier_comparison": cmp.json(),
            "rubric": _rubric(),
        },
    )
    assert interv.status_code == 200
    assert interv.json()["classification_basis"] == ClassificationOutcome.CONCEPT_GAP.value
    assert "glucose production" in interv.json()["concepts_needing_improvement"]


def test_scenario_5_and_6_unclear_barrier_and_insufficient_reassessment(
    api_client: TestClient,
) -> None:
    """Scenario 5 (Unclear Result) + Scenario 6 (Insufficient Reassessment Evidence)."""
    assess = _make_assessment_mock().model_dump(mode="json")
    rec = _make_intervention_mock(ClassificationOutcome.UNCLEAR_TEACHER_REVIEW).model_dump(
        mode="json"
    )

    # Scenario 5: Non-equivalent / uncertain comparison -> unclear_teacher_review_required
    unclear = api_client.post(
        "/api/barrier/compare",
        json={
            "original_question": assess["question"],
            "alternative_question": "Do plants like light?",
            "learning_objective": assess["learning_objective"],
            "original_student_answer": "Plants use sunlight in leaves.",
            "alternative_student_answer": "Yes they need sunlight.",
            "rubric": _rubric(),
            "equivalence_confident": False,
        },
    )
    assert unclear.status_code == 200
    assert unclear.json()["classification"] == "unclear_teacher_review_required"
    assert unclear.json()["teacher_review_required"] is True

    # Scenario 6: Insufficient reassessment answers -> insufficient_evidence (no fabricated gain)
    insuff = api_client.post(
        "/api/intervention/reassess",
        json={
            "learning_objective": assess["learning_objective"],
            "original_assessment_result": assess,
            "intervention_recommendation": rec,
            "practice_questions": rec["practice_questions"],
            "student_new_answers": [{"question_number": 1, "answer_text": "?"}],
            "rubric": _rubric(),
        },
    )
    assert insuff.status_code == 200
    assert insuff.json()["improvement_status"] == "insufficient_evidence"
    assert insuff.json()["teacher_review_required"] is True


def test_scenario_7_api_failures_handled_cleanly_without_fabricating_results() -> None:
    """Scenario 7: Upstream Gemini failure returns structured 502 error (no fake success)."""
    class _BrokenGemini(GeminiService):
        def __init__(self) -> None:
            super().__init__(settings=Settings(gemini_api_key="mock-key"), client=object())

        async def generate_structured(self, **_kwargs: Any) -> Any:
            raise GeminiAPIError("Upstream Gemini service temporarily unavailable.")

    app = create_app()
    app.dependency_overrides[get_gemini_service] = lambda: _BrokenGemini()
    client = TestClient(app)

    res = client.post(
        "/api/barrier/generate-alternative",
        json={
            "original_question": "Explain photosynthesis.",
            "learning_objective": "Explain sunlight role in glucose production.",
            "preferred_format": "step_by_step",
        },
    )
    assert res.status_code == 502
    assert res.json()["error_code"] == "GEMINI_API_ERROR"
