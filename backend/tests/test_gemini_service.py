"""Tests for GeminiService error handling, validation, and secret safety."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace

import pytest
from pydantic import BaseModel

from config import Settings
from services.gemini_service import (
    GeminiAPIError,
    GeminiNotConfiguredError,
    GeminiService,
    GeminiValidationError,
)


class _DummyOutput(BaseModel):
    label: str
    score: int


def test_gemini_service_refuses_call_when_api_key_missing() -> None:
    service = GeminiService(settings=Settings(gemini_api_key=None))
    assert service.is_configured is False

    with pytest.raises(GeminiNotConfiguredError) as exc_info:
        asyncio.run(
            service.generate_structured(
                system_instruction="Test",
                user_prompt="Hello",
                response_schema=_DummyOutput,
            )
        )
    assert exc_info.value.status_code == 503
    assert exc_info.value.error_code == "GEMINI_NOT_CONFIGURED"


def test_gemini_service_treats_placeholder_key_as_unconfigured() -> None:
    service = GeminiService(settings=Settings(gemini_api_key="your_gemini_api_key_here"))
    assert service.is_configured is False


def test_gemini_service_parses_structured_json_text() -> None:
    fake_models = SimpleNamespace(
        generate_content=lambda **_kwargs: SimpleNamespace(
            parsed=None,
            text='```json\n{"label": "ok", "score": 3}\n```',
        )
    )
    fake_client = SimpleNamespace(models=fake_models)
    service = GeminiService(settings=Settings(gemini_api_key="test-key"), client=fake_client)

    result = asyncio.run(
        service.generate_structured(
            system_instruction="Return JSON",
            user_prompt="Score this",
            response_schema=_DummyOutput,
        )
    )
    assert result == _DummyOutput(label="ok", score=3)


def test_gemini_service_raises_validation_error_on_malformed_json() -> None:
    fake_models = SimpleNamespace(
        generate_content=lambda **_kwargs: SimpleNamespace(
            parsed=None,
            text='{"label": "missing_score"}',
        )
    )
    fake_client = SimpleNamespace(models=fake_models)
    service = GeminiService(settings=Settings(gemini_api_key="test-key"), client=fake_client)

    with pytest.raises(GeminiValidationError) as exc_info:
        asyncio.run(
            service.generate_structured(
                system_instruction="Return JSON",
                user_prompt="Score this",
                response_schema=_DummyOutput,
            )
        )
    assert exc_info.value.status_code == 502
    assert exc_info.value.error_code == "GEMINI_OUTPUT_INVALID"


def test_gemini_service_sanitizes_secret_key_in_error_details() -> None:
    secret = "AIzaSyFAKE_SECRET_KEY_VALUE_12345"

    def _boom(**_kwargs: object) -> None:
        raise RuntimeError(f"Upstream failure for key {secret}")

    fake_client = SimpleNamespace(models=SimpleNamespace(generate_content=_boom))
    service = GeminiService(settings=Settings(gemini_api_key=secret), client=fake_client)

    with pytest.raises(GeminiAPIError) as exc_info:
        asyncio.run(
            service.generate_structured(
                system_instruction="Test",
                user_prompt="Prompt",
                response_schema=_DummyOutput,
            )
        )
    assert secret not in str(exc_info.value.details)
    assert "[REDACTED]" in str(exc_info.value.details)


def test_sanitize_response_schema_compat_with_google_genai() -> None:
    from google import genai
    from google.genai._transformers import t_schema

    from schemas import (
        AlternativeQuestionResponse,
        AssessmentResult,
        BarrierAnalysisResult,
        BarrierComparisonResponse,
        InterventionRecommendation,
        ReassessmentResult,
    )
    from services.gemini_service import sanitize_response_schema

    dummy_client = genai.Client(api_key="test-key-only")
    for schema_cls in (
        AssessmentResult,
        AlternativeQuestionResponse,
        BarrierAnalysisResult,
        BarrierComparisonResponse,
        InterventionRecommendation,
        ReassessmentResult,
    ):
        cleaned = sanitize_response_schema(schema_cls.model_json_schema())
        t_schema(dummy_client._api_client, cleaned)
