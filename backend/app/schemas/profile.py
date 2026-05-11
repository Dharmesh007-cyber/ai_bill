from typing import Optional

from pydantic import BaseModel, Field


class ProfileCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    relation: str = Field(..., min_length=1, max_length=100)
    insurance_id: Optional[str] = Field(default=None, max_length=255)


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    relation: Optional[str] = Field(default=None, min_length=1, max_length=100)
    insurance_id: Optional[str] = Field(default=None, max_length=255)


class ProfileOut(BaseModel):
    id: int
    name: Optional[str] = None
    relation: Optional[str] = None
    insurance_id: Optional[str] = None
    is_active: bool = False

    class Config:
        orm_mode = True
