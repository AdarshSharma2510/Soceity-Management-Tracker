"""Complaints router — resident creates and views own; admin updates status/priority."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, asc
from sqlalchemy.orm import Session, joinedload

from .. import schemas
from ..auth import get_current_user, require_admin, require_resident
from ..database import get_db
from ..email_service import send_complaint_status_email
from ..models import Complaint, ComplaintStatusHistory, User
from ..services import is_overdue, overdue_days, photo_url_for

router = APIRouter(prefix="/api/complaints", tags=["complaints"])

VALID_STATUSES = {"Open", "In Progress", "Resolved"}
VALID_PRIORITIES = {"Low", "Medium", "High"}


def _serialize_complaint(c: Complaint, days: int) -> schemas.ComplaintOut:
    return schemas.ComplaintOut(
        id=c.id,
        resident_id=c.resident_id,
        category=c.category,
        description=c.description,
        photo_url=photo_url_for(c.photo_path),
        status=c.status,
        priority=c.priority,
        created_at=c.created_at,
        updated_at=c.updated_at,
        overdue=is_overdue(c, days),
        resident=schemas.UserOut.model_validate(c.resident) if c.resident else None,
    )


def _serialize_history(h: ComplaintStatusHistory) -> schemas.HistoryOut:
    return schemas.HistoryOut(
        id=h.id,
        complaint_id=h.complaint_id,
        previous_status=h.previous_status,
        new_status=h.new_status,
        actor_id=h.actor_id,
        actor_name=h.actor.name if h.actor else None,
        note=h.note,
        created_at=h.created_at,
    )


# ---------- Resident: create ----------

@router.post("", response_model=schemas.ComplaintOut, status_code=201)
def create_complaint(
    payload: schemas.ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_resident),
):
    c = Complaint(
        resident_id=current_user.id,
        category=payload.category.strip(),
        description=payload.description.strip(),
        photo_path=payload.photo_path,
        status="Open",
        priority="Medium",
    )
    db.add(c)
    db.flush()
    db.add(
        ComplaintStatusHistory(
            complaint_id=c.id,
            previous_status=None,
            new_status="Open",
            actor_id=current_user.id,
            note="Complaint created",
        )
    )
    db.commit()
    db.refresh(c)
    return _serialize_complaint(c, overdue_days(db))


# ---------- Resident: my complaints ----------

@router.get("/mine", response_model=List[schemas.ComplaintOut])
def my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_resident),
):
    rows = (
        db.query(Complaint)
        .options(joinedload(Complaint.resident))
        .filter(Complaint.resident_id == current_user.id)
        .order_by(desc(Complaint.created_at))
        .all()
    )
    days = overdue_days(db)
    return [_serialize_complaint(c, days) for c in rows]


# ---------- Admin: list with filters ----------

@router.get("", response_model=List[schemas.ComplaintOut])
def list_complaints(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
    category: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    date_from: Optional[str] = None,  # ISO date YYYY-MM-DD
    date_to: Optional[str] = None,
    sort: Optional[str] = "overdue_first",  # overdue_first | recent
):
    q = db.query(Complaint).options(joinedload(Complaint.resident))

    if category:
        q = q.filter(Complaint.category == category)
    if status_filter:
        if status_filter not in VALID_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid status filter")
        q = q.filter(Complaint.status == status_filter)
    if date_from:
        q = q.filter(Complaint.created_at >= date_from)
    if date_to:
        q = q.filter(Complaint.created_at <= date_to + "T23:59:59")

    days = overdue_days(db)
    rows = q.all()

    # Sort by overdue (overdue first), then most recent
    if sort == "recent":
        rows.sort(key=lambda c: c.created_at, reverse=True)
    else:
        rows.sort(key=lambda c: (not is_overdue(c, days), -c.created_at.timestamp()))

    return [_serialize_complaint(c, days) for c in rows]


# ---------- Detail (resident only own / admin any) ----------

@router.get("/{complaint_id}", response_model=schemas.ComplaintDetailOut)
def get_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = (
        db.query(Complaint)
        .options(joinedload(Complaint.resident), joinedload(Complaint.history).joinedload(ComplaintStatusHistory.actor))
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    if current_user.role != "admin" and c.resident_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed to view this complaint")

    days = overdue_days(db)
    base = _serialize_complaint(c, days)
    return schemas.ComplaintDetailOut(
        **base.model_dump(),
        history=[_serialize_history(h) for h in c.history],
    )


# ---------- Admin: update status / priority ----------

@router.post("/{complaint_id}/status", response_model=schemas.ComplaintDetailOut)
def update_status(
    complaint_id: int,
    payload: schemas.ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    if payload.priority is not None and payload.priority not in VALID_PRIORITIES:
        raise HTTPException(status_code=400, detail="Invalid priority")

    c = (
        db.query(Complaint)
        .options(joinedload(Complaint.history).joinedload(ComplaintStatusHistory.actor), joinedload(Complaint.resident))
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    previous = c.status
    c.status = payload.status
    if payload.priority:
        c.priority = payload.priority

    db.add(
        ComplaintStatusHistory(
            complaint_id=c.id,
            previous_status=previous,
            new_status=payload.status,
            actor_id=admin.id,
            note=payload.note,
        )
    )
    db.commit()
    db.refresh(c)

    # Email resident on status change
    if c.resident and c.resident.email and previous != payload.status:
        try:
            send_complaint_status_email(c.resident.email, c.id, payload.status)
        except Exception:
            pass

    days = overdue_days(db)
    base = _serialize_complaint(c, days)
    return schemas.ComplaintDetailOut(
        **base.model_dump(),
        history=[_serialize_history(h) for h in c.history],
    )


@router.post("/{complaint_id}/priority", response_model=schemas.ComplaintOut)
def update_priority(
    complaint_id: int,
    payload: schemas.ComplaintPriorityUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if payload.priority not in VALID_PRIORITIES:
        raise HTTPException(status_code=400, detail="Invalid priority")
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    c.priority = payload.priority
    db.commit()
    db.refresh(c)
    return _serialize_complaint(c, overdue_days(db))
