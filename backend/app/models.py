"""SQLAlchemy ORM models for users, complaints, history, notices, settings."""
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Boolean,
    Index,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(200), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="resident")  # 'resident' | 'admin'
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    complaints = relationship("Complaint", back_populates="resident", cascade="all,delete-orphan")
    history_entries = relationship("ComplaintStatusHistory", back_populates="actor")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True)
    resident_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(60), nullable=False, index=True)
    description = Column(Text, nullable=False)
    photo_path = Column(String(500), nullable=True)
    status = Column(String(20), nullable=False, default="Open", index=True)  # Open|In Progress|Resolved
    priority = Column(String(20), nullable=False, default="Medium")  # Low|Medium|High
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    resident = relationship("User", back_populates="complaints")
    history = relationship(
        "ComplaintStatusHistory",
        back_populates="complaint",
        cascade="all,delete-orphan",
        order_by="ComplaintStatusHistory.created_at",
    )


class ComplaintStatusHistory(Base):
    __tablename__ = "complaint_status_history"

    id = Column(Integer, primary_key=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(20), nullable=True)
    new_status = Column(String(20), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    complaint = relationship("Complaint", back_populates="history")
    actor = relationship("User", back_populates="history_entries")


class Notice(Base):
    __tablename__ = "notices"

    id = Column(Integer, primary_key=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    important = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_by = relationship("User")


class AppSetting(Base):
    __tablename__ = "app_settings"

    key = Column(String(80), primary_key=True)
    value = Column(String(200), nullable=False)


Index("ix_complaints_status_priority", Complaint.status, Complaint.priority)
