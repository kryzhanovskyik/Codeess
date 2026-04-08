from uuid import UUID

from src.exceptions import ObjectNotFoundException, RunNotFoundException
from src.schemas.runs import RunCreateRequestSchema, RunCreateSchema
from src.services.base import BaseService
from src.tasks.runs import run_module_task


class RunsService(BaseService):
    async def get_runs_by_module_id(self, module_id: UUID):
        return await self.db.runs.get_filtered(module_id=module_id)
    
    async def get_run_by_id(self, run_id: UUID):
        try:
            return await self.db.runs.get_one(id=run_id)
        except ObjectNotFoundException:
            raise RunNotFoundException
        
    async def get_run_by_id_and_module_id(self, run_id: UUID, module_id: UUID):
        try:
            return await self.db.runs.get_one(id=run_id, module_id=module_id)
        except ObjectNotFoundException:
            raise RunNotFoundException
        
    async def add_run(self, module_id: UUID, run_data: RunCreateRequestSchema):
        run = await self.db.runs.add(RunCreateSchema(module_id=module_id, **run_data.model_dump()))
        await self.db.commit()
        return run
    
    def run_module(self, run_id: UUID):
        # This method would contain the logic to start the run, such as sending a message to a worker or updating the run status in the database.
        run_module_task.delay(run_id=run_id)
