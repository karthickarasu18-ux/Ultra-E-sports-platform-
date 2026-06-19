import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class ClanWar(Base):
    __tablename__ = "clan_wars"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    clan1_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    clan2_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    winner_clan_id = Column(
        UUID(as_uuid=True),
        nullable=True
    )

    status = Column(
        String(50),
        default="scheduled"
    )