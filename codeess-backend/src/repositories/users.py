from pydantic import EmailStr
from sqlalchemy import select, or_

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

    async def get_user_by_identifier(self, identifier: str):
        """Look up a user by email address OR username (case-insensitive for email)."""
        query = select(UserModel).where(
            or_(
                UserModel.email == identifier.lower(),
                UserModel.username == identifier,
            )
        )
        model = (await self.session.execute(query)).scalars().one_or_none()
        if model is None:
            return None
        return UserWithHashedPasswordSchema.model_validate(model)
