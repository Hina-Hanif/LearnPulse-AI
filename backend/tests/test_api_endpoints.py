"""API endpoint tests using FastAPI TestClient and mocked Gemini dependencies."""

from __future__ import annotations

from fastapi.testclient import TestClient

from agents.barrier_agent import _BarrierComparisonLLMOutput
from api.dependencies import get_gemini_service
from main import create_app
from schemas.assessment import AssessmentResult, EvidenceItem
from schemas.barrier import AlternativeQuestion
from schemas.common import (
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    ConfidenceLevel,
)
from schemas.intervention import InterventionRecommendation
from tests.conftest import MockGeminiService


def test_health_endpoint(api_client: TestClient) -> None:
    response = api_client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["storage_mode"] == "in_memory"
    assert body["gemini_configured"] is False


def test_config_status_endpoint_when_key_missing(api_client: TestClient) -> None:
    response = api_client.get("/api/config/status")
    assert response.status_code == 200
    body = response.json()
    assert body["gemini_configured"] is False
    assert body["ready_for_ai_requests"] is False
    assert body["storage_mode"] == "in_memory"
    assert body["orchestrator_enabled"] is True
    assert body["agents_registered"] == [
        "assessment_agent",
        "barrier_analysis_agent",
        "intervention_agent",
    ]
    assert "gemini_api_key" not in body


def test_assessment_endpoint_returns_503_when_key_missing(api_client: TestClient) -> None:
    payload = {
        "question": "Explain how sunlight contributes to glucose production.",
        "learning_objective": "Explain sunlight's role in glucose production.",
        "rubric": [
            {
                "criterion_id": "c1",
                "description": "Mentions sunlight as energy source.",
                "max_points": 2,
                "expected_concepts": ["sunlight energy"],
            }
        ],
        "student_answer": {
            "student_id": "s1",
            "response_text": "Plants use sunlight.",
        },
    }
    response = api_client.post("/api/assessment/evaluate", json=payload)
    assert response.status_code == 503
    body = response.json()
    assert body["error_code"] == "GEMINI_NOT_CONFIGURED"


def test_orchestrator_endpoint_handles_missing_api_key_gracefully(
    api_client: TestClient,
) -> None:
    payload = {
        "question": "Explain how sunlight contributes to glucose production.",
        "learning_objective": "Explain sunlight's role in glucose production.",
        "rubric": [
            {
                "criterion_id": "c1",
                "description": "Mentions sunlight as energy source.",
                "max_points": 2,
            }
        ],
        "original_answer": {
            "student_id": "s1",
            "response_text": "Plants use sunlight.",
        },
    }
    response = api_client.post("/api/orchestrator/analyze", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == AnalysisStatus.UNAVAILABLE_MISSING_API_KEY.value
    assert body["final_classification"] == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW.value
    assert body["teacher_review_required"] is True


def test_agent_and_orchestrator_endpoints_with_mocked_gemini() -> None:
    app = create_app()
    alt_q = AlternativeQuestion(
        original_question="Explain how sunlight contributes to glucose production.",
        learning_objective="Explain sunlight's role in glucose production.",
        alternative_text="Step 1: What does sunlight provide? Step 2: What food do leaves make?",
        target_format=BarrierFormat.SIMPLIFIED_WORDING,
        target_language="en",
        difficulty_alignment_note="Preserves same conceptual relationship.",
        objective_preserved_note="Retains sunlight-to-glucose objective.",
    )
    mock_gemini = MockGeminiService(
        {
            AssessmentResult: AssessmentResult(
                student_id="s1",
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain sunlight's role in glucose production.",
                score=1.0,
                max_score=2.0,
                concepts_demonstrated=["sunlight"],
                concepts_missing=["glucose"],
                evidence=[
                    EvidenceItem(
                        quote="Plants use sunlight",
                        criterion_id="c1",
                        supports_concept=True,
                        note="Mentions sunlight.",
                    )
                ],
                summary="Identifies sunlight but omits glucose.",
                confidence=ConfidenceLevel.MEDIUM,
                teacher_review_required=False,
            ),
            AlternativeQuestion: alt_q,
            _BarrierComparisonLLMOutput: _BarrierComparisonLLMOutput(
                classification=ClassificationOutcome.BOTH,
                confidence=ConfidenceLevel.MEDIUM,
                evidence_comparison=["Improved slightly in simplified format, still partial."],
                explanation="Evidence suggests both partial concept gap and possible wording barrier.",
                uncertainty_notes=["Practice effect possible across attempts."],
                teacher_review_required=True,
            ),
            InterventionRecommendation: InterventionRecommendation(
                learning_objective="Explain sunlight's role in glucose production.",
                classification_basis=ClassificationOutcome.BOTH,
                next_learning_activity="Short scaffolded mini-lesson with simplified steps.",
                targeted_explanation="Connect sunlight energy directly to making sugar (glucose).",
                practice_question="In 2 short steps, explain how sunlight helps a leaf make glucose.",
                reassessment_recommendation="Use a brief two-step exit check.",
                teacher_guidance="Check vocabulary and concept understanding together.",
                confidence=ConfidenceLevel.MEDIUM,
            ),
        }
    )
    app.dependency_overrides[get_gemini_service] = lambda: mock_gemini
    client = TestClient(app)

    rubric = [
        {
            "criterion_id": "c1",
            "description": "Explains sunlight energy and glucose.",
            "max_points": 2,
            "expected_concepts": ["sunlight", "glucose"],
        }
    ]

    # 1. Assessment endpoint
    res_assess = client.post(
        "/api/assessment/evaluate",
        json={
            "question": "Explain how sunlight contributes to glucose production.",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "rubric": rubric,
            "student_answer": {"student_id": "s1", "response_text": "Plants use sunlight."},
        },
    )
    assert res_assess.status_code == 200
    assert res_assess.json()["score"] == 1.0

    # 2. Barrier endpoint
    res_barrier = client.post(
        "/api/barrier/analyze",
        json={
            "original_question": "Explain how sunlight contributes to glucose production.",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "rubric": rubric,
            "original_answer": {"student_id": "s1", "response_text": "Plants use sunlight."},
            "alternative_answer": {
                "student_id": "s1",
                "response_text": "Sunlight gives energy to make food.",
            },
        },
    )
    assert res_barrier.status_code == 200
    assert res_barrier.json()["classification"] == ClassificationOutcome.BOTH.value

    # 3. Intervention endpoint
    res_interv = client.post(
        "/api/intervention/recommend",
        json={
            "learning_objective": "Explain sunlight's role in glucose production.",
            "assessment_result": res_assess.json(),
            "barrier_analysis": res_barrier.json(),
        },
    )
    assert res_interv.status_code == 200
    assert res_interv.json()["classification_basis"] == ClassificationOutcome.BOTH.value

    # 4. Orchestrator endpoint
    res_orch = client.post(
        "/api/orchestrator/analyze",
        json={
            "question": "Explain how sunlight contributes to glucose production.",
            "learning_objective": "Explain sunlight's role in glucose production.",
            "rubric": rubric,
            "original_answer": {"student_id": "s1", "response_text": "Plants use sunlight."},
            "alternative_answer": {
                "student_id": "s1",
                "response_text": "Sunlight gives energy to make food.",
            },
        },
    )
    assert res_orch.status_code == 200
    assert res_orch.json()["final_classification"] == ClassificationOutcome.BOTH.value
    assert res_orch.json()["status"] == AnalysisStatus.COMPLETED.value
