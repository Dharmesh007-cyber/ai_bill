from sqlalchemy import Column, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.db.session import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    specialty = Column(String(255), nullable=True)

    visits = relationship("Visit", back_populates="doctor")
    bills = relationship("Bill", back_populates="doctor")


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    address = Column(String(255), nullable=True)

    visits = relationship("Visit", back_populates="hospital")
    bills = relationship("Bill", back_populates="hospital")


class Visit(Base):
    __tablename__ = "visits"

    id = Column(Integer, primary_key=True)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id"), nullable=True)
    disease_id = Column(Integer, ForeignKey("diseases.id"), nullable=True)

    patient = relationship("PatientProfile", back_populates="visits")
    doctor = relationship("Doctor", back_populates="visits")
    hospital = relationship("Hospital", back_populates="visits")
    disease = relationship("Disease", back_populates="visits")
    bill = relationship("Bill", back_populates="visit", uselist=False)
