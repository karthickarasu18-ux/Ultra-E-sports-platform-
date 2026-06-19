from pydantic import BaseModel
from typing import Optional

class NotificationCreate(BaseModel):
    user_id: str
    title: str
    message: str

class ConfigurePreferences(BaseModel):
    user_id: str
    phone_number: Optional[str] = None
    discord_webhook_url: Optional[str] = None
    enable_sms: bool = True
    enable_whatsapp: bool = True
    enable_discord: bool = True
    enable_email: bool = True

class TestDispatch(BaseModel):
    user_id: str
    channel: str # SMS, WhatsApp, Discord, Email
    recipient: str
    message: str

class EmergencyBroadcast(BaseModel):
    title: str
    message: str

class PushTokenRegister(BaseModel):
    user_id: str
    device_token: str