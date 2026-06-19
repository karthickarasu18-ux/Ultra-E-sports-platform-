from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.super_chat import SuperChat
from app.models.audit_log import AuditLog

from app.schemas.super_chat import SuperChatCreate

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_super_chat(
    request: SuperChatCreate,
    db: Session = Depends(get_db)
):
    super_chat = SuperChat(
        stream_id=request.stream_id,
        username=request.username,
        amount=request.amount,
        message=request.message
    )

    db.add(super_chat)
    
    # Write to audit logs so it reflects in Admin Dashboard
    log = AuditLog(
        action="SUPER_CHAT",
        details=f"User '{request.username}' sent a paid Super Chat of ₹{request.amount} on stream {request.stream_id}. Message: {request.message}"
    )
    db.add(log)

    db.commit()
    db.refresh(super_chat)

    return {
        "message": "Super Chat Created",
        "super_chat_id": str(super_chat.id)
    }


@router.get("/{stream_id}")
def get_super_chats(
    stream_id: str,
    db: Session = Depends(get_db)
):
    chats = db.query(
        SuperChat
    ).filter(
        SuperChat.stream_id == stream_id
    ).order_by(
        SuperChat.created_at.asc()
    ).all()

    result = []
    for chat in chats:
        result.append(
            {
                "id": str(chat.id),
                "stream_id": chat.stream_id,
                "username": chat.username,
                "amount": chat.amount,
                "message": chat.message,
                "created_at": chat.created_at.isoformat()
            }
        )

    return result
