"""Import all models for metadata generation."""
# flake8: noqa
from app.db.session import Base
from app.models.user import User
from app.models.patient import PatientProfile, Disease, PatientDisease
from app.models.medical import Doctor, Hospital, Visit
from app.models.bill import Bill, BillItem, FraudFlag, Dispute
