from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.common import BillItemIn, BillParsed


class BillUploadResponse(BaseModel):
    bill_id: int
    status: str = "processing"


class BillItemOut(BillItemIn):
    id: int

    class Config:
        orm_mode = True


class BillOut(BaseModel):
    id: int
    patient_profile_id: Optional[int] = None
    patient_profile_name: Optional[str] = None
    date: Optional[date]
    total_amount: Optional[float]
    hospital_name: Optional[str]
    doctor_name: Optional[str]
    created_at: datetime
    items: List[BillItemOut] = []

    class Config:
        orm_mode = True


class FraudFlagOut(BaseModel):
    rule: str
    detail: str

    class Config:
        orm_mode = True


class DisputeOut(BaseModel):
    letter: str

    class Config:
        orm_mode = True


class DisputeIssueIn(BaseModel):
    title: str
    detail: Optional[str] = None


class DisputeRequest(BaseModel):
    selected_issues: List[DisputeIssueIn] = []


class AnalysisResponse(BaseModel):
    bill_id: int
    parsed: BillParsed
    fraud_flags: List[FraudFlagOut] = []
