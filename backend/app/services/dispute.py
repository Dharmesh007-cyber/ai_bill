import json
from datetime import date
from typing import Iterable

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.bill import Bill, Dispute
from app.services import openrouter
from app.schemas.bill import DisputeIssueIn
from app.utils.logger import get_logger

logger = get_logger(__name__)


def _format_display_date(value) -> str:
    if isinstance(value, date):
        return f"{value.strftime('%B')} {value.day}, {value.year}"
    if isinstance(value, str):
        try:
            parsed = date.fromisoformat(value)
            return f"{parsed.strftime('%B')} {parsed.day}, {parsed.year}"
        except ValueError:
            return value
    return "Not available"


def _extract_dispute_metadata(bill: Bill) -> dict[str, str | float]:
    parsed = {}
    if bill.parsed_json:
        try:
            parsed = json.loads(bill.parsed_json)
        except Exception:
            parsed = {}
    if not isinstance(parsed, dict):
        parsed = {}

    return {
        "letter_date": _format_display_date(date.today()),
        "hospital_name": parsed.get("hospital") or getattr(bill.hospital, "name", None) or "Unknown hospital",
        "doctor_name": parsed.get("doctor") or getattr(bill.doctor, "name", None) or "Unknown doctor",
        "patient_name": parsed.get("patient_name") or getattr(bill.patient, "name", None) or "Patient",
        "diagnosis": parsed.get("diagnosis") or "Not specified",
        "bill_number": parsed.get("bill_number") or "Not available",
        "claim_number": parsed.get("claim_number") or "Not available",
        "bill_date": _format_display_date(parsed.get("date") or bill.date),
        "insurance_id": parsed.get("insurance_id") or getattr(bill.patient, "insurance_id", None) or "Not available",
        "amount": bill.total_amount if bill.total_amount is not None else parsed.get("total_amount") or "Not available",
    }


def _format_issue_lines(selected_issues: Iterable[DisputeIssueIn] | None, bill: Bill) -> list[str]:
    if selected_issues:
        lines = []
        for issue in selected_issues:
            title = (issue.title or "Issue").strip()
            detail = (issue.detail or "").strip()
            lines.append(f"- {title}: {detail}" if detail else f"- {title}")
        return lines

    if bill.fraud_flags:
        return [f"- {flag.rule}: {flag.detail}" for flag in bill.fraud_flags]

    if bill.items:
        return [
            f"- Review line item '{item.description}' billed at {item.total_price or item.unit_price or 0}"
            for item in bill.items[:6]
        ]

    return ["- Review the bill manually because no structured issues were available."]


def build_dispute_context(bill: Bill, selected_issues: Iterable[DisputeIssueIn] | None = None) -> str:
    metadata = _extract_dispute_metadata(bill)
    has_selected_issues = bool(selected_issues)
    issue_lines = _format_issue_lines(selected_issues, bill)
    return "\n".join(
        [
            "Prepare a professional medical billing dispute letter using the following bill context.",
            "Letter formatting requirements:",
            f"- Letter date must appear clearly near the top as: {metadata['letter_date']}",
            f"- Doctor name must appear clearly near the top as: {metadata['doctor_name']}",
            f"- Bill date must appear clearly as: {metadata['bill_date']}",
            "- Include a short subject line.",
            "- Write a polished opening paragraph and a professional closing paragraph.",
            f"Patient: {metadata['patient_name']}",
            f"Hospital: {metadata['hospital_name']}",
            f"Doctor: {metadata['doctor_name']}",
            f"Bill date: {metadata['bill_date']}",
            f"Bill number: {metadata['bill_number']}",
            f"Claim number: {metadata['claim_number']}",
            f"Insurance ID: {metadata['insurance_id']}",
            f"Diagnosis: {metadata['diagnosis']}",
            f"Total amount: {metadata['amount']}",
            (
                "Use only the selected dispute issues listed below. Do not mention any other bill issues or flags."
                if has_selected_issues
                else "Use the strongest available issues listed below."
            ),
            *issue_lines,
            "Write in a formal and professional tone.",
            "Ask for correction, reprocessing, and a revised itemized bill where appropriate.",
        ]
    )


def _build_fallback_dispute_letter(
    bill: Bill, selected_issues: Iterable[DisputeIssueIn] | None = None
) -> str:
    metadata = _extract_dispute_metadata(bill)
    issue_lines = _format_issue_lines(selected_issues, bill)

    return "\n".join(
        [
            metadata["letter_date"],
            "",
            f"Provider: {metadata['hospital_name']}",
            f"Doctor: {metadata['doctor_name']}",
            f"Bill Date: {metadata['bill_date']}",
            "",
            "To Whom It May Concern,",
            "",
            f"Subject: Formal Dispute of Medical Bill {metadata['bill_number']}",
            "",
            (
                f"I am writing to formally dispute specific charges on the medical bill for {metadata['patient_name']} "
                "and to request a prompt and careful review of the disputed items identified below."
            ),
            "",
            (
                f"This dispute relates to the bill dated {metadata['bill_date']} issued by {metadata['hospital_name']}, "
                f"with {metadata['doctor_name']} listed on the record. The billed amount currently reflected is "
                f"{metadata['amount']}."
            ),
            "",
            f"Patient: {metadata['patient_name']}",
            f"Bill number: {metadata['bill_number']}",
            f"Claim number: {metadata['claim_number']}",
            f"Insurance ID: {metadata['insurance_id']}",
            f"Diagnosis: {metadata['diagnosis']}",
            "",
            "The dispute is limited to the following selected issues:",
            *issue_lines,
            "",
            (
                "I respectfully request correction of any inaccurate, unsupported, or improperly billed charges, "
                "reprocessing of the claim where applicable, and issuance of a revised itemized bill."
            ),
            "",
            "Please provide written confirmation of the outcome of your review at your earliest convenience.",
            "",
            "Sincerely,",
            metadata["patient_name"],
        ]
    )


def _coerce_dispute_letter(
    letter: str | None, bill: Bill, selected_issues: Iterable[DisputeIssueIn] | None = None
) -> str:
    if isinstance(letter, str):
        cleaned = letter.strip()
        if cleaned:
            return cleaned

    logger.warning("Dispute generator returned empty output for bill_id=%s; using fallback letter", bill.id)
    return _build_fallback_dispute_letter(bill, selected_issues=selected_issues)


async def generate_dispute_letter(bill: Bill, selected_issues: Iterable[DisputeIssueIn] | None = None) -> str:
    context = build_dispute_context(bill, selected_issues=selected_issues)
    try:
        letter = await openrouter.run_dispute(context)
    except Exception as exc:
        logger.warning("Dispute generation failed for bill_id=%s: %s", bill.id, exc)
        letter = None
    return _coerce_dispute_letter(letter, bill, selected_issues=selected_issues)


async def generate_and_save_dispute(session: AsyncSession, bill: Bill, user_id: int) -> Dispute:
    letter = await generate_dispute_letter(bill)
    dispute = Dispute(bill_id=bill.id, user_id=user_id, letter=letter)
    session.add(dispute)
    await session.commit()
    await session.refresh(dispute)
    return dispute
