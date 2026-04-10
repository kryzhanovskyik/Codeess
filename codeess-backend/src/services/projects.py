from uuid import UUID

from src.cache import cache
from src.exceptions import NoFieldsProvidedException, ProjectNotFoundException
from src.repositories.mappers.mappers import ProjectDataMapper
from src.services.base import BaseService
from src.schemas.projects import ProjectCreateSchema, ProjectCreateRequestSchema, ProjectPatchSchema

_PROJECT_TTL = 60 * 10      # 10 minutes
_PROJECT_LIST_TTL = 60 * 5  # 5 minutes


class ProjectsService(BaseService):
    async def get_all_projects(self, user_id: UUID):
        key = f"projects:user:{user_id}"
        cached = await cache.get(key)
        if cached is not None:
            return [ProjectDataMapper.map_to_domain_entity(item) for item in cached]

        result = await self.db.projects.get_all(user_id=user_id)
        schemas = [ProjectDataMapper.map_to_domain_entity(p) for p in result]
        await cache.set(key, [s.model_dump(mode="json") for s in schemas], _PROJECT_LIST_TTL)
        return schemas

    async def get_project_by_id(self, project_id: UUID, user_id: UUID):
        key = f"project:{user_id}:{project_id}"
        cached = await cache.get(key)
        if cached is not None:
            return ProjectDataMapper.map_to_domain_entity(cached)

        project = await self.db.projects.get_project_by_id(project_id=project_id, user_id=user_id)
        if project is None:
            raise ProjectNotFoundException
        schema = ProjectDataMapper.map_to_domain_entity(project)
        await cache.set(key, schema.model_dump(mode="json"), _PROJECT_TTL)
        return schema

    async def add_project(self, user_id: UUID, project_data: ProjectCreateRequestSchema):
        project_data = ProjectCreateSchema(user_id=user_id, **project_data.model_dump())
        project = await self.db.projects.add(project_data)
        await self.db.commit()
        await cache.delete(f"projects:user:{user_id}")
        return project

    async def put_project(self, project_id: UUID, user_id: UUID, project_data: ProjectCreateRequestSchema):
        project_data = ProjectCreateSchema(user_id=user_id, **project_data.model_dump())
        await self.db.projects.edit(project_data, id=project_id, user_id=user_id)
        await self.db.commit()
        await cache.delete(f"project:{user_id}:{project_id}", f"projects:user:{user_id}")
        project = await self.get_project_by_id(project_id, user_id)
        return project

    async def patch_project(self, project_id: UUID, user_id: UUID, project_data: ProjectPatchSchema):
        update_data = project_data.model_dump(exclude_unset=True)
        if not update_data:
            raise NoFieldsProvidedException

        await self.db.projects.edit(project_data, exclude_unset=True, id=project_id, user_id=user_id)
        await self.db.commit()
        await cache.delete(f"project:{user_id}:{project_id}", f"projects:user:{user_id}")
        project = await self.get_project_by_id(project_id, user_id)
        return project

    async def delete_project(self, project_id: UUID, user_id: UUID):
        await self.get_project_by_id(project_id, user_id)
        await self.db.projects.delete(id=project_id, user_id=user_id)
        await self.db.commit()
        await cache.delete(f"project:{user_id}:{project_id}", f"projects:user:{user_id}")
