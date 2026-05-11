from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field


class DiseaseCost(BaseModel):
    disease: str
    avg_cost: float


class DiseaseBillRow(BaseModel):
    """One bill linked to a disease (via patient profile mapping)."""

    bill_id: int
    total_amount: float = Field(0.0)
    date: Optional[date] = None


class DiseaseBreakdown(BaseModel):
    """All bills for a disease with per-bill amounts and rollups."""

    disease: str
    bills: List[DiseaseBillRow] = []
    bill_count: int = 0
    total_amount: float = 0.0
    average_amount: float = 0.0


class DoctorCost(BaseModel):
    doctor: str
    avg_cost: float


class DiseaseAnalyticsResponse(BaseModel):
    results: List[DiseaseBreakdown]


class DoctorAnalyticsResponse(BaseModel):
    results: List[DoctorCost]


class InsightsResponse(BaseModel):
    summary: str
    top_diseases: List[DiseaseCost]
    total_spend: float
