import uuid
from datetime import datetime

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class ClanAchievement(Base):
    __tablename__ = "clan_achievements"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    clan_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    title = Column(
        String(100),
        nullable=False
    )

    description = Column(
        String(255),
        default=""
    )

    unlocked_at = Column(
        DateTime,
        default=datetime.utcnow
    )
