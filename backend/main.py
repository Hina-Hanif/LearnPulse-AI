"""FastAPI application entrypoint for LearnPulse AI."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.routes import api_router
from config import get_settings
from schemas.common import ErrorResponse
from services.gemini_service import GeminiServiceError
from services.pdf_service import PDFProcessingError


def create_app() -> FastAPI:
    """Create and configure the LearnPulse AI FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Barrier-aware Misconception Analysis API for LearnPulse AI. "
            "Educational assessment support only — not a medical diagnosis system."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(PDFProcessingError)
    async def pdf_processing_exception_handler(
        _request: Request, exc: PDFProcessingError
    ) -> JSONResponse:
        payload = ErrorResponse(
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details,
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(GeminiServiceError)
    async def gemini_service_exception_handler(
        _request: Request, exc: GeminiServiceError
    ) -> JSONResponse:
        payload = ErrorResponse(
            error_code=exc.error_code,
            message=exc.message,
            details=exc.details,
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        _request: Request, _exc: Exception
    ) -> JSONResponse:
        payload = ErrorResponse(
            error_code="INTERNAL_SERVER_ERROR",
            message="An unexpected error occurred while processing the request.",
        )
        return JSONResponse(status_code=500, content=payload.model_dump())

    app.include_router(api_router, prefix="/api")

    return app


app = create_app()
