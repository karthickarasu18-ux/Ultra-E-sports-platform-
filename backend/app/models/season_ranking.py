import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class SeasonRanking(Base):
    __tablename__ = "season_rankings"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    season_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    user_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    points = Column(
        Integer,
        default=0
    )