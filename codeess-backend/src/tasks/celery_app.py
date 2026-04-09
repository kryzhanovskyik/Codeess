from celery import Celery

from src.config import settings


celery_instance = Celery(
    "tasks",
    broker=settings.REDIS_CELERY_URL,
    include=[
        "src.tasks.runs",
    ],
)