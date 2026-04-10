from datetime import datetime, timezone

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import JSON, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

import uuid

from src.database import Base
from src.models.runs import RunModel


class ModuleModel(Base):
    __tablename__ = "modules"

    id: Mapped[uuid.UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("projects.id"))
    name: Mapped[str] = mapped_column(String, nullable=False, index=True)
    ast_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    runs: Mapped[list["RunModel"]] = relationship()
    
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc)
    )
