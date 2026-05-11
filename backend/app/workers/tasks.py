import asyncio
import base64
import mimetypes
from pathlib import Path

from celery import shared_task
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.models.bill import Bill
from app.services import billing, fraud as fraud_rules, openrouter
from app.utils.logger import get_logger

logger = get_logger(__name__)


def _file_to_data_url(path: str) -> str:
    mime, _ = mimetypes.guess_type(path)
    mime = mime or "application/octet-stream"
    data = Path(path).read_bytes()
    b64 = base64.b64encode(data).decode()
    return f"data:{mime};base64,{b64}"


async def _process_bill_async(bill_id: int):
    logger.info(f"Starting bill processing - bill_id={bill_id}")
    async with AsyncSessionLocal() as session:  # type: AsyncSession
        bill = await session.get(Bill, bill_id)
        if not bill:
            logger.error(f"Bill not found for processing - bill_id={bill_id}")
            return

        logger.debug(f"Running OCR for bill_id={bill_id}")
        file_data_url = _file_to_data_url(bill.storage_path)
        ocr_text = await openrouter.run_ocr(file_data_url)
        bill.raw_text = ocr_text
        await session.commit()

        logger.debug(f"Parsing bill text for bill_id={bill_id}")
        parsed = await billing.parse_bill_text(ocr_text)

        logger.debug(f"Running fraud detection rules for bill_id={bill_id}")
        heuristic_flags = fraud_rules.run_rules(parsed.items)
        llm_flags = await billing.detect_fraud(ocr_text)
        merged_flags = heuristic_flags + llm_flags

        logger.info(f"Bill processing completed - bill_id={bill_id}, fraud_flags={len(merged_flags)}")
        await billing.attach_parsed_data(session, bill, parsed, merged_flags)


@shared_task(name="process_bill_task")
def process_bill_task(bill_id: int):
    asyncio.run(_process_bill_async(bill_id))
