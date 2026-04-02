from pydantic import BaseModel
from uuid import UUID
from typing import Any
from datetime import datetime


class RunPostSchema(BaseModel):
    id: UUID
    status: str

class RunSchema(BaseModel):
    id: UUID
    status: str
    output_json: dict[str, Any] | None
    errors: str | None
    created_at: datetime
    finished_at: datetime | None

    class Config:
        from_attributes = True