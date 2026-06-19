from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.user_ban import UserBan
from app.models.audit_log import AuditLog

from app.schemas.moderation import BanUserRequest

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/ban-user")
def ban_user(
    request: BanUserRequest,
    db: Session = Depends(get_db)
):

    ban = UserBan(
        user_id=UUID(request.user_id),
        reason=request.reason
    )

    db.add(ban)

    log = AuditLog(
        action="BAN_USER",
        details=f"User {request.user_id} banned for: {request.reason}"
    )

    db.add(log)

    db.commit()

    return {
        "message": "User Banned Successfully"
    }


@router.post("/unban-user/{user_id}")
def unban_user(
    user_id: str,
    db: Session = Depends(get_db)
):

    bans = db.query(
        UserBan
    ).filter(
        UserBan.user_id == UUID(user_id),
        UserBan.status != "unbanned"
    ).all()

    if not bans:
        raise HTTPException(
            status_code=404,
            detail="Active ban record not found"
        )

    for ban in bans:
        ban.status = "unbanned"

    log = AuditLog(
        action="UNBAN_USER",
        details=f"User {user_id} unbanned"
    )

    db.add(log)

    db.commit()

    return {
        "message": "User Unbanned Successfully"
    }


@router.get("/audit-logs")
def get_logs(
    db: Session = Depends(get_db)
):
    return db.query(AuditLog).all()