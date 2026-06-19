from uuid import UUID
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import SessionLocal
from app.models.store_item import StoreItem
from app.models.user_inventory import UserInventory
from app.models.trade_offer import TradeOffer
from app.models.premium_subscription import PremiumSubscription
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.reward import Reward
from app.models.ticket import Ticket
from app.models.user_ticket import UserTicket
from app.models.user import User
from app.models.audit_log import AuditLog

from app.schemas.marketplace import (
    BuyStoreItem,
    CreateTradeOffer,
    RespondTradeOffer,
    RedeemReward,
    SubscribePremium
)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --- Seed Catalog Helper ---
def seed_catalog_if_empty(db: Session):
    count = db.query(StoreItem).count()
    if count == 0:
        items = [
            StoreItem(name="Season 1 Battle Pass", description="Unlock pro verified badges and neon highlights.", cost=499, category="Passes"),
            StoreItem(name="Gold Weapon Skin Pack", description="Elite cosmetic overlay for Battle Royale combat models.", cost=350, category="Cosmetics"),
            StoreItem(name="Elite Avatar Frame", description="Neon glowing frame profile customization.", cost=100, category="Customizations"),
            StoreItem(name="Premium Tournament Ticket", description="Grants access to any standard ELO match bracket.", cost=150, category="Passes")
        ]
        db.add_all(items)
        db.commit()


# --- Store Catalog ---
@router.get("/catalog")
def get_catalog(db: Session = Depends(get_db)):
    seed_catalog_if_empty(db)
    items = db.query(StoreItem).all()
    return items


# --- Buy Store Item ---
@router.post("/buy")
def buy_item(request: BuyStoreItem, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    item = db.query(StoreItem).filter(StoreItem.id == UUID(request.item_id)).first()
    if not item:
        raise HTTPException(status_code=404, detail="Store item not found")

    # Get user wallet
    wallet = db.query(Wallet).filter(Wallet.user_id == u_id).first()
    if not wallet:
        wallet = Wallet(user_id=u_id, balance=0)
        db.add(wallet)
        db.flush()

    if wallet.balance < item.cost:
        raise HTTPException(status_code=400, detail="Insufficient wallet credits")

    # Deduct funds
    wallet.balance -= item.cost
    
    # Log Transaction
    tx = Transaction(
        user_id=u_id,
        amount=item.cost,
        transaction_type="item_purchase"
    )
    db.add(tx)

    # Add to Inventory
    inventory = UserInventory(
        user_id=u_id,
        item_id=item.id,
        status="active"
    )
    db.add(inventory)

    # Log to Audit logs
    log = AuditLog(
        action="ITEM_PURCHASE",
        details=f"User {u_id} bought item '{item.name}' for ₹{item.cost}."
    )
    db.add(log)

    db.commit()
    return {
        "message": "Purchase successful",
        "item_name": item.name,
        "remaining_balance": wallet.balance
    }


# --- Inventory ---
@router.get("/inventory/{user_id}")
def get_user_inventory(user_id: str, db: Session = Depends(get_db)):
    u_id = UUID(user_id)
    assets = db.query(UserInventory).filter(
        UserInventory.user_id == u_id,
        UserInventory.status == "active"
    ).all()

    results = []
    for asset in assets:
        item = db.query(StoreItem).filter(StoreItem.id == asset.item_id).first()
        results.append({
            "inventory_id": str(asset.id),
            "item_id": str(asset.item_id),
            "name": item.name if item else "Unknown Virtual Asset",
            "description": item.description if item else "",
            "cost": item.cost if item else 0,
            "category": item.category if item else "Other",
            "status": asset.status
        })
    return results


# --- Subscriptions ---
@router.post("/subscribe")
def subscribe_tier(request: SubscribePremium, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    sub_type = request.subscription_type.lower()
    
    # Determine cost
    cost = 499 if sub_type == "battle_pass" else 999
    
    wallet = db.query(Wallet).filter(Wallet.user_id == u_id).first()
    if not wallet or wallet.balance < cost:
        raise HTTPException(status_code=400, detail="Insufficient balance for subscription")

    # Deduct funds
    wallet.balance -= cost

    # Create/Extend subscription
    sub = db.query(PremiumSubscription).filter(
        PremiumSubscription.user_id == u_id,
        PremiumSubscription.subscription_type == sub_type,
        PremiumSubscription.status == "active"
    ).first()

    now = datetime.utcnow()
    if sub and sub.expires_at > now:
        sub.expires_at += timedelta(days=30)
    else:
        sub = PremiumSubscription(
            user_id=u_id,
            subscription_type=sub_type,
            expires_at=now + timedelta(days=30),
            status="active"
        )
        db.add(sub)

    # Log Transaction
    tx = Transaction(
        user_id=u_id,
        amount=cost,
        transaction_type=f"{sub_type}_subscription"
    )
    db.add(tx)

    # Log Audit Log
    log = AuditLog(
        action="SUBSCRIPTION_UPGRADE",
        details=f"User {u_id} subscribed to {sub_type} tier for ₹{cost}."
    )
    db.add(log)

    db.commit()
    return {
        "message": f"Successfully subscribed to {sub_type}!",
        "expires_at": sub.expires_at,
        "remaining_balance": wallet.balance
    }

@router.get("/subscription/{user_id}")
def get_subscription_status(user_id: str, db: Session = Depends(get_db)):
    u_id = UUID(user_id)
    subs = db.query(PremiumSubscription).filter(
        PremiumSubscription.user_id == u_id,
        PremiumSubscription.status == "active"
    ).all()

    now = datetime.utcnow()
    results = []
    for s in subs:
        results.append({
            "subscription_type": s.subscription_type,
            "status": "active" if s.expires_at > now else "expired",
            "expires_at": s.expires_at
        })
    return results


# --- Trading Desk ---
@router.post("/trade/offer")
def create_trade_offer(request: CreateTradeOffer, db: Session = Depends(get_db)):
    sender = UUID(request.sender_id)
    receiver = UUID(request.receiver_id)
    offered_id = UUID(request.offered_inventory_id)
    requested_id = UUID(request.requested_inventory_id)

    # Verify offered item is owned by sender and active
    offered_asset = db.query(UserInventory).filter(
        UserInventory.id == offered_id,
        UserInventory.user_id == sender,
        UserInventory.status == "active"
    ).first()
    if not offered_asset:
        raise HTTPException(status_code=400, detail="Offered item not found in your inventory")

    # Verify requested item is owned by receiver and active
    requested_asset = db.query(UserInventory).filter(
        UserInventory.id == requested_id,
        UserInventory.user_id == receiver,
        UserInventory.status == "active"
    ).first()
    if not requested_asset:
        raise HTTPException(status_code=400, detail="Requested item not found in recipient inventory")

    # Create offer
    offer = TradeOffer(
        sender_id=sender,
        receiver_id=receiver,
        offered_inventory_id=offered_id,
        requested_inventory_id=requested_id,
        status="pending"
    )
    db.add(offer)
    db.commit()
    return {"message": "Trade offer dispatched successfully"}

@router.post("/trade/respond")
def respond_trade_offer(request: RespondTradeOffer, db: Session = Depends(get_db)):
    offer = db.query(TradeOffer).filter(TradeOffer.id == UUID(request.offer_id)).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Trade offer not found")

    if offer.status != "pending":
        raise HTTPException(status_code=400, detail="Trade offer is already resolved")

    if request.response.lower() == "accepted":
        # Load items
        offered_asset = db.query(UserInventory).filter(UserInventory.id == offer.offered_inventory_id).first()
        requested_asset = db.query(UserInventory).filter(UserInventory.id == offer.requested_inventory_id).first()

        if not offered_asset or not requested_asset or offered_asset.status != "active" or requested_asset.status != "active":
            offer.status = "rejected"
            db.commit()
            raise HTTPException(status_code=400, detail="Items are no longer available for trade")

        # Swap owners
        offered_asset.user_id = offer.receiver_id
        requested_asset.user_id = offer.sender_id

        offer.status = "accepted"

        # Log audit
        log = AuditLog(
            action="TRADE_COMPLETE",
            details=f"Trade offer {offer.id} accepted. Swapped offered inventory {offer.offered_inventory_id} with requested {offer.requested_inventory_id}."
        )
        db.add(log)
    else:
        offer.status = "rejected"

    db.commit()
    return {"message": f"Trade offer status updated to: {request.response}"}

@router.get("/trade/offers/{user_id}")
def get_user_trade_offers(user_id: str, db: Session = Depends(get_db)):
    u_id = UUID(user_id)
    
    # Incoming offers
    incoming = db.query(TradeOffer).filter(TradeOffer.receiver_id == u_id, TradeOffer.status == "pending").all()
    # Outgoing offers
    outgoing = db.query(TradeOffer).filter(TradeOffer.sender_id == u_id, TradeOffer.status == "pending").all()

    incoming_list = []
    for o in incoming:
        sender_user = db.query(User).filter(User.id == o.sender_id).first()
        offered_inv = db.query(UserInventory).filter(UserInventory.id == o.offered_inventory_id).first()
        offered_item = db.query(StoreItem).filter(StoreItem.id == offered_inv.item_id).first() if offered_inv else None

        requested_inv = db.query(UserInventory).filter(UserInventory.id == o.requested_inventory_id).first()
        requested_item = db.query(StoreItem).filter(StoreItem.id == requested_inv.item_id).first() if requested_inv else None

        incoming_list.append({
            "offer_id": str(o.id),
            "sender_name": sender_user.username if sender_user else "Unknown",
            "offered_item_name": offered_item.name if offered_item else "Unknown Item",
            "requested_item_name": requested_item.name if requested_item else "Unknown Item"
        })

    outgoing_list = []
    for o in outgoing:
        receiver_user = db.query(User).filter(User.id == o.receiver_id).first()
        offered_inv = db.query(UserInventory).filter(UserInventory.id == o.offered_inventory_id).first()
        offered_item = db.query(StoreItem).filter(StoreItem.id == offered_inv.item_id).first() if offered_inv else None

        requested_inv = db.query(UserInventory).filter(UserInventory.id == o.requested_inventory_id).first()
        requested_item = db.query(StoreItem).filter(StoreItem.id == requested_inv.item_id).first() if requested_inv else None

        outgoing_list.append({
            "offer_id": str(o.id),
            "receiver_name": receiver_user.username if receiver_user else "Unknown",
            "offered_item_name": offered_item.name if offered_item else "Unknown Item",
            "requested_item_name": requested_item.name if requested_item else "Unknown Item"
        })

    return {
        "incoming": incoming_list,
        "outgoing": outgoing_list
    }


# --- Rewards redemptions ---
@router.post("/redeem")
def redeem_points(request: RedeemReward, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    
    # Calculate user reward points total
    total_points = db.query(
        func.coalesce(func.sum(Reward.reward_points), 0)
    ).filter(
        Reward.user_id == u_id
    ).scalar()

    if total_points < 100:
        raise HTTPException(status_code=400, detail=f"Insufficient reward points. You have {total_points} but need 100.")

    # Deduct 100 reward points
    deduction = Reward(
        user_id=u_id,
        reward_name="Redemption: Premium Ticket",
        reward_points=-100
    )
    db.add(deduction)

    # Generate a Premium Ticket in DB
    ticket = Ticket(
        tournament_id=UUID("00000000-0000-0000-0000-000000000000"), # general bracket ticket
        ticket_type="Cosmetics/Redeemed",
        price=150
    )
    db.add(ticket)
    db.flush()

    # Grant UserTicket
    user_ticket = UserTicket(
        user_id=u_id,
        ticket_id=ticket.id,
        status="active"
    )
    db.add(user_ticket)

    # Log to audit logs
    log = AuditLog(
        action="REWARD_REDEMPTION",
        details=f"User {u_id} redeemed 100 points for a Premium Ticket."
    )
    db.add(log)

    db.commit()
    return {
        "message": "Redeemed successfully! Premium ticket added to inventory.",
        "remaining_points": total_points - 100
    }
