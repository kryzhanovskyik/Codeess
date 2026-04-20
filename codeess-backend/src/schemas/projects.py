from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from uuid import UUID

from src.schemas.modules import ModuleReadSchema


class ProjectCreateRequestSchema(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)

class ProjectCreateSchema(ProjectCreateRequestSchema):
    user_id: UUID
    

class ProjectReadSchema(ProjectCreateSchema):
    id: UUID
    modules: list["ModuleReadSchema"] = []
    updated_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectPatchSchema(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
