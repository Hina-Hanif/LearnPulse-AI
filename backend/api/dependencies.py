"""FastAPI dependency providers for services, agents, and temporary in-memory storage."""

from __future__ import annotations

from fastapi import Depends

from agents.assessment_agent import AssessmentAgent
from agents.barrier_agent import BarrierAnalysisAgent
from agents.intervention_agent import InterventionAgent
from agents.orchestrator import LearnPulseOrchestrator
from config import Settings, get_settings
from schemas.report import LearningPulseReport
from services.gemini_service import GeminiService
from services.pdf_service import PDFWorksheetService
from services.store import InMemoryStore, KeyValueStore

_report_store: InMemoryStore[LearningPulseReport] = InMemoryStore()


def get_report_store() -> KeyValueStore[LearningPulseReport]:
    """Return the process-local in-memory report store (MVP only, no database)."""
    return _report_store


def get_pdf_service(
    settings: Settings = Depends(get_settings),
) -> PDFWorksheetService:
    """Provide an in-memory PyMuPDF worksheet extraction service."""
    return PDFWorksheetService(settings=settings)


def get_gemini_service(
    settings: Settings = Depends(get_settings),
) -> GeminiService:
    """Provide a GeminiService configured from backend environment variables."""
    return GeminiService(settings=settings)


def get_assessment_agent(
    gemini_service: GeminiService = Depends(get_gemini_service),
) -> AssessmentAgent:
    return AssessmentAgent(gemini_service=gemini_service)


def get_barrier_agent(
    gemini_service: GeminiService = Depends(get_gemini_service),
) -> BarrierAnalysisAgent:
    return BarrierAnalysisAgent(gemini_service=gemini_service)


def get_intervention_agent(
    gemini_service: GeminiService = Depends(get_gemini_service),
) -> InterventionAgent:
    return InterventionAgent(gemini_service=gemini_service)


def get_orchestrator(
    gemini_service: GeminiService = Depends(get_gemini_service),
    report_store: KeyValueStore[LearningPulseReport] = Depends(get_report_store),
) -> LearnPulseOrchestrator:
    return LearnPulseOrchestrator(
        gemini_service=gemini_service,
        report_store=report_store,
    )
