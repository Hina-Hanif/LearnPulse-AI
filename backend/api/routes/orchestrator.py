"""Orchestrator REST endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.orchestrator import LearnPulseOrchestrator
from api.dependencies import get_orchestrator
from schemas.report import LearningPulseReport, OrchestratorAnalyzeRequest

router = APIRouter()


@router.post("/orchestrator/analyze", response_model=LearningPulseReport)
async def orchestrate_analysis(
    payload: OrchestratorAnalyzeRequest,
    orchestrator: LearnPulseOrchestrator = Depends(get_orchestrator),
) -> LearningPulseReport:
    """Run the orchestrated LearnPulse AI workflow and return a structured report."""
    return await orchestrator.analyze(payload)
