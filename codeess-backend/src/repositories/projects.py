from src.repositories.base import BaseRepository
from src.models.projects import ProjectModel
from src.repositories.mappers.mappers import ProjectDataMapper


class ProjectsRepository(BaseRepository):
    model = ProjectModel
    mapper = ProjectDataMapper