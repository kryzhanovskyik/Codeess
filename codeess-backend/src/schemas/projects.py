from datetime import datetime

from pydantic import BaseModel, ConfigDict

from uuid import UUID

from src.schemas.modules import ModuleReadSchema


class ProjectCreateRequestSchema(BaseModel):
    title: str
    description: str | None

class ProjectCreateSchema(ProjectCreateRequestSchema):
    user_id: UUID
    

class ProjectReadSchema(ProjectCreateSchema):
    id: UUID
    modules: list["ModuleReadSchema"] = []
    updated_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectPatchSchema(BaseModel):
    title: str | None = None
    description: str | None = None
