import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Integer
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class LiveStream(Base):
    __tablename__ = "live_streams"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    tournament_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    title = Column(
        String(255),
        nullable=False
    )

    stream_url = Column(
        String(500),
        nullable=False
    )

    spectators = Column(
        Integer,
        default=0
    )

    status = Column(
        String(50),
        default="live"
    )