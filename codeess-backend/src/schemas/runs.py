from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class RunCreateRequestSchema(BaseModel):
    input_json: dict
    status: str = "pending"

class RunCreateSchema(RunCreateRequestSchema):
    module_id: UUID


class RunReadSchema(RunCreateSchema):
    id: UUID
    output_json: dict | None
    errors: str | None
    created_at: datetime
    finished_at: datetime | None

    class Config:
        from_attributes = True
