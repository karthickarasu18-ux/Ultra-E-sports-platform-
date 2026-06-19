from pydantic import BaseModel


class BanUserRequest(BaseModel):
    user_id: str
    reason: str