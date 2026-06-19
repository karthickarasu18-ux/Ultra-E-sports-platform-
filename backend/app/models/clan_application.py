import uuid
from datetime import datetime

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class ClanApplication(Base):
    __tablename__ = "clan_applications"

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

    message = Column(
        String(255),
        default="I want to join your clan"
    )

    status = Column(
        String(50),
        default="pending"  # pending, approved, rejected
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )
