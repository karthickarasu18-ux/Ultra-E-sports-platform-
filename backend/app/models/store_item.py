import uuid
from sqlalchemy import Column, String, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class StoreItem(Base):
    __tablename__ = "store_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    cost = Column(Integer, default=0) # cost in cash credits (INR)
    category = Column(String(50), nullable=False) # Cosmetics, Passes, Customizations
