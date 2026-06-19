from pydantic import BaseModel

class ContractOfferRequest(BaseModel):
    player_id: str
    clan_id: str
    team_name: str
    role: str
    salary: str

class ContractResponseRequest(BaseModel):
    response: str  # accepted or rejected
