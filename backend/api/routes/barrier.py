"""Barrier Analysis Agent REST endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.barrier_agent import BarrierAnalysisAgent
from api.dependencies import get_barrier_agent
from schemas.barrier import BarrierAnalysisRequest, BarrierAnalysisResult

router = APIRouter()


@router.post("/barrier/analyze", response_model=BarrierAnalysisResult)
async def analyze_barrier(
    payload: BarrierAnalysisRequest,
    agent: BarrierAnalysisAgent = Depends(get_barrier_agent),
) -> BarrierAnalysisResult:
    """Generate an equivalent alternative question and classify cross-format evidence."""
    return await agent.run(payload)
