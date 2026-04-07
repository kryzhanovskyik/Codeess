from fastapi import FastAPI
import uvicorn


from src.api.auth import router as auth_router
from src.api.projects import router as projects_router
from src.api.modules import router as modules_router


app = FastAPI()
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(modules_router)


@app.get("/")
async def root():
    return "Hello World!"


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", reload=True)
