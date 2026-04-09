from uuid import UUID

from sqlalchemy import select
from src.models.modules import ModuleModel
from src.models.projects import ProjectModel
from src.repositories.base import BaseRepository
from src.repositories.mappers.mappers import ModuleDataMapper


class ModulesRepository(BaseRepository):
    model = ModuleModel
    mapper = ModuleDataMapper

    async def get_module_with_owner(self, module_id: UUID, user_id: UUID):
        query = (
            select(ModuleModel)
            .join(ProjectModel, ModuleModel.project_id == ProjectModel.id) 
            .filter(
                ModuleModel.id == module_id,
                ProjectModel.user_id == user_id
            )
        )
        result = await self.session.execute(query)
        model = result.scalars().one_or_none()
        if model is None:
            return None
        return self.mapper.map_to_domain_entity(model)
