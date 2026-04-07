from uuid import UUID

from src.exceptions import NoFieldsProvidedException, ProjectNotFoundException
from src.services.base import BaseService
from src.schemas.projects import ProjectCreateSchema, ProjectCreateRequestSchema, ProjectPatchSchema


class ProjectsService(BaseService):
    async def get_all_projects(self, user_id: UUID):
        return await self.db.projects.get_all(user_id=user_id)

    async def get_project_by_id(self, project_id: UUID, user_id: UUID):
        project = await self.db.projects.get_project_by_id(project_id=project_id, user_id=user_id)
        if project is None:
            raise ProjectNotFoundException
        return project
    
    async def add_project(self, user_id: UUID, project_data: ProjectCreateRequestSchema):
        project_data = ProjectCreateSchema(user_id=user_id, **project_data.model_dump())
        project = await self.db.projects.add(project_data)
        await self.db.commit()
        return project
    
    async def put_project(self, project_id: UUID, user_id: UUID, project_data: ProjectCreateRequestSchema):
        """Updates a project by its ID. All fields are required, and the project will be fully updated with the provided data."""
        project_data = ProjectCreateSchema(user_id=user_id, **project_data.model_dump())
        await self.db.projects.edit(project_data, id=project_id, user_id=user_id)
        await self.db.commit()

        project = await self.get_project_by_id(project_id, user_id)
        return project
    
    async def patch_project(self, project_id: UUID, user_id: UUID, project_data: ProjectPatchSchema):
        """Partially updates a project by its ID. Only provided fields will be updated, and the rest will remain unchanged."""
        # Validate that at least one field is provided for update
        update_data = project_data.model_dump(exclude_unset=True)
        if not update_data:
            raise NoFieldsProvidedException
        
        await self.db.projects.edit(project_data, exclude_unset=True, id=project_id, user_id=user_id)
        await self.db.commit()

        project = await self.get_project_by_id(project_id, user_id)
        return project

    async def delete_project(self, project_id: UUID, user_id: UUID):
        project = await self.get_project_by_id(project_id, user_id)
        await self.db.projects.delete(**project.model_dump())
        await self.db.commit()
