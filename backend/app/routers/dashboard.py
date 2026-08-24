"""Dashboard statistics for admins."""
from collections import Counter

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import require_admin
from ..database import get_db
from ..models import Complaint, User
from ..services import is_overdue, overdue_days

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.DashboardStats)
def dashboard(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    days = overdue_days(db)
    rows = db.query(Complaint).all()
    by_category = Counter(c.category for c in rows)
    stats = schemas.DashboardStats(
        total=len(rows),
        open=sum(1 for c in rows if c.status == "Open"),
        in_progress=sum(1 for c in rows if c.status == "In Progress"),
        resolved=sum(1 for c in rows if c.status == "Resolved"),
        overdue=sum(1 for c in rows if is_overdue(c, days)),
        by_category=[schemas.CategoryCount(category=k, count=v) for k, v in by_category.most_common()],
    )
    return stats
