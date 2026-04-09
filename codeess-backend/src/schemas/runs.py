from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RunCreateRequestSchema(BaseModel):
    input_json: dict

class RunCreateSchema(RunCreateRequestSchema):
    module_id: UUID
    status: str = "pending"


class RunReadSchema(RunCreateSchema):
    id: UUID
    output_json: dict | None
    errors: str | None
    created_at: datetime
    finished_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
