"""Lightweight local OCR/text extractor fallback when OpenRouter vision call fails."""
from pathlib import Path
from typing import Optional

import pdfplumber


def extract_text(path: str) -> Optional[str]:
    p = Path(path)
    if p.suffix.lower() == ".pdf":
        try:
            text_parts = []
            with pdfplumber.open(p) as pdf:
                for page in pdf.pages:
                    text_parts.append(page.extract_text() or "")
            return "\n".join(text_parts).strip()
        except Exception:
            return None
    # Could add image OCR with pytesseract if desired; for now, return None for non-PDF
    return None
