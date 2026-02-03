from pydantic import BaseModel
from uuid import UUID
from typing import Any
from datetime import datetime


class ModulePostSchema(BaseModel):
    name: str
    ast_json: dict[str, Any]

class ModuleSchema(ModulePostSchema):
    id: UUID
    project_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True