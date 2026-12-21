"""Assessment Agent REST endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.assessment_agent import AssessmentAgent
from api.dependencies import get_assessment_agent
from schemas.assessment import AssessmentRequest, AssessmentResult

router = APIRouter()


@router.post("/assessment/evaluate", response_model=AssessmentResult)
async def evaluate_assessment(
    payload: AssessmentRequest,
    agent: AssessmentAgent = Depends(get_assessment_agent),
) -> AssessmentResult:
    """Evaluate a student response against a teacher-approved rubric."""
    return await agent.run(payload)
