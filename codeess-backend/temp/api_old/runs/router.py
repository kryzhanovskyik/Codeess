from fastapi import APIRouter, Depends, HTTPException
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.orm import Session
from celery.result import AsyncResult

from api.modules.models import Module
from api.runs.models import Run
from temp.workers.run_module import run_module_task
from db.session import get_db
from api.runs.schemas import RunPostSchema, RunSchema

router = APIRouter(prefix="/modules", tags=["Runs"])


@router.post("/{module_id}/run", response_model=RunPostSchema, status_code=202)
def run_module(
    module_id: UUID,
    db: Session = Depends(get_db),
):
    module = db.get(Module, module_id)
    if not module:
        raise HTTPException(404, "Module not found")

    run = Run(module_id=module_id)
    db.add(run)
    db.commit()
    db.refresh(run)

    run_module_task.delay(str(run.id))

    return run

@router.get("/runs/{run_id}", response_model=RunSchema)
def get_run(run_id: UUID, db: Session = Depends(get_db)):
    run = db.get(Run, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run