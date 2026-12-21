"""Intervention Agent REST endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.intervention_agent import InterventionAgent
from api.dependencies import get_intervention_agent
from schemas.intervention import InterventionRecommendation, InterventionRequest

router = APIRouter()


@router.post("/intervention/recommend", response_model=InterventionRecommendation)
async def recommend_intervention(
    payload: InterventionRequest,
    agent: InterventionAgent = Depends(get_intervention_agent),
) -> InterventionRecommendation:
    """Recommend targeted instructional activities and reassessment guidance."""
    return await agent.run(payload)
