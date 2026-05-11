from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.bill import Bill, BillItem
from app.models.medical import Doctor
from app.models.patient import Disease, PatientDisease, PatientProfile
from app.utils.logger import get_logger

logger = get_logger(__name__)


async def disease_bills_breakdown_for_user(
    session: AsyncSession, user_id: int, profile_id: int
) -> list[dict]:
    """Each disease the user mapped (via patient profile) with every linked bill and its amount."""
    stmt = (
        select(Disease.name, Bill.id, Bill.date, Bill.total_amount)
        .join(PatientDisease, PatientDisease.disease_id == Disease.id)
        .join(PatientProfile, PatientProfile.id == PatientDisease.patient_id)
        .join(Bill, Bill.patient_id == PatientProfile.id)
        .where(PatientProfile.user_id == user_id, PatientProfile.id == profile_id, Bill.user_id == user_id)
        .order_by(Disease.name, Bill.id)
    )
    result = await session.execute(stmt)
    by_disease: dict[str, list[dict]] = defaultdict(list)
    for disease_name, bill_id, bill_date, total_amt in result.all():
        by_disease[disease_name].append(
            {
                "bill_id": bill_id,
                "total_amount": float(total_amt or 0),
                "date": bill_date,
            }
        )
    out: list[dict] = []
    for disease_name in sorted(by_disease.keys()):
        bills = by_disease[disease_name]
        total = sum(b["total_amount"] for b in bills)
        n = len(bills)
        out.append(
            {
                "disease": disease_name,
                "bills": bills,
                "bill_count": n,
                "total_amount": total,
                "average_amount": (total / n) if n else 0.0,
            }
        )
    return out


async def cost_per_doctor(session: AsyncSession, user_id: int, profile_id: int):
    stmt = (
        select(Doctor.name, func.avg(Bill.total_amount))
        .join(Bill, Bill.doctor_id == Doctor.id)
        .where(Bill.user_id == user_id, Bill.patient_id == profile_id)
        .group_by(Doctor.name)
    )
    result = await session.execute(stmt)
    return [{"doctor": name, "avg_cost": avg or 0} for name, avg in result.all()]


async def user_disease_costs(session: AsyncSession, user_id: int, profile_id: int):
    # Costs per disease for a specific user (via patient profile)
    stmt = (
        select(Disease.name, func.sum(Bill.total_amount))
        .join(PatientDisease, PatientDisease.disease_id == Disease.id)
        .join(PatientProfile, PatientProfile.id == PatientDisease.patient_id)
        .join(Bill, Bill.patient_id == PatientProfile.id)
        .where(PatientProfile.user_id == user_id, PatientProfile.id == profile_id, Bill.user_id == user_id)
        .group_by(Disease.name)
    )
    res = await session.execute(stmt)
    disease_costs = [{"disease": name, "avg_cost": float(total or 0)} for name, total in res.all()]
    total_spend = sum(item["avg_cost"] for item in disease_costs)

    # Example medicine savings placeholder: cheapest item per disease from BillItems
    med_stmt = (
        select(Disease.name, BillItem.description, func.min(BillItem.unit_price))
        .join(PatientDisease, PatientDisease.disease_id == Disease.id)
        .join(PatientProfile, PatientProfile.id == PatientDisease.patient_id)
        .join(Bill, Bill.patient_id == PatientProfile.id)
        .join(BillItem, BillItem.bill_id == Bill.id)
        .where(PatientProfile.user_id == user_id, PatientProfile.id == profile_id, Bill.user_id == user_id)
        .group_by(Disease.name, BillItem.description)
    )
    med_res = await session.execute(med_stmt)
    medicines = [
        {"disease": d, "medicine": desc, "unit_price": float(price or 0)}
        for d, desc, price in med_res.all()
    ]

    return disease_costs, total_spend, medicines


def build_insights_prompt(user_email: str, disease_costs, total_spend: float, medicines):
    return (
        "You are a healthcare cost analyst. Provide concise insights.\n"
        f"Total spend: {total_spend}\n"
        f"Disease costs: {disease_costs}\n"
        f"Medicines (per disease with min unit price observed): {medicines}\n"
        "Return bullet insights: top 3 costly diseases, cost distribution, and cheapest medicine options if any."
    )
