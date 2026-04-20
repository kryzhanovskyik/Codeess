from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from src.cache import cache
from src.config import settings
from src.api.auth import router as auth_router
from src.api.projects import router as projects_router
from src.api.modules import router as modules_router
from src.api.runs import router as runs_router
from src.api.schedules import router as schedules_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await cache.close()


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(modules_router)
app.include_router(runs_router)
app.include_router(schedules_router)


@app.get("/")
async def root():
    return "Hello World!"


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", reload=False)
