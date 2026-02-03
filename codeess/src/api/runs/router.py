from fastapi import APIRouter, Depends

from app.interpreter.runner import run_from_json
from api.runs.schemas import RunResultSchema


router = APIRouter(prefix="/run", tags=["Runs"])


@router.post("", response_model=RunResultSchema)
def run_program(ast: dict):
    runtime = run_from_json(ast)
    return {
        "output": runtime.output,
        "variables": runtime.variables,
    }