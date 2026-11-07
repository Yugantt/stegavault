from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Generic, TypeVar

T = TypeVar("T")


class MediaValidationError(ValueError):
    pass


@dataclass(frozen=True)
class Preview:
    data: bytes
    mime: str
    width: int | None = None
    height: int | None = None


class MediaHandler(ABC, Generic[T]):
    @abstractmethod
    def validate(self, path: Path) -> None: ...

    @abstractmethod
    def load(self, path: Path) -> T: ...

    @abstractmethod
    def save(self, data: T, path: Path) -> None: ...

    @abstractmethod
    def preview(self, data: T, max_size: int = 400) -> Preview: ...