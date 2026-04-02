from pydantic import BaseModel
from uuid import UUID
from datetime import datetime


class ProjectPostSchema(BaseModel):
    name: str

class ProjectSchema(ProjectPostSchema):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

class ProjectDeleteSchema(BaseModel):
    id: UUID
    name: str
    deleted_at: datetime