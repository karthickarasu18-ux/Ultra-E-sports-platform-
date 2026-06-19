import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.store_item import StoreItem
from app.models.user_inventory import UserInventory
from app.models.trade_offer import TradeOffer
from app.models.premium_subscription import PremiumSubscription
from app.models.wallet import Wallet
from app.models.transaction import Transaction
from app.models.reward import Reward
from app.models.ticket import Ticket
from app.models.user_ticket import UserTicket

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_catalog_seeding_and_purchases(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"user_shop_{u_uid}", email=f"user_{u_uid}@shop.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    # Seed wallet
    wallet = Wallet(user_id=u_id, balance=1000)
    db_session.add(wallet)
    db_session.commit()

    # 1. Fetch catalog (should auto seed)
    cat_resp = client.get("/api/marketplace/catalog")
    assert cat_resp.status_code == 200
    catalog = cat_resp.json()
    assert len(catalog) >= 3

    # Pick an item to buy (e.g. Gold Weapon Skin Pack)
    item = next(x for x in catalog if "Skin" in x["name"])
    item_id = item["id"]
    cost = item["cost"]

    # 2. Buy Store Item
    buy_resp = client.post("/api/marketplace/buy", json={
        "user_id": str(u_id),
        "item_id": str(item_id)
      })
    assert buy_resp.status_code == 200
    assert buy_resp.json()["remaining_balance"] == 1000 - cost

    # Verify inventory addition
    inv_resp = client.get(f"/api/marketplace/inventory/{u_id}")
    assert inv_resp.status_code == 200
    inventory = inv_resp.json()
    assert len(inventory) == 1
    assert inventory[0]["item_id"] == str(item_id)

def test_subscriptions_and_redemptions(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"user_sub_{u_uid}", email=f"user_{u_uid}@sub.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    wallet = Wallet(user_id=u_id, balance=800)
    db_session.add(wallet)
    db_session.commit()

    # 1. Subscribe to Battle Pass (cost 499)
    sub_resp = client.post("/api/marketplace/subscribe", json={
        "user_id": str(u_id),
        "subscription_type": "battle_pass"
    })
    assert sub_resp.status_code == 200
    assert sub_resp.json()["remaining_balance"] == 800 - 499

    # Check subscription status
    status_resp = client.get(f"/api/marketplace/subscription/{u_id}")
    assert status_resp.status_code == 200
    subs = status_resp.json()
    assert len(subs) == 1
    assert subs[0]["subscription_type"] == "battle_pass"
    assert subs[0]["status"] == "active"

    # 2. Redeem Reward points (150 pts assigned, 100 pts redeemed for Ticket)
    reward1 = Reward(user_id=u_id, reward_name="Rank Up Bonus", reward_points=150)
    db_session.add(reward1)
    db_session.commit()

    redeem_resp = client.post("/api/marketplace/redeem", json={
        "user_id": str(u_id),
        "reward_id": "test_redeem"
    })
    assert redeem_resp.status_code == 200
    assert redeem_resp.json()["remaining_points"] == 50

    # Verify ticket was issued
    ticket_resp = client.get(f"/api/tickets/user/{u_id}")
    assert ticket_resp.status_code == 200
    assert len(ticket_resp.json()) == 1

def test_virtual_item_trading(db_session):
    # Setup two users
    u1_id = uuid4()
    u2_id = uuid4()
    u1_uid = uuid4().hex[:6]
    u2_uid = uuid4().hex[:6]

    u1 = User(id=u1_id, username=f"trader_1_{u1_uid}", email=f"t1_{u1_uid}@trade.com", password_hash="hash", role="player")
    u2 = User(id=u2_id, username=f"trader_2_{u2_uid}", email=f"t2_{u2_uid}@trade.com", password_hash="hash", role="player")
    db_session.add_all([u1, u2])
    db_session.commit()

    # Add items to user inventories
    item1 = StoreItem(name=f"Cosmetic A_{uuid4().hex[:4]}", cost=100, category="Cosmetics")
    item2 = StoreItem(name=f"Cosmetic B_{uuid4().hex[:4]}", cost=100, category="Cosmetics")
    db_session.add_all([item1, item2])
    db_session.commit()

    inv1 = UserInventory(user_id=u1_id, item_id=item1.id, status="active")
    inv2 = UserInventory(user_id=u2_id, item_id=item2.id, status="active")
    db_session.add_all([inv1, inv2])
    db_session.commit()

    # 1. Propose Trade Offer: User 1 offers item1 for User 2's item2
    offer_resp = client.post("/api/marketplace/trade/offer", json={
        "sender_id": str(u1_id),
        "receiver_id": str(u2_id),
        "offered_inventory_id": str(inv1.id),
        "requested_inventory_id": str(inv2.id)
    })
    assert offer_resp.status_code == 200

    # Get offers
    offers_resp = client.get(f"/api/marketplace/trade/offers/{u2_id}")
    assert offers_resp.status_code == 200
    offers = offers_resp.json()
    assert len(offers["incoming"]) == 1
    offer_id = offers["incoming"][0]["offer_id"]

    # 2. Accept Trade Offer
    respond_resp = client.post("/api/marketplace/trade/respond", json={
        "offer_id": str(offer_id),
        "response": "accepted"
    })
    assert respond_resp.status_code == 200

    # Verify ownership swapped
    db_session.refresh(inv1)
    db_session.refresh(inv2)
    assert inv1.user_id == u2_id
    assert inv2.user_id == u1_id

def test_ticket_purchase_wallet_deduction(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"user_tick_{u_uid}", email=f"user_{u_uid}@tick.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    wallet = Wallet(user_id=u_id, balance=150)
    db_session.add(wallet)
    db_session.commit()

    # Create a ticket to buy
    ticket = Ticket(tournament_id=uuid4(), ticket_type="Standard", price=150)
    db_session.add(ticket)
    db_session.commit()

    # Buy ticket
    buy_resp = client.post("/api/tickets/buy", json={
        "user_id": str(u_id),
        "ticket_id": str(ticket.id)
    })
    assert buy_resp.status_code == 200
    assert buy_resp.json()["remaining_balance"] == 0

    # Buying again with insufficient balance should fail
    buy_fail = client.post("/api/tickets/buy", json={
        "user_id": str(u_id),
        "ticket_id": str(ticket.id)
    })
    assert buy_fail.status_code == 400
