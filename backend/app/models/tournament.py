import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Integer
from sqlalchemy import Date
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Tournament(Base):
    __tablename__ = "tournaments"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    name = Column(
        String(200),
        nullable=False
    )

    game = Column(
        String(100),
        nullable=False
    )

    max_teams = Column(
        Integer,
        nullable=False
    )

    prize_pool = Column(
        Integer,
        default=0
    )

    banner_url = Column(
        String(255),
        nullable=True
    )

    status = Column(
        String(50),
        default="upcoming"
    )

    format = Column(
        String(50),
        default="squad"
    )

    registration_start_date = Column(Date, nullable=True)
    registration_end_date = Column(Date, nullable=True)
    match_date = Column(Date, nullable=True)