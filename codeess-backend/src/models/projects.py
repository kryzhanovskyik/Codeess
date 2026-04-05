from datetime import datetime, timezone

from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, text, DateTime
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

import uuid

from src.database import Base


class ProjectModel(Base):
    __tablename__ = "projects"
    
    id: Mapped[uuid.UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("get_random_uuid()"))
    title: Mapped[str] = mapped_column(String, nullable=False, index=True)
    description: Mapped[str] = mapped_column(String, nullable=True)

    # modules: Mapped[list["Module"]] = relationship(
    #     back_populates="project",
    #     cascade="all, delete-orphan"
    # )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc)
    )
