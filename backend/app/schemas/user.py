from pydantic import BaseModel, EmailStr
from typing import Optional

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    ip_address: Optional[str] = "127.0.0.1"
    user_agent: Optional[str] = "Unknown"
    browser_fingerprint: Optional[str] = "Unknown"
    mfa_code: Optional[str] = None

class ReferralClaim(BaseModel):
    referral_code: str