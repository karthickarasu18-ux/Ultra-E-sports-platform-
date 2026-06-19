import os
from uuid import UUID
from datetime import datetime, timedelta
from celery import Celery

CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://redis:6379/0")
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://redis:6379/0")

celery_app = Celery(
    "tasks",
    broker=CELERY_BROKER_URL,
    backend=CELERY_RESULT_BACKEND
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

@celery_app.task(name="app.core.celery_app.process_rank_decay_task")
def process_rank_decay_task():
    from app.core.database import SessionLocal
    from app.models.ranking import Ranking
    from app.api.ranking import calculate_rank

    db = SessionLocal()
    try:
        threshold_date = datetime.utcnow() - timedelta(days=7)
        inactive_rankings = db.query(Ranking).filter(
            Ranking.last_active < threshold_date
        ).all()

        decayed_count = 0
        for r in inactive_rankings:
            inactivity_delta = datetime.utcnow() - r.last_active
            inactivity_days = inactivity_delta.days
            decay_amount = (inactivity_days - 7) * 10
            if decay_amount <= 0:
                continue

            old_mmr = r.mmr
            r.mmr = max(1000, r.mmr - decay_amount)
            actual_decayed = old_mmr - r.mmr
            r.decayed_mmr += actual_decayed
            r.rank = calculate_rank(r.mmr)
            if actual_decayed > 0:
                decayed_count += 1

        db.commit()
        return {"status": "success", "decayed_count": decayed_count}
    except Exception as e:
        db.rollback()
        return {"status": "failed", "error": str(e)}
    finally:
        db.close()

@celery_app.task(name="app.core.celery_app.send_async_notification_task")
def send_async_notification_task(user_id: str, title: str, message: str):
    from app.core.database import SessionLocal
    from app.models.notification import Notification

    db = SessionLocal()
    try:
        notification = Notification(
            user_id=UUID(user_id),
            title=title,
            message=message
        )
        db.add(notification)
        db.commit()
        return {"status": "sent", "title": title, "user_id": user_id}
    except Exception as e:
        db.rollback()
        return {"status": "failed", "error": str(e)}
    finally:
        db.close()
