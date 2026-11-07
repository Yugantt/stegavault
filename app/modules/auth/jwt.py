from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

from jose import JWTError, jwt

from app.config import settings

_LEEWAY_SECONDS = 10


def _create_token(data: dict[str, Any], expires: timedelta, token_type: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        **data,
        "exp": now + expires,
        "iat": now,
        "jti": uuid4().hex,
        "type": token_type,
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def create_access_token(subject: str) -> str:
    if not subject:
        raise ValueError("subject cannot be empty")
    return _create_token(
        {"sub": subject},
        timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "access",
    )


def create_refresh_token(subject: str) -> str:
    if not subject:
        raise ValueError("subject cannot be empty")
    return _create_token(
        {"sub": subject},
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        "refresh",
    )


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
            options={
                "require_exp": True,
                "require_sub": True,
                "leeway": _LEEWAY_SECONDS,
            },
        )
    except JWTError as e:
        raise ValueError("Invalid token") from e