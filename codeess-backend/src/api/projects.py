from fastapi import APIRouter, Depends

from uuid import UUID

from src.api.dependencies import DBDep, UserIdDep, get_current_user_id
from src.api.exceptions import ProjectNotFoundHTTPException
from src.exceptions import ObjectNotFoundException
from src.schemas.projects import ProjectCreateRequestSchema
from src.services.projects import ProjectsService


router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("/{project_id}")
async def get_project(db: DBDep, project_id: UUID, user_id: UserIdDep):
    try:
        return await ProjectsService(db).get_project_by_id(project_id=project_id, user_id=user_id)
    except ObjectNotFoundException:
        raise ProjectNotFoundHTTPException


@router.post("")
async def create_project(
    db: DBDep,
    user_id: UserIdDep,
    data: ProjectCreateRequestSchema
):
    project = await ProjectsService(db).add_project(user_id=user_id, data=data)
    return {
        "status": "success",
        "project": project,
    }
