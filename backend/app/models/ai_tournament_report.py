import uuid
from sqlalchemy import Column, String, Text, DateTime
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
from app.core.database import Base

class AITournamentReport(Base):
    __tablename__ = "ai_tournament_reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tournament_id = Column(String(100), nullable=False, unique=True)
    title = Column(String(200), nullable=False)
    report_text = Column(Text, nullable=False)
    generated_at = Column(DateTime, default=datetime.utcnow)
