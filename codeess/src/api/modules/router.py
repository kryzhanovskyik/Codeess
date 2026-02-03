from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID

from db.session import get_db
from api.modules.models import Module
from api.projects.models import Project
from api.modules.schemas import ModulePostSchema, ModuleSchema


router = APIRouter(prefix="/projects/{project_id}/modules", tags=["Modules"])


@router.post("", response_model=ModuleSchema)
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