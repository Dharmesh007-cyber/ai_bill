from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.bill import Bill, Dispute
from app.models.patient import PatientProfile
from app.schemas.bill import DisputeOut, DisputeRequest
from app.services.dispute import generate_and_save_dispute, generate_dispute_letter
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/dispute", tags=["dispute"])


@router.post("/{bill_id}", response_model=DisputeOut)
async def create_dispute(
    bill_id: int,
    payload: DisputeRequest | None = Body(default=None),
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Dispute creation request for bill_id={bill_id} by user={user.email}")
    bill_res = await session.execute(
        select(Bill)
        .where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
        .options(
            selectinload(Bill.dispute),
            selectinload(Bill.fraud_flags),
            selectinload(Bill.items),
            selectinload(Bill.patient),
            selectinload(Bill.hospital),
            selectinload(Bill.doctor),
        )
    )
    bill = bill_res.scalars().first()
    if not bill:
        logger.warning(f"Bill not found for dispute - bill_id={bill_id} for user={user.email}")
        raise HTTPException(status_code=404, detail="Bill not found")
    selected_issues = payload.selected_issues if payload else []
    if selected_issues:
        logger.info(
            f"Generating custom dispute letter for bill_id={bill_id} with {len(selected_issues)} selected issue(s)"
        )
        letter = await generate_dispute_letter(bill, selected_issues=selected_issues)
        return DisputeOut(letter=letter)
    if bill.dispute:
        logger.info(f"Dispute already exists for bill_id={bill_id}")
        if not (bill.dispute.letter or "").strip():
            logger.warning(f"Stored dispute letter missing for bill_id={bill_id}; regenerating")
            bill.dispute.letter = await generate_dispute_letter(bill)
            await session.commit()
            await session.refresh(bill.dispute)
        return DisputeOut.from_orm(bill.dispute)
    dispute = await generate_and_save_dispute(session, bill, user.id)
    logger.info(f"Dispute created successfully for bill_id={bill_id}")
    return DisputeOut.from_orm(dispute)


@router.get("/{bill_id}", response_model=DisputeOut)
async def get_dispute(
    bill_id: int,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Dispute retrieval request for bill_id={bill_id} by user={user.email}")
    res = await session.execute(
        select(Dispute)
        .join(Bill)
        .where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
    )
    dispute = res.scalars().first()
    if not dispute:
        logger.warning(f"Dispute not found - bill_id={bill_id} for user={user.email}")
        raise HTTPException(status_code=404, detail="Dispute not found")
    logger.info(f"Dispute retrieved successfully for bill_id={bill_id}")
    return DisputeOut.from_orm(dispute)
