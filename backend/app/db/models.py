from sqlalchemy import Column, String, Integer, BigInteger, Boolean, DateTime, Text, Enum, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base

class UserRole(str, enum.Enum):
    admin = "admin"
    researcher = "researcher"
    viewer = "viewer"

class ProjectStatus(str, enum.Enum):
    active = "active"
    archived = "archived"
    deleted = "deleted"

class RunStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    failed = "failed"

class EdgeDetector(str, enum.Enum):
    sobel = "sobel"
    canny = "canny"
    log = "log"
    hybrid = "hybrid"

class KDF(str, enum.Enum):
    pbkdf2 = "pbkdf2"
    argon2id = "argon2id"

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)  # UUID as string
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    display_name = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.researcher)
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    failed_logins = Column(Integer, default=0)
    locked_until = Column(DateTime(timezone=True), nullable=True)
    api_key_hash = Column(String, unique=True, nullable=True)
    storage_quota_mb = Column(Integer, default=1024)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")

class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum(ProjectStatus), nullable=False, default=ProjectStatus.active)
    cover_key = Column(String, nullable=True)  # MinIO object key
    thumbnail_key = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    owner = relationship("User", back_populates="projects")
    embed_runs = relationship("EmbedRun", back_populates="project", cascade="all, delete-orphan")

class EmbedRun(Base):
    __tablename__ = "embed_runs"

    id = Column(String, primary_key=True, index=True)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    run_number = Column(Integer, nullable=False)
    status = Column(Enum(RunStatus), nullable=False, default=RunStatus.pending)
    task_id = Column(String, nullable=True)  # Celery task ID
    edge_detector = Column(Enum(EdgeDetector), nullable=False)
    embed_strength = Column(String, nullable=True)  # Float as string for simplicity
    kdf = Column(Enum(KDF), nullable=False, default=KDF.pbkdf2)
    kdf_iterations = Column(Integer, default=100000)
    salt_hex = Column(String, nullable=False)
    iv_hex = Column(String, nullable=False)
    payload_key = Column(String, nullable=True)  # MinIO key for payload
    stego_key = Column(String, nullable=True)   # MinIO key for stego image
    payload_size_bytes = Column(BigInteger, nullable=True)
    capacity_bytes = Column(BigInteger, nullable=True)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    project = relationship("Project", back_populates="embed_runs")
    metrics = relationship("Metrics", back_populates="run", uselist=False, cascade="all, delete-orphan")

class Metrics(Base):
    __tablename__ = "metrics"

    id = Column(String, primary_key=True, index=True)
    run_id = Column(String, ForeignKey("embed_runs.id"), nullable=False)
    psnr_db = Column(String, nullable=False)  # Float as string
    ssim = Column(String, nullable=False)
    mse = Column(String, nullable=False)
    ber = Column(String, nullable=False)
    entropy_cover = Column(String, nullable=True)
    entropy_stego = Column(String, nullable=True)
    capacity_pct = Column(String, nullable=True)
    embed_time_s = Column(String, nullable=True)
    histogram_data = Column(String, nullable=True)  # JSON string
    heatmap_key = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    run = relationship("EmbedRun", back_populates="metrics")
