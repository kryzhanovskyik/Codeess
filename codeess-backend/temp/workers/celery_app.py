from celery import Celery


celery_app = Celery(
    "codeess",
    broker="redis://redis:6379/0",
    backend="redis://redis:6379/1",
)

import temp.workers.run_module