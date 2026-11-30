"""
FitWit — Purchase Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.commerce import PurchaseRequest, PurchaseOut
from app.services.commerce_service import purchase_item, get_user_purchases

router = APIRouter()

@router.post("", response_model=PurchaseOut)
def buy_item(
    req: PurchaseRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return purchase_item(db, current_user, req.item_id, req.size_selected)

@router.get("", response_model=List[PurchaseOut])
def purchase_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_user_purchases(db, current_user)
