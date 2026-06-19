from pydantic import BaseModel


class ChatRequest(BaseModel):
    user_id: str
    username: str
    room: str
    message: str