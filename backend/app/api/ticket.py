from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.ticket import Ticket
from app.models.user_ticket import UserTicket

from app.schemas.ticket import (
    CreateTicket,
    BuyTicket
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/create")
def create_ticket(
    request: CreateTicket,
    db: Session = Depends(get_db)
):

    ticket = Ticket(
        tournament_id=UUID(request.tournament_id),
        ticket_type=request.ticket_type,
        price=request.price
    )

    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    return {
        "message": "Ticket Created",
        "ticket_id": str(ticket.id)
    }


@router.post("/buy")
def buy_ticket(
    request: BuyTicket,
    db: Session = Depends(get_db)
):

    ticket = db.query(Ticket).filter(
        Ticket.id == UUID(request.ticket_id)
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    from app.models.wallet import Wallet
    from app.models.transaction import Transaction
    from app.models.audit_log import AuditLog

    # Check and deduct wallet credits
    wallet = db.query(Wallet).filter(Wallet.user_id == UUID(request.user_id)).first()
    if not wallet:
        wallet = Wallet(user_id=UUID(request.user_id), balance=0)
        db.add(wallet)
        db.flush()

    if wallet.balance < ticket.price:
        raise HTTPException(
            status_code=400,
            detail="Insufficient wallet credits"
        )

    wallet.balance -= ticket.price

    # Add transaction record
    tx = Transaction(
        user_id=UUID(request.user_id),
        amount=ticket.price,
        transaction_type="ticket_purchase"
    )
    db.add(tx)

    # Add user ticket record
    user_ticket = UserTicket(
        user_id=UUID(request.user_id),
        ticket_id=UUID(request.ticket_id)
    )
    db.add(user_ticket)

    # Log to audit logs
    log = AuditLog(
        action="TICKET_PURCHASE",
        details=f"User {request.user_id} bought ticket {request.ticket_id} for ₹{ticket.price}."
    )
    db.add(log)

    db.commit()

    return {
        "message": "Ticket Purchased",
        "remaining_balance": wallet.balance
    }


@router.get("/user/{user_id}")
def get_user_tickets(
    user_id: str,
    db: Session = Depends(get_db)
):

    tickets = db.query(
        UserTicket
    ).filter(
        UserTicket.user_id == UUID(user_id)
    ).all()

    return tickets