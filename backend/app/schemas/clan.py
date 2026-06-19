from pydantic import BaseModel
from typing import Optional


class ClanCreate(BaseModel):
    name: str
    description: str
    owner_id: str
    banner_url: Optional[str] = None


class JoinClan(BaseModel):
    clan_id: str
    user_id: str


class ApplyClan(BaseModel):
    user_id: str
    message: Optional[str] = "I want to join your clan"


class RespondApplication(BaseModel):
    response: str  # approved, rejected


class RoleUpdate(BaseModel):
    role: str  # officer, member, owner, kick