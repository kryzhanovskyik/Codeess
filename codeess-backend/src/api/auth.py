from fastapi import APIRouter, HTTPException, Response

from src.cache import cache
from src.config import settings
from src.repositories.mappers.mappers import UserDataMapper
from src.services.auth import AuthService
from src.api.dependencies import DBDep, UserIdDep
from src.schemas.users import UserCreateSchema, UserCreateRequestSchema, UserLoginSchema
from src.exceptions import UserAlreadyExistsException


router = APIRouter(prefix="/auth", tags=["Authentication & Authorization"])


@router.post("/register", status_code=201)
async def register_user(db: DBDep, data: UserCreateRequestSchema):
    hashed_password = AuthService().hash_password(data.password)
    new_user_data = UserCreateSchema(email=data.email, hashed_password=hashed_password, username=data.username)
    try:
        await db.users.add(new_user_data)
        await db.commit()
    except UserAlreadyExistsException as ex:
        raise HTTPException(status_code=409, detail=ex.detail)

    return {
        "status": "success",
        "detail": "User registered successfully",
    }


@router.post("/login")
async def login_user(
    db: DBDep,
    data: UserLoginSchema,
    response: Response,
):
    user = await db.users.get_user_by_identifier(identifier=data.identifier)
    if not user or not AuthService().verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = AuthService().create_access_token({"user_id": str(user.id)})
    response.set_cookie(
        "access_token", access_token,
        httponly=True, secure=settings.COOKIE_SECURE, samesite="lax",
    )
    return {"status": "success"}


@router.post("/logout")
async def logout(
    response: Response,
):
    response.delete_cookie(
        "access_token",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
    )
    return {
        "status": "success",
        "detail": "Logged out successfully",
    }


@router.get("/me")
async def get_me(db: DBDep, user_id: UserIdDep):
    key = f"user:{user_id}"
    cached = await cache.get(key)
    if cached is not None:
        return UserDataMapper.map_to_domain_entity(cached)

    user = await db.users.get_one_or_none(id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    await cache.set(key, user.model_dump(mode="json"), 60 * 10)
    return user
