import uuid
from datetime import datetime

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Float
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class BattleRoyaleMatch(Base):
    __tablename__ = "battle_royale_matches"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    tournament_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    room_code = Column(
        String(100),
        nullable=False
    )

    room_password = Column(
        String(100),
        nullable=False
    )

    region = Column(
        String(50),
        default="NA"
    )

    status = Column(
        String(50),
        default="lobby"  # lobby, live, completed
    )

    safe_zone_x = Column(
        Float,
        default=500.0
    )

    safe_zone_y = Column(
        Float,
        default=500.0
    )

    safe_zone_radius = Column(
        Float,
        default=400.0
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )
