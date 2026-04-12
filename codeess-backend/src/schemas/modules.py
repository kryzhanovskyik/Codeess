import re
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

_IDENTIFIER_RE = re.compile(r'^[a-z_][a-z0-9_]*$')


class ModuleCreateRequestSchema(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    ast_json: dict | None = None

    @field_validator("name")
    @classmethod
    def name_must_be_identifier(cls, v: str) -> str:
        v = v.strip()
        if not _IDENTIFIER_RE.match(v):
            raise ValueError(
                "Module name must be a valid Python identifier "
                "(lowercase letters, digits, underscores; cannot start with a digit)"
            )
        return v


class ModuleCreateSchema(ModuleCreateRequestSchema):
    project_id: UUID


class ModuleReadSchema(ModuleCreateSchema):
    id: UUID
    updated_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ModulePatchSchema(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    ast_json: dict | None = None

    @field_validator("name")
    @classmethod
    def name_must_be_identifier(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if not _IDENTIFIER_RE.match(v):
            raise ValueError(
                "Module name must be a valid Python identifier "
                "(lowercase letters, digits, underscores; cannot start with a digit)"
            )
        return v
