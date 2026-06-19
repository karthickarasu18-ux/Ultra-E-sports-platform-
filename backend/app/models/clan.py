import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Integer
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Clan(Base):
    __tablename__ = "clans"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    description = Column(
        String(255)
    )

    banner_url = Column(
        String(255),
        nullable=True
    )

    clan_xp = Column(
        Integer,
        default=0
    )

    clan_rank = Column(
        Integer,
        default=0
    )

    owner_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )