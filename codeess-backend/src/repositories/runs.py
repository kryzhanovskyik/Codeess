from src.models.projects import ProjectModel
from src.repositories.base import BaseRepository
from src.repositories.mappers.mappers import ProjectDataMapper


class RunsRepository(BaseRepository):
    model = ProjectModel
    mapper = ProjectDataMapper