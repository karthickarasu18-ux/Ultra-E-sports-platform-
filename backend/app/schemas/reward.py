from pydantic import BaseModel


class AssignReward(BaseModel):
    user_id: str
    reward_name: str
    reward_points: int