"""Barrier Analysis Agent REST endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.barrier_agent import BarrierAnalysisAgent
from api.dependencies import get_barrier_agent
from schemas.barrier import (
    AlternativeQuestionGenerateRequest,
    AlternativeQuestionResponse,
    BarrierAnalysisRequest,
    BarrierAnalysisResult,
    BarrierComparisonRequest,
    BarrierComparisonResponse,
)

router = APIRouter()


@router.post(
    "/barrier/generate-alternative",
    response_model=AlternativeQuestionResponse,
)
async def generate_alternative_question(
    payload: AlternativeQuestionGenerateRequest,
    agent: BarrierAnalysisAgent = Depends(get_barrier_agent),
) -> AlternativeQuestionResponse:
    """Generate an equivalent alternative-format version of a worksheet question."""
    return await agent.generate_alternative_format(payload)


@router.post(
    "/barrier/compare",
    response_model=BarrierComparisonResponse,
)
async def compare_barrier_responses(
    payload: BarrierComparisonRequest,
    agent: BarrierAnalysisAgent = Depends(get_barrier_agent),
) -> BarrierComparisonResponse:
    """Compare original and alternative student answers and return a 4-way classification."""
    return await agent.compare_responses(payload)


@router.post("/barrier/analyze", response_model=BarrierAnalysisResult)
async def analyze_barrier(
    payload: BarrierAnalysisRequest,
    agent: BarrierAnalysisAgent = Depends(get_barrier_agent),
) -> BarrierAnalysisResult:
    """Generate an equivalent alternative question and classify cross-format evidence."""
    return await agent.run(payload)
