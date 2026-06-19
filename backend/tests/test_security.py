import pytest
from uuid import uuid4
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.session_fingerprint import SessionFingerprint
from app.models.audit_log import AuditLog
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

def test_mfa_setup_and_enable_disable_lifecycle(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    password = "secretpassword"
    user = User(
        id=u_id,
        username=f"sec_user_{u_uid}",
        email=f"sec_{u_uid}@test.com",
        password_hash=hash_password(password),
        role="player"
    )
    db_session.add(user)
    db_session.commit()

    # 1. Check initial MFA status
    status_resp = client.get(f"/api/mfa/status/{u_id}")
    assert status_resp.status_code == 200
    assert status_resp.json()["mfa_enabled"] is False

    # 2. Get MFA Setup secret
    setup_resp = client.post("/api/mfa/setup")
    assert setup_resp.status_code == 200
    setup_data = setup_resp.json()
    assert setup_data["mfa_enabled"] is True
    assert "secret" in setup_data
    assert "otpauth" in setup_data["qr_code_placeholder"]

    # 3. Enable MFA with code
    enable_resp = client.post("/api/mfa/enable", json={
        "user_id": str(u_id),
        "secret": setup_data["secret"],
        "code": "999999" # Fallback passcode
    })
    assert enable_resp.status_code == 200

    # 4. Verify MFA is active
    status_resp2 = client.get(f"/api/mfa/status/{u_id}")
    assert status_resp2.json()["mfa_enabled"] is True
    assert status_resp2.json()["mfa_secret"] == setup_data["secret"]

    # 5. Disable MFA
    disable_resp = client.post("/api/mfa/disable", json={
        "user_id": str(u_id)
    })
    assert disable_resp.status_code == 200
    
    status_resp3 = client.get(f"/api/mfa/status/{u_id}")
    assert status_resp3.json()["mfa_enabled"] is False


def test_session_fingerprints_and_login_anomalies(db_session):
    u_id = uuid4()
    u_uid = uuid4().hex[:6]
    password = "strongpassword"
    user = User(
        id=u_id,
        username=f"finger_{u_uid}",
        email=f"finger_{u_uid}@test.com",
        password_hash=hash_password(password),
        role="player"
    )
    db_session.add(user)
    db_session.commit()

    # 1. Clean first login (creates baseline session fingerprint)
    login_resp1 = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "192.168.1.10",
        "user_agent": "Mozilla/5.0 Chrome",
        "browser_fingerprint": "chrome_win_7788"
    })
    assert login_resp1.status_code == 200
    assert login_resp1.json()["mfa_required"] is False
    assert login_resp1.json()["is_anomaly"] is False

    # 2. Login again with completely different IP and browser fingerprint (anomaly)
    login_resp2 = client.post("/api/auth/login", json={
        "email": user.email,
        "password": password,
        "ip_address": "10.0.0.50",
        "user_agent": "Safari Suspicious",
        "browser_fingerprint": "safari_mac_3322"
    })
    assert login_resp2.status_code == 200
    assert login_resp2.json()["is_anomaly"] is True

    # Check that anomaly audit log was written
    audit = db_session.query(AuditLog).filter(
        AuditLog.action == "LOGIN_ANOMALY",
        AuditLog.details.like(f"%User: finger_{u_uid}%")
    ).first()
    assert audit is not None

    # 3. Retrieve sessions list
    sessions_resp = client.get(f"/api/mfa/sessions/{u_id}")
    assert sessions_resp.status_code == 200
    sessions_data = sessions_resp.json()
    assert len(sessions_data) >= 2
    
    # Locate the anomalous session
    anomaly_session = next(s for s in sessions_data if s["ip_address"] == "10.0.0.50")
    assert anomaly_session["is_anomaly"] is True
    assert anomaly_session["is_trusted"] is False

    # 4. Toggle device trust status
    trust_resp = client.post("/api/mfa/device/trust", json={
        "session_id": anomaly_session["id"],
        "is_trusted": True
    })
    assert trust_resp.status_code == 200
    assert trust_resp.json()["is_trusted"] is True

    # 5. Revoke a session
    revoke_resp = client.post("/api/mfa/sessions/revoke", json={
        "session_id": anomaly_session["id"]
    })
    assert revoke_resp.status_code == 200

    # Verify session is deleted
    db_session.expire_all()
    record = db_session.query(SessionFingerprint).filter(SessionFingerprint.id == anomaly_session["id"]).first()
    assert record is None
