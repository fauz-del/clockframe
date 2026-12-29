from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, DateTime, Text
from app.database import Base

class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(String(32), primary_key=True, index=True)  # e.g., cf_89a2f1c4
    creator_handle = Column(String(64), default="@anonymous_creator")
    sha256_hash = Column(String(64), nullable=False)
    original_phash = Column(String(64), nullable=True)
    duration_seconds = Column(Float, nullable=False)
    shield_strength = Column(String(16), nullable=False)
    created_at = Column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

class ProcessingJob(Base):
    __tablename__ = "processing_jobs"

    job_id = Column(String(32), primary_key=True, index=True)
    cert_id = Column(String(32), nullable=True)
    status = Column(String(16), default="queued")  # queued | processing | complete | failed
    progress = Column(Integer, default=0)
    log_message = Column(String(255), default="Initializing pipeline...")
    error_detail = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
