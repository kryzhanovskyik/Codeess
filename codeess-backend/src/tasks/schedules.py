import asyncio
import logging
from datetime import datetime, timezone

from src.tasks.celery_app import celery_instance
from src.database import async_session_maker_null_pool
from src.models.schedules import ScheduledRunModel
from src.models.runs import RunModel
from src.repositories.schedules import ScheduledRunRepository, compute_next_run

logger = logging.getLogger(__name__)


async def _fire_due_schedules():
    now = datetime.now(timezone.utc)
    try:
        async with async_session_maker_null_pool() as session:
            repo = ScheduledRunRepository(session)
            due = await repo.list_due(now)

            for schedule in due:
                run = RunModel(
                    module_id=schedule.module_id,
                    status="pending",
                    input_json={"inputs": []},
                )
                session.add(run)
                await session.flush()

                # Enqueue run
                from src.tasks.runs import run_module_task
                run_module_task.delay(str(run.id))

                schedule.last_run_at = now
                schedule.next_run_at = compute_next_run(schedule, now)

            await session.commit()
    except Exception as exc:  # noqa: BLE001
        logger.warning("check_and_fire_scheduled_runs skipped: %s", exc)


@celery_instance.task(name="schedules.check_and_fire")
def check_and_fire_scheduled_runs():
    asyncio.run(_fire_due_schedules())
