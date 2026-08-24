"""Shared service helpers — settings lookup, overdue calculation, photo URLs."""
from datetime import datetime, timezone, timedelta
from typing import Optional

from sqlalchemy.orm import Session

from .config import settings
from .models import AppSetting, Complaint, User


def get_setting(db: Session, key: str, default: str) -> str:
    row = db.query(AppSetting).filter(AppSetting.key == key).first()
    return row.value if row else default


def set_setting(db: Session, key: str, value: str) -> AppSetting:
    row = db.query(AppSetting).filter(AppSetting.key == key).first()
    if row:
        row.value = value
    else:
        row = AppSetting(key=key, value=value)
        db.add(row)
    db.commit()
    db.refresh(row)
    return row


def overdue_days(db: Session) -> int:
    """Days after which an unresolved complaint becomes overdue."""
    try:
        return int(get_setting(db, "OVERDUE_DAYS", str(settings.OVERDUE_DAYS)))
    except (TypeError, ValueError):
        return settings.OVERDUE_DAYS


def is_overdue(complaint: Complaint, days: int) -> bool:
    """Resolve status is never overdue. Open/In Progress complaints whose
    created_at is older than `days` days are overdue."""
    if complaint.status == "Resolved":
        return False
    created = complaint.created_at
    if created is None:
        return False
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - created
    return delta > timedelta(days=days)


def photo_url_for(path: Optional[str]) -> Optional[str]:
    if not path:
        return None
    # If already a full URL (e.g. cloud storage later), return as-is
    if path.startswith("http://") or path.startswith("https://"):
        return path
    filename = path.split("/")[-1].split("\\")[-1]
    return f"{settings.BASE_URL}/uploads/{filename}"
