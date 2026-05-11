from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.bill import Bill, FraudFlag
from app.models.patient import PatientProfile
from app.schemas.bill import FraudFlagOut
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/fraud", tags=["fraud"])


@router.get("/{bill_id}", response_model=list[FraudFlagOut])
async def get_fraud(
    bill_id: int,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Fraud flags retrieval request for bill_id={bill_id} by user={user.email}")
    bill_res = await session.execute(
        select(Bill).where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
    )
    bill = bill_res.scalars().first()
    if not bill:
        logger.warning(f"Bill not found for fraud check - bill_id={bill_id} for user={user.email}")
        raise HTTPException(status_code=404, detail="Bill not found")
    res = await session.execute(select(FraudFlag).where(FraudFlag.bill_id == bill.id))
    flags = [FraudFlagOut.from_orm(f) for f in res.scalars().all()]
    logger.info(f"Fraud flags retrieved successfully for bill_id={bill_id} - {len(flags)} flags found")
    return flags
