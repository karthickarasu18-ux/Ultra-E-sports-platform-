import uuid
from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base

class PlayerContract(Base):
    __tablename__ = "player_contracts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    player_id = Column(UUID(as_uuid=True), nullable=False)
    clan_id = Column(UUID(as_uuid=True), nullable=False)
    team_name = Column(String(255), nullable=False)
    role = Column(String(100), nullable=False)
    salary = Column(String(100), nullable=False)
    status = Column(String(50), default="pending")  # pending, accepted, rejected
    created_at = Column(DateTime(timezone=True), server_default=func.now())
