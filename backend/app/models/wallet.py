import uuid

from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id = Column(
        UUID(as_uuid=True),
        unique=True,
        nullable=False
    )

    balance = Column(
        Integer,
        default=0
    )