from pydantic import BaseModel


class TournamentRegister(BaseModel):
    tournament_id: str