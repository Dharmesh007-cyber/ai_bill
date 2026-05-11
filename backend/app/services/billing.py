import json
from datetime import datetime
from typing import List, Optional

from dateutil import parser as dateparser
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.bill import Bill, BillItem, FraudFlag, Dispute
from app.models.medical import Doctor, Hospital
from app.schemas.common import BillParsed
from app.services import openrouter
from app.utils.logger import get_logger

logger = get_logger(__name__)


async def upsert_doctor(session: AsyncSession, name: Optional[str]) -> Optional[int]:
    if not name:
        return None
    res = await session.execute(select(Doctor).where(Doctor.name == name))
    doc = res.scalars().first()
    if not doc:
        doc = Doctor(name=name)
        session.add(doc)
        await session.flush()
    return doc.id


async def upsert_hospital(session: AsyncSession, name: Optional[str]) -> Optional[int]:
    if not name:
        return None
    res = await session.execute(select(Hospital).where(Hospital.name == name))
    hosp = res.scalars().first()
    if not hosp:
        hosp = Hospital(name=name)
        session.add(hosp)
        await session.flush()
    return hosp.id


def _safe_date(value) -> Optional[datetime.date]:
    if not value:
        return None
    try:
        return dateparser.parse(value).date()
    except Exception:
        return None


def _clean_items(items_raw) -> List[dict]:
    cleaned = []
    if not isinstance(items_raw, list):
        return cleaned
    for itm in items_raw:
        if not isinstance(itm, dict):
            continue
        desc = itm.get("description") or "Unknown item"
        qty = itm.get("quantity") if itm.get("quantity") not in (None, "") else 1
        unit = itm.get("unit_price") if itm.get("unit_price") not in (None, "") else 0.0
        total = itm.get("total_price") if itm.get("total_price") not in (None, "") else None
        if total is None:
            try:
                total = float(qty) * float(unit)
            except Exception:
                total = 0.0
        cleaned.append(
            {
                "description": desc,
                "quantity": qty,
                "unit_price": unit,
                "total_price": total,
            }
        )
    return cleaned


async def parse_bill_text(text: str) -> BillParsed:
    data = None
    for attempt in range(2):
        try:
            parsed_json = await openrouter.run_bill_parse(text)
            data = json.loads(parsed_json)
            break
        except json.JSONDecodeError as exc:
            logger.warning(f"LLM JSON decode failed attempt {attempt+1}/2: {exc}")
            data = None
        except Exception as exc:
            logger.error(f"LLM parse failed attempt {attempt+1}/2: {exc}")
            data = None
    if data is None:
        logger.error("LLM parse failed after retries; using minimal payload.")
        data = {"items": [], "total_amount": None, "hospital": None, "doctor": None, "date": None}
    cleaned_items = _clean_items(data.get("items", []))
    total_amount = data.get("total_amount")
    if total_amount in (None, ""):
        try:
            total_amount = sum(float(i["total_price"]) for i in cleaned_items)
        except Exception:
            total_amount = None
    
    # Build cleaned data with all possible fields
    cleaned = {
        "items": cleaned_items,
        "total_amount": total_amount,
        "hospital": data.get("hospital"),
        "doctor": data.get("doctor"),
        "date": _safe_date(data.get("date")),
    }
    
    # Add all additional fields if present
    additional_fields = [
        "patient_id", "bill_number", "admission_date", "discharge_date",
        "patient_name", "patient_age", "patient_gender",
        "contact_number", "email", "address",
        "insurance_id", "claim_number",
        "diagnosis", "department", "room_type", "payment_mode", "remarks"
    ]
    for field in additional_fields:
        value = data.get(field)
        if field.endswith("_date") and value:
            cleaned[field] = _safe_date(value)
        else:
            cleaned[field] = value
    
    return BillParsed(**cleaned)


async def detect_fraud(text: str) -> List[dict]:
    fraud_json = await openrouter.run_fraud(text)
    data = json.loads(fraud_json)
    return data.get("flags", [])


async def generate_dispute(context: str) -> str:
    return await openrouter.run_dispute(context)


async def attach_parsed_data(
    session: AsyncSession, bill: Bill, parsed: BillParsed, fraud_flags: List[dict]
) -> None:
    bill.parsed_json = parsed.json()
    # Only set fields when present to avoid overwriting with nulls
    if parsed.total_amount is not None:
        bill.total_amount = parsed.total_amount
    if parsed.date is not None:
        bill.date = parsed.date

    doctor_id = await upsert_doctor(session, parsed.doctor)
    hospital_id = await upsert_hospital(session, parsed.hospital)
    if doctor_id:
        bill.doctor_id = doctor_id
    if hospital_id:
        bill.hospital_id = hospital_id

    # Save additional patient and bill information to parsed_json
    # These fields are stored in the JSON but not as separate columns
    extra_data = {}
    if parsed.patient_id:
        extra_data["patient_id"] = parsed.patient_id
    if parsed.bill_number:
        extra_data["bill_number"] = parsed.bill_number
    if parsed.admission_date:
        extra_data["admission_date"] = str(parsed.admission_date)
    if parsed.discharge_date:
        extra_data["discharge_date"] = str(parsed.discharge_date)
    if parsed.patient_name:
        extra_data["patient_name"] = parsed.patient_name
    if parsed.patient_age:
        extra_data["patient_age"] = parsed.patient_age
    if parsed.patient_gender:
        extra_data["patient_gender"] = parsed.patient_gender
    if parsed.contact_number:
        extra_data["contact_number"] = parsed.contact_number
    if parsed.email:
        extra_data["email"] = parsed.email
    if parsed.address:
        extra_data["address"] = parsed.address
    if parsed.insurance_id:
        extra_data["insurance_id"] = parsed.insurance_id
    if parsed.claim_number:
        extra_data["claim_number"] = parsed.claim_number
    if parsed.diagnosis:
        extra_data["diagnosis"] = parsed.diagnosis
    if parsed.department:
        extra_data["department"] = parsed.department
    if parsed.room_type:
        extra_data["room_type"] = parsed.room_type
    if parsed.payment_mode:
        extra_data["payment_mode"] = parsed.payment_mode
    if parsed.remarks:
        extra_data["remarks"] = parsed.remarks
    
    # Merge extra data into parsed_json for complete storage
    if extra_data and hasattr(bill, 'parsed_json') and bill.parsed_json:
        import json as json_lib
        try:
            parsed_data = json_lib.loads(bill.parsed_json)
            parsed_data.update(extra_data)
            bill.parsed_json = json_lib.dumps(parsed_data)
        except Exception:
            pass  # Keep original parsed_json if merge fails

    # items
    for item in parsed.items:
        session.add(
            BillItem(
                bill_id=bill.id,
                description=item.description,
                quantity=item.quantity,
                unit_price=item.unit_price,
                total_price=item.total_price,
            )
        )

    for flag in fraud_flags:
        session.add(FraudFlag(bill_id=bill.id, rule=flag.get("rule", ""), detail=flag.get("detail", "")))

    await session.commit()
    await session.refresh(bill)
