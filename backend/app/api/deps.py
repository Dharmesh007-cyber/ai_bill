from fastapi import Depends, Header, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.db.session import get_session
from app.models.patient import PatientProfile
from app.models.user import User
from app.utils.logger import get_logger

logger = get_logger(__name__)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def _default_profile_name(email: str) -> str:
    prefix = (email or "").split("@")[0].strip()
    return prefix or "My Profile"


async def get_current_user(
    token: str = Depends(oauth2_scheme), session: AsyncSession = Depends(get_session)
) -> User:
    logger.debug(f"Validating token for request")
    email = decode_token(token)
    if not email:
        logger.warning(f"Invalid token - authentication failed (token prefix: {token[:8] if token else 'empty'})")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    result = await session.execute(select(User).where(User.email == email))
    user = result.scalars().first()
    if not user:
        logger.warning(f"User not found for token - email={email}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    logger.debug(f"User authenticated successfully: {user.email}")
    return user


async def _ensure_default_profile(session: AsyncSession, user: User) -> PatientProfile:
    existing = await session.execute(
        select(PatientProfile).where(PatientProfile.user_id == user.id).order_by(PatientProfile.id.asc())
    )
    profile = existing.scalars().first()
    if profile:
        if user.active_profile_id != profile.id:
            user.active_profile_id = profile.id
            await session.commit()
            await session.refresh(user)
        return profile

    profile = PatientProfile(user_id=user.id, name=_default_profile_name(user.email), relation="Self")
    session.add(profile)
    await session.flush()
    user.active_profile_id = profile.id
    await session.commit()
    await session.refresh(profile)
    await session.refresh(user)
    logger.info(f"Created default profile profile_id={profile.id} for user={user.email}")
    return profile


async def get_current_profile(
    x_profile_id: int | None = Header(default=None, alias="X-Profile-Id"),
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> PatientProfile:
    if x_profile_id is not None:
        profile = await session.get(PatientProfile, x_profile_id)
        if not profile or profile.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
        if user.active_profile_id != profile.id:
            user.active_profile_id = profile.id
            await session.commit()
            await session.refresh(user)
        return profile

    if user.active_profile_id:
        active_profile = await session.get(PatientProfile, user.active_profile_id)
        if active_profile and active_profile.user_id == user.id:
            return active_profile

    result = await session.execute(
        select(PatientProfile).where(PatientProfile.user_id == user.id).order_by(PatientProfile.id.asc())
    )
    profile = result.scalars().first()
    if not profile:
        return await _ensure_default_profile(session, user)

    user.active_profile_id = profile.id
    await session.commit()
    await session.refresh(user)
    return profile
