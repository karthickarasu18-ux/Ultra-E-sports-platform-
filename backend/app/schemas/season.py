from pydantic import BaseModel


class CreateSeason(BaseModel):
    name: str


class AddSeasonPoints(BaseModel):
    season_id: str
    user_id: str
    points: int