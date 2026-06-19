from pydantic import BaseModel


class CreateClanWar(BaseModel):
    clan1_id: str
    clan2_id: str


class SubmitClanWarResult(BaseModel):
    war_id: str
    winner_clan_id: str