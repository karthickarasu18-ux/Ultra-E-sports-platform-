from pydantic import BaseModel
from typing import Optional
from datetime import date

class TournamentCreate(BaseModel):
    name: str
    game: str
    max_teams: int
    prize_pool: int
    stream_url: Optional[str] = None
    banner_url: Optional[str] = None
    format: str = "squad"
    registration_start_date: Optional[date] = None
    registration_end_date: Optional[date] = None
    match_date: Optional[date] = None


class TournamentResponse(BaseModel):
    id: str
    name: str
    game: str
    max_teams: int
    prize_pool: int
    status: str
    banner_url: Optional[str] = None
    format: str
    registration_start_date: Optional[date] = None
    registration_end_date: Optional[date] = None
    match_date: Optional[date] = None