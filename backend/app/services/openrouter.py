"""Thin wrapper around OpenRouter (Qwen) for OCR and LLM calls."""
import httpx

from app.core.config import settings
from app.utils.logger import get_logger

BILLING_HTTP_TIMEOUT = 90
logger = get_logger(__name__)
BILL_PARSE_PROMPT = """
You are a strict medical billing parser. Output ONLY valid JSON (no text before/after).
Schema (all keys required):
{
  "items": [
    {"description": "string", "quantity": number, "unit_price": number, "total_price": number}
  ],
  "total_amount": number|null,
  "hospital": "string|null",
  "doctor": "string|null",
  "date": "YYYY-MM-DD|null",
  "department": "string|null",
  "bill_number": "string|null",
  "admission_date": "YYYY-MM-DD|null",
  "discharge_date": "YYYY-MM-DD|null",
  "patient_name": "string|null",
  "patient_id": "string|null",
  "patient_age": number|null,
  "patient_gender": "string|null",
  "contact_number": "string|null",
  "email": "string|null",
  "address": "string|null",
  "insurance_id": "string|null",
  "claim_number": "string|null",
  "payment_mode": "string|null",
  "diagnosis": "string|null",
  "room_type": "string|null",
  "remarks": "string|null"
}
Rules:
- Extract ONLY what is present; never invent values.
- If a field is missing, use null (not empty string).
- Each line item must stay separate; quantity defaults to 1, unit_price defaults to 0.0, total_price defaults to quantity*unit_price when absent.
- Numbers must be plain digits (no currency symbols); strip commas.
- Dates must be YYYY-MM-DD or null.
- Return just JSON, no markdown or prose.
"""

FRAUD_PROMPT = """Identify suspicious or fraudulent line items in this medical bill.
Flag duplicates, unusually high prices, or irrelevant charges. Reply as JSON:
{"flags":[{"rule":"duplicate|high_price|irrelevant","detail":"..."}]}"""

DISPUTE_PROMPT = """Write a professional, formal medical billing dispute letter in plain text.
Requirements:
- Use a respectful business-letter tone.
- Follow a proper letter structure with a visible header and polished body paragraphs.
- Print the current letter date clearly near the top exactly as provided in the context.
- Print the doctor name clearly near the top exactly as provided in the context.
- Print the bill date clearly in the letter.
- Include a concise subject line.
- If the user supplied selected dispute issues, rely ONLY on those selected issues.
- Do not introduce new allegations, disputed items, or legal claims that are not in the provided context.
- Summarize the dispute clearly and professionally.
- Request review, correction, reprocessing where appropriate, and a revised itemized bill.
- Keep the output concise, specific, and ready to export as a PDF letter.
- Return only the letter text, with no markdown and no commentary outside the letter."""

INSIGHTS_PROMPT = """You are a healthcare cost analyst. Given aggregated user spend per disease and cheapest observed medicines, provide concise insights:
- Top 3 costly diseases
- Percent of total spend each represents
- Any cheaper medicine options per disease (if provided)
- One short savings tip
Return a short bullet list in plain text."""


async def _post_json(payload: dict) -> dict:
    headers = {
        "Authorization": f"Bearer {settings.openrouter_api_key}",
        "Content-Type": "application/json",
    }
    last_exc = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(
                base_url=settings.openrouter_base_url,
                timeout=BILLING_HTTP_TIMEOUT,
                limits=httpx.Limits(max_keepalive_connections=5, max_connections=10),
            ) as client:
                resp = await client.post("/chat/completions", json=payload, headers=headers)
                resp.raise_for_status()
                return resp.json()
        except Exception as exc:  # broad catch to retry network/body issues
            last_exc = exc
            logger.warning(f"OpenRouter call failed attempt {attempt+1}/3: {exc}")
    # after retries, raise last exception
    if last_exc:
        raise last_exc
    raise RuntimeError("OpenRouter call failed")

async def _with_fallback(payload: dict, primary: str, fallback: str) -> str:
    """Try primary model; on 404 or failure, try fallback."""
    try:
        payload["model"] = primary
        data = await _post_json(payload)
        return data["choices"][0]["message"]["content"]
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 404 and fallback:
            payload["model"] = fallback
            data = await _post_json(payload)
            return data["choices"][0]["message"]["content"]
        raise
    except Exception:
        if fallback:
            payload["model"] = fallback
            data = await _post_json(payload)
            return data["choices"][0]["message"]["content"]
        raise


async def run_ocr(file_url: str) -> str:
    """Send document/image URL to Qwen-VL via OpenRouter and return extracted text."""
    payload = {
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "Extract all visible text from this medical bill. Return plain text only."},
                    {"type": "image_url", "image_url": {"url": file_url}},
                ],
            }
        ],
    }
    return await _with_fallback(payload, settings.ocr_model, settings.ocr_model_fallback)


async def run_bill_parse(text: str) -> str:
    payload = {
        "messages": [
            {"role": "system", "content": BILL_PARSE_PROMPT},
            {"role": "user", "content": text},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.0,
    }
    return await _with_fallback(payload, settings.llm_model, settings.llm_model_fallback)


async def run_fraud(text: str) -> str:
    payload = {
        "messages": [
            {"role": "system", "content": FRAUD_PROMPT},
            {"role": "user", "content": text},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.0,
    }
    return await _with_fallback(payload, settings.llm_model, settings.llm_model_fallback)


async def run_dispute(context: str) -> str:
    payload = {
        "messages": [
            {"role": "system", "content": DISPUTE_PROMPT},
            {"role": "user", "content": context},
        ],
        "temperature": 0.2,
    }
    return await _with_fallback(payload, settings.llm_model, settings.llm_model_fallback)


async def run_insights(context: str) -> str:
    payload = {
        "messages": [
            {"role": "system", "content": INSIGHTS_PROMPT},
            {"role": "user", "content": context},
        ],
        "temperature": 0.0,
    }
    return await _with_fallback(payload, settings.llm_model, settings.llm_model_fallback)
