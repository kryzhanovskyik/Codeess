from uuid import UUID

from src.cache import cache
from src.exceptions import NoFieldsProvidedException, ModuleNotFoundException
from src.repositories.mappers.mappers import ModuleDataMapper
from src.services.base import BaseService
from src.schemas.modules import ModuleCreateRequestSchema, ModuleCreateSchema, ModulePatchSchema

_MODULE_TTL = 60 * 10      # 10 minutes
_MODULE_LIST_TTL = 60 * 5  # 5 minutes


class ModulesService(BaseService):
    async def get_all_modules(self, project_id: UUID):
        key = f"modules:project:{project_id}"
        cached = await cache.get(key)
        if cached is not None:
            return [ModuleDataMapper.map_to_domain_entity(item) for item in cached]

        result = await self.db.modules.get_filtered(project_id=project_id)
        await cache.set(key, [m.model_dump(mode="json") for m in result], _MODULE_LIST_TTL)
        return result

    async def get_module_by_id(self, module_id: UUID):
        module = await self.db.modules.get_one_or_none(id=module_id)
        if module is None:
            raise ModuleNotFoundException
        return module

    async def get_module_for_user(self, module_id: UUID, user_id: UUID):
        key = f"module:{module_id}"
        cached = await cache.get(key)
        if cached is not None:
            return ModuleDataMapper.map_to_domain_entity(cached)

        module = await self.db.modules.get_module_with_owner(
            module_id=module_id,
            user_id=user_id
        )
        if not module:
            raise ModuleNotFoundException
        await cache.set(key, module.model_dump(mode="json"), _MODULE_TTL)
        return module

    async def get_module_by_id_and_project_id(self, module_id: UUID, project_id: UUID):
        key = f"module:{module_id}"
        cached = await cache.get(key)
        if cached is not None:
            return ModuleDataMapper.map_to_domain_entity(cached)

        module = await self.db.modules.get_one_or_none(id=module_id, project_id=project_id)
        if module is None:
            raise ModuleNotFoundException
        await cache.set(key, module.model_dump(mode="json"), _MODULE_TTL)
        return module

    async def add_module(self, project_id: UUID, user_id: UUID, modules_data: ModuleCreateRequestSchema):
        module_data = ModuleCreateSchema(project_id=project_id, **modules_data.model_dump())
        module = await self.db.modules.add(module_data)
        await self.db.commit()
        await cache.delete(
            f"modules:project:{project_id}",
            f"project:{user_id}:{project_id}",
            f"projects:user:{user_id}",
        )
        return module

    async def put_module(self, module_id: UUID, project_id: UUID, user_id: UUID, modules_data: ModuleCreateRequestSchema):
        module_data = ModuleCreateSchema(project_id=project_id, **modules_data.model_dump())
        await self.db.modules.edit(module_data, id=module_id, project_id=project_id)
        await self.db.commit()
        await cache.delete(
            f"module:{module_id}",
            f"modules:project:{project_id}",
            f"module:ast:{module_id}",
            f"project:{user_id}:{project_id}",
            f"projects:user:{user_id}",
        )
        module = await self.get_module_by_id_and_project_id(module_id, project_id)
        return module

    async def patch_module(self, module_id: UUID, project_id: UUID, user_id: UUID, modules_data: ModulePatchSchema):
        update_data = modules_data.model_dump(exclude_unset=True)
        if not update_data:
            raise NoFieldsProvidedException

        await self.db.modules.edit(modules_data, exclude_unset=True, id=module_id, project_id=project_id)
        await self.db.commit()
        await cache.delete(
            f"module:{module_id}",
            f"modules:project:{project_id}",
            f"module:ast:{module_id}",
            f"project:{user_id}:{project_id}",
            f"projects:user:{user_id}",
        )
        module = await self.get_module_by_id_and_project_id(module_id, project_id)
        return module

    async def delete_module(self, module_id: UUID, project_id: UUID, user_id: UUID):
        await self.db.modules.delete(id=module_id, project_id=project_id)
        await self.db.commit()
        await cache.delete(
            f"module:{module_id}",
            f"modules:project:{project_id}",
            f"module:ast:{module_id}",
            f"project:{user_id}:{project_id}",
            f"projects:user:{user_id}",
        )
