import asyncio
from uuid import UUID
from datetime import datetime, timezone

from src.tasks.celery_app import celery_instance
from src.database import async_session_maker_null_pool
from src.models.runs import RunModel
from src.models.modules import ModuleModel
from src.logic.interpreter.runner import run_from_json


async def _execute_run(run_id: UUID):
    async with async_session_maker_null_pool() as session:
        run = await session.get(RunModel, run_id)
        if not run:
            return

        # Load the module
        module = await session.get(ModuleModel, run.module_id)
        if not module:
            run.status = "failed"
            run.errors = "Module not found"
            run.finished_at = datetime.now(timezone.utc)
            await session.commit()
            return

        # Mark as running
        run.status = "running"
        await session.commit()

        try:
            runtime = run_from_json(module.ast_json)
            run.status = "done"
            run.output_json = {
                "output": runtime.output,
                "variables": runtime.scopes[0],
            }
        except Exception as e:
            run.status = "failed"
            run.errors = str(e)
            run.output_json = None
        finally:
            run.finished_at = datetime.now(timezone.utc)
            await session.commit()


@celery_instance.task(name="runs.run_module", bind=True)
def run_module_task(run_id: UUID):
    asyncio.run(_execute_run(run_id))
