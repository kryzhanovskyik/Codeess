from uuid import UUID

from src.cache import cache_get, cache_set
from src.exceptions import ObjectNotFoundException, RunNotFoundException
from src.schemas.runs import RunCreateRequestSchema, RunCreateSchema, RunReadSchema
from src.services.base import BaseService
from src.tasks.runs import run_module_task

_COMPLETED_RUN_TTL = 60 * 60 * 24  # 24 hours


class RunsService(BaseService):
    async def get_runs_by_module_id(self, module_id: UUID):
        return await self.db.runs.get_filtered(module_id=module_id)

    async def get_run_by_id(self, run_id: UUID):
        try:
            return await self.db.runs.get_one(id=run_id)
        except ObjectNotFoundException:
            raise RunNotFoundException

    async def get_run_by_id_and_module_id(self, run_id: UUID, module_id: UUID):
        key = f"run:{run_id}"
        cached = await cache_get(key)
        if cached is not None:
            return RunReadSchema.model_validate(cached)

        try:
            run = await self.db.runs.get_one(id=run_id, module_id=module_id)
        except ObjectNotFoundException:
            raise RunNotFoundException

        if run.status in ("done", "failed"):
            await cache_set(key, run.model_dump(mode="json"), _COMPLETED_RUN_TTL)
        return run

    async def add_run(self, module_id: UUID, run_data: RunCreateRequestSchema):
        run = await self.db.runs.add(RunCreateSchema(module_id=module_id, **run_data.model_dump()))
        await self.db.commit()
        return run

    def run_module(self, run_id: UUID):
        run_module_task.delay(run_id=run_id)
