from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.patient import PatientProfile
from app.schemas.profile import ProfileCreate, ProfileOut, ProfileUpdate
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/profiles", tags=["profiles"])


@router.get("", response_model=list[ProfileOut])
async def list_profiles(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    active_profile: PatientProfile = Depends(get_current_profile),
):
    result = await session.execute(
        select(PatientProfile)
        .where(PatientProfile.user_id == user.id)
        .order_by(PatientProfile.id.asc())
    )
    profiles = result.scalars().all()
    return [
        ProfileOut(
            id=profile.id,
            name=profile.name,
            relation=profile.relation,
            insurance_id=profile.insurance_id,
            is_active=profile.id == active_profile.id,
        )
        for profile in profiles
    ]


@router.get("/active", response_model=ProfileOut)
async def get_active_profile(active_profile: PatientProfile = Depends(get_current_profile)):
    return ProfileOut(
        id=active_profile.id,
        name=active_profile.name,
        relation=active_profile.relation,
        insurance_id=active_profile.insurance_id,
        is_active=True,
    )


@router.post("", response_model=ProfileOut, status_code=201)
async def create_profile(
    payload: ProfileCreate,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
):
    profile = PatientProfile(
        user_id=user.id,
        name=payload.name.strip(),
        relation=payload.relation.strip(),
        insurance_id=payload.insurance_id.strip() if payload.insurance_id else None,
    )
    session.add(profile)
    await session.flush()

    if not user.active_profile_id:
        user.active_profile_id = profile.id

    await session.commit()
    await session.refresh(profile)
    await session.refresh(user)
    logger.info(f"Profile created profile_id={profile.id} for user={user.email}")
    return ProfileOut(
        id=profile.id,
        name=profile.name,
        relation=profile.relation,
        insurance_id=profile.insurance_id,
        is_active=user.active_profile_id == profile.id,
    )


@router.put("/{profile_id}", response_model=ProfileOut)
async def update_profile(
    profile_id: int,
    payload: ProfileUpdate,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
):
    profile = await session.get(PatientProfile, profile_id)
    if not profile or profile.user_id != user.id:
        raise HTTPException(status_code=404, detail="Profile not found")

    if payload.name is not None:
        profile.name = payload.name.strip()
    if payload.relation is not None:
        profile.relation = payload.relation.strip()
    if payload.insurance_id is not None:
        profile.insurance_id = payload.insurance_id.strip() or None

    await session.commit()
    await session.refresh(profile)
    return ProfileOut(
        id=profile.id,
        name=profile.name,
        relation=profile.relation,
        insurance_id=profile.insurance_id,
        is_active=user.active_profile_id == profile.id,
    )


@router.post("/{profile_id}/switch", response_model=ProfileOut)
async def switch_profile(
    profile_id: int,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
):
    profile = await session.get(PatientProfile, profile_id)
    if not profile or profile.user_id != user.id:
        raise HTTPException(status_code=404, detail="Profile not found")

    user.active_profile_id = profile.id
    await session.commit()
    await session.refresh(user)
    logger.info(f"Active profile switched to profile_id={profile.id} for user={user.email}")
    return ProfileOut(
        id=profile.id,
        name=profile.name,
        relation=profile.relation,
        insurance_id=profile.insurance_id,
        is_active=True,
    )
