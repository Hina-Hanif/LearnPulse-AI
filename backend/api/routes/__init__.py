"""Central REST API router registration."""

from __future__ import annotations

from fastapi import APIRouter

from api.routes.assessment import router as assessment_router
from api.routes.barrier import router as barrier_router
from api.routes.config import router as config_router
from api.routes.health import router as health_router
from api.routes.intervention import router as intervention_router
from api.routes.orchestrator import router as orchestrator_router
from api.routes.worksheet import router as worksheet_router

api_router = APIRouter()
api_router.include_router(health_router, tags=["health"])
api_router.include_router(config_router, tags=["config"])
api_router.include_router(assessment_router, tags=["assessment"])
api_router.include_router(barrier_router, tags=["barrier"])
api_router.include_router(intervention_router, tags=["intervention"])
api_router.include_router(orchestrator_router, tags=["orchestrator"])
api_router.include_router(worksheet_router, tags=["worksheet"])
