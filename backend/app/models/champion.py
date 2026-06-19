import uuid

from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class Champion(Base):
    __tablename__ = "champions"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    tournament_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )

    team_id = Column(
        UUID(as_uuid=True),
        nullable=False
    )