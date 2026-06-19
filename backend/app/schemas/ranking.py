from pydantic import BaseModel
from typing import Optional


class RankingUpdate(BaseModel):
    user_id: str
    result: Optional[str] = None
    region: Optional[str] = None
    country: Optional[str] = None