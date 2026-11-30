"""
FitWit — User Schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List

class UserProfile(BaseModel):
    id: int
    name: str
    email: EmailStr
    credits: float
    skin_tone: Optional[str] = None
    measurements: Optional[Dict[str, Any]] = None
    preferences: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class UpdateProfile(BaseModel):
    name: Optional[str] = None
    skin_tone: Optional[str] = None
    measurements: Optional[Dict[str, Any]] = None
    preferences: Optional[Dict[str, Any]] = None
