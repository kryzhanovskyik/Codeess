from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request
from jwt.exceptions import ExpiredSignatureError

from src.utils.db_manager import DBManager
from src.database import async_session_maker
from src.services.auth import AuthService


async def get_db():
    async with DBManager(session_factory=async_session_maker) as db:
        yield db

DBDep = Annotated[DBManager, Depends(get_db)]


def get_token(request: Request) -> str:
    token = request.cookies.get("access_token", None)
    if not token:
        raise HTTPException(status_code=401, detail="No token")
    return token

def get_current_user_id(token: str = Depends(get_token)) -> UUID:
    try:
        data = AuthService().decode_token(token)
    except ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    return UUID(data["user_id"])

UserIdDep = Annotated[UUID, Depends(get_current_user_id)]
