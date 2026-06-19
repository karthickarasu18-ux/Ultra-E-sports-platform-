import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class KillFeedEvent(Base):
    __tablename__ = "kill_feed_events"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    match_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    killer_name = Column(
        String(100),
        nullable=False
    )

    victim_name = Column(
        String(100),
        nullable=False
    )

    weapon = Column(
        String(50),
        default="unknown"
    )

    timestamp = Column(
        Integer,
        nullable=False  # match second
    )
