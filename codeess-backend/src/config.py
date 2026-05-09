from pathlib import Path
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
LOCAL_ENV_PATH = BASE_DIR / ".env-local"


class Settings(BaseSettings):
    MODE: Literal["TEST", "LOCAL", "DEV", "PROD"]

    DB_HOST: str
    DB_PORT: int
    DB_USER: str
    DB_PASS: str
    DB_NAME: str

    REDIS_HOST: str
    REDIS_PORT: int
    REDIS_CELERY_DB: int = 0
    REDIS_CACHE_DB: int = 1

    @property
    def REDIS_CELERY_URL(self):
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_CELERY_DB}"

    @property
    def REDIS_CACHE_URL(self):
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_CACHE_DB}"

    # DSN
    @property
    def DB_URL(self):
        return f"postgresql+asyncpg://{self.DB_USER}:{self.DB_PASS}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}?ssl=disable"

    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int

    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000"]

    @property
    def COOKIE_SECURE(self) -> bool:
        """True only in PROD so that httponly cookies work over plain HTTP in local/dev/mobile."""
        return self.MODE == "PROD"

    model_config = SettingsConfigDict(env_file=LOCAL_ENV_PATH if LOCAL_ENV_PATH.exists() else None)

settings = Settings()
