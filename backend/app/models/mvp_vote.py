import uuid
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class MVPVote(Base):
    __tablename__ = "mvp_votes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    match_id = Column(UUID(as_uuid=True), nullable=False)
    voter_id = Column(UUID(as_uuid=True), nullable=False)
    nominee_id = Column(UUID(as_uuid=True), nullable=False) # player user_id
