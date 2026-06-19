import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class BattleRoyaleParticipant(Base):
    __tablename__ = "battle_royale_participants"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    match_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    team_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    kills = Column(
        Integer,
        default=0
    )

    placement = Column(
        Integer,
        default=0
    )

    survival_duration = Column(
        Integer,
        default=0  # in seconds
    )

    score = Column(
        Integer,
        default=0
    )

    status = Column(
        String(50),
        default="alive"  # alive, eliminated
    )

    eliminated_by = Column(
        String(100),
        nullable=True
    )
