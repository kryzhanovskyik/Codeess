from fastapi import APIRouter

from uuid import UUID

from src.api.dependencies import DBDep, UserIdDep
from src.api.exceptions import NoFieldsProvidedHTTPException, ProjectNotFoundHTTPException
from src.exceptions import NoFieldsProvidedException, ProjectNotFoundException
from src.schemas.projects import ProjectCreateRequestSchema, ProjectPatchSchema
from src.services.projects import ProjectsService


router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("")
async def get_all_projects(
    db: DBDep,
    user_id: UserIdDep
):
    return await ProjectsService(db).get_all_projects(user_id=user_id)

@router.get("/{project_id}")
async def get_project(
    db: DBDep,
    project_id: UUID,
    user_id: UserIdDep
):
    try:
        return await ProjectsService(db).get_project_by_id(project_id=project_id, user_id=user_id)
    except ProjectNotFoundException:
        raise ProjectNotFoundHTTPException


@router.post("")
async def create_project(
    db: DBDep,
    user_id: UserIdDep,
    project_data: ProjectCreateRequestSchema
):
    project = await ProjectsService(db).add_project(user_id=user_id, project_data=project_data)
    return {
        "status": "success",
        "project": project,
    }


@router.put("/{project_id}")
async def put_project(
    db: DBDep,
    project_id: UUID,
    user_id: UserIdDep,
    project_data: ProjectCreateRequestSchema
):
    try:
        project = await ProjectsService(db).put_project(project_id=project_id, user_id=user_id, project_data=project_data)
    except ProjectNotFoundException:
        raise ProjectNotFoundHTTPException
    
    return {
        "status": "success",
        "project": project,
    }

@router.patch("/{project_id}")
async def patch_project(
    db: DBDep,
    project_id: UUID,
    user_id: UserIdDep,
    project_data: ProjectPatchSchema
):
    try:
        project = await ProjectsService(db).patch_project(project_id=project_id, user_id=user_id, project_data=project_data)
    except ProjectNotFoundException:
        raise ProjectNotFoundHTTPException
    except NoFieldsProvidedException:
        raise NoFieldsProvidedHTTPException
    
    return {
        "status": "success",
        "project": project,
    }


@router.delete("/{project_id}")
async def delete_project(
    db: DBDep,
    project_id: UUID,
    user_id: UserIdDep
):
    """Deletes a project by its ID."""
    try:
        await ProjectsService(db).delete_project(project_id=project_id, user_id=user_id)
    except ProjectNotFoundException:
        raise ProjectNotFoundHTTPException
    
    return {
        "status": "success",
    }
