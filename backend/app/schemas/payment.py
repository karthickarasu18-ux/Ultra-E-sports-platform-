from pydantic import BaseModel


class TournamentPayment(BaseModel):
    user_id: str
    tournament_id: str
    amount: int