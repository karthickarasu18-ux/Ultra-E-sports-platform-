import uuid
from sqlalchemy import Column, String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class PremiumSubscription(Base):
    __tablename__ = "premium_subscriptions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False)
    subscription_type = Column(String(50), nullable=False) # battle_pass, premium
    expires_at = Column(DateTime, nullable=False)
    status = Column(String(50), default="active")
