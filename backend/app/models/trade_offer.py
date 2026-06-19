import uuid
from sqlalchemy import Column, String
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base

class TradeOffer(Base):
    __tablename__ = "trade_offers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sender_id = Column(UUID(as_uuid=True), nullable=False)
    receiver_id = Column(UUID(as_uuid=True), nullable=False)
    offered_inventory_id = Column(UUID(as_uuid=True), nullable=False) # UserInventory ID of sender
    requested_inventory_id = Column(UUID(as_uuid=True), nullable=False) # UserInventory ID of receiver
    status = Column(String(50), default="pending") # pending, accepted, rejected
