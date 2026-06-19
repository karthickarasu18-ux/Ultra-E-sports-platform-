import uuid
from sqlalchemy import Column, String, Boolean, JSON
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class Poll(Base):
    __tablename__ = "polls"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question = Column(String(500), nullable=False)
    options = Column(JSON, nullable=False, default=list) # e.g. ["Map 1", "Map 2", "Map 3"]
    votes = Column(JSON, nullable=False, default=dict) # e.g. {"0": 12, "1": 42}
    voter_ids = Column(JSON, nullable=False, default=list) # e.g. ["uuid1", "uuid2"]
    is_active = Column(Boolean, default=True)
