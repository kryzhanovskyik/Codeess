from fastapi import APIRouter

from src.api.dependencies import DBDep, ModuleDep, ProjectDep, ValidModuleDep
from src.api.exceptions import ModuleNotFoundHTTPException, NoFieldsProvidedHTTPException
from src.exceptions import ModuleNotFoundException, NoFieldsProvidedException
from src.schemas.modules import ModuleCreateRequestSchema, ModulePatchSchema
from src.services.modules import ModulesService


router = APIRouter(prefix="", tags=["Modules"])


@router.get("/projects/{project_id}/modules")
async def get_all_modules(
    db: DBDep,
    project: ProjectDep,
):
    return await ModulesService(db).get_all_modules(project_id=project.id)

@router.get("/projects/{project_id}/modules/{module_id}")
async def get_module(
    db: DBDep,
    module: ModuleDep,
):
    try:
        return await ModulesService(db).get_module_by_id_and_project_id(module_id=module.id, project_id=module.project_id)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException


@router.post("/projects/{project_id}/modules/")
async def create_module(
    db: DBDep,
    project: ProjectDep,
    modules_data: ModuleCreateRequestSchema,
):
    new_module = await ModulesService(db).add_module(project_id=project.id, modules_data=modules_data)
    return {
        "status": "success",
        "module": new_module,
    }


@router.put("/modules/{module_id}")
async def put_module(
    db: DBDep,
    module: ValidModuleDep,
    modules_data: ModuleCreateRequestSchema,
):
    try:
        new_module = await ModulesService(db).put_module(module_id=module.id, project_id=module.project_id, modules_data=modules_data)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException
    
    return {
        "status": "success",
        "module": new_module,
    }

@router.patch("/modules/{module_id}")
async def patch_module(
    db: DBDep,
    module: ValidModuleDep,
    modules_data: ModulePatchSchema,
):
    try:
        new_module = await ModulesService(db).patch_module(module_id=module.id, project_id=module.project_id, modules_data=modules_data)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException
    except NoFieldsProvidedException:
        raise NoFieldsProvidedHTTPException
    
    return {
        "status": "success",
        "module": new_module,
    }


@router.delete("/modules/{module_id}")
async def delete_module(
    db: DBDep,
    module: ValidModuleDep,
):
    """Deletes a module by its ID."""
    try:
        await ModulesService(db).delete_module(module_id=module.id, project_id=module.project_id)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException

    return {
        "status": "success",
    }
