from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_session
from app.models.patient import PatientProfile
from app.models.user import User
from app.api.deps import _default_profile_name
from app.schemas.auth import RegisterRequest, TokenResponse
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse)
async def register(payload: RegisterRequest, session: AsyncSession = Depends(get_session)):
    logger.info(f"Registration attempt for email: {payload.email}")
    exists = await session.execute(select(User).where(User.email == payload.email))
    if exists.scalars().first():
        logger.warning(f"Registration failed - email already registered: {payload.email}")
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=payload.email, hashed_password=hash_password(payload.password))
    session.add(user)
    await session.flush()
    profile = PatientProfile(user_id=user.id, name=_default_profile_name(user.email), relation="Self")
    session.add(profile)
    await session.flush()
    user.active_profile_id = profile.id
    await session.commit()
    token = create_access_token(user.email)
    logger.info(f"User registered successfully: {payload.email}")
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
async def login(payload: RegisterRequest, session: AsyncSession = Depends(get_session)):
    logger.info(f"Login attempt for email: {payload.email}")
    result = await session.execute(select(User).where(User.email == payload.email))
    user = result.scalars().first()
    if not user or not verify_password(payload.password, user.hashed_password):
        logger.warning(f"Login failed - invalid credentials for: {payload.email}")
        raise HTTPException(status_code=400, detail="Invalid credentials")
    token = create_access_token(user.email)
    logger.info(f"User logged in successfully: {user.email}")
    return TokenResponse(access_token=token)
