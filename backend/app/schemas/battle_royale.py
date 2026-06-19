from pydantic import BaseModel
from typing import List, Optional


class CreateBRMatch(BaseModel):
    tournament_id: str
    room_code: str
    room_password: str
    region: Optional[str] = "NA"


class JoinBRMatch(BaseModel):
    team_id: str


class IngestTelemetry(BaseModel):
    timestamp: int
    team_name: str
    x: float
    y: float


class IngestKill(BaseModel):
    killer_name: str
    victim_name: str
    weapon: Optional[str] = "unknown"
    timestamp: int


class BRTeamResult(BaseModel):
    team_id: str
    kills: int
    placement: int
    survival_duration: int


class EndBRMatch(BaseModel):
    standings: List[BRTeamResult]
