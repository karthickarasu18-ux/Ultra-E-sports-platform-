import uuid
from sqlalchemy import Column, String, Integer, Float, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime

from app.core.database import Base

class StreamClip(Base):
    __tablename__ = "stream_clips"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    stream_id = Column(UUID(as_uuid=True), nullable=False)
    title = Column(String(200), nullable=False)
    timestamp_start = Column(String(50), nullable=False)
    ai_confidence = Column(Float, nullable=False)
    views = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
