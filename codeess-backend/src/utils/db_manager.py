from src.repositories.modules import ModulesRepository
from src.repositories.runs import RunsRepository
from src.repositories.users import UsersRepository
from src.repositories.projects import ProjectsRepository


class DBManager:
    def __init__(self, session_factory):
        self.session_factory = session_factory

    async def __aenter__(self):
        self.session = self.session_factory()

        self.users = UsersRepository(self.session)
        self.projects = ProjectsRepository(self.session)
        self.modules = ModulesRepository(self.session)
        self.runs = RunsRepository(self.session)

        return self

    async def __aexit__(self, *args):
        await self.session.rollback()
        await self.session.close()

    async def commit(self):
        await self.session.commit()

    async def rollback(self):
        await self.session.rollback()

    async def refresh(self, instance):
        await self.session.refresh(instance)
