from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Text
)
from sqlalchemy.orm import relationship
from datetime import datetime, timezone

from app.database import Base


class TimeLapseSession(Base):
    __tablename__ = "timelapse_sessions"

    id = Column(Integer, primary_key=True, index=True)

    patient_code = Column(String, nullable=False)

    embryo_code = Column(String, nullable=False)

    source_type = Column(String)

    created_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc)
    )

    frames = relationship(
        "EmbryoFrame",
        back_populates="session",
        cascade="all, delete-orphan"
    )

    events = relationship(
        "DevelopmentEvent",
        back_populates="session",
        cascade="all, delete-orphan"
    )


class EmbryoFrame(Base):
    __tablename__ = "embryo_frames"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(
        Integer,
        ForeignKey("timelapse_sessions.id")
    )

    filename = Column(String)

    captured_at = Column(DateTime)

    elapsed_seconds = Column(Integer, nullable=True)

    session = relationship(
        "TimeLapseSession",
        back_populates="frames"
    )


class DevelopmentEvent(Base):
    __tablename__ = "development_events"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(
        Integer,
        ForeignKey("timelapse_sessions.id")
    )

    event_name = Column(String)

    event_time = Column(DateTime)

    notes = Column(Text)

    session = relationship(
        "TimeLapseSession",
        back_populates="events"
    )
