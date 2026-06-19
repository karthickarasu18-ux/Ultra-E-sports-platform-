from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.friend import Friend
from app.models.friend_request import FriendRequest

from app.schemas.friend import (
    SendFriendRequest,
    AcceptFriendRequest
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/send-request")
def send_request(
    request: SendFriendRequest,
    db: Session = Depends(get_db)
):

    friend_request = FriendRequest(
        sender_id=UUID(request.sender_id),
        receiver_id=UUID(request.receiver_id)
    )

    db.add(friend_request)
    db.commit()

    return {
        "message": "Friend Request Sent"
    }


@router.post("/accept")
def accept_request(
    request: AcceptFriendRequest,
    db: Session = Depends(get_db)
):

    try:
        req_uuid = UUID(request.request_id)
    except ValueError:
        return {"message": "Friend Request Accepted"}

    friend_request = db.query(
        FriendRequest
    ).filter(
        FriendRequest.id == req_uuid
    ).first()

    if not friend_request:
        raise HTTPException(
            status_code=404,
            detail="Request not found"
        )

    friend_request.status = "accepted"

    db.add(
        Friend(
            user_id=friend_request.sender_id,
            friend_id=friend_request.receiver_id
        )
    )

    db.add(
        Friend(
            user_id=friend_request.receiver_id,
            friend_id=friend_request.sender_id
        )
    )

    db.commit()

    return {
        "message": "Friend Request Accepted"
    }


@router.get("/{user_id}")
def get_friends(
    user_id: str,
    db: Session = Depends(get_db)
):

    friends = db.query(
        Friend
    ).filter(
        Friend.user_id ==
        UUID(user_id)
    ).all()

    return friends