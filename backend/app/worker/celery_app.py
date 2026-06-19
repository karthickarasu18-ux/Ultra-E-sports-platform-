import os
from celery import Celery
import time

# Use Redis as both broker and backend
REDIS_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "cyber_arena_worker",
    broker=REDIS_URL,
    backend=REDIS_URL
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

@celery_app.task(name="process_ai_video_clip")
def process_ai_video_clip(stream_id: str, timestamp: str):
    """
    Simulates a heavy background job that parses video telemetry to generate an AI clip.
    In production, this would offload FFmpeg rendering and Neural Network execution.
    """
    # Simulate processing time
    time.sleep(5)
    return {"status": "SUCCESS", "stream": stream_id, "clip_time": timestamp}

@celery_app.task(name="send_batch_emails")
def send_batch_emails(user_ids: list, template: str):
    """
    Simulates sending mass emails through SES/SMTP asynchronously.
    """
    time.sleep(2)
    return {"status": "SUCCESS", "emails_sent": len(user_ids)}
