from uuid import UUID

from pydantic import BaseModel


class RunCreateSchema(BaseModel):
    module_id: UUID
    input_json: dict
    status: str = "pending"


class RunReadSchema(RunCreateSchema):
    id: UUID
    output_json: dict | None
    errors: str | None
    created_at: str
    finished_at: str | None

    class Config:
        from_attributes = True
