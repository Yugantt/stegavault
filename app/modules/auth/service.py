import logging
from datetime import datetime, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.modules.auth.exceptions import (
    AccountDisabledError,
    InvalidCredentialsError,
    UserExistsError,
)
from app.modules.auth.models import LoginLog, User
from app.modules.auth.schemas import RegisterRequest

logger = logging.getLogger(__name__)

_ph = PasswordHasher(
    time_cost=settings.ARGON2_TIME_COST,
    memory_cost=settings.ARGON2_MEMORY_COST,
    parallelism=settings.ARGON2_PARALLELISM,
)

_DUMMY_HASH = _ph.hash("dummy-password-for-timing-equalization")


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(password: str, hash_: str) -> bool:
    try:
        return _ph.verify(hash_, password)
    except VerifyMismatchError:
        return False
    except Exception:
        logger.exception("Unexpected error verifying password")
        return False


def needs_rehash(hash_: str) -> bool:
    try:
        return _ph.check_needs_rehash(hash_)
    except Exception:
        logger.exception("Failed to check if password needs rehash")
        return False


async def register_user(db: AsyncSession, payload: RegisterRequest) -> User:
    result = await db.execute(
        select(User).where(
            or_(User.email == payload.email, User.username == payload.username)
        )
    )
    if result.scalar_one_or_none():
        raise UserExistsError("Email or username already taken")

    user = User(
        email=payload.email,
        username=payload.username,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate(
    db: AsyncSession, email: str, password: str, request=None
) -> User:
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    hash_to_verify = user.password_hash if user else _DUMMY_HASH
    valid = verify_password(password, hash_to_verify)

    if user is None or not valid:
        await _log_login(db, email, "failed", "invalid_credentials", request, None)
        raise InvalidCredentialsError("Invalid email or password")

    if not user.is_active:
        await _log_login(db, email, "failed", "account_disabled", request, user.id)
        raise AccountDisabledError("Account disabled")

    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    user.last_login = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user)

    await _log_login(db, email, "success", None, request, user.id)
    return user


async def _log_login(db, email, status, reason, request, user_id):
    try:
        user_agent = None
        if request:
            ua = request.headers.get("user-agent")
            if ua:
                user_agent = ua[:500]

        log = LoginLog(
            user_id=user_id,
            email=email,
            status=status,
            reason=reason,
            ip_address=request.client.host if request and request.client else None,
            user_agent=user_agent,
        )
        db.add(log)
        await db.commit()
    except Exception:
        logger.exception("Failed to write login log for %s", email)