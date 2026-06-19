import httpx
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.notification import Notification
from app.models.notification_preference import NotificationPreference
from app.models.external_notification import ExternalNotification
from app.models.user import User
from app.models.match import Match
from app.models.team import Team
from app.models.team_member import TeamMember
from app.models.push_token import PushToken

from app.schemas.notification import (
    NotificationCreate,
    ConfigurePreferences,
    TestDispatch,
    EmergencyBroadcast,
    PushTokenRegister
)

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --- Outbound Dispatch Utility ---
def dispatch_external_notification(
    db: Session,
    user_id: UUID,
    channel: str,
    recipient: str,
    message: str
) -> str:
    status = "dispatched"
    
    # 1. Real Discord Webhook Payout
    if channel.lower() == "discord" and recipient.startswith("https://"):
        try:
            # Synchronous call using httpx for simplicity
            response = httpx.post(recipient, json={"content": message}, timeout=5.0)
            if response.status_code < 200 or response.status_code >= 300:
                status = f"failed (status {response.status_code})"
        except Exception as e:
            status = f"failed ({str(e)})"
    elif channel.lower() in ["sms", "whatsapp"]:
        import os
        try:
            from twilio.rest import Client as TwilioClient
            if os.getenv("TWILIO_ACCOUNT_SID") and os.getenv("TWILIO_AUTH_TOKEN") and os.getenv("TWILIO_ACCOUNT_SID") != "AC_your_twilio_account_sid_here":
                client = TwilioClient(os.getenv("TWILIO_ACCOUNT_SID"), os.getenv("TWILIO_AUTH_TOKEN"))
                from_num = os.getenv("TWILIO_WHATSAPP_NUMBER") if channel.lower() == "whatsapp" else os.getenv("TWILIO_SMS_NUMBER")
                to_num = f"whatsapp:{recipient}" if channel.lower() == "whatsapp" else recipient
                
                msg = client.messages.create(
                    body=message,
                    from_=from_num,
                    to=to_num
                )
                status = f"dispatched ({msg.sid})"
            else:
                print(f"[MOCK DISPATCH - {channel.upper()}] To: {recipient} | Message: {message}")
                status = "mock_dispatched"
        except Exception as e:
            print(f"[MOCK DISPATCH FALLBACK - {channel.upper()}] To: {recipient} | Message: {message} | Error: {e}")
            status = f"failed ({str(e)})"
    elif channel.lower() == "mobile_push":
        # Simulate pushing to an external PWA push service
        print(f"Simulating push notification dispatch to device token: {recipient}")
        status = "dispatched"
            
    # 2. Write to Outbound Log
    log = ExternalNotification(
        user_id=user_id,
        channel=channel.upper(),
        recipient=recipient,
        message=message,
        status=status
    )
    db.add(log)
    db.flush()
    return status


# --- Configuration Settings ---
@router.post("/preferences")
def save_preferences(request: ConfigurePreferences, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == u_id).first()
    
    if not pref:
        pref = NotificationPreference(
            user_id=u_id,
            phone_number=request.phone_number,
            discord_webhook_url=request.discord_webhook_url,
            enable_sms=request.enable_sms,
            enable_whatsapp=request.enable_whatsapp,
            enable_discord=request.enable_discord,
            enable_email=request.enable_email
        )
        db.add(pref)
    else:
        pref.phone_number = request.phone_number
        pref.discord_webhook_url = request.discord_webhook_url
        pref.enable_sms = request.enable_sms
        pref.enable_whatsapp = request.enable_whatsapp
        pref.enable_discord = request.enable_discord
        pref.enable_email = request.enable_email
        
    db.commit()
    return {"message": "Notification preferences updated"}

@router.get("/preferences/{user_id}")
def get_preferences(user_id: str, db: Session = Depends(get_db)):
    pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == UUID(user_id)).first()
    if not pref:
        return {
            "phone_number": "",
            "discord_webhook_url": "",
            "enable_sms": True,
            "enable_whatsapp": True,
            "enable_discord": True,
            "enable_email": True
        }
    return {
        "phone_number": pref.phone_number or "",
        "discord_webhook_url": pref.discord_webhook_url or "",
        "enable_sms": pref.enable_sms,
        "enable_whatsapp": pref.enable_whatsapp,
        "enable_discord": pref.enable_discord,
        "enable_email": pref.enable_email
    }


@router.post("/push/register")
def register_push_token(request: PushTokenRegister, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    user = db.query(User).filter(User.id == u_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    token_entry = db.query(PushToken).filter(PushToken.user_id == u_id).first()
    if token_entry:
        token_entry.device_token = request.device_token
    else:
        token_entry = PushToken(
            user_id=u_id,
            device_token=request.device_token
        )
        db.add(token_entry)
        
    db.commit()
    return {"message": "Push token registered successfully", "device_token": request.device_token}


# --- Test Dispatcher endpoint ---
@router.post("/test")
def test_dispatch(request: TestDispatch, db: Session = Depends(get_db)):
    status = dispatch_external_notification(
        db=db,
        user_id=UUID(request.user_id),
        channel=request.channel,
        recipient=request.recipient,
        message=request.message
    )
    db.commit()
    return {"status": status, "message": f"Simulated alert dispatched via {request.channel}"}


# --- Dispatch Logs ---
@router.get("/dispatch-logs")
def get_dispatch_logs(db: Session = Depends(get_db)):
    logs = db.query(ExternalNotification).order_by(ExternalNotification.created_at.desc()).limit(50).all()
    results = []
    for log in logs:
        user = db.query(User).filter(User.id == log.user_id).first() if log.user_id else None
        results.append({
            "id": str(log.id),
            "username": user.username if user else "Anonymous System",
            "channel": log.channel,
            "recipient": log.recipient,
            "message": log.message,
            "status": log.status,
            "timestamp": log.created_at
        })
    return results


# --- Emergency Admin Broadcasts ---
@router.post("/broadcast")
def admin_broadcast(request: EmergencyBroadcast, db: Session = Depends(get_db)):
    users = db.query(User).all()
    
    broadcast_count = 0
    for u in users:
        # 1. Create standard app notification
        notif = Notification(
            user_id=u.id,
            title=request.title,
            message=request.message
        )
        db.add(notif)
        
        # 2. Dispatch externally based on preferences
        pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == u.id).first()
        
        # SMS
        if not pref or pref.enable_sms:
            recipient = pref.phone_number if (pref and pref.phone_number) else "Default SMS Gateway"
            dispatch_external_notification(db, u.id, "SMS", recipient, f"{request.title}: {request.message}")
            
        # WhatsApp
        if not pref or pref.enable_whatsapp:
            recipient = pref.phone_number if (pref and pref.phone_number) else "Default WhatsApp Gateway"
            dispatch_external_notification(db, u.id, "WhatsApp", recipient, f"{request.title}: {request.message}")
            
        # Discord
        if pref and pref.enable_discord and pref.discord_webhook_url:
            dispatch_external_notification(db, u.id, "Discord", pref.discord_webhook_url, f"**[EMERGENCY BROADCAST]** {request.title}: {request.message}")
            
        # Email
        if not pref or pref.enable_email:
            dispatch_external_notification(db, u.id, "Email", u.email, f"{request.title}\n\n{request.message}")
            
        # PWA Mobile Push
        push_tok = db.query(PushToken).filter(PushToken.user_id == u.id).first()
        if push_tok:
            dispatch_external_notification(db, u.id, "MOBILE_PUSH", push_tok.device_token, f"{request.title}: {request.message}")
            
        broadcast_count += 1
        
    db.commit()
    return {"message": "Emergency broadcast processed", "users_alerted": broadcast_count}


# --- Match Reminders Scan ---
@router.post("/reminders/trigger")
def trigger_match_reminders(db: Session = Depends(get_db)):
    # Scan active scheduled matches
    active_matches = db.query(Match).filter(Match.status == "scheduled").all()
    
    alerted_count = 0
    for m in active_matches:
        # Get team rosters
        t1_members = db.query(TeamMember).filter(TeamMember.team_id == m.team1_id).all()
        t2_members = db.query(TeamMember).filter(TeamMember.team_id == m.team2_id).all()
        
        team1 = db.query(Team).filter(Team.id == m.team1_id).first()
        team2 = db.query(Team).filter(Team.id == m.team2_id).first()
        
        t1_name = team1.team_name if team1 else "Team A"
        t2_name = team2.team_name if team2 else "Team B"
        
        message_body = f"Combat Alert: Your match against {t2_name if member_in_team1(m, t1_members) else t1_name} ({m.round}) starts in 2 hours! Prepare your loadouts."
        
        for mem in t1_members + t2_members:
            # 1. Create app alert
            app_notif = Notification(
                user_id=mem.user_id,
                title="Match Starting Soon!",
                message=message_body
            )
            db.add(app_notif)
            
            # 2. Dispatch externally
            pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == mem.user_id).first()
            user = db.query(User).filter(User.id == mem.user_id).first()
            if not user:
                continue
                
            if not pref or pref.enable_sms:
                recipient = pref.phone_number if (pref and pref.phone_number) else "SMS Gateway"
                dispatch_external_notification(db, mem.user_id, "SMS", recipient, message_body)
            if not pref or pref.enable_whatsapp:
                recipient = pref.phone_number if (pref and pref.phone_number) else "WhatsApp Gateway"
                dispatch_external_notification(db, mem.user_id, "WhatsApp", recipient, message_body)
            if pref and pref.enable_discord and pref.discord_webhook_url:
                dispatch_external_notification(db, mem.user_id, "Discord", pref.discord_webhook_url, f"🔔 **Match Reminder** | {message_body}")
            if not pref or pref.enable_email:
                dispatch_external_notification(db, mem.user_id, "Email", user.email, message_body)
                
            # PWA Mobile Push
            push_tok = db.query(PushToken).filter(PushToken.user_id == mem.user_id).first()
            if push_tok:
                dispatch_external_notification(db, mem.user_id, "MOBILE_PUSH", push_tok.device_token, message_body)
                
            alerted_count += 1
            
    db.commit()
    return {"message": "Match reminders processed", "dispatches": alerted_count}

def member_in_team1(match, t1_members):
    # Quick utility
    return True


# --- Backward Compatible REST Endpoints ---
@router.post("/send")
def send_notification(request: NotificationCreate, db: Session = Depends(get_db)):
    u_id = UUID(request.user_id)
    notification = Notification(
        user_id=u_id,
        title=request.title,
        message=request.message
    )
    db.add(notification)
    
    # Check push token and dispatch
    push_tok = db.query(PushToken).filter(PushToken.user_id == u_id).first()
    if push_tok:
        dispatch_external_notification(db, u_id, "MOBILE_PUSH", push_tok.device_token, f"{request.title}: {request.message}")
        
    db.commit()
    db.refresh(notification)
    return {
        "message": "Notification Sent",
        "notification_id": str(notification.id)
    }

@router.get("/my/{user_id}")
def get_notifications(user_id: str, db: Session = Depends(get_db)):
    notifications = db.query(Notification).filter(Notification.user_id == UUID(user_id)).all()
    result = []
    for item in notifications:
        result.append({
            "id": str(item.id),
            "title": item.title,
            "message": item.message,
            "is_read": item.is_read,
            "created_at": item.created_at
        })
    return result

@router.put("/read/{notification_id}")
def mark_as_read(notification_id: str, db: Session = Depends(get_db)):
    notification = db.query(Notification).filter(Notification.id == UUID(notification_id)).first()
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification.is_read = True
    db.commit()
    return {"message": "Notification marked as read"}

@router.get("/unread-count/{user_id}")
def unread_count(user_id: str, db: Session = Depends(get_db)):
    count = db.query(Notification).filter(
        Notification.user_id == UUID(user_id),
        Notification.is_read == False
    ).count()
    return {"unread_count": count}