from fastapi import APIRouter
from fastapi import Depends

from app.core.dependencies import get_current_user
from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models.user import User
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.schemas.user import ReferralClaim
from fastapi import HTTPException

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

router = APIRouter()

@router.get("/me")
def current_user(
    user = Depends(get_current_user)
):
    return {
        "message": "Authenticated",
        "user": user,
        "referral_code": user.referral_code or f"REF-{str(user.id)[:8].upper()}"
    }

@router.post("/claim-referral")
def claim_referral(
    request: ReferralClaim,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.referred_by:
        raise HTTPException(status_code=400, detail="You have already claimed a referral code.")

    referrer = db.query(User).filter(User.referral_code == request.referral_code).first()
    if not referrer:
        raise HTTPException(status_code=404, detail="Invalid referral code.")

    if referrer.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot refer yourself.")

    current_user.referred_by = request.referral_code
    
    # Reward Referrer (100 credits)
    referrer_wallet = db.query(Wallet).filter(Wallet.user_id == referrer.id).first()
    if not referrer_wallet:
        referrer_wallet = Wallet(user_id=referrer.id, balance=100)
        db.add(referrer_wallet)
    else:
        referrer_wallet.balance += 100

    tx_referrer = Transaction(user_id=referrer.id, amount=100, transaction_type="referral_bonus")
    db.add(tx_referrer)

    # Reward New User (50 credits)
    user_wallet = db.query(Wallet).filter(Wallet.user_id == current_user.id).first()
    if not user_wallet:
        user_wallet = Wallet(user_id=current_user.id, balance=50)
        db.add(user_wallet)
    else:
        user_wallet.balance += 50

    tx_user = Transaction(user_id=current_user.id, amount=50, transaction_type="referred_bonus")
    db.add(tx_user)

    db.commit()

    return {
        "message": "Referral claimed successfully. Both parties have been rewarded!"
    }