from sqlalchemy import Column, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=True)
    visit_id = Column(Integer, ForeignKey("visits.id"), nullable=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    date = Column(Date, nullable=True)
    total_amount = Column(Float, nullable=True)
    raw_text = Column(Text, nullable=True)
    parsed_json = Column(Text, nullable=True)
    storage_path = Column(String(512), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="bills")
    patient = relationship("PatientProfile", back_populates="bills")
    visit = relationship("Visit", back_populates="bill")
    hospital = relationship("Hospital", back_populates="bills")
    doctor = relationship("Doctor", back_populates="bills")

    items = relationship("BillItem", back_populates="bill", cascade="all, delete-orphan")
    fraud_flags = relationship("FraudFlag", back_populates="bill", cascade="all, delete-orphan")
    dispute = relationship("Dispute", back_populates="bill", uselist=False, cascade="all, delete-orphan")


class BillItem(Base):
    __tablename__ = "bill_items"

    id = Column(Integer, primary_key=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False, index=True)
    description = Column(String(255), nullable=False)
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    total_price = Column(Float, default=0.0)

    bill = relationship("Bill", back_populates="items")


class FraudFlag(Base):
    __tablename__ = "fraud_flags"

    id = Column(Integer, primary_key=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False, index=True)
    rule = Column(String(255), nullable=False)
    detail = Column(Text, nullable=False)

    bill = relationship("Bill", back_populates="fraud_flags")


class Dispute(Base):
    __tablename__ = "disputes"

    id = Column(Integer, primary_key=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False, unique=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    letter = Column(Text, nullable=False)

    bill = relationship("Bill", back_populates="dispute")
    user = relationship("User", back_populates="disputes")
