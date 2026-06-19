from pydantic import BaseModel


class CreateStream(BaseModel):
    tournament_id: str
    title: str
    stream_url: str