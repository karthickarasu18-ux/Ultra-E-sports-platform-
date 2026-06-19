import uuid
from sqlalchemy import Column, Integer
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class FantasyRoster(Base):
    __tablename__ = "fantasy_rosters"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False)
    tournament_id = Column(UUID(as_uuid=True), nullable=False)
    player1_id = Column(UUID(as_uuid=True), nullable=False)
    player2_id = Column(UUID(as_uuid=True), nullable=False)
    player3_id = Column(UUID(as_uuid=True), nullable=False)
    points = Column(Integer, default=0)
