import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.core.security import create_access_token

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_admin_update_user_role_lifecycle(db_session):
    admin_id = uuid4()
    admin_username = f"admin_{uuid4().hex[:6]}"
    
    # 1. Create Admin User
    admin_user = User(
        id=admin_id,
        username=admin_username,
        email=f"{admin_username}@test.com",
        password_hash="admin-hash",
        role="admin"
    )
    db_session.add(admin_user)
    
    # 2. Create Target Player User
    player_id = uuid4()
    player_username = f"player_{uuid4().hex[:6]}"
    player_user = User(
        id=player_id,
        username=player_username,
        email=f"{player_username}@test.com",
        password_hash="player-hash",
        role="player"
    )
    db_session.add(player_user)
    db_session.commit()

    # 3. Generate Auth Tokens
    admin_token = create_access_token({
        "sub": str(admin_id),
        "email": admin_user.email,
        "role": "admin"
    })
    
    player_token = create_access_token({
        "sub": str(player_id),
        "email": player_user.email,
        "role": "player"
    })

    # 4. Attempt Role Update as a regular Player (should be rejected with 403)
    refused_resp = client.put(
        f"/api/admin/users/{player_id}/role?role=admin",
        headers={"Authorization": f"Bearer {player_token}"}
    )
    assert refused_resp.status_code == 403
    assert refused_resp.json()["detail"] == "Admin access required"

    # 5. Perform Role Update as Admin (promote player to admin)
    success_resp = client.put(
        f"/api/admin/users/{player_id}/role?role=admin",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert success_resp.status_code == 200
    assert success_resp.json()["role"] == "admin"

    # Verify database update
    db_session.expire_all()
    user_record = db_session.query(User).filter(User.id == player_id).first()
    assert user_record.role == "admin"

    # 6. Demote back to player
    demote_resp = client.put(
        f"/api/admin/users/{player_id}/role?role=player",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert demote_resp.status_code == 200
    assert demote_resp.json()["role"] == "player"

    db_session.expire_all()
    user_record_2 = db_session.query(User).filter(User.id == player_id).first()
    assert user_record_2.role == "player"

    # 7. Test invalid role input (e.g. "super_user")
    invalid_resp = client.put(
        f"/api/admin/users/{player_id}/role?role=super_user",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert invalid_resp.status_code == 400
    assert "Invalid role" in invalid_resp.json()["detail"]
