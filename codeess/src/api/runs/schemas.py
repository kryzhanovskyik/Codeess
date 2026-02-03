from pydantic import BaseModel
from uuid import UUID
from typing import Any
from datetime import datetime


class RunResultSchema(BaseModel):
    output: list[str]
    variables: dict[str, Any]

class RunSchema(BaseModel):
    id: UUID
    module_id: UUID
    status: str
    output_json: RunResultSchema | None
    created_at: datetime

    class Config:
        from_attributes = True