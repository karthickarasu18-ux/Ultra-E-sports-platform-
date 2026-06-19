from pydantic import BaseModel


class SendFriendRequest(BaseModel):
    sender_id: str
    receiver_id: str


class AcceptFriendRequest(BaseModel):
    request_id: str