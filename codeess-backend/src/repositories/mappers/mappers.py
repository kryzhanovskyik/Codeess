from src.repositories.mappers.base import DataMapper


class UserDataMapper(DataMapper):
    from src.models.users import UserModel
    from src.schemas.users import UserReadSchema

    db_model = UserModel
    schema = UserReadSchema


class ProjectDataMapper(DataMapper):
    from src.models.projects import ProjectModel
    from src.schemas.projects import ProjectReadSchema

    db_model = ProjectModel
    schema = ProjectReadSchema
