import uuid

from sqlalchemy import Column, String, Boolean
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    username = Column(
        String(100),
        unique=True,
        nullable=False
    )

    email = Column(
        String(150),
        unique=True,
        nullable=False
    )

    password_hash = Column(
        String,
        nullable=False
    )

    role = Column(
        String(50),
        default="player"
    )

    mfa_enabled = Column(
        Boolean,
        default=False
    )

    mfa_secret = Column(
        String(100),
        nullable=True
    )

    referral_code = Column(
        String(20),
        unique=True,
        nullable=True
    )

    referred_by = Column(
        String(20),
        nullable=True
    )