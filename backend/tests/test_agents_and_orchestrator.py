"""Tests for Assessment, Barrier Analysis, Intervention agents, and Orchestrator."""

from __future__ import annotations

import asyncio

import pytest

from agents.assessment_agent import AssessmentAgent
from agents.barrier_agent import BarrierAnalysisAgent, _BarrierComparisonLLMOutput
from agents.intervention_agent import InterventionAgent
from agents.orchestrator import LearnPulseOrchestrator
from config import Settings
from schemas.assessment import (
    AssessmentRequest,
    AssessmentResult,
    EvidenceItem,
    RubricCriterion,
    StudentAnswer,
)
from schemas.barrier import AlternativeQuestion, BarrierAnalysisRequest
from schemas.common import (
    AnalysisStatus,
    BarrierFormat,
    ClassificationOutcome,
    ConfidenceLevel,
)
from schemas.intervention import InterventionRecommendation, InterventionRequest
from schemas.report import OrchestratorAnalyzeRequest
from services.gemini_service import GeminiService
from tests.conftest import MockGeminiService


def _make_alt_question() -> AlternativeQuestion:
    return AlternativeQuestion(
        original_question="Explain how sunlight contributes to glucose production in photosynthesis.",
        learning_objective="Explain how sunlight provides energy for glucose production.",
        alternative_text="1) What does sunlight give a plant? 2) What food does the plant make with it?",
        target_format=BarrierFormat.SIMPLIFIED_WORDING,
        target_language="en",
        difficulty_alignment_note="Same conceptual cause-and-effect link required.",
        objective_preserved_note="Preserves sunlight-to-glucose explanation objective.",
    )


def test_assessment_agent_filters_fabricated_quotes(
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
) -> None:
    mock_result = AssessmentResult(
        student_id="student-b",
        question="Explain how sunlight contributes to glucose production.",
        learning_objective="Explain how sunlight provides energy for glucose production.",
        score=2.0,
        max_score=4.0,
        concepts_demonstrated=["sunlight provides energy"],
        concepts_missing=["glucose or sugar production"],
        evidence=[
            EvidenceItem(
                quote="Plants use sunlight",
                criterion_id="c1",
                supports_concept=True,
                note="Verbatim quote present in answer.",
            ),
            EvidenceItem(
                quote="Chlorophyll converts photons into ATP",
                criterion_id="c2",
                supports_concept=True,
                note="Hallucinated quote not present in answer.",
            ),
        ],
        summary="Mentions sunlight but omits glucose.",
        confidence=ConfidenceLevel.HIGH,
        teacher_review_required=False,
    )
    agent = AssessmentAgent(MockGeminiService({AssessmentResult: mock_result}))
    result = asyncio.run(
        agent.run(
            AssessmentRequest(
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                student_answer=sample_original_answer,
            )
        )
    )
    assert len(result.evidence) == 1
    assert result.evidence[0].quote == "Plants use sunlight"
    assert result.teacher_review_required is True
    assert result.confidence == ConfidenceLevel.MEDIUM


@pytest.mark.parametrize(
    "outcome",
    [
        ClassificationOutcome.CONCEPT_GAP,
        ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
        ClassificationOutcome.BOTH,
        ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
    ],
)
def test_barrier_agent_supports_all_four_outcomes(
    outcome: ClassificationOutcome,
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
    sample_alternative_answer: StudentAnswer,
) -> None:
    mock_gemini = MockGeminiService(
        {
            AlternativeQuestion: _make_alt_question(),
            _BarrierComparisonLLMOutput: _BarrierComparisonLLMOutput(
                classification=outcome,
                confidence=ConfidenceLevel.MEDIUM,
                evidence_comparison=["Compared original and alternative responses."],
                explanation=f"Evidence indicates {outcome.value}.",
                uncertainty_notes=["Possible practice effect between attempts."],
                teacher_review_required=False,
            ),
        }
    )
    agent = BarrierAnalysisAgent(mock_gemini)
    result = asyncio.run(
        agent.run(
            BarrierAnalysisRequest(
                original_question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                original_answer=sample_original_answer,
                alternative_answer=sample_alternative_answer,
            )
        )
    )
    assert result.classification == outcome
    assert result.status == AnalysisStatus.COMPLETED
    assert len(result.uncertainty_notes) >= 1
    if outcome == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW:
        assert result.teacher_review_required is True


def test_barrier_agent_does_not_force_classification_when_alternative_answer_missing(
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
) -> None:
    mock_gemini = MockGeminiService({AlternativeQuestion: _make_alt_question()})
    agent = BarrierAnalysisAgent(mock_gemini)

    result = asyncio.run(
        agent.run(
            BarrierAnalysisRequest(
                original_question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                original_answer=sample_original_answer,
                alternative_answer=None,
            )
        )
    )
    assert result.classification == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
    assert result.status == AnalysisStatus.PENDING_ALTERNATIVE_RESPONSE
    assert result.confidence == ConfidenceLevel.LOW
    assert result.teacher_review_required is True
    # Only generated the alternative question; never invoked comparison LLM call.
    assert len(mock_gemini.calls) == 1


def test_orchestrator_returns_graceful_report_when_api_key_missing(
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
) -> None:
    unconfigured_gemini = GeminiService(settings=Settings(gemini_api_key=None))
    orchestrator = LearnPulseOrchestrator(gemini_service=unconfigured_gemini)

    report = asyncio.run(
        orchestrator.analyze(
            OrchestratorAnalyzeRequest(
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                original_answer=sample_original_answer,
            )
        )
    )
    assert report.status == AnalysisStatus.UNAVAILABLE_MISSING_API_KEY
    assert report.final_classification == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
    assert report.teacher_review_required is True
    assert report.assessment is None
    assert report.barrier_analysis is None
    assert report.intervention is None
    assert any("GEMINI_API_KEY" in w for w in report.warnings)
    assert orchestrator.report_store.get(report.report_id) is report


def test_orchestrator_full_workflow_with_mocked_gemini(
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
    sample_alternative_answer: StudentAnswer,
) -> None:
    mock_gemini = MockGeminiService(
        {
            AssessmentResult: AssessmentResult(
                student_id="student-b",
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                score=1.5,
                max_score=4.0,
                concepts_demonstrated=["sunlight provides energy"],
                concepts_missing=["glucose or sugar production"],
                evidence=[
                    EvidenceItem(
                        quote="Plants use sunlight",
                        criterion_id="c1",
                        supports_concept=True,
                        note="Recognizes sunlight role.",
                    )
                ],
                summary="Partial answer mentioning sunlight only.",
                confidence=ConfidenceLevel.MEDIUM,
                teacher_review_required=False,
            ),
            AlternativeQuestion: _make_alt_question(),
            _BarrierComparisonLLMOutput: _BarrierComparisonLLMOutput(
                classification=ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
                confidence=ConfidenceLevel.MEDIUM,
                evidence_comparison=[
                    "Original omitted glucose; simplified version explicitly linked sunlight energy to sugar (glucose)."
                ],
                explanation="Understanding appears stronger when instructions are broken into two short steps.",
                uncertainty_notes=["Second attempt may also benefit from re-reading familiarity."],
                teacher_review_required=False,
            ),
            InterventionRecommendation: InterventionRecommendation(
                learning_objective="Explain how sunlight provides energy for glucose production.",
                classification_basis=ClassificationOutcome.POSSIBLE_FORMAT_BARRIER,
                next_learning_activity="Provide numbered two-step prompts with a short glossary.",
                targeted_explanation="Keep conceptual instruction unchanged; clarify vocabulary terms.",
                practice_question="Step 1: What does sunlight supply? Step 2: What substance do leaves produce?",
                reassessment_recommendation="Use a brief simplified-step check on a new plant example.",
                teacher_guidance="Verify orally in 1 minute that the student connects light energy to glucose.",
                confidence=ConfidenceLevel.MEDIUM,
            ),
        }
    )
    orchestrator = LearnPulseOrchestrator(gemini_service=mock_gemini)
    report = asyncio.run(
        orchestrator.analyze(
            OrchestratorAnalyzeRequest(
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                original_answer=sample_original_answer,
                alternative_answer=sample_alternative_answer,
            )
        )
    )
    assert report.status == AnalysisStatus.COMPLETED
    assert report.final_classification == ClassificationOutcome.POSSIBLE_FORMAT_BARRIER
    assert report.assessment is not None
    assert report.barrier_analysis is not None
    assert report.intervention is not None
    assert report.intervention.learning_objective == report.learning_objective
    assert orchestrator.report_store.get(report.report_id) is report


def test_intervention_agent_anchors_to_learning_objective(
    sample_rubric: list[RubricCriterion],
) -> None:
    assessment = AssessmentResult(
        student_id="student-a",
        question="Explain photosynthesis.",
        learning_objective="Explain how sunlight provides energy for glucose production.",
        score=1.0,
        max_score=4.0,
        concepts_demonstrated=[],
        concepts_missing=["glucose or sugar production"],
        evidence=[],
        summary="Confused photosynthesis with respiration.",
        confidence=ConfidenceLevel.MEDIUM,
        teacher_review_required=False,
    )
    mock_intervention = InterventionRecommendation(
        learning_objective="Wrong objective returned by model",
        classification_basis=ClassificationOutcome.CONCEPT_GAP,
        next_learning_activity="Worked example comparing photosynthesis and respiration.",
        targeted_explanation="Sunlight powers leaves to build glucose from water and CO2.",
        practice_question="What gas and energy source do plants use to make glucose?",
        reassessment_recommendation="Follow-up exit ticket with two short prompts.",
        teacher_guidance="Check for respiration confusion during guided practice.",
        confidence=ConfidenceLevel.MEDIUM,
    )
    agent = InterventionAgent(MockGeminiService({InterventionRecommendation: mock_intervention}))
    result = asyncio.run(
        agent.run(
            InterventionRequest(
                learning_objective=assessment.learning_objective,
                assessment_result=assessment,
                barrier_analysis=None,
            )
        )
    )
    assert result.learning_objective == assessment.learning_objective
    assert result.classification_basis == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW


def test_orchestrator_returns_pending_state_when_alternative_answer_missing(
    sample_rubric: list[RubricCriterion],
    sample_original_answer: StudentAnswer,
) -> None:
    mock_gemini = MockGeminiService(
        {
            AssessmentResult: AssessmentResult(
                student_id="student-b",
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                score=1.5,
                max_score=4.0,
                concepts_demonstrated=["sunlight provides energy"],
                concepts_missing=["glucose or sugar production"],
                evidence=[
                    EvidenceItem(
                        quote="Plants use sunlight",
                        criterion_id="c1",
                        supports_concept=True,
                        note="Mentions sunlight.",
                    )
                ],
                summary="Partial answer mentioning sunlight only.",
                confidence=ConfidenceLevel.MEDIUM,
                teacher_review_required=False,
            ),
            AlternativeQuestion: _make_alt_question(),
            InterventionRecommendation: InterventionRecommendation(
                learning_objective="Explain how sunlight provides energy for glucose production.",
                classification_basis=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
                next_learning_activity="Administer the generated alternative-format question.",
                targeted_explanation="Gather second-format evidence before changing instruction.",
                practice_question="Ask the simplified two-step sunlight/glucose prompt.",
                reassessment_recommendation="Compare both responses once the second attempt is recorded.",
                teacher_guidance="Review student understanding orally if written response stays brief.",
                confidence=ConfidenceLevel.LOW,
            ),
        }
    )
    orchestrator = LearnPulseOrchestrator(gemini_service=mock_gemini)
    report = asyncio.run(
        orchestrator.analyze(
            OrchestratorAnalyzeRequest(
                question="Explain how sunlight contributes to glucose production.",
                learning_objective="Explain how sunlight provides energy for glucose production.",
                rubric=sample_rubric,
                original_answer=sample_original_answer,
                alternative_answer=None,
            )
        )
    )
    assert report.status == AnalysisStatus.PENDING_ALTERNATIVE_RESPONSE
    assert report.final_classification == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
    assert report.teacher_review_required is True
    assert report.barrier_analysis is not None
    assert report.barrier_analysis.alternative_question.alternative_text
    assert any("Alternative-format student response" in w for w in report.warnings)
