import uuid
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class MatchPrediction(Base):
    __tablename__ = "match_predictions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    match_id = Column(UUID(as_uuid=True), nullable=False)
    voter_id = Column(UUID(as_uuid=True), nullable=False)
    predicted_winner_team_id = Column(UUID(as_uuid=True), nullable=False)
