from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.base import get_db
from app.db.models import Project, User
from app.auth.router import get_current_user

router = APIRouter(
    prefix="/projects",
    tags=["projects"],
)

@router.post("/", response_model=dict)
def create_project(project: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    new_project = Project(
        id=str(len(db.query(Project).all()) + 1),  # Simple ID generation, not production ready
        user_id=current_user.id,
        name=project["name"],
        description=project.get("description", ""),
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return {"id": new_project.id, "name": new_project.name, "created_at": new_project.created_at}

@router.get("/", response_model=List[dict])
def list_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    projects = db.query(Project).filter(Project.user_id == current_user.id).all()
    return [{"id": p.id, "name": p.name, "description": p.description, "created_at": p.created_at} for p in projects]

@router.get("/{project_id}", response_model=dict)
def get_project(project_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"id": project.id, "name": project.name, "description": project.description, "created_at": project.created_at}

@router.put("/{project_id}", response_model=dict)
def update_project(project_id: str, project_update: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project.name = project_update.get("name", project.name)
    project.description = project_update.get("description", project.description)
    db.commit()
    db.refresh(project)
    return {"id": project.id, "name": project.name, "description": project.description}

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()
    return None
