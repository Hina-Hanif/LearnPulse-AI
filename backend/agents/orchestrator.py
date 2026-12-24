"""Central Orchestrator coordinating the three LearnPulse AI agents."""

from __future__ import annotations

from agents.assessment_agent import AssessmentAgent
from agents.barrier_agent import BarrierAnalysisAgent
from agents.intervention_agent import InterventionAgent
from schemas.assessment import AssessmentRequest
from schemas.barrier import BarrierAnalysisRequest, BarrierAnalysisResult
from schemas.common import (
    NON_DIAGNOSTIC_DISCLAIMER,
    AnalysisStatus,
    ClassificationOutcome,
    TeacherReviewStatus,
)
from schemas.intervention import InterventionRequest
from schemas.report import LearningPulseReport, OrchestratorAnalyzeRequest
from services.gemini_service import GeminiService
from services.store import InMemoryStore, KeyValueStore


class LearnPulseOrchestrator:
    """Coordinates Assessment, Barrier Analysis, and Intervention agents."""

    def __init__(
        self,
        gemini_service: GeminiService,
        report_store: KeyValueStore[LearningPulseReport] | None = None,
    ) -> None:
        self._gemini = gemini_service
        self._assessment_agent = AssessmentAgent(gemini_service)
        self._barrier_agent = BarrierAnalysisAgent(gemini_service)
        self._intervention_agent = InterventionAgent(gemini_service)
        self._store: KeyValueStore[LearningPulseReport] = (
            report_store if report_store is not None else InMemoryStore()
        )

    @property
    def report_store(self) -> KeyValueStore[LearningPulseReport]:
        return self._store

    async def analyze(self, payload: OrchestratorAnalyzeRequest) -> LearningPulseReport:
        """Run the end-to-end LearnPulse AI workflow and return a structured report."""
        warnings: list[str] = []

        # Graceful fallback when GEMINI_API_KEY is missing: no real API calls made.
        if not self._gemini.is_configured:
            report = LearningPulseReport(
                student_id=payload.original_answer.student_id,
                student_label=payload.original_answer.student_label,
                learning_objective=payload.learning_objective,
                status=AnalysisStatus.UNAVAILABLE_MISSING_API_KEY,
                assessment=None,
                barrier_analysis=None,
                intervention=None,
                final_classification=ClassificationOutcome.UNCLEAR_TEACHER_REVIEW,
                teacher_review_status=TeacherReviewStatus.PENDING,
                teacher_review_required=True,
                warnings=[
                    "Gemini API key is not configured on the backend. "
                    "Set GEMINI_API_KEY in backend/.env to run AI analysis."
                ],
                disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
            )
            self._store.set(report.report_id, report)
            return report

        # Step 1: Rubric-based evaluation via Assessment Agent.
        assessment_request = AssessmentRequest(
            question=payload.question,
            learning_objective=payload.learning_objective,
            rubric=payload.rubric,
            student_answer=payload.original_answer,
        )
        assessment_result = await self._assessment_agent.run(assessment_request)

        # Step 2: Optional Barrier Analysis Agent (only classifies when both responses exist).
        barrier_result: BarrierAnalysisResult | None = None
        if payload.skip_barrier_analysis:
            warnings.append(
                "Barrier analysis was skipped. Intervention recommendations are based "
                "on the original rubric assessment evidence only."
            )
        else:
            barrier_request = BarrierAnalysisRequest(
                original_question=payload.question,
                learning_objective=payload.learning_objective,
                rubric=payload.rubric,
                original_answer=payload.original_answer,
                target_format=payload.target_format,
                alternative_question=payload.alternative_question,
                alternative_answer=payload.alternative_answer,
            )
            barrier_result = await self._barrier_agent.run(barrier_request)

            if barrier_result.status == AnalysisStatus.PENDING_ALTERNATIVE_RESPONSE:
                warnings.append(
                    "Alternative-format student response was not provided; barrier "
                    "classification remains 'Unclear — Teacher Review Required' until "
                    "a second attempt is submitted."
                )
            elif barrier_result.status == AnalysisStatus.UNCLEAR_INSUFFICIENT_EVIDENCE:
                warnings.append(
                    "Available student evidence was insufficient for a reliable "
                    "cross-format classification."
                )

        # Step 3: Intervention Agent using full available assessment & barrier context.
        intervention_request = InterventionRequest(
            learning_objective=payload.learning_objective,
            assessment_result=assessment_result,
            barrier_analysis=barrier_result,
            original_question=payload.question,
            rubric=payload.rubric,
            original_student_answer=payload.original_answer.response_text,
            teacher_notes=payload.teacher_notes,
        )
        intervention_result = await self._intervention_agent.run(intervention_request)

        if barrier_result is None:
            final_classification = ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
            overall_status = AnalysisStatus.COMPLETED
            barrier_review_required = True
        else:
            final_classification = barrier_result.classification
            overall_status = (
                AnalysisStatus.COMPLETED
                if barrier_result.status == AnalysisStatus.COMPLETED
                else barrier_result.status
            )
            barrier_review_required = barrier_result.teacher_review_required

        teacher_review_required = (
            assessment_result.teacher_review_required
            or barrier_review_required
            or final_classification == ClassificationOutcome.UNCLEAR_TEACHER_REVIEW
        )

        report = LearningPulseReport(
            student_id=payload.original_answer.student_id,
            student_label=payload.original_answer.student_label,
            learning_objective=payload.learning_objective,
            status=overall_status,
            assessment=assessment_result,
            barrier_analysis=barrier_result,
            intervention=intervention_result,
            final_classification=final_classification,
            teacher_review_status=TeacherReviewStatus.PENDING,
            teacher_review_required=teacher_review_required,
            warnings=warnings,
            disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )
        self._store.set(report.report_id, report)
        return report
