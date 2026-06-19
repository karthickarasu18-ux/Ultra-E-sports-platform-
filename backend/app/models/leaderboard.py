import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Leaderboard(Base):
    __tablename__ = "leaderboards"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    team_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    wins = Column(
        Integer,
        default=0
    )

    losses = Column(
        Integer,
        default=0
    )

    points = Column(
        Integer,
        default=0
    )