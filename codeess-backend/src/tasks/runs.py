import asyncio
import json
from uuid import UUID
from datetime import datetime, timezone

from sqlalchemy import select
from redis.asyncio import Redis

from src.config import settings
from src.tasks.celery_app import celery_instance
from src.database import async_session_maker_null_pool
from src.models.runs import RunModel
from src.models.modules import ModuleModel
from src.logic.interpreter.runner import run_from_json


_MODULE_AST_TTL = 60 * 2  # 2 minutes


async def _get_ast_json(session, module_id: UUID) -> dict | None:
    cache_key = f"module:ast:{module_id}"
    async with Redis.from_url(settings.REDIS_CACHE_URL) as redis:
        cached = await redis.get(cache_key)
        if cached is not None:
            return json.loads(cached)

        module = await session.get(ModuleModel, module_id)
        if not module:
            return None

        await redis.set(cache_key, json.dumps(module.ast_json), ex=_MODULE_AST_TTL)
        return module.ast_json


async def _get_project_modules(
    session, project_id: UUID, current_module_id: UUID
) -> dict[str, dict]:
    """Return {module_name: ast_json} for every other module in the same project."""
    result = await session.execute(
        select(ModuleModel).where(
            ModuleModel.project_id == project_id,
            ModuleModel.id != current_module_id,
        )
    )
    modules = result.scalars().all()
    return {
        mod.name: mod.ast_json
        for mod in modules
        if mod.ast_json is not None
    }


async def _execute_run(run_id: UUID):
    async with async_session_maker_null_pool() as session:
        run = await session.get(RunModel, run_id)
        if not run:
            return

        # Load module record (needed for project_id)
        module = await session.get(ModuleModel, run.module_id)

        # Load ast_json (from cache or DB)
        ast_json = await _get_ast_json(session, run.module_id)
        if ast_json is None:
            run.status = "failed"
            run.errors = "Module not found"
            run.finished_at = datetime.now(timezone.utc)
            await session.commit()
            return

        # Load sibling modules so inter-module imports work
        project_modules: dict = {}
        if module is not None:
            project_modules = await _get_project_modules(
                session, module.project_id, run.module_id
            )

        # Mark as running
        run.status = "running"
        await session.commit()

        try:
            inputs = run.input_json.get("inputs", []) if run.input_json else []
            runtime = run_from_json(ast_json, inputs=inputs, project_modules=project_modules)
            run.status = "done"
            run.output_json = {
                "output": runtime.output,
            }
        except Exception as e:
            run.status = "failed"
            block_id = getattr(e, 'block_id', None)
            run.errors = json.dumps({"message": str(e), "blockId": block_id}) if block_id else str(e)
            run.output_json = None
        finally:
            run.finished_at = datetime.now(timezone.utc)
            await session.commit()


@celery_instance.task(name="runs.run_module", bind=True)
def run_module_task(self, run_id: str):
    asyncio.run(_execute_run(UUID(run_id)))
