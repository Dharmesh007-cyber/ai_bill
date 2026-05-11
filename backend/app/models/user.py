from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    active_profile_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    profiles = relationship("PatientProfile", back_populates="user", foreign_keys="PatientProfile.user_id")
    active_profile = relationship("PatientProfile", foreign_keys=[active_profile_id], post_update=True)
    bills = relationship("Bill", back_populates="user")
    disputes = relationship("Dispute", back_populates="user")
