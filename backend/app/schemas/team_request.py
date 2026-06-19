from pydantic import BaseModel


class JoinTeamRequest(BaseModel):
    team_id: str


class ApproveRequest(BaseModel):
    request_id: str