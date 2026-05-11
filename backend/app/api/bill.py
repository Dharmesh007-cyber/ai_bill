import asyncio
import base64
import mimetypes
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, BackgroundTasks
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from httpx import HTTPStatusError, RequestError

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.bill import Bill
from app.schemas.bill import BillOut, FraudFlagOut, AnalysisResponse
from app.schemas.disease import DiseaseMapRequest
from app.utils.storage import save_upload
from app.utils.logger import get_logger
from app.workers.tasks import process_bill_task, _process_bill_async
from app.services import billing, openrouter, fraud as fraud_rules
from app.schemas.common import BillParsed
from app.utils.ocr_fallback import extract_text as fallback_ocr
from app.models.patient import PatientProfile, Disease, PatientDisease
from app.models.medical import Visit

logger = get_logger(__name__)

router = APIRouter(prefix="/bill", tags=["bill"])


def _file_to_data_url(path: str) -> str:
    mime, _ = mimetypes.guess_type(path)
    mime = mime or "application/octet-stream"
    data = Path(path).read_bytes()
    b64 = base64.b64encode(data).decode()
    return f"data:{mime};base64,{b64}"


@router.post("/upload", response_model=AnalysisResponse)
async def upload_bill(
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
    background_tasks: BackgroundTasks = None,
):
    logger.info(
        f"Bill upload request by user={user.email} profile_id={profile.id} - file={file.filename}"
    )
    path = await save_upload(file)
    bill = Bill(user_id=user.id, patient_id=profile.id, storage_path=path)
    session.add(bill)
    await session.commit()
    await session.refresh(bill)
    # Inline processing: OCR -> parse -> fraud -> persist -> return JSON
    data_url = _file_to_data_url(bill.storage_path)
    # Prefer fast local PDF text extraction; use OpenRouter only when needed
    ocr_text = fallback_ocr(bill.storage_path)
    if not ocr_text:
        try:
            ocr_text = await openrouter.run_ocr(data_url)
        except HTTPStatusError as e:
            logger.error(f"OCR HTTP error bill_id={bill.id}: {e.response.text}")
            raise HTTPException(status_code=502, detail=f"OCR service failed: {e.response.text}")
        except RequestError as e:
            logger.error(f"OCR request error bill_id={bill.id}: {e}")
            raise HTTPException(status_code=502, detail="OCR service unreachable")
        except Exception as e:
            logger.error(f"OCR failed bill_id={bill.id}: {e}")
            raise HTTPException(status_code=502, detail="OCR service failed")
    bill.raw_text = ocr_text

    try:
        parsed: BillParsed = await billing.parse_bill_text(ocr_text)
    except Exception as e:
        logger.error(f"Parse failed bill_id={bill.id}: {e}")
        raise HTTPException(status_code=502, detail="Parsing service failed")

    heuristic_flags = fraud_rules.run_rules(parsed.items)
    try:
        llm_flags = await billing.detect_fraud(ocr_text)
    except Exception as e:
        logger.error(f"Fraud LLM failed bill_id={bill.id}: {e}")
        llm_flags = []
    merged_flags = heuristic_flags + llm_flags

    await billing.attach_parsed_data(session, bill, parsed, merged_flags)

    fraud_out = [
        FraudFlagOut(rule=f.get("rule", "unknown"), detail=f.get("detail", "")) for f in merged_flags
    ]
    logger.info(f"Bill processed inline - bill_id={bill.id}")
    return AnalysisResponse(bill_id=bill.id, parsed=parsed, fraud_flags=fraud_out)


@router.get("/list", response_model=list[BillOut])
async def list_bills(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    """Get all bills for the current user (declared before /{bill_id} so /list is not parsed as an id)."""
    logger.info(f"Bill list request by user={user.email} profile_id={profile.id}")
    result = await session.execute(
        select(Bill)
        .where(Bill.user_id == user.id, Bill.patient_id == profile.id)
        .order_by(Bill.created_at.desc())
        .options(
            selectinload(Bill.items),
            selectinload(Bill.doctor),
            selectinload(Bill.hospital),
            selectinload(Bill.patient),
        )
    )
    bills = result.scalars().all()
    logger.info(f"Retrieved {len(bills)} bills for user={user.email}")

    bill_list = []
    for bill in bills:
        doc_name = bill.doctor.name if bill.doctor else None
        hosp_name = bill.hospital.name if bill.hospital else None
        bill_list.append(
            BillOut(
                id=bill.id,
                patient_profile_id=bill.patient_id,
                patient_profile_name=bill.patient.name if bill.patient else None,
                date=bill.date,
                total_amount=bill.total_amount,
                hospital_name=hosp_name,
                doctor_name=doc_name,
                created_at=bill.created_at,
                items=[i for i in bill.items],
            )
        )
    return bill_list


@router.get("/{bill_id}", response_model=BillOut)
async def get_bill(
    bill_id: int,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Bill retrieval request for bill_id={bill_id} by user={user.email} profile_id={profile.id}")
    result = await session.execute(
        select(Bill)
        .where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
        .options(
            selectinload(Bill.items),
            selectinload(Bill.doctor),
            selectinload(Bill.hospital),
            selectinload(Bill.patient),
        )
    )
    bill = result.scalars().first()
    if not bill:
        logger.warning(f"Bill not found - bill_id={bill_id} for user={user.email}")
        raise HTTPException(status_code=404, detail="Bill not found")
    logger.info(f"Bill retrieved successfully - bill_id={bill_id}")
    doc_name = bill.doctor.name if bill.doctor else None
    hosp_name = bill.hospital.name if bill.hospital else None
    return BillOut(
        id=bill.id,
        patient_profile_id=bill.patient_id,
        patient_profile_name=bill.patient.name if bill.patient else None,
        date=bill.date,
        total_amount=bill.total_amount,
        hospital_name=hosp_name,
        doctor_name=doc_name,
        created_at=bill.created_at,
        items=[i for i in bill.items],
    )


@router.post("/{bill_id}/disease")
async def map_disease_to_bill(
    bill_id: int,
    payload: DiseaseMapRequest,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    bill_result = await session.execute(
        select(Bill).where(Bill.id == bill_id, Bill.user_id == user.id, Bill.patient_id == profile.id)
    )
    bill = bill_result.scalars().first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    # Upsert disease
    dres = await session.execute(select(Disease).where(Disease.name == payload.name))
    disease = dres.scalars().first()
    if not disease:
        disease = Disease(name=payload.name)
        session.add(disease)
        await session.flush()

    # Link patient-disease
    pdres = await session.execute(
        select(PatientDisease).where(
            PatientDisease.patient_id == profile.id, PatientDisease.disease_id == disease.id
        )
    )
    pd = pdres.scalars().first()
    if not pd:
        pd = PatientDisease(patient_id=profile.id, disease_id=disease.id)
        session.add(pd)

    # Create visit and link bill
    visit = Visit(patient_id=profile.id, disease_id=disease.id)
    session.add(visit)
    await session.flush()
    bill.patient_id = profile.id
    bill.visit_id = visit.id
    await session.commit()
    return {"status": "mapped", "bill_id": bill.id, "disease": disease.name}
