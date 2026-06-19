import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.match import Match
from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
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

def test_user_notification_preferences(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    user = User(id=u_id, username=f"user_pref_{u_uid}", email=f"user_{u_uid}@pref.com", password_hash="hash", role="player")
    db_session.add(user)
    db_session.commit()

    # Save preferences
    save_resp = client.post("/api/notifications/preferences", json={
        "user_id": str(u_id),
        "phone_number": "+91 99999 88888",
        "discord_webhook_url": "https://discord.com/api/webhooks/mock",
        "enable_sms": True,
        "enable_whatsapp": False,
        "enable_discord": True,
        "enable_email": True
    })
    assert save_resp.status_code == 200

    # Retrieve preferences
    get_resp = client.get(f"/api/notifications/preferences/{u_id}")
    assert get_resp.status_code == 200
    pref = get_resp.json()
    assert pref["phone_number"] == "+91 99999 88888"
    assert pref["enable_whatsapp"] is False
    assert pref["enable_discord"] is True

def test_notification_dispatches_and_broadcast(db_session):
    # Setup test users
    u1_id = uuid4()
    u2_id = uuid4()
    u1_uid = uuid4().hex[:6]
    u2_uid = uuid4().hex[:6]
    
    u1 = User(id=u1_id, username=f"broad_u1_{u1_uid}", email=f"u1_{u1_uid}@broad.com", password_hash="hash", role="player")
    u2 = User(id=u2_id, username=f"broad_u2_{u2_uid}", email=f"u2_{u2_uid}@broad.com", password_hash="hash", role="player")
    
    db_session.add_all([u1, u2])
    db_session.commit()

    # 1. Test Single Test Dispatch
    test_resp = client.post("/api/notifications/test", json={
        "user_id": str(u1_id),
        "channel": "SMS",
        "recipient": "+1 555-0199",
        "message": "Verify dispatch telemetry code: 9912"
    })
    assert test_resp.status_code == 200
    assert test_resp.json()["status"] == "dispatched"

    # Verify log was written
    log = db_session.query(ExternalNotification).filter(
        ExternalNotification.user_id == u1_id,
        ExternalNotification.channel == "SMS"
    ).first()
    assert log is not None
    assert log.recipient == "+1 555-0199"

    # 2. Test Emergency Broadcast to all users
    broad_resp = client.post("/api/notifications/broadcast", json={
        "title": "System Reboot warning",
        "message": "Arena matching goes down in 5m"
    })
    assert broad_resp.status_code == 200
    assert broad_resp.json()["users_alerted"] >= 2

    # Verify standard notifications were created
    n1 = db_session.query(Notification).filter(Notification.user_id == u1_id, Notification.title == "System Reboot warning").first()
    n2 = db_session.query(Notification).filter(Notification.user_id == u2_id, Notification.title == "System Reboot warning").first()
    assert n1 is not None
    assert n2 is not None

def test_match_reminder_scanning(db_session):
    # Setup a scheduled match with teams and players
    tourney_id = uuid4()
    t1_id = uuid4()
    t2_id = uuid4()
    u1_id = uuid4()
    u2_id = uuid4()
    u1_uid = uuid4().hex[:6]
    u2_uid = uuid4().hex[:6]

    player1 = User(id=u1_id, username=f"player1_{u1_uid}", email=f"p1_{u1_uid}@remind.com", password_hash="hash", role="player")
    player2 = User(id=u2_id, username=f"player2_{u2_uid}", email=f"p2_{u2_uid}@remind.com", password_hash="hash", role="player")
    team1 = Team(id=t1_id, team_name=f"Roster Alpha_{u1_uid}", captain_id=u1_id)
    team2 = Team(id=t2_id, team_name=f"Roster Beta_{u2_uid}", captain_id=u2_id)
    
    db_session.add_all([player1, player2, team1, team2])
    db_session.commit()

    m1 = TeamMember(team_id=t1_id, user_id=u1_id, role="owner")
    m2 = TeamMember(team_id=t2_id, user_id=u2_id, role="owner")
    match = Match(
        id=uuid4(),
        tournament_id=tourney_id,
        team1_id=t1_id,
        team2_id=t2_id,
        round="Semi Final",
        status="scheduled"
    )
    db_session.add_all([m1, m2, match])
    db_session.commit()

    # Trigger match reminders scan
    remind_resp = client.post("/api/notifications/reminders/trigger")
    assert remind_resp.status_code == 200
    assert remind_resp.json()["dispatches"] >= 2

    # Assert user received match reminders
    n = db_session.query(Notification).filter(
        Notification.user_id == u1_id,
        Notification.title == "Match Starting Soon!"
    ).first()
    assert n is not None
    assert "Your match against Roster Beta" in n.message
