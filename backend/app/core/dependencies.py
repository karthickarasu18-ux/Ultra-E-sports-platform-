from fastapi import Depends
from fastapi import HTTPException
from fastapi import Request
from fastapi.security import HTTPBearer
from fastapi.security import HTTPAuthorizationCredentials
import hashlib

from app.core.security import verify_token

security = HTTPBearer()

def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    token = credentials.credentials

    payload = verify_token(token)

    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid Token"
        )

    # Session Fingerprinting Check
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    current_fingerprint = hashlib.sha256(f"{client_ip}:{user_agent}".encode()).hexdigest()

    token_fingerprint = payload.get("fp")
    if token_fingerprint and token_fingerprint != current_fingerprint:
        raise HTTPException(
            status_code=403,
            detail="Session Hijacking Detected: Device Trust Mismatch"
        )

    return payload