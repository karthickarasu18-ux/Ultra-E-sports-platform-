from pydantic import BaseModel


class CreateBadge(BaseModel):
    name: str
    description: str


class AssignBadge(BaseModel):
    user_id: str
    badge_id: str