import uuid
from datetime import date

from sqlalchemy import Column
from sqlalchemy import Date
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class ClanCheckIn(Base):
    __tablename__ = "clan_checkins"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    clan_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    user_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    checkin_date = Column(
        Date,
        default=date.today,
        nullable=False
    )
