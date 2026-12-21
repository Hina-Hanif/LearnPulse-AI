"""Base interface for independent LearnPulse AI agent modules."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Generic, TypeVar

from pydantic import BaseModel

InputT = TypeVar("InputT", bound=BaseModel)
OutputT = TypeVar("OutputT", bound=BaseModel)


class BaseAgent(ABC, Generic[InputT, OutputT]):
    """Abstract contract ensuring every AI agent uses validated Pydantic I/O."""

    name: str
    input_schema: type[InputT]
    output_schema: type[OutputT]

    @abstractmethod
    async def run(self, payload: InputT) -> OutputT:
        """Execute the agent on a validated input payload and return a validated output."""
        raise NotImplementedError
