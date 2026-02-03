from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime, timezone

from db.session import get_db
from api.projects.models import Project
from api.projects.schemas import ProjectPostSchema, ProjectSchema, ProjectDeleteSchema


router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post("", response_model=ProjectSchema, status_code=201)
def create_project(data: ProjectPostSchema, db: Session = Depends(get_db)):
    project = Project(name=data.name)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

@router.get("", response_model=list[ProjectSchema])
def read_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).all()
    return projects

@router.get("/{project_id}", response_model=ProjectSchema)
def read_project(project_id: UUID, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    return project

@router.delete("/{project_id}", response_model=ProjectDeleteSchema)
def delete_project(project_id: UUID, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    deleted_at = datetime.now(timezone.utc)
    response = ProjectDeleteSchema(
        id=project.id,
        name=project.name,
        deleted_at=deleted_at
    )

    db.delete(project)
    db.commit()
    return response