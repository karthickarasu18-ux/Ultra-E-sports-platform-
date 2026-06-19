import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class TournamentRegistration(Base):
    __tablename__ = "tournament_registrations"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    tournament_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    team_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    status = Column(
        String(50),
        default="registered"
    )