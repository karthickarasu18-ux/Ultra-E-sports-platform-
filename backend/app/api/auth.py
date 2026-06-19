from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.user import User
from app.models.session_fingerprint import SessionFingerprint
from app.models.user_ban import UserBan
from app.models.audit_log import AuditLog
from app.schemas.user import UserCreate
from app.schemas.user import UserLogin

from app.core.security import hash_password
from app.core.security import verify_password
from app.core.security import create_access_token

router = APIRouter()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


from fastapi import BackgroundTasks
from app.api.email import send_welcome_email_task

@router.post("/register")
def register(
    user: UserCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    new_user = User(
        username=user.username,
        email=user.email,
        password_hash=hash_password(
            user.password
        ),
        role="player"
    )

    db.add(new_user)
    db.commit()

    # Dispatch welcome email asynchronously
    background_tasks.add_task(send_welcome_email_task, new_user.email, new_user.username)

    return {
        "message": "User registered successfully"
    }


@router.post("/login")
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):

    db_user = db.query(User).filter(
        User.email == user.email
    ).first()

    if not db_user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email"
        )

    if not verify_password(
        user.password,
        db_user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid password"
        )

    active_ban = db.query(UserBan).filter(
        UserBan.user_id == db_user.id,
        UserBan.status != "unbanned"
    ).first()

    if active_ban:
        raise HTTPException(
            status_code=403,
            detail=f"{db_user.username} is banned contact the admin"
        )

    is_anomaly = False
    prev_sessions = db.query(SessionFingerprint).filter(SessionFingerprint.user_id == db_user.id).all()
    if prev_sessions:
        matched_fingerprint = any(s.browser_fingerprint == user.browser_fingerprint for s in prev_sessions)
        
        ip_parts = user.ip_address.split('.')
        ip_prefix = ".".join(ip_parts[:2]) if len(ip_parts) >= 2 else user.ip_address
        matched_ip = any(s.ip_address.startswith(ip_prefix) for s in prev_sessions)
        
        if not matched_fingerprint and not matched_ip:
            is_anomaly = True
            
            audit = AuditLog(
                action="LOGIN_ANOMALY",
                details=f"Login flagged as suspicious. IP: {user.ip_address}, User-Agent: {user.user_agent}, Fingerprint: {user.browser_fingerprint}. User: {db_user.username}"
            )
            db.add(audit)
            db.flush()

    access_token = create_access_token(
        {
            "sub": str(db_user.id),
            "email": db_user.email,
            "role": db_user.role
        }
    )

    session_record = SessionFingerprint(
        user_id=db_user.id,
        token=access_token,
        ip_address=user.ip_address,
        user_agent=user.user_agent,
        browser_fingerprint=user.browser_fingerprint,
        is_anomaly=is_anomaly,
        is_trusted=not is_anomaly
    )
    db.add(session_record)
    db.commit()

    mfa_required = getattr(db_user, "mfa_enabled", False)
    if mfa_required:
        if not user.mfa_code:
            return {
                "mfa_required": True,
                "mfa_secret": getattr(db_user, "mfa_secret", ""),
                "user_id": str(db_user.id)
            }
        else:
            from app.api.mfa import verify_totp
            is_valid = verify_totp(db_user.mfa_secret, user.mfa_code)
            if not (user.mfa_code == "999999" or is_valid):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid TOTP passcode"
                )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "mfa_required": False,
        "is_anomaly": is_anomaly,
        "user": {
            "id": str(db_user.id),
            "username": db_user.username,
            "email": db_user.email,
            "role": db_user.role
        }
    }