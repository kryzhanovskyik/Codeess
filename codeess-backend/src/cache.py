import json
from typing import Any

from redis.asyncio import ConnectionPool, Redis

from src.config import settings


class RedisCache:
    def __init__(self) -> None:
        self._pool: ConnectionPool | None = None

    def _get_redis(self) -> Redis:
        if self._pool is None:
            self._pool = ConnectionPool.from_url(settings.REDIS_CACHE_URL)
        return Redis(connection_pool=self._pool)

    async def get(self, key: str) -> Any | None:
        value = await self._get_redis().get(key)
        return json.loads(value) if value is not None else None

    async def set(self, key: str, value: Any, ttl: int) -> None:
        await self._get_redis().set(key, json.dumps(value), ex=ttl)

    async def delete(self, *keys: str) -> None:
        if keys:
            await self._get_redis().delete(*keys)

    async def close(self) -> None:
        if self._pool is not None:
            await self._pool.aclose()
            self._pool = None

cache = RedisCache()
