from fastapi import APIRouter, BackgroundTasks
import logging

from fastapi_mail import FastMail
from fastapi_mail import MessageSchema

from app.core.email_config import conf

from app.schemas.email import EmailRequest

logger = logging.getLogger(__name__)
router = APIRouter()


async def send_welcome_email_task(email: str, username: str):
    html_content = f"""
    <div style="background-color: #0c0c16; color: #e5e7eb; padding: 30px; font-family: Arial, sans-serif; border: 1px solid #00f3ff; border-radius: 8px; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #00f3ff; text-transform: uppercase; letter-spacing: 2px;">Welcome to Cyber Arena, {username}!</h1>
        <p style="font-size: 16px; line-height: 1.5;">Your player profile has been initialized in the system database. Prepare for combat.</p>
        <p style="font-size: 16px; line-height: 1.5;">Login to the dashboard to customize your avatar, join clans, and register for upcoming tournaments.</p>
        <br/>
        <p style="color: #ff005b; font-weight: bold;">/// SYSTEM ADMIN</p>
    </div>
    """
    
    message = MessageSchema(
        subject="Welcome to Cyber Arena",
        recipients=[email],
        body=html_content,
        subtype="html"
    )

    fm = FastMail(conf)
    try:
        await fm.send_message(message)
        logger.info(f"Welcome email successfully sent to {email}")
    except Exception as e:
        logger.error(f"Failed to send welcome email to {email}: {str(e)}")


@router.post("/send")
async def send_email(
    request: EmailRequest
):

    message = MessageSchema(
        subject=request.subject,
        recipients=[request.email],
        body=request.message,
        subtype="plain"
    )

    fm = FastMail(conf)

    await fm.send_message(message)

    return {
        "message": "Email Sent Successfully"
    }