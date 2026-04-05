from pydantic import BaseModel, ConfigDict

from uuid import UUID


class ProjectReadSchema(BaseModel):
    id: UUID
    title: str
    description: str | None

    model_config = ConfigDict(from_attributes=True)
