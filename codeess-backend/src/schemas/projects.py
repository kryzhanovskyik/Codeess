from pydantic import BaseModel, ConfigDict

from uuid import UUID


class ProjectCreateRequestSchema(BaseModel):
    title: str
    description: str | None

class ProjectCreateSchema(BaseModel):
    title: str
    description: str | None
    user_id: UUID
    

class ProjectReadSchema(ProjectCreateSchema):
    id: UUID

    model_config = ConfigDict(from_attributes=True)


class ProjectPatchSchema(BaseModel):
    title: str | None = None
    description: str | None = None
