from pydantic import BaseModel
from typing import Optional

class FantasyRosterCreate(BaseModel):
    user_id: str
    tournament_id: str
    player1_id: str
    player2_id: str
    player3_id: str

class FantasyRosterResponse(BaseModel):
    id: str
    user_id: str
    tournament_id: str
    player1_id: str
    player2_id: str
    player3_id: str
    points: int
