"""Intervention Agent REST endpoints (personalized recommendations & reassessment)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.intervention_agent import InterventionAgent
from api.dependencies import get_intervention_agent
from schemas.intervention import (
    InterventionRecommendation,
    InterventionRequest,
    ReassessmentRequest,
    ReassessmentResult,
)

router = APIRouter()


@router.post("/intervention/recommend", response_model=InterventionRecommendation)
async def recommend_intervention(
    payload: InterventionRequest,
    agent: InterventionAgent = Depends(get_intervention_agent),
) -> InterventionRecommendation:
    """Generate personalized learning guidance and three targeted practice questions."""
    return await agent.run(payload)


@router.post("/intervention/reassess", response_model=ReassessmentResult)
async def reassess_learning_progress(
    payload: ReassessmentRequest,
    agent: InterventionAgent = Depends(get_intervention_agent),
) -> ReassessmentResult:
    """Evaluate new practice answers against the rubric and compare with the original assessment."""
    return await agent.reassess(payload)
