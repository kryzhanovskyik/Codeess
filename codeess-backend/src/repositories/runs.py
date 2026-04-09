from src.models.runs import RunModel
from src.repositories.base import BaseRepository
from src.repositories.mappers.mappers import RunDataMapper


class RunsRepository(BaseRepository):
    model = RunModel
    mapper = RunDataMapper