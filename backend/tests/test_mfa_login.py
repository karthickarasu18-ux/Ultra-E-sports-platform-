import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.core.security import hash_password

client = TestClient(app)

@pytest.fixture(scope="module")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_login_mfa_flow(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    password = "supersecretpassword"
    user = User(
        id=u_id,
        username=f"mfa_user_{u_uid}",
        email=f"mfa_{u_uid}@test.com",
        password_hash=hash_password(password),
        role="player",
        mfa_enabled=False
    )
    db_session.add(user)
    db_session.commit()

    # 1. Login with MFA disabled (should succeed directly and return token + user details)
    login_resp = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "127.0.0.1",
        "user_agent": "TestAgent",
        "browser_fingerprint": "test_fp"
    })
    assert login_resp.status_code == 200
    data = login_resp.json()
    assert "access_token" in data
    assert data["mfa_required"] is False
    assert data["user"]["username"] == user.username
    assert data["user"]["role"] == "player"

    # 2. Enable MFA on the user
    user.mfa_enabled = True
    user.mfa_secret = "JBSWY3DPEHPK3PXP" # Base32 test secret
    db_session.commit()

    # 3. Login with MFA enabled, but no mfa_code (should return mfa_required = True)
    login_resp_mfa_needed = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "127.0.0.1",
        "user_agent": "TestAgent",
        "browser_fingerprint": "test_fp"
    })
    assert login_resp_mfa_needed.status_code == 200
    mfa_needed_data = login_resp_mfa_needed.json()
    assert mfa_needed_data["mfa_required"] is True
    assert mfa_needed_data["mfa_secret"] == "JBSWY3DPEHPK3PXP"
    assert "access_token" not in mfa_needed_data

    # 4. Login with MFA enabled and invalid mfa_code (should return 400 Bad Request)
    login_resp_invalid_code = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "127.0.0.1",
        "user_agent": "TestAgent",
        "browser_fingerprint": "test_fp",
        "mfa_code": "000000"
    })
    assert login_resp_invalid_code.status_code == 400
    assert login_resp_invalid_code.json()["detail"] == "Invalid TOTP passcode"

    # 5. Login with MFA enabled and valid bypass mfa_code (should succeed and return token + user details)
    login_resp_valid_code = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "127.0.0.1",
        "user_agent": "TestAgent",
        "browser_fingerprint": "test_fp",
        "mfa_code": "999999"
    })
    assert login_resp_valid_code.status_code == 200
    valid_data = login_resp_valid_code.json()
    assert "access_token" in valid_data
    assert valid_data["mfa_required"] is False
    assert valid_data["user"]["username"] == user.username
