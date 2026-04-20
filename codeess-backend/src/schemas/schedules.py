from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ScheduleType = Literal["hourly", "daily", "weekly"]


class ScheduledRunCreateSchema(BaseModel):
    module_id: UUID
    schedule_type: ScheduleType
    schedule_hour: int | None = Field(default=None, ge=0, le=23)
    schedule_minute: int | None = Field(default=0, ge=0, le=59)
    schedule_weekday: int | None = Field(default=None, ge=0, le=6)


class ScheduledRunInternalSchema(ScheduledRunCreateSchema):
    user_id: UUID


class ScheduledRunReadSchema(ScheduledRunInternalSchema):
    id: UUID
    is_active: bool
    last_run_at: datetime | None
    next_run_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ScheduledRunPatchSchema(BaseModel):
    is_active: bool | None = None
    schedule_type: ScheduleType | None = None
    schedule_hour: int | None = Field(default=None, ge=0, le=23)
    schedule_minute: int | None = Field(default=0, ge=0, le=59)
    schedule_weekday: int | None = Field(default=None, ge=0, le=6)
