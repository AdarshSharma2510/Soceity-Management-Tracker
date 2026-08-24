"""FastAPI application entry point."""
import logging
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, engine
from .models import AppSetting
from .routers import auth, complaints, dashboard, notices, settings_router, uploads
from .services import get_setting

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

app = FastAPI(
    title="Society Maintenance Tracker",
    description=(
        "MVP for residents to raise complaints and admins to manage them. "
        "Includes complaint history, configurable overdue threshold, role-based "
        "access, notices, and email notifications (Resend)."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded photos
upload_path = Path(settings.UPLOAD_DIR)
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")

app.include_router(auth.router)
app.include_router(uploads.router)
app.include_router(complaints.router)
app.include_router(notices.router)
app.include_router(dashboard.router)
app.include_router(settings_router.router)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    # Seed default settings row if missing
    from .database import SessionLocal

    db = SessionLocal()
    try:
        if not get_setting(db, "OVERDUE_DAYS", ""):
            db.add(AppSetting(key="OVERDUE_DAYS", value=str(settings.OVERDUE_DAYS)))
            db.commit()
    finally:
        db.close()


@app.get("/", tags=["meta"])
def root():
    return {"name": "Society Maintenance Tracker", "docs": "/docs"}


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
