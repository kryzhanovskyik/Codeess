from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from uuid import UUID


class UserCreateRequestSchema(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    username: str = Field(min_length=2, max_length=50)


class UserLoginSchema(BaseModel):
    identifier: str = Field(min_length=1, max_length=254, description="Email address or username")
    password: str = Field(min_length=1, max_length=128)


class UserCreateSchema(BaseModel):
    email: EmailStr
    hashed_password: str
    username: str


class UserReadSchema(BaseModel):
    id: UUID
    email: EmailStr
    username: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserWithHashedPasswordSchema(UserReadSchema):
    hashed_password: str
