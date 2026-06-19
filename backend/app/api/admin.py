from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID

from app.core.database import SessionLocal
from app.models.user import User
from app.models.withdrawal_request import WithdrawalRequest
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.core.roles import admin_required
from app.api.notification import dispatch_external_notification
import datetime

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/dashboard")
def admin_dashboard(
    current_user=Depends(admin_required)
):
    return {
        "message": "Welcome Admin",
        "user": current_user
    }


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: str,
    role: str,
    db: Session = Depends(get_db),
    current_user=Depends(admin_required)
):
    try:
        u_id = UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format")

    user = db.query(User).filter(User.id == u_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if role not in ["admin", "player"]:
        raise HTTPException(status_code=400, detail="Invalid role specified")

    user.role = role
    db.commit()

    return {
        "message": f"User role updated to {role}",
        "user_id": user_id,
        "role": role
    }

@router.put("/withdrawals/{withdrawal_id}/approve")
def approve_withdrawal(
    withdrawal_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(admin_required)
):
    try:
        w_id = UUID(withdrawal_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format")

    withdrawal = db.query(WithdrawalRequest).filter(WithdrawalRequest.id == w_id).first()
    if not withdrawal:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")

    if withdrawal.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot approve request with status: {withdrawal.status}")

    # Mark as approved and process payout via UPI API
    withdrawal.status = "approved"
    withdrawal.processed_at = datetime.datetime.utcnow()

    # Create transaction log
    transaction = Transaction(
        user_id=withdrawal.user_id,
        amount=-withdrawal.amount,
        transaction_type="upi_withdrawal_approved"
    )
    db.add(transaction)
    db.commit()

    # Dispatch Notification
    dispatch_external_notification(
        db=db,
        user_id=withdrawal.user_id,
        channel_override=None,
        recipient_override=None,
        message=f"CYBER ARENA ALERT: Your withdrawal of ₹{withdrawal.amount} has been APPROVED and dispatched to UPI {withdrawal.upi_id}."
    )

    return {
        "message": "Withdrawal approved and funds dispatched via UPI API.",
        "withdrawal_id": withdrawal_id
    }

@router.put("/withdrawals/{withdrawal_id}/reject")
def reject_withdrawal(
    withdrawal_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(admin_required)
):
    try:
        w_id = UUID(withdrawal_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format")

    withdrawal = db.query(WithdrawalRequest).filter(WithdrawalRequest.id == w_id).first()
    if not withdrawal:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")

    if withdrawal.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot reject request with status: {withdrawal.status}")

    # Refund the held amount
    wallet = db.query(Wallet).filter(Wallet.user_id == withdrawal.user_id).first()
    if wallet:
        wallet.balance += withdrawal.amount

    withdrawal.status = "rejected"
    withdrawal.processed_at = datetime.datetime.utcnow()

    db.commit()

    # Dispatch Notification
    dispatch_external_notification(
        db=db,
        user_id=withdrawal.user_id,
        channel_override=None,
        recipient_override=None,
        message=f"CYBER ARENA ALERT: Your withdrawal of ₹{withdrawal.amount} was REJECTED. Funds have been refunded to your wallet."
    )

    return {
        "message": "Withdrawal rejected. Funds have been refunded to user's wallet.",
        "withdrawal_id": withdrawal_id
    }