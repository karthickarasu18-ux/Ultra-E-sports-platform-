from uuid import UUID

from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal

from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.withdrawal_request import WithdrawalRequest
from app.api.notification import dispatch_external_notification
import os
import razorpay

try:
    razorpay_client = razorpay.Client(auth=(os.getenv("RAZORPAY_KEY_ID", "mock_key"), os.getenv("RAZORPAY_KEY_SECRET", "mock_secret")))
except Exception:
    razorpay_client = None

from app.schemas.wallet import (
    DepositRequest,
    RazorpayOrderRequest,
    RazorpayVerifyRequest,
    WithdrawalRequest as WithdrawalRequestSchema
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/deposit")
def deposit_money(
    request: DepositRequest,
    db: Session = Depends(get_db)
):

    wallet = db.query(
        Wallet
    ).filter(
        Wallet.user_id ==
        UUID(request.user_id)
    ).first()

    if not wallet:

        wallet = Wallet(
            user_id=UUID(
                request.user_id
            ),
            balance=0
        )

        db.add(wallet)
        db.commit()
        db.refresh(wallet)

    wallet.balance += request.amount

    transaction = Transaction(
        user_id=UUID(
            request.user_id
        ),
        amount=request.amount,
        transaction_type="deposit"
    )

    db.add(transaction)

    # Write to audit logs
    from app.models.audit_log import AuditLog
    log = AuditLog(
        action="WALLET_DEPOSIT",
        details=f"User {request.user_id} deposited: ₹{request.amount}"
    )
    db.add(log)
    db.commit()

    # Dispatch Notification
    dispatch_external_notification(
        db=db,
        user_id=wallet.user_id,
        channel_override=None,
        recipient_override=None,
        message=f"CYBER ARENA ALERT: Your wallet deposit of ₹{request.amount} was successful. Current balance: ₹{wallet.balance}"
    )

    return {
        "message": "Deposit Successful",
        "balance": wallet.balance
    }


@router.post("/create-razorpay-order")
def create_razorpay_order(request: RazorpayOrderRequest, db: Session = Depends(get_db)):
    amount_in_paise = int(request.amount * 100)
    
    # Use real Razorpay API if keys are configured, otherwise simulate
    if razorpay_client and os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_KEY_ID") != "mock_key":
        try:
            data = {
                "amount": amount_in_paise,
                "currency": "INR",
                "payment_capture": 1
            }
            order = razorpay_client.order.create(data=data)
            return {
                "order_id": order["id"],
                "amount": request.amount,
                "currency": "INR",
                "status": "created"
            }
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Razorpay Order Failed: {str(e)}")
    
    # Fallback simulation
    import random
    import string
    order_id = "order_" + "".join(random.choices(string.ascii_letters + string.digits, k=14))
    
    return {
        "order_id": order_id,
        "amount": request.amount,
        "currency": "INR",
        "status": "created_simulated"
    }


@router.post("/verify-razorpay-signature")
def verify_razorpay_signature(request: RazorpayVerifyRequest, db: Session = Depends(get_db)):
    if razorpay_client and os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_KEY_ID") != "mock_key":
        try:
            params_dict = {
                'razorpay_order_id': request.razorpay_order_id,
                'razorpay_payment_id': request.razorpay_payment_id,
                'razorpay_signature': request.razorpay_signature
            }
            razorpay_client.utility.verify_payment_signature(params_dict)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid Razorpay Signature: {str(e)}")

    wallet = db.query(Wallet).filter(Wallet.user_id == UUID(request.user_id)).first()
    if not wallet:
        wallet = Wallet(user_id=UUID(request.user_id), balance=0)
        db.add(wallet)
        db.flush()

    wallet.balance += request.amount

    transaction = Transaction(
        user_id=UUID(request.user_id),
        amount=request.amount,
        transaction_type="razorpay_deposit"
    )
    db.add(transaction)

    from app.models.audit_log import AuditLog
    log = AuditLog(
        action="RAZORPAY_DEPOSIT",
        details=f"User {request.user_id} deposited: ₹{request.amount} via order {request.razorpay_order_id}"
    )
    db.add(log)
    db.commit()

    # Dispatch Notification
    dispatch_external_notification(
        db=db,
        user_id=wallet.user_id,
        channel_override=None,
        recipient_override=None,
        message=f"CYBER ARENA ALERT: Your Razorpay deposit of ₹{request.amount} was verified. Current balance: ₹{wallet.balance}"
    )

    return {
        "message": "Payment Verified Successfully",
        "balance": wallet.balance
    }


@router.post("/withdraw")
def withdraw_funds(request: WithdrawalRequestSchema, db: Session = Depends(get_db)):
    wallet = db.query(Wallet).filter(Wallet.user_id == UUID(request.user_id)).first()
    
    if not wallet or wallet.balance < request.amount:
        raise HTTPException(status_code=400, detail="Insufficient wallet balance for withdrawal")

    # Deduct balance immediately (hold funds)
    wallet.balance -= request.amount

    # Create withdrawal request in pending state
    withdrawal = WithdrawalRequest(
        user_id=UUID(request.user_id),
        amount=request.amount,
        upi_id=request.upi_id,
        status="pending"
    )
    db.add(withdrawal)

    transaction = Transaction(
        user_id=UUID(request.user_id),
        amount=-request.amount,  # Negative for withdrawal
        transaction_type="upi_withdrawal_hold"
    )
    db.add(transaction)

    from app.models.audit_log import AuditLog
    log = AuditLog(
        action="UPI_WITHDRAWAL_REQUESTED",
        details=f"User {request.user_id} requested withdrawal of ₹{request.amount} to UPI {request.upi_id}"
    )
    db.add(log)
    db.commit()

    # Dispatch Notification
    dispatch_external_notification(
        db=db,
        user_id=wallet.user_id,
        channel_override=None,
        recipient_override=None,
        message=f"CYBER ARENA ALERT: Your withdrawal request for ₹{request.amount} to UPI {request.upi_id} has been submitted and is pending review."
    )

    return {
        "message": "Withdrawal request submitted successfully. Pending Admin approval.",
        "remaining_balance": wallet.balance
    }


@router.get("/{user_id}")
def get_wallet(
    user_id: str,
    db: Session = Depends(get_db)
):

    wallet = db.query(
        Wallet
    ).filter(
        Wallet.user_id ==
        UUID(user_id)
    ).first()

    if not wallet:

        raise HTTPException(
            status_code=404,
            detail="Wallet not found"
        )

    return {
        "balance": wallet.balance
    }


@router.get("/transactions/{user_id}")
def get_transactions(
    user_id: str,
    db: Session = Depends(get_db)
):

    transactions = db.query(
        Transaction
    ).filter(
        Transaction.user_id ==
        UUID(user_id)
    ).all()

    result = []

    for tx in transactions:

        result.append(
            {
                "amount": tx.amount,
                "type": tx.transaction_type
            }
        )

    return result