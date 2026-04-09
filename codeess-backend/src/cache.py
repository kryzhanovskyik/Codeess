import json
from typing import Any

from redis.asyncio import ConnectionPool, Redis

from src.config import settings


_pool: ConnectionPool | None = None


def _get_redis() -> Redis:
    global _pool
    if _pool is None:
        _pool = ConnectionPool.from_url(settings.REDIS_CACHE_URL)
    return Redis(connection_pool=_pool)


async def cache_get(key: str) -> Any | None:
    value = await _get_redis().get(key)
    return json.loads(value) if value is not None else None


async def cache_set(key: str, value: Any, ttl: int) -> None:
    await _get_redis().set(key, json.dumps(value), ex=ttl)


async def cache_delete(*keys: str) -> None:
    if keys:
        await _get_redis().delete(*keys)


async def close() -> None:
    global _pool
    if _pool is not None:
        await _pool.aclose()
        _pool = None
