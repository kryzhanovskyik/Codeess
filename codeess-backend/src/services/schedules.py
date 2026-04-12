from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.models.schedules import ScheduledRunModel
from src.repositories.schedules import ScheduledRunRepository
from src.schemas.schedules import (
    ScheduledRunCreateSchema,
    ScheduledRunInternalSchema,
    ScheduledRunPatchSchema,
)


class ScheduledRunService:
    def __init__(self, session: AsyncSession):
        self._repo = ScheduledRunRepository(session)

    async def create(self, user_id: UUID, data: ScheduledRunCreateSchema) -> ScheduledRunModel:
        internal = ScheduledRunInternalSchema(user_id=user_id, **data.model_dump())
        return await self._repo.create(internal)

    async def get(self, user_id: UUID, schedule_id: UUID) -> ScheduledRunModel | None:
        obj = await self._repo.get(schedule_id)
        if obj is None or obj.user_id != user_id:
            return None
        return obj

    async def list_for_module(self, user_id: UUID, module_id: UUID) -> list[ScheduledRunModel]:
        objs = await self._repo.list_for_module(module_id)
        return [o for o in objs if o.user_id == user_id]

    async def patch(
        self, user_id: UUID, schedule_id: UUID, data: ScheduledRunPatchSchema
    ) -> ScheduledRunModel | None:
        obj = await self.get(user_id, schedule_id)
        if obj is None:
            return None
        return await self._repo.patch(obj, data)

    async def delete(self, user_id: UUID, schedule_id: UUID) -> bool:
        obj = await self.get(user_id, schedule_id)
        if obj is None:
            return False
        await self._repo.delete(obj)
        return True
