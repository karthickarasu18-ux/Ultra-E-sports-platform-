import uuid
from datetime import datetime

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Integer
from sqlalchemy import DateTime
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class SuperChat(Base):
    __tablename__ = "super_chats"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    stream_id = Column(
        String(100),
        nullable=False
    )

    username = Column(
        String(100),
        nullable=False
    )

    amount = Column(
        Integer,
        nullable=False
    )

    message = Column(
        Text,
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )
