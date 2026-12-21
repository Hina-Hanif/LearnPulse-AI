"""Temporary in-memory storage abstraction for the database-free MVP.

Routes and orchestrators should depend on the KeyValueStore protocol rather than
raw dictionaries so a persistent database (e.g., PostgreSQL) can be introduced
post-MVP without rewriting domain logic.
"""

from __future__ import annotations

from typing import Generic, Protocol, TypeVar

T = TypeVar("T")


class KeyValueStore(Protocol[T]):
    """Repository protocol for transient MVP data storage."""

    def get(self, key: str) -> T | None: ...

    def set(self, key: str, value: T) -> None: ...

    def delete(self, key: str) -> bool: ...

    def list_all(self) -> list[T]: ...

    def clear(self) -> None: ...


class InMemoryStore(Generic[T]):
    """Process-local in-memory implementation of KeyValueStore."""

    def __init__(self) -> None:
        self._items: dict[str, T] = {}

    def get(self, key: str) -> T | None:
        return self._items.get(key)

    def set(self, key: str, value: T) -> None:
        self._items[key] = value

    def delete(self, key: str) -> bool:
        return self._items.pop(key, None) is not None

    def list_all(self) -> list[T]:
        return list(self._items.values())

    def clear(self) -> None:
        self._items.clear()
