from contextlib import asynccontextmanager

from fastapi import FastAPI
import uvicorn

import src.cache as redis_cache
from src.api.auth import router as auth_router
from src.api.projects import router as projects_router
from src.api.modules import router as modules_router
from src.api.runs import router as runs_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await redis_cache.close()


app = FastAPI(lifespan=lifespan)
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(modules_router)
app.include_router(runs_router)


@app.get("/")
async def root():
    return "Hello World!"


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", reload=True)
