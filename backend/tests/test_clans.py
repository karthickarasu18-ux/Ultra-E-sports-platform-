import pytest
from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.clan import Clan
from app.models.clan_member import ClanMember
from app.models.clan_application import ClanApplication
from app.models.clan_achievement import ClanAchievement
from app.models.clan_checkin import ClanCheckIn

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_clan_management_and_recruitment_lifecycle(db_session):
    # 1. Create two test users (owner and applicant)
    u1_id = uuid4()
    u2_id = uuid4()
    
    user1 = User(id=u1_id, username=f"clan_owner_{uuid4().hex[:4]}", email=f"co_{uuid4().hex[:4]}@test.com", password_hash="hash", role="player")
    user2 = User(id=u2_id, username=f"clan_app_{uuid4().hex[:4]}", email=f"ca_{uuid4().hex[:4]}@test.com", password_hash="hash", role="player")
    db_session.add_all([user1, user2])
    db_session.commit()
    
    # 2. Create a Clan
    clan_name = f"Neon_Guild_{uuid4().hex[:4]}"
    create_resp = client.post("/api/clans/create", json={
        "name": clan_name,
        "description": "Premium Cyberpunk Clan",
        "owner_id": str(u1_id)
      })
    assert create_resp.status_code == 200
    create_data = create_resp.json()
    clan_id = create_data["clan_id"]
    
    # 3. Applicant applies to join the clan
    apply_resp = client.post(f"/api/clans/{clan_id}/apply", json={
        "user_id": str(u2_id),
        "message": "Invite me to the squad!"
    })
    assert apply_resp.status_code == 200
    apply_data = apply_resp.json()
    app_id = apply_data["application_id"]
    
    # 4. List pending applications
    list_apps_resp = client.get(f"/api/clans/{clan_id}/applications")
    assert list_apps_resp.status_code == 200
    apps_data = list_apps_resp.json()
    assert len(apps_data) == 1
    assert apps_data[0]["application_id"] == app_id
    assert apps_data[0]["username"] == user2.username
    
    # 5. Approve application
    respond_resp = client.post(f"/api/clans/applications/{app_id}/respond", json={
        "response": "approved"
    })
    assert respond_resp.status_code == 200
    
    # Check membership and XP (+50 XP)
    clan_data = client.get(f"/api/clans/{clan_id}").json()
    assert len(clan_data["members"]) == 2
    assert clan_data["xp"] == 50
    assert any(m["user_id"] == str(u2_id) and m["role"] == "member" for m in clan_data["members"])
    
    # 6. Member check-in (+10 XP)
    checkin_resp = client.post(f"/api/clans/{clan_id}/check-in?user_id={u2_id}")
    assert checkin_resp.status_code == 200
    
    clan_data = client.get(f"/api/clans/{clan_id}").json()
    assert clan_data["xp"] == 60
    
    # Try check-in again (should fail)
    duplicate_checkin_resp = client.post(f"/api/clans/{clan_id}/check-in?user_id={u2_id}")
    assert duplicate_checkin_resp.status_code == 400
    
    # 7. Promote member to officer
    promote_resp = client.post(f"/api/clans/{clan_id}/members/{u2_id}/role", json={
        "role": "officer"
    })
    assert promote_resp.status_code == 200
    
    clan_data = client.get(f"/api/clans/{clan_id}").json()
    assert any(m["user_id"] == str(u2_id) and m["role"] == "officer" for m in clan_data["members"])
    
    # 8. Kick member
    kick_resp = client.post(f"/api/clans/{clan_id}/members/{u2_id}/role", json={
        "role": "kick"
    })
    assert kick_resp.status_code == 200
    
    clan_data = client.get(f"/api/clans/{clan_id}").json()
    assert len(clan_data["members"]) == 1
