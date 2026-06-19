from pydantic import BaseModel


class GenerateBracket(BaseModel):
    tournament_id: str


class BracketResult(BaseModel):
    bracket_id: str
    winner_team_id: str