from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr

from uuid import UUID


class UserCreateRequestSchema(BaseModel):
    email: EmailStr
    password: str
    username: str


class UserCreateSchema(BaseModel):
    email: EmailStr
    hashed_password: str
    username: str

class UserLoginRequestSchema(BaseModel):
    email: EmailStr
    password: str


class UserReadSchema(BaseModel):
    id: UUID
    email: EmailStr
    username: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserWithHashedPasswordSchema(UserReadSchema):
    hashed_password: str
