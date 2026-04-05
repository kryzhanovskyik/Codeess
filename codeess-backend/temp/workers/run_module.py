from temp.workers.celery_app import celery_app
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime, timezone

from temp.interpreter.runner import run_from_json
from db.session import SessionLocal
from temp.api_old.runs.models import Run
from temp.api_old.modules.models import Module
from temp.api_old.projects.models import Project


@celery_app.task(bind=True, name="workers.run_module.run_module_task")
def run_module_task(self, run_id: str):
    run_id = UUID(run_id)
    db: Session = SessionLocal()
    run = None
    try:
        run = db.get(Run, run_id)
        if not run:
            return

        run.status = "running"
        db.commit()

        runtime = run_from_json(run.module.ast_json)

        run.status = "done"
        run.finished_at = datetime.now(timezone.utc)
        run.output_json = {
            "output": runtime.output,
            "variables": runtime.variables,
        }
        db.commit()

    except Exception as e:
        db.rollback()
        if run:
            run.status = "failed"
            run.finished_at = datetime.now(timezone.utc)
            run.output_json = {"error": str(e)}
            db.commit()
        else:
            print(f"Run task failed before DB load: {e}")
    
    finally:
        db.close()