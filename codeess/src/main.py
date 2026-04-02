from fastapi import FastAPI
from contextlib import asynccontextmanager
from sqlalchemy.orm import close_all_sessions

from api.projects.router import router as projects_router
from api.modules.router import router as modules_router
from api.runs.router import router as runs_router
from db.session import engine
from db.base import Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield
    close_all_sessions()


app = FastAPI(title="Codeess", lifespan=lifespan)
app.include_router(projects_router)
app.include_router(modules_router)
app.include_router(runs_router)