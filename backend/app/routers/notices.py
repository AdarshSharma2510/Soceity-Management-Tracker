"""Notices router."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import get_current_user, require_admin
from ..database import get_db
from ..email_service import send_important_notice_email
from ..models import Notice, User

router = APIRouter(prefix="/api/notices", tags=["notices"])


@router.get("", response_model=List[schemas.NoticeOut])
def list_notices(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rows = db.query(Notice).order_by(desc(Notice.important), desc(Notice.created_at)).all()
    return rows


@router.post("", response_model=schemas.NoticeOut, status_code=201)
def create_notice(
    payload: schemas.NoticeCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    notice = Notice(
        title=payload.title.strip(),
        content=payload.content.strip(),
        important=payload.important,
        created_by_id=admin.id,
    )
    db.add(notice)
    db.commit()
    db.refresh(notice)

    # Email residents if important
    if notice.important:
        from ..models import User as UserModel  # local import to avoid cycles

        residents = db.query(UserModel).filter(UserModel.role == "resident").all()
        for r in residents:
            if r.email:
                try:
                    send_important_notice_email(r.email, notice.title)
                except Exception:
                    pass

    return notice


@router.delete("/{notice_id}", status_code=204)
def delete_notice(
    notice_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    n = db.query(Notice).filter(Notice.id == notice_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notice not found")
    db.delete(n)
    db.commit()
    return None
