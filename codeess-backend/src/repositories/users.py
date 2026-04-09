from pydantic import EmailStr
from sqlalchemy import select

from src.repositories.base import BaseRepository
from src.models.users import UserModel
from src.schemas.users import UserWithHashedPasswordSchema
from src.repositories.mappers.mappers import UserDataMapper


class UsersRepository(BaseRepository):
    model = UserModel
    mapper = UserDataMapper

    async def get_user_with_hashed_password(self, email: EmailStr):
        query = select(self.model).filter_by(email=email)
        model = (await self.session.execute(query)).scalars().one_or_none()
        if model is None:
            return None
        return UserWithHashedPasswordSchema.model_validate(model)
