from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func
import os
import shutil
from uuid import uuid4

from app.db.base import get_db
from app.db.models import Project, EmbedRun, RunStatus, EdgeDetector, KDF, User
from app.auth.router import get_current_user
from app.core.config import settings

router = APIRouter(
    prefix="/embed",
    tags=["embedding"],
)

# Ensure storage directory exists
os.makedirs(settings.LOCAL_STORAGE_PATH, exist_ok=True)

@router.post("/")
async def embed_image(
    project_id: str,
    cover_image: UploadFile = File(...),
    payload_file: UploadFile = File(...),
    password: str = "",
    edge_detector: EdgeDetector = EdgeDetector.sobel,
    embed_strength: float = 1.0,
    kdf: KDF = KDF.pbkdf2,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify project belongs to user
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Save uploaded files to local storage
    cover_filename = f"{uuid4()}_{cover_image.filename}"
    payload_filename = f"{uuid4()}_{payload_file.filename}"
    cover_path = os.path.join(settings.LOCAL_STORAGE_PATH, cover_filename)
    payload_path = os.path.join(settings.LOCAL_STORAGE_PATH, payload_filename)

    with open(cover_path, "wb") as buffer:
        shutil.copyfileobj(cover_image.file, buffer)
    with open(payload_path, "wb") as buffer:
        shutil.copyfileobj(payload_file.file, buffer)

    # Create EmbedRun record (we are not actually doing steganography here)
    new_run = EmbedRun(
        id=str(uuid4()),
        project_id=project_id,
        run_number=len(db.query(EmbedRun).filter(EmbedRun.project_id == project_id).all()) + 1,
        status=RunStatus.done,  # We'll set to done immediately for demo
        edge_detector=edge_detector,
        embed_strength=str(embed_strength),
        kdf=kdf,
        kdf_iterations=100000,
        salt_hex="0" * 64,  # Dummy salt
        iv_hex="0" * 64,    # Dummy IV
        payload_key=payload_filename,
        stego_key=cover_filename,  # In reality, this would be the stego image
        payload_size_bytes=os.path.getsize(payload_path),
        capacity_bytes=os.path.getsize(cover_path) * 3,  # Dummy capacity
        error_message=None,
        started_at=func.now(),
        completed_at=func.now(),
    )
    db.add(new_run)
    db.commit()
    db.refresh(new_run)

    # In a real app, we would return a task ID and then have a Celery worker process it.
    # For this demo, we return the run ID and a dummy stego image URL.
    return {
        "run_id": new_run.id,
        "stego_image_url": f"/local_store/{cover_filename}",
        "message": "Embedding completed (demo)",
    }

# We'll also create a simple endpoint to serve stored files (for demo purposes)
# In production, you would use a proper web server or signed URLs.
from fastapi.responses import FileResponse

@router.get("/local_store/{filename}")
async def get_stored_file(filename: str):
    file_path = os.path.join(settings.LOCAL_STORAGE_PATH, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)
