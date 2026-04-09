from select import select
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request

from jwt.exceptions import ExpiredSignatureError

from src.api.exceptions import ModuleNotFoundHTTPException, ProjectNotFoundHTTPException
from src.exceptions import ModuleNotFoundException, ProjectNotFoundException
from src.models.modules import ModuleModel
from src.models.projects import ProjectModel
from src.schemas.modules import ModuleReadSchema
from src.services.modules import ModulesService
from src.services.projects import ProjectsService
from src.utils.db_manager import DBManager
from src.database import async_session_maker
from src.services.auth import AuthService


async def get_db():
    async with DBManager(session_factory=async_session_maker) as db:
        yield db

DBDep = Annotated[DBManager, Depends(get_db)]


def get_token(request: Request) -> str:
    token = request.cookies.get("access_token", None)
    if not token:
        raise HTTPException(status_code=401, detail="No token")
    return token

def get_current_user_id(token: str = Depends(get_token)) -> UUID:
    try:
        data = AuthService().decode_token(token)
    except ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    return UUID(data["user_id"])

UserIdDep = Annotated[UUID, Depends(get_current_user_id)]


async def get_valid_project(
    db: DBDep,
    project_id: UUID, 
    user_id: UserIdDep,
) -> ProjectModel:
    try:
        project = await ProjectsService(db).get_project_by_id(project_id=project_id, user_id=user_id)
        if not project:
            raise ProjectNotFoundHTTPException
    except ProjectNotFoundException:
        raise ProjectNotFoundHTTPException
    return project

ProjectDep = Annotated[ProjectModel, Depends(get_valid_project)]


async def get_valid_module_for_project(
    db: DBDep,
    project_id: UUID, 
    module_id: UUID, 
) -> ModuleModel:
    try:
        module = await ModulesService(db).get_module_by_id_and_project_id(module_id=module_id, project_id=project_id)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException
    return module

ModuleDep = Annotated[ModuleModel, Depends(get_valid_module_for_project)]


async def get_valid_module_flat(
    db: DBDep,
    user_id: UserIdDep,
    module_id: UUID,
) -> ModuleReadSchema:
    try:
        module = await ModulesService(db).get_module_for_user(module_id=module_id, user_id=user_id)
    except ModuleNotFoundException:
        raise ModuleNotFoundHTTPException
    return module

ValidModuleDep = Annotated[ModuleModel, Depends(get_valid_module_flat)]
