import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import Float
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class MatchTelemetry(Base):
    __tablename__ = "match_telemetries"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    match_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    timestamp = Column(
        Integer,
        nullable=False  # match second
    )

    team_name = Column(
        String(100),
        nullable=False
    )

    x = Column(
        Float,
        nullable=False
    )

    y = Column(
        Float,
        nullable=False
    )
