from uuid import UUID

from src.exceptions import ProjectNotFoundException, ObjectNotFoundException
from src.services.base import BaseService
from src.schemas.projects import ProjectCreateSchema, ProjectCreateRequestSchema


class ProjectsService(BaseService):
    async def get_project_by_id(self, project_id: UUID, user_id: UUID):
        try:
            return await self.db.projects.get_one_or_none(id=project_id, user_id=user_id)
        except ObjectNotFoundException:
            raise ProjectNotFoundException
    
    async def add_project(self, user_id: UUID, data: ProjectCreateRequestSchema):
        hotel_data = ProjectCreateSchema(user_id=user_id, **data.model_dump())
        project = await self.db.projects.add(hotel_data)
        await self.db.commit()
        return project
