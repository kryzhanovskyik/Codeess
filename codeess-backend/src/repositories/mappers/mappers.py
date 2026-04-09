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


class ModuleDataMapper(DataMapper):
    from src.models.modules import ModuleModel
    from src.schemas.modules import ModuleReadSchema

    db_model = ModuleModel
    schema = ModuleReadSchema


class RunDataMapper(DataMapper):
    from src.models.runs import RunModel
    from src.schemas.runs import RunReadSchema

    db_model = RunModel
    schema = RunReadSchema
