import uuid
from sqlalchemy import Column, String, Integer, Text
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from app.core.database import Base

class AIPlayerAnalysis(Base):
    __tablename__ = "ai_player_analysis"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(String(100), nullable=False, unique=True)
    role = Column(String(100), nullable=False)
    accuracy = Column(Integer, nullable=False)
    headshot_percentage = Column(Integer, nullable=False)
    win_rate = Column(Integer, nullable=False)
    
    # Store kd_trend as a simple comma-separated string for compatibility, 
    # e.g., "1.2,1.5,1.8,1.4,2.0"
    kd_trend_csv = Column(String(255), nullable=False)
    
    recommendation = Column(Text, nullable=False)
