import logging
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.modules.auth.jwt import decode_token
from app.modules.auth.models import User

logger = logging.getLogger(__name__)

bearer = HTTPBearer(auto_error=False)

_INVALID = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Invalid or expired token",
    headers={"WWW-Authenticate": "Bearer"},
)
_INACTIVE = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Account is inactive",
    headers={"WWW-Authenticate": "Bearer"},
)


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    if creds is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_token(creds.credentials)
    except ValueError:
        logger.info("Auth rejected: malformed token")
        raise _INVALID

    if payload.get("type") != "access":
        logger.info("Auth rejected: wrong token type=%r", payload.get("type"))
        raise _INVALID

    sub = payload.get("sub")
    if not sub:
        logger.info("Auth rejected: missing sub claim")
        raise _INVALID

    try:
        user_id = UUID(sub)
    except (ValueError, TypeError):
        logger.info("Auth rejected: sub is not a UUID: %r", sub)
        raise _INVALID

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None:
        logger.info("Auth rejected: user %s not found", user_id)
        raise _INVALID

    if not user.is_active:
        logger.info("Auth rejected: user %s is inactive", user_id)
        raise _INACTIVE

    return user


async def get_current_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        logger.warning("Admin access denied for user %s (role=%r)", user.id, user.role)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return user