from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.badge import Badge
from app.models.user_badge import UserBadge

from app.schemas.badge import (
    CreateBadge,
    AssignBadge
)

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_badge(
    request: CreateBadge,
    db: Session = Depends(get_db)
):

    badge = Badge(
        name=request.name,
        description=request.description
    )

    db.add(badge)
    db.commit()
    db.refresh(badge)

    return {
        "message": "Badge Created",
        "badge_id": str(badge.id)
    }


@router.post("/assign")
def assign_badge(
    request: AssignBadge,
    db: Session = Depends(get_db)
):

    user_badge = UserBadge(
        user_id=UUID(request.user_id),
        badge_id=UUID(request.badge_id)
    )

    db.add(user_badge)
    db.commit()

    return {
        "message": "Badge Assigned"
    }


@router.get("/user/{user_id}")
def get_user_badges(
    user_id: str,
    db: Session = Depends(get_db)
):

    badges = db.query(
        UserBadge
    ).filter(
        UserBadge.user_id ==
        UUID(user_id)
    ).all()

    return badges