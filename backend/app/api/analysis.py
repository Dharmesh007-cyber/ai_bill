import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.bill import Bill, FraudFlag
from app.models.patient import PatientProfile
from app.schemas.bill import AnalysisResponse, FraudFlagOut
from app.schemas.common import BillParsed
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/analysis", tags=["analysis"])


@router.get("/{bill_id}", response_model=AnalysisResponse)
async def get_analysis(
    bill_id: int,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Analysis request for bill_id={bill_id} by user={user.email}")
    result = await session.execute(
        select(Bill).where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
    )
    bill = result.scalars().first()
    if not bill or not bill.parsed_json:
        logger.warning(f"Analysis not found - bill_id={bill_id} for user={user.email}")
        raise HTTPException(status_code=404, detail="Analysis not ready")
    parsed = BillParsed(**json.loads(bill.parsed_json))
    flags_res = await session.execute(select(FraudFlag).where(FraudFlag.bill_id == bill.id))
    flags = flags_res.scalars().all()
    logger.info(f"Analysis retrieved successfully for bill_id={bill_id} - found {len(flags)} fraud flags")
    return AnalysisResponse(
        bill_id=bill.id,
        parsed=parsed,
        fraud_flags=[FraudFlagOut.from_orm(f) for f in flags],
    )
