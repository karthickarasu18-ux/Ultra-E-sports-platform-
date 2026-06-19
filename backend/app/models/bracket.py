import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Bracket(Base):
    __tablename__ = "brackets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    tournament_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    round_name = Column(
        String(50),
        nullable=False
    )

    team1_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    team2_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    winner_team_id = Column(
        UUID(as_uuid=True),
        nullable=True
    )

    status = Column(
        String(50),
        default="scheduled"
    )