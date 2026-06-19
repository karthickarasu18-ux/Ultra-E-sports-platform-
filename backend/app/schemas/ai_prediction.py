from pydantic import BaseModel
from typing import Optional


class PredictMatchRequest(BaseModel):
    team1_name: str
    team2_name: str


class AIChatRequest(BaseModel):
    message: str
    user_id: Optional[str] = None


class ScoreVerificationRequest(BaseModel):
    match_id: str
    team1_score: int
    team2_score: int
    screenshot_url: str


class AntiCheatScanRequest(BaseModel):
    user_id: str