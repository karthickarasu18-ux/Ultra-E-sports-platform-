import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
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

def test_ai_predict_match():
    resp = client.post("/api/ai/predict", json={
        "team1_name": "Rogue Squad",
        "team2_name": "Cyber Ghosts"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["team1"] == "Rogue Squad"
    assert data["predicted_winner"] in ["Rogue Squad", "Cyber Ghosts"]
    assert 55.0 <= data["confidence"] <= 95.0
    assert "stronger recent performance trend" in data["analysis"]

def test_ai_chatbot_queries(db_session):
    # Register a test user and tournament to verify DB query logic
    u_uid = uuid4().hex[:6]
    user = User(id=uuid4(), username=f"ai_user_{u_uid}", email=f"ai_{u_uid}@test.com", password_hash="hash", role="player")
    db_session.add(user)
    
    tourney = Tournament(id=uuid4(), name=f"AI Cup {u_uid}", game="Valorant", max_teams=8, prize_pool=500, status="open")
    db_session.add(tourney)
    db_session.commit()

    # Query MMR ELO
    r1 = client.post("/api/ai/chat", json={"message": "What are the rules for ELO rank?"})
    assert r1.status_code == 200
    assert r1.json()["intent"] == "mmr_query"
    assert "MMR is adjusted" in r1.json()["reply"]

    # Query Clan
    r2 = client.post("/api/ai/chat", json={"message": "How to earn clan XP?"})
    assert r2.status_code == 200
    assert r2.json()["intent"] == "clan_query"
    assert "daily check-in XP" in r2.json()["reply"]

    # Query Cheat
    r3 = client.post("/api/ai/chat", json={"message": "Is there a cheat checker?"})
    assert r3.status_code == 200
    assert r3.json()["intent"] == "anticheat_query"
    assert "AI-based anti-cheat checks" in r3.json()["reply"]

    # Query Tournament count
    r4 = client.post("/api/ai/chat", json={"message": "Show me bracket tournaments count"})
    assert r4.status_code == 200
    assert r4.json()["intent"] == "tournament_query"
    assert "tournaments scheduled" in r4.json()["reply"]

    # Query Player/User count
    r5 = client.post("/api/ai/chat", json={"message": "how many users are registered?"})
    assert r5.status_code == 200
    assert r5.json()["intent"] == "users_query"
    assert "combatants registered" in r5.json()["reply"]

def test_ai_anti_cheat_scan(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"cheat_scan_{u_uid}", email=f"cheat_{u_uid}@scan.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    resp = client.post("/api/ai/anti-cheat/scan", json={"user_id": str(u_id)})
    assert resp.status_code == 200
    data = resp.json()
    assert data["user_id"] == str(u_id)
    assert data["username"] == f"cheat_scan_{u_uid}"
    assert data["status"] in ["CLEAN", "SUSPICIOUS"]
    assert "Mouse vector" in data["event"]

def test_ai_score_verification():
    # Test valid score
    resp1 = client.post("/api/ai/score-verification", json={
        "match_id": "match_id_123",
        "team1_score": 16,
        "team2_score": 14,
        "screenshot_url": "http://img.com/shot.png"
    })
    assert resp1.status_code == 200
    assert resp1.json()["verified"] is True
    assert resp1.json()["flagged"] is False

    # Test disparity score (fraud flag)
    resp2 = client.post("/api/ai/score-verification", json={
        "match_id": "match_id_123",
        "team1_score": 40,
        "team2_score": 5,
        "screenshot_url": "http://img.com/shot.png"
    })
    assert resp2.status_code == 200
    assert resp2.json()["verified"] is False
    assert resp2.json()["flagged"] is True
    assert "score disparity" in resp2.json()["reason"]

    # Test invalid image URL (fraud flag)
    resp3 = client.post("/api/ai/score-verification", json={
        "match_id": "match_id_123",
        "team1_score": 16,
        "team2_score": 14,
        "screenshot_url": "invalid_url_no_http"
    })
    assert resp3.status_code == 200
    assert resp3.json()["verified"] is False
    assert resp3.json()["flagged"] is True
    assert "invalid or corrupted screenshot" in resp3.json()["reason"]

def test_ai_tournament_report(db_session):
    tourney_id = uuid4()
    u_uid = uuid4().hex[:6]
    tourney = Tournament(id=tourney_id, name=f"Highlights Cup {u_uid}", game="CS:GO", max_teams=8, prize_pool=1000, status="open")
    db_session.add(tourney)
    db_session.commit()

    resp = client.get(f"/api/ai/tournament-report/{tourney_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["tournament_id"] == str(tourney_id)
    assert f"Highlights Cup {u_uid}" in data["title"]
    assert "MATCH REPORT" in data["report"]
    assert "Tournament MVP" in data["report"]

def test_ai_player_performance_analysis():
    u_id = str(uuid4())
    resp = client.get(f"/api/ai/player-analysis/{u_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["user_id"] == u_id
    assert data["role"] in ["Entry Fragger", "Tactical Support", "In-game Leader", "Lurker"]
    assert 72 <= data["accuracy"] <= 94
    assert len(data["kd_trend"]) == 5
