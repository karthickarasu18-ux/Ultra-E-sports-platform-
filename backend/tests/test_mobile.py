import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.match import Match
from app.models.push_token import PushToken
from app.models.external_notification import ExternalNotification

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_push_token_registration(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"mobile_user_{u_uid}", email=f"mobile_{u_uid}@test.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    device_token_1 = "token_abc_123"

    # Register token
    reg_resp = client.post("/api/notifications/push/register", json={
        "user_id": str(u_id),
        "device_token": device_token_1
    })
    assert reg_resp.status_code == 200
    assert reg_resp.json()["device_token"] == device_token_1

    # Verify db entry
    db_entry = db_session.query(PushToken).filter(PushToken.user_id == u_id).first()
    assert db_entry is not None
    assert db_entry.device_token == device_token_1

    # Update token
    device_token_2 = "token_xyz_789"
    update_resp = client.post("/api/notifications/push/register", json={
        "user_id": str(u_id),
        "device_token": device_token_2
    })
    assert update_resp.status_code == 200
    
    db_session.refresh(db_entry)
    assert db_entry.device_token == device_token_2


def test_push_dispatch_on_emergency_broadcast(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"broad_mobile_{u_uid}", email=f"broad_{u_uid}@mobile.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    # Register push token
    token = f"token_broad_{u_uid}"
    client.post("/api/notifications/push/register", json={
        "user_id": str(u_id),
        "device_token": token
    })

    # Trigger admin broadcast
    title = f"Alert {u_uid}"
    msg = "Push broadcast check details"
    broad_resp = client.post("/api/notifications/broadcast", json={
        "title": title,
        "message": msg
    })
    assert broad_resp.status_code == 200

    # Verify MOBILE_PUSH log was recorded
    log = db_session.query(ExternalNotification).filter(
        ExternalNotification.user_id == u_id,
        ExternalNotification.channel == "MOBILE_PUSH"
    ).first()
    assert log is not None
    assert log.recipient == token
    assert title in log.message
    assert msg in log.message


def test_push_dispatch_on_match_reminder(db_session):
    tourney_id = uuid4()
    t1_id = uuid4()
    t2_id = uuid4()
    u1_id = uuid4()
    u2_id = uuid4()
    u1_uid = uuid4().hex[:6]
    u2_uid = uuid4().hex[:6]

    player1 = User(id=u1_id, username=f"pm1_{u1_uid}", email=f"pm1_{u1_uid}@mobile.com", password_hash="hash", role="player")
    player2 = User(id=u2_id, username=f"pm2_{u2_uid}", email=f"pm2_{u2_uid}@mobile.com", password_hash="hash", role="player")
    team1 = Team(id=t1_id, team_name=f"Mobile Alpha_{u1_uid}", captain_id=u1_id)
    team2 = Team(id=t2_id, team_name=f"Mobile Beta_{u2_uid}", captain_id=u2_id)
    
    db_session.add_all([player1, player2, team1, team2])
    db_session.commit()

    m1 = TeamMember(team_id=t1_id, user_id=u1_id, role="owner")
    m2 = TeamMember(team_id=t2_id, user_id=u2_id, role="owner")
    match = Match(
        id=uuid4(),
        tournament_id=tourney_id,
        team1_id=t1_id,
        team2_id=t2_id,
        round="Quarter Final",
        status="scheduled"
    )
    db_session.add_all([m1, m2, match])
    db_session.commit()

    # Register push token for player1
    token = f"token_match_{u1_uid}"
    client.post("/api/notifications/push/register", json={
        "user_id": str(u1_id),
        "device_token": token
    })

    # Trigger reminders scan
    remind_resp = client.post("/api/notifications/reminders/trigger")
    assert remind_resp.status_code == 200

    # Verify MOBILE_PUSH log was recorded
    log = db_session.query(ExternalNotification).filter(
        ExternalNotification.user_id == u1_id,
        ExternalNotification.channel == "MOBILE_PUSH"
    ).first()
    assert log is not None
    assert log.recipient == token
    assert "Combat Alert" in log.message
