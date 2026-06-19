import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.ranking import Ranking
from app.models.transaction import Transaction
from app.models.tournament import Tournament

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_platform_analytics(db_session):
    # Setup: Create some transactions and tournaments to generate non-zero analytics values
    user_id = uuid4()
    
    # Clean transactions
    db_session.query(Transaction).delete()
    db_session.query(Tournament).delete()
    db_session.commit()

    # Seed transaction splits
    t1 = Transaction(user_id=user_id, amount=1000, transaction_type="entry_fee")
    t2 = Transaction(user_id=user_id, amount=2000, transaction_type="subscription")
    t3 = Transaction(user_id=user_id, amount=500, transaction_type="store_purchase")
    t4 = Transaction(user_id=user_id, amount=300, transaction_type="ticket")
    
    db_session.add_all([t1, t2, t3, t4])
    
    # Seed tournaments
    tourney = Tournament(
        id=uuid4(),
        name="Cyber cup Elite",
        game="Cyber Tactics",
        max_teams=16,
        prize_pool=50000,
        status="upcoming"
    )
    db_session.add(tourney)
    db_session.commit()

    # Fetch platform analytics
    response = client.get("/api/analytics/platform")
    assert response.status_code == 200
    data = response.json()

    # Verify keys
    assert "revenue_breakdown" in data
    assert "dau_trend" in data
    assert "growth_trend" in data
    assert "retention" in data
    assert "heatmap" in data

    # Verify transaction splits math
    revenue = data["revenue_breakdown"]
    assert revenue["entry_fee"] == 1000
    assert revenue["subscription"] == 2000
    assert revenue["store_purchase"] == 500
    assert revenue["ticket"] == 300
    assert revenue["total"] == 3800

    # Verify Battle Royale heatmap structure
    assert len(data["heatmap"]) > 0
    assert "x" in data["heatmap"][0]
    assert "y" in data["heatmap"][0]
    assert "weight" in data["heatmap"][0]
    assert "type" in data["heatmap"][0]

def test_player_analytics_success(db_session):
    u_id = uuid4()
    username = f"player_{uuid4().hex[:6]}"
    
    # Create player user
    user = User(
        id=u_id,
        username=username,
        email=f"{username}@test.com",
        password_hash="test-hash",
        role="player"
    )
    db_session.add(user)
    db_session.commit()

    # Create ranking ELO for player
    ranking = Ranking(
        user_id=u_id,
        mmr=1450,
        wins=18,
        losses=12,
        rank="Diamond",
        region="NA"
    )
    db_session.add(ranking)
    db_session.commit()

    # Fetch player analytics
    response = client.get(f"/api/analytics/player/{u_id}")
    assert response.status_code == 200
    data = response.json()

    # Verify player data
    assert data["user_id"] == str(u_id)
    assert data["username"] == username
    assert data["wins"] == 18
    assert data["losses"] == 12
    assert data["mmr"] == 1450
    assert data["win_rate"] == 60.0 # 18/(18+12)*100
    assert "accuracy" in data
    assert "roles" in data
    assert "kd_trend" in data
    assert "comparison" in data
    
    # Verify comparison calculations
    assert data["comparison"]["player_win_rate"] == 60.0

def test_player_analytics_not_found():
    random_uuid = uuid4()
    response = client.get(f"/api/analytics/player/{random_uuid}")
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"
