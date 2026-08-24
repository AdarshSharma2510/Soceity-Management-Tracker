"""Application configuration loaded from environment variables."""
import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str = "sqlite:///./society.db"
    JWT_SECRET: str = "change-me-to-a-long-random-string"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "Society Tracker <noreply@example.com>"

    OVERDUE_DAYS: int = 3
    FRONTEND_URL: str = "http://localhost:5173"
    EXTRA_CORS_ORIGINS: str = ""  # comma-separated extra origins
    UPLOAD_DIR: str = "app/uploads"
    BASE_URL: str = "http://localhost:8000"

    @property
    def cors_origins(self) -> list[str]:
        origins = {self.FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"}
        for raw in (self.EXTRA_CORS_ORIGINS or "").split(","):
            o = raw.strip().rstrip("/")
            if o:
                origins.add(o)
        return sorted(origins)


settings = Settings()

# Ensure upload directory exists relative to backend root
_BASE_DIR = Path(__file__).resolve().parent.parent
_UPLOAD_PATH = Path(settings.UPLOAD_DIR)
if not _UPLOAD_PATH.is_absolute():
    _UPLOAD_PATH = _BASE_DIR / _UPLOAD_PATH
_UPLOAD_PATH.mkdir(parents=True, exist_ok=True)
settings.UPLOAD_DIR = str(_UPLOAD_PATH)
