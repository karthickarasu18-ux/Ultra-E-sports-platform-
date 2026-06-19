from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.wallet import Wallet
from app.models.transaction import Transaction

from app.schemas.payment import TournamentPayment

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/pay-entry-fee")
def pay_entry_fee(
    request: TournamentPayment,
    db: Session = Depends(get_db)
):

    wallet = db.query(
        Wallet
    ).filter(
        Wallet.user_id ==
        UUID(request.user_id)
    ).first()

    if not wallet:
        raise HTTPException(
            status_code=404,
            detail="Wallet not found"
        )

    if wallet.balance < request.amount:
        raise HTTPException(
            status_code=400,
            detail="Insufficient balance"
        )

    wallet.balance -= request.amount

    transaction = Transaction(
        user_id=UUID(
            request.user_id
        ),
        amount=request.amount,
        transaction_type="entry_fee"
    )

    db.add(transaction)

    # Write to audit logs
    from app.models.audit_log import AuditLog
    log = AuditLog(
        action="TOURNAMENT_PAYMENT",
        details=f"User {request.user_id} paid tournament entry fee: ₹{request.amount}"
    )
    db.add(log)

    db.commit()

    return {
        "message": "Entry Fee Paid Successfully",
        "remaining_balance": wallet.balance
    }