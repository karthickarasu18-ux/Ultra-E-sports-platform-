import uuid
from datetime import datetime

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Ranking(Base):
    __tablename__ = "rankings"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        nullable=False,
        unique=True
    )

    mmr = Column(
        Integer,
        default=1000
    )

    wins = Column(
        Integer,
        default=0
    )

    losses = Column(
        Integer,
        default=0
    )

    rank = Column(
        String(50),
        default="Silver"
    )

    region = Column(
        String(50),
        default="NA"
    )

    country = Column(
        String(50),
        default="US"
    )

    last_active = Column(
        DateTime,
        default=datetime.utcnow
    )

    decayed_mmr = Column(
        Integer,
        default=0
    )