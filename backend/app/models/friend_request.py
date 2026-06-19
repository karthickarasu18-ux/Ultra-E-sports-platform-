import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class FriendRequest(Base):
    __tablename__ = "friend_requests"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    sender_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    receiver_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    status = Column(
        String(20),
        default="pending"
    )