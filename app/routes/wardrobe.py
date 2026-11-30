"""
FitWit — Wardrobe Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.commerce import WardrobeSaveRequest, WardrobeItemOut
from app.services.commerce_service import save_to_wardrobe, get_user_wardrobe

router = APIRouter()

@router.get("", response_model=List[WardrobeItemOut])
def view_wardrobe(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_user_wardrobe(db, current_user)

@router.post("/save", response_model=WardrobeItemOut)
def save_item(
    req: WardrobeSaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return save_to_wardrobe(db, current_user, req.item_id)
