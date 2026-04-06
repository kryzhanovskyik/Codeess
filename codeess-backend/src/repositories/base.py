from typing import Any, Sequence

from pydantic import BaseModel
from sqlalchemy import delete, insert, select, update
from sqlalchemy.exc import NoResultFound

from src.database import Base
from src.exceptions import ObjectNotFoundException
from src.repositories.mappers.base import DataMapper


class BaseRepository:
    """
    Base repository class that other repositories can inherit from.
    """
    model: Base = None
    mapper: DataMapper = None

    def __init__(self, session):
        self.session = session

    async def get_filtered(self, *filter, **filter_by) -> list[BaseModel]:
        query = select(self.model).filter(*filter).filter_by(**filter_by)
        res = await self.session.execute(query)
        return [self.mapper.map_to_domain_entity(model) for model in res.scalars().all()]

    async def get_all(self, *args, **kwargs) -> list[BaseModel]:
        return await self.get_filtered()

    async def get_one_or_none(self, **filter_by) -> BaseModel | None | Any:
        query = select(self.model).filter_by(**filter_by)
        model = (await self.session.execute(query)).scalars().one_or_none()
        if model is None:
            return None
        return self.mapper.map_to_domain_entity(model)
    
    async def get_one(self, **filter_by) -> BaseModel | None | Any:
        query = select(self.model).filter_by(**filter_by)
        try:
            model = (await self.session.execute(query)).scalar_one()
        except NoResultFound:
            raise ObjectNotFoundException
        return self.mapper.map_to_domain_entity(model)
    

    async def add(self, data: BaseModel) -> BaseModel:
        add_stat = insert(self.model).values(**data.model_dump()).returning(self.model)
        model = (await self.session.execute(add_stat)).scalars().one()
        return self.mapper.map_to_domain_entity(model)

    async def add_bulk(self, data: Sequence[BaseModel]) -> None:
        """Adds multiple records to the database."""
        add_stat = insert(self.model).values([item.model_dump() for item in data])
        await self.session.execute(add_stat)


    async def edit(self, data: BaseModel, exclude_unset: bool = False, **filter_by) -> None:
        update_stmt = (
            update(self.model)
            .filter_by(**filter_by)
            .values(**data.model_dump(exclude_unset=exclude_unset))
        )
        await self.session.execute(update_stmt)


    async def delete(self, **filter_by) -> None:
        await self.get_one(**filter_by)    
        delete_stat = delete(self.model).filter_by(**filter_by)
        await self.session.execute(delete_stat)
