import uuid
from sqlalchemy import Column, String, Text, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.core.database import Base

class ExternalNotification(Base):
    __tablename__ = "external_notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=True)
    channel = Column(String(50), nullable=False) # SMS, WhatsApp, Discord, Email
    recipient = Column(String(500), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(50), default="dispatched")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
