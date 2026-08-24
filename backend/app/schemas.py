"""Pydantic schemas for request and response bodies."""
from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, EmailStr, ConfigDict, Field


# ---------- Auth / Users ----------

class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Complaints ----------

class ComplaintCreate(BaseModel):
    category: str
    description: str
    photo_path: Optional[str] = None  # set by /uploads endpoint


class ComplaintStatusUpdate(BaseModel):
    status: str  # Open|In Progress|Resolved
    note: Optional[str] = None
    priority: Optional[str] = None  # Low|Medium|High (optional change)


class ComplaintPriorityUpdate(BaseModel):
    priority: str


class ComplaintOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    resident_id: int
    category: str
    description: str
    photo_url: Optional[str] = None
    status: str
    priority: str
    created_at: datetime
    updated_at: datetime
    overdue: bool = False
    resident: Optional[UserOut] = None


class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: int
    previous_status: Optional[str]
    new_status: str
    actor_id: Optional[int]
    actor_name: Optional[str] = None
    note: Optional[str]
    created_at: datetime


class ComplaintDetailOut(ComplaintOut):
    history: List[HistoryOut] = []


# ---------- Notices ----------

class NoticeCreate(BaseModel):
    title: str
    content: str
    important: bool = False


class NoticeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    important: bool
    created_at: datetime
    created_by_id: Optional[int]


# ---------- Settings ----------

class SettingOut(BaseModel):
    key: str
    value: str


class SettingUpdate(BaseModel):
    key: str
    value: str


# ---------- Dashboard ----------

class CategoryCount(BaseModel):
    category: str
    count: int


class DashboardStats(BaseModel):
    total: int
    open: int
    in_progress: int
    resolved: int
    overdue: int
    by_category: List[CategoryCount]
