from sqlalchemy import Column, ForeignKey, Integer, String, Table
from sqlalchemy.orm import relationship

from app.db.session import Base


class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(255), nullable=True)
    relation = Column(String(100), nullable=True)
    insurance_id = Column(String(255), nullable=True)

    user = relationship("User", back_populates="profiles", foreign_keys=[user_id])
    diseases = relationship("PatientDisease", back_populates="patient")
    visits = relationship("Visit", back_populates="patient")
    bills = relationship("Bill", back_populates="patient")


class Disease(Base):
    __tablename__ = "diseases"

    id = Column(Integer, primary_key=True)
    name = Column(String(255), unique=True, nullable=False)

    patients = relationship("PatientDisease", back_populates="disease")
    visits = relationship("Visit", back_populates="disease")


class PatientDisease(Base):
    __tablename__ = "patient_diseases"

    id = Column(Integer, primary_key=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    disease_id = Column(Integer, ForeignKey("diseases.id"), nullable=False)

    patient = relationship("PatientProfile", back_populates="diseases")
    disease = relationship("Disease", back_populates="patients")
