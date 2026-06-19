from pydantic import BaseModel


class TeamCreate(BaseModel):
    team_name: str
    logo_url: str | None = None