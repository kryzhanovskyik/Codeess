from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ModuleCreateRequestSchema(BaseModel):
    name: str
    ast_json: dict | None = None

class ModuleCreateSchema(ModuleCreateRequestSchema):
    project_id: UUID


class ModuleReadSchema(ModuleCreateSchema):
    id: UUID
    updated_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ModulePatchSchema(BaseModel):
    name: str | None = None
    ast_json: dict | None = None
