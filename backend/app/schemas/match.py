from pydantic import BaseModel


class GenerateMatches(BaseModel):
    tournament_id: str


class MatchResult(BaseModel):
    match_id: str
    winner_team_id: str