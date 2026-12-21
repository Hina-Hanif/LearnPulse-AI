"""Shared pytest fixtures and mocked Gemini helpers (zero real API calls)."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, TypeVar

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from config import Settings, clear_settings_cache
from main import create_app
from schemas.assessment import RubricCriterion, StudentAnswer
from services.gemini_service import GeminiService

T = TypeVar("T", bound=BaseModel)


class MockGeminiService(GeminiService):
    """Deterministic in-memory GeminiService double for unit and API tests."""

    def __init__(self, responses: dict[type[BaseModel], BaseModel] | list[BaseModel]) -> None:
        super().__init__(settings=Settings(gemini_api_key="mock-test-key"), client=object())
        self._responses = responses
        self._queue: list[BaseModel] = list(responses) if isinstance(responses, list) else []
        self.calls: list[dict[str, Any]] = []

    async def generate_structured(
        self,
        *,
        system_instruction: str,
        user_prompt: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        self.calls.append(
            {
                "system_instruction": system_instruction,
                "user_prompt": user_prompt,
                "response_schema": response_schema,
                "temperature": temperature,
            }
        )
        if isinstance(self._responses, list):
            if not self._queue:
                raise AssertionError("MockGeminiService queue exhausted unexpectedly.")
            item = self._queue.pop(0)
            return response_schema.model_validate(item.model_dump())

        if response_schema not in self._responses:
            raise AssertionError(
                f"No mocked response registered for schema {response_schema.__name__}"
            )
        return response_schema.model_validate(self._responses[response_schema].model_dump())


@pytest.fixture(autouse=True)
def reset_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    """Ensure every test starts with no real GEMINI_API_KEY in the environment."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    clear_settings_cache()
    yield
    clear_settings_cache()


@pytest.fixture
def sample_rubric() -> list[RubricCriterion]:
    return [
        RubricCriterion(
            criterion_id="c1",
            description="Explains sunlight as the energy source for photosynthesis.",
            max_points=2.0,
            expected_concepts=["sunlight provides energy"],
        ),
        RubricCriterion(
            criterion_id="c2",
            description="Connects sunlight energy to glucose/sugar production.",
            max_points=2.0,
            expected_concepts=["glucose or sugar production"],
        ),
    ]


@pytest.fixture
def sample_original_answer() -> StudentAnswer:
    return StudentAnswer(
        student_id="student-b",
        student_label="Student B (Illustrative demonstration data)",
        response_text="Plants use sunlight in leaves.",
        response_format="standard_written",
        language="en",
    )


@pytest.fixture
def sample_alternative_answer() -> StudentAnswer:
    return StudentAnswer(
        student_id="student-b",
        student_label="Student B (Illustrative demonstration data)",
        response_text="Sunlight gives energy to the leaf so the plant can make sugar (glucose).",
        response_format="simplified_wording",
        language="en",
    )


@pytest.fixture
def api_client() -> TestClient:
    app = create_app()
    return TestClient(app)
