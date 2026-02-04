from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime, timezone

from db.session import get_db
from api.modules.models import Module
from api.projects.models import Project
from api.modules.schemas import ModulePostSchema, ModuleSchema, ModuleDeleteSchema


router = APIRouter(prefix="/projects/{project_id}/modules", tags=["Modules"])


@router.post("", response_model=ModuleSchema, status_code=201)
def create_module(
    project_id: UUID,
    data: ModulePostSchema,
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    module = Module(
        name=data.name,
        ast_json=data.ast_json,
        project=project,
    )

    db.add(module)
    db.commit()
    db.refresh(module)
    return module

@router.get("", response_model=list[ModuleSchema])
def read_modules(project_id: UUID, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return project.modules

@router.get("/{module_id}", response_model=ModuleSchema)
def read_module(
    project_id: UUID,
    module_id: UUID,
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    module = db.execute(
        select(Module).where(Module.id == module_id, Module.project_id == project_id)
    ).scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=404, 
            detail="Module not found in this project"
        )
    
    return module

@router.delete("/{module_id}", response_model=ModuleDeleteSchema)
def delete_module(
    project_id: UUID,
    module_id: UUID,
    db: Session = Depends(get_db),
):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    module = db.execute(
        select(Module).where(Module.id == module_id, Module.project_id == project_id)
    ).scalar_one_or_none()

    if not module:
        raise HTTPException(
            status_code=404, 
            detail="Module not found in this project"
        )
    
    response = ModuleDeleteSchema(
        id=module_id,
        project_id=project_id,
        name=module.name,
        ast_json=module.ast_json,
        deleted_at=datetime.now(timezone.utc)
    )
    
    db.delete(module)
    db.commit()
    return response