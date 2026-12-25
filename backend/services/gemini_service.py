"""Reusable Gemini API client wrapper with Pydantic structured-output validation."""

from __future__ import annotations

import asyncio
import re
from typing import Any, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, ValidationError

from config import Settings, get_settings

T = TypeVar("T", bound=BaseModel)

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)
_UNSUPPORTED_SCHEMA_KEYS = frozenset(
    {"exclusiveMinimum", "exclusiveMaximum", "additionalProperties", "$schema"}
)


def sanitize_response_schema(schema: Any) -> Any:
    """Recursively strip JSON Schema keys unsupported by google-genai's Schema model.

    Full Pydantic validation (including gt/lt bounds and model validators) is still
    enforced strictly when parsing the model response.
    """
    if isinstance(schema, dict):
        return {
            key: sanitize_response_schema(value)
            for key, value in schema.items()
            if key not in _UNSUPPORTED_SCHEMA_KEYS
        }
    if isinstance(schema, list):
        return [sanitize_response_schema(item) for item in schema]
    return schema


class GeminiServiceError(Exception):
    """Base exception for Gemini service failures (never exposes API secrets)."""

    def __init__(
        self,
        message: str,
        *,
        error_code: str = "GEMINI_ERROR",
        status_code: int = 502,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details


class GeminiNotConfiguredError(GeminiServiceError):
    """Raised when Gemini is called without a configured API key."""

    def __init__(
        self,
        message: str = (
            "Gemini API key is not configured on the backend. "
            "Set GEMINI_API_KEY in backend/.env to enable AI features."
        ),
    ) -> None:
        super().__init__(
            message,
            error_code="GEMINI_NOT_CONFIGURED",
            status_code=503,
        )


class GeminiAPIError(GeminiServiceError):
    """Raised when an upstream Gemini API request fails."""

    def __init__(
        self,
        message: str = "Upstream Gemini API request failed.",
        *,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message,
            error_code="GEMINI_API_ERROR",
            status_code=502,
            details=details,
        )


class GeminiValidationError(GeminiServiceError):
    """Raised when Gemini returns output that fails Pydantic schema validation."""

    def __init__(
        self,
        message: str = "Gemini returned output that failed schema validation.",
        *,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(
            message,
            error_code="GEMINI_OUTPUT_INVALID",
            status_code=502,
            details=details,
        )


class GeminiService:
    """Thin, testable wrapper around Google's `google-genai` SDK."""

    def __init__(
        self,
        settings: Settings | None = None,
        client: Any | None = None,
    ) -> None:
        self._settings = settings or get_settings()
        self._client = client

    @property
    def is_configured(self) -> bool:
        """Return True when a real client was injected or an API key is configured."""
        return self._client is not None or self._settings.gemini_configured

    @property
    def model_name(self) -> str:
        return self._settings.gemini_model

    def _sanitize_error_text(self, text: str) -> str:
        """Remove any accidental secret key fragment from error messages."""
        key = self._settings.gemini_api_key
        if key and key.strip():
            return text.replace(key.strip(), "[REDACTED]")
        return text

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client
        if not self._settings.gemini_configured or not self._settings.gemini_api_key:
            raise GeminiNotConfiguredError()
        self._client = genai.Client(api_key=self._settings.gemini_api_key.strip())
        return self._client

    @staticmethod
    def _strip_code_fences(raw_text: str) -> str:
        cleaned = raw_text.strip()
        if cleaned.startswith("```"):
            cleaned = _CODE_FENCE_RE.sub("", cleaned).strip()
        return cleaned

    def _parse_response(self, response: Any, response_schema: type[T]) -> T:
        parsed = getattr(response, "parsed", None)
        if parsed is not None:
            try:
                if isinstance(parsed, response_schema):
                    return parsed
                if isinstance(parsed, BaseModel):
                    return response_schema.model_validate(parsed.model_dump())
                return response_schema.model_validate(parsed)
            except ValidationError as exc:
                raise GeminiValidationError(
                    "Structured Gemini response did not match expected schema.",
                    details={"validation_errors": len(exc.errors())},
                ) from exc

        raw_text = getattr(response, "text", None)
        if not raw_text or not isinstance(raw_text, str):
            raise GeminiValidationError("Gemini returned an empty response body.")

        cleaned = self._strip_code_fences(raw_text)
        try:
            return response_schema.model_validate_json(cleaned)
        except ValidationError as exc:
            raise GeminiValidationError(
                "Gemini JSON output failed Pydantic schema validation.",
                details={"validation_errors": len(exc.errors())},
            ) from exc

    async def generate_structured(
        self,
        *,
        system_instruction: str,
        user_prompt: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        """Call Gemini for structured JSON output and validate with Pydantic."""
        if not self.is_configured:
            raise GeminiNotConfiguredError()

        client = self._get_client()
        temp = (
            self._settings.gemini_temperature
            if temperature is None
            else temperature
        )

        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temp,
            response_mime_type="application/json",
            response_schema=sanitize_response_schema(
                response_schema.model_json_schema()
            ),
        )

        def _invoke() -> Any:
            return client.models.generate_content(
                model=self._settings.gemini_model,
                contents=user_prompt,
                config=config,
            )

        try:
            response = await asyncio.wait_for(
                asyncio.to_thread(_invoke),
                timeout=self._settings.gemini_timeout_seconds,
            )
        except TimeoutError as exc:
            raise GeminiAPIError(
                "Gemini API request timed out. Please try again.",
                details={"timeout_seconds": self._settings.gemini_timeout_seconds},
            ) from exc
        except genai_errors.APIError as exc:
            safe_msg = self._sanitize_error_text(str(exc))
            raise GeminiAPIError(
                "Gemini API returned an error response.",
                details={"upstream_status": getattr(exc, "code", None), "reason": safe_msg[:200]},
            ) from exc
        except GeminiServiceError:
            raise
        except Exception as exc:
            safe_msg = self._sanitize_error_text(str(exc))
            raise GeminiAPIError(
                "Unexpected error while communicating with Gemini API.",
                details={"reason": safe_msg[:200]},
            ) from exc

        return self._parse_response(response, response_schema)
