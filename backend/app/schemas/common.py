from datetime import date, datetime
from typing import List, Optional

from dateutil import parser as dateparser
from pydantic import BaseModel, validator


class BillItemIn(BaseModel):
    description: str = "Unknown item"
    quantity: Optional[int] = 1
    unit_price: Optional[float] = 0.0
    total_price: Optional[float] = 0.0

    @validator("quantity", pre=True, always=True)
    def default_quantity(cls, v):
        return v if v not in (None, "") else 1

    @validator("unit_price", "total_price", pre=True, always=True)
    def default_prices(cls, v):
        return v if v not in (None, "") else 0.0


class BillParsed(BaseModel):
    items: List[BillItemIn] = []
    total_amount: Optional[float] = None
    hospital: Optional[str] = None
    doctor: Optional[str] = None
    date: Optional[date] = None
    
    # Additional extracted fields
    patient_id: Optional[str] = None
    bill_number: Optional[str] = None
    admission_date: Optional[date] = None
    discharge_date: Optional[date] = None
    patient_name: Optional[str] = None
    patient_age: Optional[int] = None
    patient_gender: Optional[str] = None
    contact_number: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    insurance_id: Optional[str] = None
    claim_number: Optional[str] = None
    diagnosis: Optional[str] = None
    department: Optional[str] = None
    room_type: Optional[str] = None
    payment_mode: Optional[str] = None
    remarks: Optional[str] = None

    @validator("hospital", "doctor", "patient_name", "patient_gender", "contact_number", "email", "address", "insurance_id", "claim_number", "diagnosis", "department", "room_type", "payment_mode", "remarks", pre=True, always=True)
    def to_optional_str(cls, v):
        if v in (None, "", {}):
            return None
        return str(v)

    @validator("date", "admission_date", "discharge_date", pre=True, always=True)
    def parse_optional_date(cls, v):
        if v in (None, "", {}):
            return None
        try:
            return dateparser.parse(v).date()
        except Exception:
            return None
