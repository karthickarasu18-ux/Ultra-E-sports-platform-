import uuid
from sqlalchemy import Column, String, Boolean, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.core.database import Base

class SessionFingerprint(Base):
    __tablename__ = "session_fingerprints"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False)
    token = Column(String(500), nullable=False)
    ip_address = Column(String(100), nullable=False)
    user_agent = Column(String(250), nullable=False)
    browser_fingerprint = Column(String(200), nullable=False)
    is_trusted = Column(Boolean, default=True)
    is_anomaly = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
