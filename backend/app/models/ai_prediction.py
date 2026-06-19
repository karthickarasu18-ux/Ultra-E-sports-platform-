import uuid

from sqlalchemy import Column, String, Float, Text
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class AIPrediction(Base):
    __tablename__ = "ai_predictions"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    team1_name = Column(
        String(100),
        nullable=False
    )

    team2_name = Column(
        String(100),
        nullable=False
    )

    predicted_winner = Column(
        String(100),
        nullable=False
    )

    confidence = Column(
        Float,
        default=50.0
    )

    analysis = Column(
        Text,
        nullable=True
    )