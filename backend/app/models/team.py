import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Team(Base):
    __tablename__ = "teams"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    team_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    logo_url = Column(
        String(500),
        nullable=True
    )

    captain_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )