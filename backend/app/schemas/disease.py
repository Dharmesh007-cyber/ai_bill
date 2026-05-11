from pydantic import BaseModel


class DiseaseMapRequest(BaseModel):
    name: str
