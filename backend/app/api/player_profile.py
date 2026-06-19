from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.player_profile import PlayerProfile

from app.schemas.player_profile import (
    UpdateProfile
)

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


@router.post("/create/{user_id}")
def create_profile(
    user_id: str,
    db: Session = Depends(get_db)
):

    profile = PlayerProfile(
        user_id=UUID(user_id)
    )

    db.add(profile)
    db.commit()

    return {
        "message": "Profile Created"
    }


@router.get("/{user_id}")
def get_profile(
    user_id: str,
    db: Session = Depends(get_db)
):

    profile = db.query(
        PlayerProfile
    ).filter(
        PlayerProfile.user_id ==
        UUID(user_id)
    ).first()

    if not profile:
        return {
            "message": "Profile not found"
        }

    win_rate = 0

    if profile.matches_played > 0:
        win_rate = (
            profile.matches_won /
            profile.matches_played
        ) * 100

    return {
        "matches_played":
            profile.matches_played,

        "matches_won":
            profile.matches_won,

        "tournaments_played":
            profile.tournaments_played,

        "win_rate":
            round(win_rate, 2),

        "achievements":
            profile.achievements
    }


@router.put("/achievement")
def add_achievement(
    request: UpdateProfile,
    db: Session = Depends(get_db)
):

    profile = db.query(
        PlayerProfile
    ).filter(
        PlayerProfile.user_id ==
        UUID(request.user_id)
    ).first()

    if not profile:
        return {
            "message": "Profile not found"
        }

    profile.achievements = (
        profile.achievements +
        ", " +
        request.achievement
    )

    db.commit()

    return {
        "message": "Achievement Added"
    }