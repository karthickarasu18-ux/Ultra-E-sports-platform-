import pytest
from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.battle_royale_match import BattleRoyaleMatch
from app.models.battle_royale_participant import BattleRoyaleParticipant
from app.models.kill_feed_event import KillFeedEvent
from app.models.match_telemetry import MatchTelemetry
from app.models.leaderboard import Leaderboard

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_battle_royale_match_lifecycle(db_session):
    # 1. Setup two teams in the database with unique names
    u1_id = uuid4()
    u2_id = uuid4()
    
    user1 = User(id=u1_id, username=f"br_cap1_{uuid4().hex[:4]}", email=f"br1_{uuid4().hex[:4]}@test.com", password_hash="hash", role="player")
    user2 = User(id=u2_id, username=f"br_cap2_{uuid4().hex[:4]}", email=f"br2_{uuid4().hex[:4]}@test.com", password_hash="hash", role="player")
    db_session.add_all([user1, user2])
    db_session.commit()
    
    t1_id = uuid4()
    t2_id = uuid4()
    t1_name = f"Alpha_Squad_{uuid4().hex[:6]}"
    t2_name = f"Beta_Squad_{uuid4().hex[:6]}"
    
    team1 = Team(id=t1_id, team_name=t1_name, captain_id=u1_id)
    team2 = Team(id=t2_id, team_name=t2_name, captain_id=u2_id)
    db_session.add_all([team1, team2])
    db_session.commit()
    
    # 2. Create BR Match Lobby
    tournament_id = uuid4()
    create_resp = client.post("/api/br/create", json={
        "tournament_id": str(tournament_id),
        "room_code": "RADAR_ROOM_9",
        "room_password": "neonpassword1",
        "region": "EU"
    })
    assert create_resp.status_code == 200
    create_data = create_resp.json()
    match_id = create_data["match_id"]
    assert create_data["room_code"] == "RADAR_ROOM_9"
    
    # 3. Teams join the room
    join_resp1 = client.post(f"/api/br/{match_id}/join", json={"team_id": str(t1_id)})
    join_resp2 = client.post(f"/api/br/{match_id}/join", json={"team_id": str(t2_id)})
    assert join_resp1.status_code == 200
    assert join_resp2.status_code == 200
    
    # Verify participant entries
    p1 = db_session.query(BattleRoyaleParticipant).filter_by(match_id=match_id, team_id=t1_id).first()
    p2 = db_session.query(BattleRoyaleParticipant).filter_by(match_id=match_id, team_id=t2_id).first()
    assert p1 is not None
    assert p2 is not None
    assert p1.status == "alive"
    
    # 4. Ingest telemetry (movement positions)
    tel_resp = client.post(f"/api/br/{match_id}/telemetry", json={
        "timestamp": 12,
        "team_name": t1_name,
        "x": 250.5,
        "y": 480.2
    })
    assert tel_resp.status_code == 200
    
    # 5. Ingest Kill Event (Alpha_Squad kills Beta_Squad)
    kill_resp = client.post(f"/api/br/{match_id}/kill", json={
        "killer_name": t1_name,
        "victim_name": t2_name,
        "weapon": "M416",
        "timestamp": 45
    })
    assert kill_resp.status_code == 200
    
    # Check participant stats update
    db_session.refresh(p1)
    db_session.refresh(p2)
    assert p1.kills == 1
    assert p2.status == "eliminated"
    assert p2.eliminated_by == t1_name
    assert p2.survival_duration == 45
    
    # 6. End Match and Sync Standings
    end_resp = client.post(f"/api/br/{match_id}/end", json={
        "standings": [
            {
                "team_id": str(t1_id),
                "kills": 1,
                "placement": 1,
                "survival_duration": 60
            },
            {
                "team_id": str(t2_id),
                "kills": 0,
                "placement": 2,
                "survival_duration": 45
            }
        ]
    })
    assert end_resp.status_code == 200
    
    # Verify participant scores
    db_session.refresh(p1)
    db_session.refresh(p2)
    assert p1.score == 16
    assert p2.score == 12
    
    # Verify team leaderboard standings
    lb1 = db_session.query(Leaderboard).filter_by(team_id=t1_id).first()
    lb2 = db_session.query(Leaderboard).filter_by(team_id=t2_id).first()
    assert lb1.points >= 16
    assert lb2.points >= 12
    
    # 7. Get replay package
    replay_resp = client.get(f"/api/br/{match_id}/replay")
    assert replay_resp.status_code == 200
    replay_data = replay_resp.json()
    assert len(replay_data["telemetries"]) >= 1
    assert len(replay_data["kill_feed"]) >= 1
    assert len(replay_data["scoreboard"]) == 2
    assert replay_data["scoreboard"][0]["team_name"] == t1_name
