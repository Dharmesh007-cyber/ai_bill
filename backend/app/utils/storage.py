import os
import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings


def ensure_upload_dir() -> Path:
    path = Path(settings.upload_dir)
    path.mkdir(parents=True, exist_ok=True)
    return path


async def save_upload(file: UploadFile) -> str:
    """Save upload to disk and return absolute path."""
    ensure_upload_dir()
    filename = f"{uuid.uuid4()}_{file.filename}"
    dest = Path(settings.upload_dir) / filename
    contents = await file.read()
    dest.write_bytes(contents)
    return str(dest)
