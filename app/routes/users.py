"""
FitWit — User Profile Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.user import UserProfile, UpdateProfile

router = APIRouter()

@router.get("/me", response_model=UserProfile)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.patch("/me", response_model=UserProfile)
def update_me(
    req: UpdateProfile,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if req.name is not None:
        current_user.name = req.name
    if req.skin_tone is not None:
        current_user.skin_tone = req.skin_tone
    if req.measurements is not None:
        current_user.measurements = req.measurements
    if req.preferences is not None:
        current_user.preferences = req.preferences

    db.commit()
    db.refresh(current_user)
    return current_user
