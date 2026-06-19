from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SuperChatCreate(BaseModel):
    stream_id: str
    username: str
    amount: int
    message: str


class SuperChatResponse(BaseModel):
    id: str
    stream_id: str
    username: str
    amount: int
    message: str
    created_at: datetime
