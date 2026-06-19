from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.reward import Reward

from app.schemas.reward import AssignReward

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


@router.post("/assign")
def assign_reward(
    request: AssignReward,
    db: Session = Depends(get_db)
):

    reward = Reward(
        user_id=UUID(request.user_id),
        reward_name=request.reward_name,
        reward_points=request.reward_points
    )

    db.add(reward)
    db.commit()

    return {
        "message": "Reward Assigned"
    }


@router.get("/{user_id}")
def get_rewards(
    user_id: str,
    db: Session = Depends(get_db)
):

    rewards = db.query(
        Reward
    ).filter(
        Reward.user_id ==
        UUID(user_id)
    ).all()

    return rewards