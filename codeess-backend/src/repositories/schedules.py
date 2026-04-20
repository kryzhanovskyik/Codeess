from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.schedules import ScheduledRunModel
from src.schemas.schedules import ScheduledRunInternalSchema, ScheduledRunPatchSchema


def compute_next_run(schedule: ScheduledRunModel, from_dt: datetime) -> datetime:
    hour = schedule.schedule_hour or 0
    minute = schedule.schedule_minute or 0
    if schedule.schedule_type == "hourly":
        base = from_dt.replace(minute=minute, second=0, microsecond=0)
        if base <= from_dt:
            base += timedelta(hours=1)
        return base
    if schedule.schedule_type == "daily":
        candidate = from_dt.replace(hour=hour, minute=minute, second=0, microsecond=0)
        if candidate <= from_dt:
            candidate += timedelta(days=1)
        return candidate
    if schedule.schedule_type == "weekly":
        weekday = schedule.schedule_weekday or 0
        candidate = from_dt.replace(hour=hour, minute=minute, second=0, microsecond=0)
        days_ahead = (weekday - from_dt.weekday()) % 7
        if days_ahead == 0 and candidate <= from_dt:
            days_ahead = 7
        candidate += timedelta(days=days_ahead)
        return candidate
    return from_dt + timedelta(hours=1)


class ScheduledRunRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(self, data: ScheduledRunInternalSchema) -> ScheduledRunModel:
        now = datetime.now(timezone.utc)
        obj = ScheduledRunModel(**data.model_dump())
        obj.next_run_at = compute_next_run(obj, now)
        self._session.add(obj)
        await self._session.flush()
        await self._session.refresh(obj)
        return obj

    async def get(self, schedule_id: UUID) -> ScheduledRunModel | None:
        return await self._session.get(ScheduledRunModel, schedule_id)

    async def list_for_user(self, user_id: UUID) -> list[ScheduledRunModel]:
        result = await self._session.execute(
            select(ScheduledRunModel).where(ScheduledRunModel.user_id == user_id)
        )
        return list(result.scalars().all())

    async def list_for_module(self, module_id: UUID) -> list[ScheduledRunModel]:
        result = await self._session.execute(
            select(ScheduledRunModel).where(ScheduledRunModel.module_id == module_id)
        )
        return list(result.scalars().all())

    async def list_due(self, now: datetime) -> list[ScheduledRunModel]:
        result = await self._session.execute(
            select(ScheduledRunModel).where(
                ScheduledRunModel.is_active == True,  # noqa: E712
                ScheduledRunModel.next_run_at <= now,
            )
        )
        return list(result.scalars().all())

    async def patch(self, obj: ScheduledRunModel, data: ScheduledRunPatchSchema) -> ScheduledRunModel:
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(obj, field, value)
        if any([data.schedule_type, data.schedule_hour, data.schedule_minute, data.schedule_weekday]):
            obj.next_run_at = compute_next_run(obj, datetime.now(timezone.utc))
        await self._session.flush()
        await self._session.refresh(obj)
        return obj

    async def delete(self, obj: ScheduledRunModel) -> None:
        await self._session.delete(obj)
        await self._session.flush()
