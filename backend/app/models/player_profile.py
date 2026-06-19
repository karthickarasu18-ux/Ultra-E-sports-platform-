import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class PlayerProfile(Base):
    __tablename__ = "player_profiles"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        unique=True,
        nullable=False
    )

    matches_played = Column(
        Integer,
        default=0
    )

    matches_won = Column(
        Integer,
        default=0
    )

    tournaments_played = Column(
        Integer,
        default=0
    )

    achievements = Column(
        String(255),
        default=""
    )