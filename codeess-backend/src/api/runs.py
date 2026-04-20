from uuid import UUID

from fastapi import APIRouter
from src.api.dependencies import DBDep, ValidModuleDep
from src.api.exceptions import RunNotFoundHTTPException
from src.exceptions import RunNotFoundException
from src.schemas.runs import RunCreateRequestSchema
from src.services.runs import RunsService


router = APIRouter(prefix="", tags=["Runs"])


@router.get("/modules/{module_id}/runs")
async def list_runs(
    db: DBDep,
    module: ValidModuleDep,
):
    return await RunsService(db).get_runs_by_module_id(module_id=module.id)


@router.get("/modules/{module_id}/runs/{run_id}")
async def get_run(
    db: DBDep,
    module: ValidModuleDep,
    run_id: UUID,
):
    try:
        return await RunsService(db).get_run_by_id_and_module_id(run_id=run_id, module_id=module.id)
    except RunNotFoundException:
        raise RunNotFoundHTTPException


@router.post("/modules/{module_id}/runs")
async def post_run(
    db: DBDep,
    module: ValidModuleDep,
    run_data: RunCreateRequestSchema,
):
    service = RunsService(db)
    new_run = await service.add_run(module_id=module.id, run_data=run_data)
    service.run_module(run_id=new_run.id)
    return {
        "status": "success",
        "run": new_run,
    }
