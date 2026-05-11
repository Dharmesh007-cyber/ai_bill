from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_profile, get_current_user
from app.db.session import get_session
from app.models.patient import PatientProfile
from app.schemas.analytics import (
    DiseaseAnalyticsResponse,
    DiseaseBreakdown,
    DoctorAnalyticsResponse,
    InsightsResponse,
)
from app.services import analytics, openrouter
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/disease", response_model=DiseaseAnalyticsResponse)
async def analytics_disease(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Disease analytics request by user={user.email}")
    rows = await analytics.disease_bills_breakdown_for_user(session, user.id, profile.id)
    results = [DiseaseBreakdown(**row) for row in rows]
    logger.info(
        f"Disease analytics retrieved for user={user.email} — {len(results)} diseases, "
        f"{sum(r.bill_count for r in results)} bill rows"
    )
    return DiseaseAnalyticsResponse(results=results)


@router.get("/doctor", response_model=DoctorAnalyticsResponse)
async def analytics_doctor(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Doctor analytics request by user={user.email}")
    data = await analytics.cost_per_doctor(session, user.id, profile.id)
    logger.info(f"Doctor analytics retrieved successfully for user={user.email} - {len(data)} results")
    return DoctorAnalyticsResponse(results=data)


@router.get("/insights", response_model=InsightsResponse)
async def analytics_insights(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_user),
    profile: PatientProfile = Depends(get_current_profile),
):
    logger.info(f"Insights analytics request by user={user.email}")
    disease_costs, total_spend, medicines = await analytics.user_disease_costs(session, user.id, profile.id)
    prompt = analytics.build_insights_prompt(user.email, disease_costs, total_spend, medicines)
    try:
        summary = await openrouter.run_insights(prompt)
    except Exception as exc:
        logger.error(f"Insights generation failed: {exc}")
        raise HTTPException(status_code=502, detail="Insights generation failed")
    return InsightsResponse(summary=summary, top_diseases=disease_costs, total_spend=total_spend)
