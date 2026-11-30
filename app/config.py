"""
FitWit — Configuration Settings
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "FitWit — Virtual Fashion Studio"
    SECRET_KEY: str = "supersecretkey_change_in_production_123456789"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    DATABASE_URL: str = "sqlite:///./fitwit.db"

    ALLOWED_ORIGINS: List[str] = ["*"]

    OPENWEATHER_API_KEY: Optional[str] = ""
    ANTHROPIC_API_KEY: Optional[str] = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
