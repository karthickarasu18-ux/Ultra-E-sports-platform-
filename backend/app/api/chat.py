from fastapi import APIRouter
from fastapi import Depends

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.chat import ChatMessage
from app.schemas.chat import ChatRequest

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@router.post("/send")
def send_message(
    request: ChatRequest,
    db: Session = Depends(get_db)
):

    chat = ChatMessage(
        user_id=request.user_id,
        username=request.username,
        room=request.room,
        message=request.message
    )

    db.add(chat)
    db.commit()

    return {
        "message": "Chat Sent"
    }


@router.get("/{room}")
def get_room_messages(
    room: str,
    db: Session = Depends(get_db)
):

    messages = db.query(
        ChatMessage
    ).filter(
        ChatMessage.room == room
    ).all()

    return messages