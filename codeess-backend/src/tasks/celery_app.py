from celery import Celery
from celery.schedules import timedelta

from src.config import settings


celery_instance = Celery(
    "tasks",
    broker=settings.REDIS_CELERY_URL,
    include=[
        "src.tasks.runs",
        "src.tasks.schedules",
    ],
)

celery_instance.conf.beat_schedule = {
    "check-scheduled-runs-every-minute": {
        "task": "schedules.check_and_fire",
        "schedule": timedelta(minutes=1),
    },
}