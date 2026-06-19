import uuid
from sqlalchemy import Column, String, Boolean
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), unique=True, nullable=False)
    phone_number = Column(String(50), nullable=True)
    discord_webhook_url = Column(String(500), nullable=True)
    enable_sms = Column(Boolean, default=True)
    enable_whatsapp = Column(Boolean, default=True)
    enable_discord = Column(Boolean, default=True)
    enable_email = Column(Boolean, default=True)
