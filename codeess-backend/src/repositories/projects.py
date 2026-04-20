from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import joinedload

from src.repositories.base import BaseRepository
from src.models.projects import ProjectModel
from src.repositories.mappers.mappers import ProjectDataMapper


class ProjectsRepository(BaseRepository):
    model = ProjectModel
    mapper = ProjectDataMapper

    async def get_all(self, user_id: UUID):
        query = (
            select(ProjectModel)
            .options(joinedload(ProjectModel.modules))
            .filter(ProjectModel.user_id == user_id)
        )
        res = await self.session.execute(query)
        return res.scalars().unique().all()
    
    async def get_project_by_id(self, project_id: UUID, user_id: UUID):
        query = (
            select(ProjectModel)
            .options(joinedload(ProjectModel.modules))
            .filter(
                ProjectModel.id == project_id,
                ProjectModel.user_id == user_id
            )
        )
        result = await self.session.execute(query)
        return result.scalars().unique().one_or_none()

    async def delete(self, **filter_by) -> None:
        query = select(ProjectModel).filter_by(**filter_by)
        result = await self.session.execute(query)
        project = result.scalars().one_or_none()
        if project is None:
            from src.exceptions import ObjectNotFoundException
            raise ObjectNotFoundException
        await self.session.delete(project)
