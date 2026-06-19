import uuid

from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class UserTicket(Base):
    __tablename__ = "user_tickets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    ticket_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    status = Column(
        String(50),
        default="active"
    )