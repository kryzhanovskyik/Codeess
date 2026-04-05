from src.services.base import BaseService


class ProjectsService(BaseService):
    async def get_project(self, **filter_by):
        project = await self.db.projects.get_one_or_none(**filter_by)
        return project
