from uuid import UUID

from fastapi import APIRouter, HTTPException

from src.api.dependencies import DBDep, UserIdDep
from src.schemas.schedules import (
    ScheduledRunCreateSchema,
    ScheduledRunPatchSchema,
    ScheduledRunReadSchema,
)
from src.services.schedules import ScheduledRunService

router = APIRouter(prefix="/schedules", tags=["schedules"])


@router.post("", status_code=201)
async def create_schedule(
    data: ScheduledRunCreateSchema,
    db: DBDep,
    user_id: UserIdDep,
) -> ScheduledRunReadSchema:
    async with db.session() as session:
        svc = ScheduledRunService(session)
        obj = await svc.create(user_id, data)
        await session.commit()
        return ScheduledRunReadSchema.model_validate(obj)


@router.get("/module/{module_id}")
async def list_schedules_for_module(
    module_id: UUID,
    db: DBDep,
    user_id: UserIdDep,
) -> list[ScheduledRunReadSchema]:
    async with db.session() as session:
        svc = ScheduledRunService(session)
        objs = await svc.list_for_module(user_id, module_id)
        return [ScheduledRunReadSchema.model_validate(o) for o in objs]


@router.patch("/{schedule_id}")
async def patch_schedule(
    schedule_id: UUID,
    data: ScheduledRunPatchSchema,
    db: DBDep,
    user_id: UserIdDep,
) -> ScheduledRunReadSchema:
    async with db.session() as session:
        svc = ScheduledRunService(session)
        obj = await svc.patch(user_id, schedule_id, data)
        if obj is None:
            raise HTTPException(status_code=404, detail="Schedule not found")
        await session.commit()
        return ScheduledRunReadSchema.model_validate(obj)


@router.delete("/{schedule_id}", status_code=204)
async def delete_schedule(
    schedule_id: UUID,
    db: DBDep,
    user_id: UserIdDep,
) -> None:
    async with db.session() as session:
        svc = ScheduledRunService(session)
        deleted = await svc.delete(user_id, schedule_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Schedule not found")
        await session.commit()
