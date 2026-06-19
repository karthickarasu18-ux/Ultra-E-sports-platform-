from pydantic import BaseModel


class CreateTicket(BaseModel):
    tournament_id: str
    ticket_type: str
    price: int


class BuyTicket(BaseModel):
    user_id: str
    ticket_id: str