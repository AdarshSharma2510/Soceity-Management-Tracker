"""Application settings router — for admins to view/update OVERDUE_DAYS etc."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import schemas
from ..auth import require_admin
from ..config import settings as default_settings
from ..database import get_db
from ..models import AppSetting, User
from ..services import get_setting, set_setting

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=List[schemas.SettingOut])
def list_settings(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    rows = db.query(AppSetting).all()
    return rows


@router.put("", response_model=schemas.SettingOut)
def update_setting(
    payload: schemas.SettingUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    if payload.key not in {"OVERDUE_DAYS"}:
        raise HTTPException(status_code=400, detail="Unknown setting key")
    try:
        int(payload.value)
    except ValueError:
        raise HTTPException(status_code=400, detail="Value must be an integer")
    return set_setting(db, payload.key, payload.value)


@router.get("/overdue-days")
def get_overdue(db: Session = Depends(get_db)):
    return {"days": int(get_setting(db, "OVERDUE_DAYS", str(default_settings.OVERDUE_DAYS)))}
